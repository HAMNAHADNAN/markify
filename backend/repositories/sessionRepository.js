const db = require('../config/db');

async function create(connection, session) {
  await connection.execute(
    `INSERT INTO user_sessions (id, user_id, token_hash, expires_at)
     VALUES (?, ?, ?, ?)`,
    [session.id, session.userId, session.tokenHash, session.expiresAt],
  );
}

async function findActiveSessionByTokenHash(tokenHash) {
  const [rows] = await db.query(
    `SELECT * FROM user_sessions
     WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > NOW()
     LIMIT 1`,
    [tokenHash],
  );

  return rows[0] || null;
}

async function revokeById(connection, sessionId) {
  await connection.execute(
    'UPDATE user_sessions SET revoked_at = NOW() WHERE id = ? AND revoked_at IS NULL',
    [sessionId],
  );
}

module.exports = { create, findActiveSessionByTokenHash, revokeById };
