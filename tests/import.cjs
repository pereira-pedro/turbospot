'use strict';

const mariadb = require('mariadb');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const importLegacy = require('./import-legacy');

const options = {
  user: 'root', socketPath: '/run/mysqld/mysqld.sock', dateStrings: true,
  password: readFileSync('/run/secrets/db_root_password', 'utf8').trimEnd()
};

async function run() {
  const source = await mariadb.createConnection({ ...options, database: 'radius' });
  const target = await mariadb.createConnection(options);
  try {
    await target.query('CREATE DATABASE restore_check');
    await target.query('USE restore_check');
    for (const row of await source.query('SHOW TABLES')) {
      const table = target.escapeId(Object.values(row)[0]);
      await target.query('CREATE TABLE ' + table + ' LIKE radius.' + table);
    }
    await target.query("CREATE TRIGGER reject_copy BEFORE INSERT ON radcheck FOR EACH ROW SIGNAL SQLSTATE '45000'");
    await assert.rejects(importLegacy(source, target), { sqlState: '45000' });
    await target.query('DROP TRIGGER reject_copy');
    assert.equal((await target.query('SELECT COUNT(*) AS n FROM user'))[0].n, 0n);
    await importLegacy(source, target);
    assert.equal((await target.query('SELECT COUNT(*) AS n FROM user'))[0].n, 45n);
    assert.equal((await target.query("SELECT COUNT(*) AS n FROM user WHERE password<>''"))[0].n, 0n);
    await assert.rejects(importLegacy(source, target), /Nonempty/);
    console.log('Verified logical transfer, rollback and nonempty destination rejection.');
  } finally {
    await source.end();
    await target.end();
  }
}

run().catch(error => {
  console.error('Restore check failed', error.code, error.errno, error.sqlState);
  process.exitCode = 1;
});
