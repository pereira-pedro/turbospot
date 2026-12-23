'use strict';

const debug = require('debug')('turbospot:server');
const createApp = require('./app');
const createPool = require('./dbconnection');
const createUsers = require('./models/user');
const { secret } = require('./config');

const pool = createPool();
const app = createApp(createUsers(pool), secret('jwt_key'));
if (process.getuid?.() === 0) {
  process.setgroups([]);
  process.setgid('node');
  process.setuid('node');
}
const server = app.listen(3000, () => debug('API ready'));
function shutdown() {
  server.close(() => pool.end());
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
