'use strict';

const mariadb = require('mariadb');
const { databaseConfig } = require('./config');

module.exports = () => mariadb.createPool(databaseConfig());
