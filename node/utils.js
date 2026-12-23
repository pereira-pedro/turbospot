'use strict';

const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');
const argon2 = require('argon2');

// FreeRADIUS PAP stores the digest followed by its per-account salt.
function radiusDigest(password, salt) {
  return createHash('sha256').update(password).update(salt).digest();
}

function networkPassword(password) {
  const salt = randomBytes(16);
  return Buffer.concat([radiusDigest(password, salt), salt]).toString('base64');
}

function adminPassword(password) {
  return argon2.hash(password, { type: argon2.argon2id });
}

async function verifyAdmin(encoded, password) {
  if (encoded.startsWith('$argon2id$')) return argon2.verify(encoded, password);
  // Old records include the original salt. Never fall back after conversion.
  const legacy = Buffer.from(encoded, 'base64');
  return legacy.length > 32 && legacy.toString('base64') === encoded &&
    timingSafeEqual(legacy.subarray(0, 32), radiusDigest(password, legacy.subarray(32)));
}

module.exports = { adminPassword, verifyAdmin, networkPassword };
