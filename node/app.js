'use strict';

const express = require('express');
const userRoutes = require('./routes/users');

module.exports = function createApp(users, jwtKey) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '8kb' }));
  app.use(express.urlencoded({ extended: false, limit: '8kb', parameterLimit: 10 }));
  app.get('/ready', async (_req, res) => {
    await users.ready();
    res.sendStatus(204);
  });
  app.use('/api/users', userRoutes(users, jwtKey));
  app.use((_req, res) => res.status(404).json({ message: 'Recurso não encontrado.' }));
  app.use((err, _req, res, _next) => {
    if (err.errno === 1062 || err.errno === 30001) {
      return res.status(409).json({ message: 'Login já cadastrado.' });
    }
    if (err.errno === 30002) return res.status(404).json({ message: 'Usuário não encontrado.' });
    if (err.errno === 30003) return res.status(409).json({ message: 'Revise a senha e o cadastro de rede.' });
    if (err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ message: 'Dados inválidos.' });
    }
    res.status(500).json({ message: 'Não foi possível concluir a operação.' });
  });
  return app;
};
