'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const createUsers = require('../models/user');
const { verifyAdmin, networkPassword, adminPassword } = require('../utils');

const profile = { id: 1, fullname: 'Test account', login: 'test-account', type: 'student' };

function model() {
  const calls = [];
  const users = createUsers({
    async query(sql, params) {
      calls.push({ sql, params });
      return sql.includes('COUNT') ? [{ total: 45n }] : [];
    }
  });
  return { users, calls };
}

for (const [label, fields] of [['omitted', {}], ['blank', { password: '' }]]) {
  test('Profile edit preserves both credentials when password is ' + label, async () => {
    const { users, calls } = model();
    await users.update({ ...profile, ...fields });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].params.slice(4), [null, null]);
  });
}

test('Explicit reset uses different admin and network verifiers', async () => {
  const { users, calls } = model();
  const password = randomUUID();
  const networkSecret = randomUUID();
  await users.update({ ...profile, type: 'admin', password, networkPassword: networkSecret });
  const [, , , , network, admin] = calls[0].params;
  assert.ok(network !== admin && network !== networkPassword(networkSecret));
  assert.ok(admin.startsWith('$argon2id$'));
  assert.ok(await verifyAdmin(admin, password));
  assert.ok(!await verifyAdmin(network, password));
  assert.ok(await verifyAdmin(network, networkSecret));
  assert.ok(!await verifyAdmin(admin, randomUUID()));
});

test('A web-only administrator reset never writes a network verifier', async () => {
  const { users, calls } = model();
  await users.update({ ...profile, type: 'admin', password: randomUUID() });
  assert.equal(calls[0].params[4], null);
});

for (const [page, offset] of [[1, 0], [2, 20], [3, 40]]) {
  test('Page ' + page + ' returns a stable total at offset ' + offset, async () => {
    const { users, calls } = model();
    const result = await users.retrieveAll(page, 20);
    assert.deepEqual(calls[0].params, [offset, 20]);
    assert.match(calls[0].sql, /ORDER BY fullname, id/);
    assert.equal(result.total, 45);
  });
}

test('Legacy admin conversion changes only the admin verifier after valid login', async () => {
  const password = randomUUID();
  const record = {
    ...profile, type: 'admin', session_version: 1, password: networkPassword(password)
  };
  const users = createUsers({
    async query(sql, args) {
      if (sql.startsWith('SELECT')) return [record];
      assert.ok(sql.startsWith('UPDATE user SET password'));
      assert.ok(args[2] === record.password);
      record.password = args[0];
      return { affectedRows: 1 };
    }
  });
  assert.equal(await users.authenticate(profile.login, randomUUID()), null);
  const admin = await users.authenticate(profile.login, password);
  assert.equal(admin.id, profile.id);
  assert.ok(record.password.startsWith('$argon2id$'));
  assert.ok(!('password' in admin));
  assert.ok(!await verifyAdmin(await adminPassword(password), randomUUID()));
});
