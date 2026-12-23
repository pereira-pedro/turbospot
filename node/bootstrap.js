'use strict';

const { stdin } = require('node:process');
const createPool = require('./dbconnection');
const createUsers = require('./models/user');
const { adminPassword } = require('./utils');

async function bootstrap() {
  if (stdin.isTTY) throw new Error('Provide the initial password on stdin.');
  let password = '';
  stdin.setEncoding('utf8');
  for await (const chunk of stdin) password += chunk;
  password = password.replace(/\r?\n$/, '');
  if (password.trim().length < 16 || Buffer.byteLength(password) > 128 || /[\r\n\0]/.test(password)) {
    throw new Error('Expected 16 to 128 bytes.');
  }
  const pool = createPool();
  try {
    if (process.argv[2] === '--rotate' && process.argv.length === 4) {
      const result = await pool.query(
        "UPDATE user SET password=?, session_version=session_version+1 WHERE login=? AND type='admin'",
        [await adminPassword(password), process.argv[3]]
      );
      if (result.affectedRows !== 1) throw new Error('Administrator missing.');
      return;
    }
    if (process.argv.length !== 2) throw new Error('Invalid arguments.');
    const [existing] = await pool.query("SELECT id FROM user WHERE type = 'admin' LIMIT 1");
    if (existing) throw new Error('An administrator already exists.');
    await createUsers(pool).create({ fullname: 'Administrador', login: 'admin', password, type: 'admin' });
  } finally {
    await pool.end();
  }
}

bootstrap().catch(() => {
  console.error('Administrator setup failed. Check existing admins, arguments, database readiness and password length.');
  process.exitCode = 1;
});
