'use strict';

const jwt = require('jsonwebtoken');

function invalid() {
  const error = new Error('Dados inválidos.');
  error.status = 400;
  throw error;
}

function number(value, maximum = 2147483647) {
  if (!['string', 'number'].includes(typeof value) || !/^[1-9]\d*$/.test(String(value)) ||
      Number(value) > maximum) invalid();
  return Number(value);
}

function text(value, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength ||
      /\p{Cc}/u.test(value)) invalid();
  return value.trim();
}

function username(value) {
  const login = text(value, 16);
  if (!/^[a-zA-Z0-9._-]+$/.test(login) || login === '.' || login === '..') invalid();
  return login;
}

function validatePassword(password, required) {
  if (!required && (password === undefined || password === '')) return;
  if (typeof password !== 'string' || password.trim().length < 8 ||
      Buffer.byteLength(password) > 128 || password.includes('\0')) invalid();
}

function profile(body, id) {
  const fullname = text(body?.fullname, 64);
  const login = username(body.login);
  const { type, password, networkPassword } = body;
  if (!['student', 'teacher', 'admin'].includes(type)) invalid();
  if (body.id !== undefined && number(body.id) !== id) invalid();
  validatePassword(password, !id);
  validatePassword(networkPassword, false);
  if (networkPassword && (type !== 'admin' || networkPassword === password)) invalid();
  return { id, fullname, login, type, password, networkPassword };
}

module.exports = function controllers(users, jwtKey) {
  return {
    async login(req, res) {
      const login = username(req.body?.login);
      const password = req.body.password;
      if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 128) invalid();
      const admin = await users.authenticate(login, password);
      if (!admin) return res.status(401).json({ message: 'Login ou senha inválidos.' });

      const { id, fullname, login: name, version } = admin;
      const expiresIn = 3600;
      const token = jwt.sign({ id, version }, jwtKey, {
        issuer: 'turbospot', algorithm: 'HS256', expiresIn
      });
      res.json({ token, expiresIn, id, fullname, login: name });
    },

    async list(req, res) {
      const page = number(req.query.page ?? 1, 100000000);
      const size = number(req.query.pagesize ?? 20, 100);
      res.json({ message: '', ...await users.retrieveAll(page, size) });
    },

    async get(req, res) {
      const rows = await users.retrieveByLogin(username(req.params.login));
      if (!rows.length) return res.status(404).json({ message: 'Usuário não encontrado.' });
      res.json(rows);
    },

    async create(req, res) {
      const id = await users.create(profile(req.body));
      res.status(201).json({ id, message: 'Usuário criado.' });
    },

    async update(req, res) {
      const user = profile(req.body, number(req.params.id));
      if (user.id === req.adminId && user.type !== 'admin') invalid();
      await users.update(user);
      res.json({ message: 'Usuário atualizado.' });
    },

    async remove(req, res) {
      const id = number(req.params.id);
      if (req.body?.id !== undefined && number(req.body.id) !== id) invalid();
      if (id === req.adminId) invalid();
      await users.delete(id);
      res.json({ message: 'Usuário removido.' });
    }
  };
};
