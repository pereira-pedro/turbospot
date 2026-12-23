'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const createApp = require('../app');

const root = '/api/users';
const id = 4;
const account = { login: 'tester', fullname: 'Test account', type: 'student' };

function fixture() {
  const jwtKey = randomBytes(32);
  const password = randomUUID();
  const writes = [];
  const users = {
    authenticate: async (login, input) => login === 'admin' && password === input
      ? { id, login, fullname: 'Admin', version: 1 } : null,
    isAdmin: async (userId, version) => userId === id && version === 1,
    retrieveAll: async () => ({ data: [], total: 0 }),
    update: async user => writes.push(user),
    create: async user => { writes.push(user); return 42; },
    delete: async userId => writes.push(userId)
  };
  const api = request(createApp(users, jwtKey));
  const sign = (expiresIn = 60) => jwt.sign({ id, version: 1 }, jwtKey, { expiresIn, issuer: 'turbospot' });
  return { api, password, sign, users, writes };
}

test('Denied sessions and lost privileges never write', async () => {
  const { api, sign, users, writes } = fixture();
  for (const token of ['', randomUUID(), sign(-1)]) {
    await api.delete(root + '/1').set('Authorization', 'Bearer ' + token).expect(401);
  }
  users.isAdmin = async () => false;
  await api.delete(root + '/1').auth(sign(), { type: 'bearer' }).expect(403);
  assert.equal(writes.length, 0);
});

test('URL identity, roles, password and numeric bounds are enforced', async () => {
  const { api, sign, writes } = fixture();
  const auth = { Authorization: 'Bearer ' + sign() };
  for (const data of [{ id: 8 }, { password: null }, { type: 'other' }, { login: 'a/b' }]) {
    await api.put(root + '/1').set(auth).send({ ...account, ...data }).expect(400);
  }
  await api.delete(root + '/' + id).set(auth).expect(400);
  await api.delete(root + '/1').set(auth).send({ id: 2 }).expect(400);
  await api.put(root + '/' + id).set(auth).send(account).expect(400);
  for (const query of ['page=0', 'pagesize=101', 'page=1a', 'page[]=0&page=1&page=2']) {
    await api.get(root + '?' + query).set(auth).expect(400);
  }
  assert.equal(writes.length, 0);
  await api.put(root + '/1').set(auth).send(account).expect(200);
  assert.equal(writes[0].id, 1);
});

test('Login, legacy form posts, generated IDs and sanitized errors', async () => {
  const { api, users, password } = fixture();
  await api.post(root + '/login').send({ login: 'admin', password: randomUUID() }).expect(401);
  const result = await api.post(root + '/login').send({ login: 'admin', password }).expect(200);
  assert.ok(result.body.token && !result.text.includes(password));
  const auth = { Authorization: 'Bearer ' + result.body.token };
  const response = await api.post(root).set(auth).type('form').send({ ...account, password }).expect(201);
  assert.equal(response.body.id, 42);
  users.update = async () => { throw Object.assign(new Error(password), { errno: 1062 }); };
  await api.put(root + '/1').set(auth).send(account).expect(409);
  users.update = async () => { throw new Error(password); };
  const failure = await api.put(root + '/1').set(auth).send(account).expect(500);
  assert.ok(!failure.text.includes(password));
});
