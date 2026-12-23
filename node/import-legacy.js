'use strict';

const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const mariadb = require('mariadb');

const tables = [
  'user', 'radcheck', 'radreply', 'radgroupcheck', 'radgroupreply', 'radusergroup',
  'radacct', 'radpostauth', 'nas'
];

function recordDigest(hash, values) {
  hash.update(JSON.stringify(values.map(value => value === null ? null : String(value))) + '\n');
}

async function copyTable(source, target, table) {
  const name = target.escapeId(table);
  const fields = await source.query('SHOW COLUMNS FROM ' + name);
  const allowed = new Set((await target.query('SHOW COLUMNS FROM ' + name)).map(row => row.Field));
  const columns = fields.map(row => row.Field);
  if (!columns.every(column => allowed.has(column))) throw new Error('Unmapped column in ' + table);
  const projection = columns.map(column => target.escapeId(column)).join(',');
  const order = table === 'radusergroup' ? 'BINARY username, BINARY groupname, priority'
    : table === 'radacct' ? 'radacctid' : 'id';
  const select = 'SELECT ' + projection + ' FROM ' + name + ' ORDER BY ' + order;
  const insert = 'INSERT INTO ' + name + ' (' + projection + ') VALUES (' + columns.map(() => '?').join(',') + ')';
  let count = 0;
  const pending = [];
  const expected = createHash('sha256');
  for await (const row of source.queryStream(select)) {
    const values = columns.map(column => {
      // Historical post-auth rows can contain raw passwords.
      if (table === 'radpostauth' && column === 'pass') return '';
      if (table === 'user' && column === 'password' &&
          (row.type !== 'admin' || row.login.toLowerCase() === 'admin')) return '';
      return row[column];
    });
    recordDigest(expected, values);
    pending.push(values);
    count++;
    if (pending.length === 200) {
      await target.batch(insert, pending);
      pending.length = 0;
    }
  }
  if (pending.length) await target.batch(insert, pending);
  const actual = createHash('sha256');
  let copied = 0;
  for await (const row of target.queryStream(select)) {
    recordDigest(actual, columns.map(column => row[column]));
    copied++;
  }
  if (count !== copied || !actual.digest().equals(expected.digest())) {
    throw new Error('Verification failed for ' + table);
  }
  console.info('Verified', table, count);
}

async function importLegacy(source, target) {
  await source.query('START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY');
  await target.beginTransaction();
  try {
    for (const table of tables) {
      const existing = await target.query('SELECT 1 FROM ' + target.escapeId(table) + ' LIMIT 1 FOR UPDATE');
      if (existing.length) throw new Error('Nonempty destination');
    }
    for (const table of tables) await copyTable(source, target, table);
    const [invalid] = await target.query(
      "SELECT 1 FROM user WHERE type NOT IN ('admin','student','teacher') " +
      "OR login NOT REGEXP '^[a-zA-Z0-9._-]{1,16}$' LIMIT 1"
    );
    if (invalid) throw new Error('Resolve legacy identities before importing');
    const [inconsistent] = await target.query(
      "SELECT 1 FROM radcheck r LEFT JOIN user u ON u.login=r.username " +
      "WHERE r.attribute='SSHA2-256-Password' GROUP BY r.username HAVING COUNT(*)<>1 OR COUNT(u.id)=0 LIMIT 1"
    );
    if (inconsistent) throw new Error('Orphaned or duplicate credentials');
    await target.commit();
  } catch (error) {
    await target.rollback();
    throw error;
  } finally {
    await source.rollback();
  }
}

async function main() {
  const read = name => readFileSync('/run/legacy/' + name, 'utf8').trimEnd();
  const options = { database: 'radius', dateStrings: true, timezone: '+00:00', permitLocalInfile: false };
  const source = await mariadb.createConnection({
    ...options, host: read('host'), user: read('user'), password: read('password'),
    ssl: { ca: read('ca'), key: read('key'), cert: read('cert'), rejectUnauthorized: true }
  });
  try {
    const target = await mariadb.createConnection({
      ...options, socketPath: '/run/mysqld/mysqld.sock', user: 'root',
      password: readFileSync('/run/secrets/db_root_password', 'utf8').trimEnd()
    });
    try {
      await importLegacy(source, target);
    } finally {
      await target.end();
    }
  } finally {
    await source.end();
  }
}

if (require.main === module) {
  main().catch(() => {
    console.error('Import failed. Check TLS, source schema, empty destination and account consistency.');
    process.exitCode = 1;
  });
}
module.exports = importLegacy;
