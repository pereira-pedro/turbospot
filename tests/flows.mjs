import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

const { TEST_ORIGIN, TEST_ADMIN_FILE, COMPOSE_PROJECT_NAME } = process.env;
if (!/^turbospot-verify-[a-z0-9]+$/.test(COMPOSE_PROJECT_NAME) ||
    !/^https:\/\/127\.0\.0\.1:\d+$/.test(TEST_ORIGIN)) {
  throw new Error('Expected an isolated stack from tests/run.sh');
}

function compose(args, input) {
  const command = spawnSync('docker', ['compose', '-f', 'docker-compose.yml', '-f', 'tests/compose.yaml', ...args],
    { input, encoding: 'utf8', timeout: 30000 });
  assert.equal(command.status, 0, 'Compose check failed: ' + args[0]);
  return command.stdout.trim();
}

function sql(statement) {
  return compose(['exec', '-T', 'mariadb', 'sh', '-ec',
    'export MYSQL_PWD="$(cat /run/secrets/db_root_password)"; exec mariadb -N -B -uroot radius'], statement);
}

let token;
async function request(method, path, status, data) {
  const response = await fetch(TEST_ORIGIN + '/api/users' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: JSON.stringify(data)
  });
  assert.equal(response.status, status, method + ' ' + path + ' returned ' + response.status);
  const body = await response.json();
  assert.ok(!JSON.stringify(body).includes('"password":'));
  return body;
}

function checkEap(login, password, expected) {
  const outcome = compose(['run', '--no-deps', '--rm', '-T', 'eap-test'], login + '\n' + password + '\n');
  assert.equal(outcome, expected);
}

function accounting(status) {
  const attributes = [
    'User-Name = "trial"', 'NAS-IP-Address = 127.0.0.1', 'NAS-Port = 7',
    'Acct-Session-Id = "synthetic"', 'Acct-Status-Type = ' + status, 'Message-Authenticator = 0x00'
  ];
  const stats = compose(['exec', '-T', 'radius', 'radclient', '-S', '/run/secrets/radius_secret',
    '-s', '127.0.0.1', 'acct'], attributes.join(', ') + '\n');
  assert.match(stats, /Lost\s+: 0/);
}

function checkDatabaseAccess() {
  const result = compose(['exec', '-T', 'api', 'node', '-'], `
    const mariadb = require('mariadb');
    const { databaseConfig } = require('./config');
    const config = databaseConfig();
    const assert = require('node:assert/strict');
    async function verify() {
      await assert.rejects(mariadb.createConnection({ ...config, ssl: false }));
      await assert.rejects(mariadb.createConnection({ ...config, ssl: { ...config.ssl, ca: [] } }));
      const client = await mariadb.createConnection(config);
      try {
        await assert.rejects(client.query("DELETE FROM radcheck WHERE 1=0"), { errno: 1142 });
        await assert.rejects(client.query("SELECT secret FROM nas WHERE 1=0"), { errno: 1142 });
        await assert.rejects(client.query("SELECT 1; SELECT 2"));
      } finally {
        await client.end();
      }
    }
    verify().then(() => console.log('verified')).catch(() => { process.exitCode = 1; });
  `);
  assert.equal(result, 'verified');
}

checkDatabaseAccess();
const temporary = () => randomBytes(18).toString('hex');
const admin = { login: 'admin', password: readFileSync(TEST_ADMIN_FILE, 'utf8').trim() };
await request('GET', '', 401);
token = (await request('POST', '/login', 200, admin)).token;
const account = { login: 'trial', type: 'student', fullname: 'Trial account' };
const password = temporary();
const { id } = await request('POST', '', 201, { ...account, password });
assert.equal((await request('GET', '/trial', 200))[0].id, id);
await request('PUT', '/' + id, 200, { ...account, password: '' });
checkEap('trial', password, 'accepted');
checkEap('trial@radius.local', password, 'accepted');
checkEap('admin', admin.password, 'rejected');
checkEap('trial', temporary(), 'rejected');
accounting('Start');
assert.equal(sql("SELECT COUNT(*) FROM radacct WHERE username='trial' AND acctstoptime IS NULL"), '1');

// Require a failed write after the network rename to restore every affected table.
sql("CREATE TRIGGER reject_update BEFORE UPDATE ON user FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture'");
const renamed = { ...account, login: 'renamed' };
try {
  await request('PUT', '/' + id, 500, renamed);
} finally {
  sql('DROP TRIGGER reject_update');
}
assert.equal(sql("SELECT COUNT(*) FROM radcheck WHERE username='trial'"), '1');
await request('PUT', '/' + id, 200, renamed);
checkEap('trial', password, 'rejected');
checkEap('renamed', password, 'accepted');
accounting('Stop');
assert.equal(sql("SELECT COUNT(*) FROM radacct WHERE username='trial' AND acctstoptime IS NOT NULL"), '1');
const reset = temporary();
await request('PUT', '/' + id, 200, { ...renamed, password: reset });
checkEap('renamed', password, 'rejected');
checkEap('renamed', reset, 'accepted');
await request('DELETE', '/' + id, 200);
checkEap('renamed', reset, 'rejected');
await request('DELETE', '/' + id, 404);
const privileged = { ...account, type: 'admin', password: temporary(), networkPassword: temporary() };
await request('POST', '', 400, { ...privileged, networkPassword: privileged.password });
const created = await request('POST', '', 201, privileged);
const initialToken = token;
const session = await request('POST', '/login', 200, privileged);
const rotatedPassword = temporary();
compose(['exec', '-T', 'api', 'node', 'bootstrap.js', '--rotate', privileged.login], rotatedPassword + '\n');
token = session.token;
await request('GET', '', 403);
checkEap(privileged.login, privileged.password, 'rejected');
checkEap(privileged.login, privileged.networkPassword, 'accepted');
const rotated = await request('POST', '/login', 200, { login: privileged.login, password: rotatedPassword });
token = initialToken;
await request('PUT', '/' + created.id, 200, account);
token = rotated.token;
await request('DELETE', '/' + created.id, 403);
token = initialToken;
await request('DELETE', '/' + created.id, 200);
for (let i = 1; i <= 44; i++) {
  await request('POST', '', 201, { ...account, fullname: 'User ' + i, login: 'user' + i, password: temporary() });
}
assert.equal((await request('GET', '?page=3&pagesize=20', 200)).total, 45);
console.log('Account, rollback, EAP-TTLS, accounting and pagination checks passed.');
