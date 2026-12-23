'use strict';

const jwt = require('jsonwebtoken');

module.exports = function checkAuth(users, jwtKey) {
  return async (req, res, next) => {
    const token = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') || '')?.[1];
    let claims;
    try {
      claims = jwt.verify(token, jwtKey, { algorithms: ['HS256'], issuer: 'turbospot' });
    } catch {
      return res.status(401).json({ message: 'Sessão inválida ou expirada.' });
    }
    if (!Number.isSafeInteger(claims.id) || !Number.isSafeInteger(claims.version) ||
        !Number.isSafeInteger(claims.exp) || !await users.isAdmin(claims.id, claims.version)) {
      return res.status(403).json({ message: 'Acesso negado.' });
    }
    req.adminId = claims.id;
    next();
  };
};
