'use strict';

const { readFileSync } = require('node:fs');

function secret(name) {
  const value = readFileSync('/run/secrets/' + name, 'utf8').trimEnd();
  if (value.length < 32) throw new Error('Missing or short secret: ' + name);
  return value;
}

function databaseConfig() {
  return {
    host: 'mariadb',
    database: 'radius',
    user: 'api',
    password: secret('api_db_password'),
    ssl: {
      ca: readFileSync('/run/secrets/db_ca'),
      key: readFileSync('/run/secrets/api_key'),
      cert: readFileSync('/run/secrets/api_cert'),
      rejectUnauthorized: true
    },
    connectionLimit: 10,
    acquireTimeout: 5000,
    multipleStatements: false,
    trace: false
  };
}

module.exports = { secret, databaseConfig };
