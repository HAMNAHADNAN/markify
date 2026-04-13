const crypto = require('crypto');

const SECRET = process.env.AUTH_SECRET || 'classmarker-local-secret';

function signToken(userId) {
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  const payload = `${userId}.${expiresAt}`;
  const signature = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}.${signature}`).toString('base64url');
}

function verifyToken(token) {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const [userId, expiresAt, signature] = decoded.split('.');
    const payload = `${userId}.${expiresAt}`;
    const expected = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');

    if (expected !== signature) return null;
    if (Number(expiresAt) < Date.now()) return null;

    return { userId };
  } catch {
    return null;
  }
}

module.exports = { signToken, verifyToken };
