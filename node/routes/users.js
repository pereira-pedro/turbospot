'use strict';

const { Router } = require('express');
const controllers = require('../controllers/users');
const checkAuth = require('../middleware/check-auth');

module.exports = function userRoutes(users, jwtKey) {
  const router = Router();
  const handlers = controllers(users, jwtKey);
  router.post('/login', handlers.login);
  router.use(checkAuth(users, jwtKey));
  router.get('/', handlers.list);
  router.get('/:login', handlers.get);
  router.post('/', handlers.create);
  router.put('/:id', handlers.update);
  router.delete('/:id', handlers.remove);
  return router;
};
