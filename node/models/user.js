'use strict';

const { adminPassword, networkPassword, verifyAdmin } = require('../utils');

const profile = 'id, fullname, login, type';

async function passwords(user) {
  if (user.type !== 'admin') {
    return [user.password ? networkPassword(user.password) : null, null];
  }
  return [
    user.networkPassword ? networkPassword(user.networkPassword) : null,
    user.password ? await adminPassword(user.password) : null
  ];
}

function createUsers(db) {
  return {
    async ready() {
      await db.query('SELECT id, session_version FROM user LIMIT 0');
    },

    async create(user) {
      const results = await db.query('CALL sp_create_user(?,?,?,?,?)', [
        user.fullname, user.login, user.type, ...await passwords(user)
      ]);
      return results[0][0].id;
    },

    async update(user) {
      await db.query('CALL sp_update_user(?,?,?,?,?,?)', [
        user.id, user.fullname, user.login, user.type, ...await passwords(user)
      ]);
    },

    async delete(id) {
      await db.query('CALL sp_delete_user(?)', [id]);
    },

    async retrieveAll(page, size) {
      const rows = await db.query(
        'SELECT ' + profile + ', COUNT(*) OVER() AS total FROM user ORDER BY fullname, id LIMIT ?, ?',
        [(page - 1) * size, size]
      );
      const count = rows[0] ?? (await db.query('SELECT COUNT(*) AS total FROM user'))[0];
      const data = rows.map(({ id, fullname, login, type }) => ({ id, fullname, login, type }));
      // The primary key is a positive signed INT, so this count fits in a JS number.
      return { data, total: Number(count.total) };
    },

    async retrieveByLogin(login) {
      return db.query('SELECT ' + profile + ' FROM user WHERE login = ?', [login]);
    },

    async isAdmin(id, version) {
      const rows = await db.query(
        "SELECT id FROM user WHERE id = ? AND type = 'admin' AND session_version = ?",
        [id, version]
      );
      return rows.length === 1;
    },

    async authenticate(login, password) {
      const [record] = await db.query(
        "SELECT id, fullname, login, password, session_version FROM user WHERE login = ? AND type = 'admin'",
        [login]
      );
      if (!record || !await verifyAdmin(record.password, password)) return null;
      if (!record.password.startsWith('$argon2id$')) {
        const result = await db.query(
          "UPDATE user SET password = ? WHERE id = ? AND BINARY password = ? AND type = 'admin'",
          [await adminPassword(password), record.id, record.password]
        );
        if (result.affectedRows !== 1) return null;
      }
      const { id, fullname, login: username, session_version: version } = record;
      return { id, fullname, login: username, version };
    }
  };
}

module.exports = createUsers;
