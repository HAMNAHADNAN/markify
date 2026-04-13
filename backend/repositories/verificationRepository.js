async function create(connection, verification) {
  await connection.execute(
    `INSERT INTO verification_codes (id, user_id, code, expires_at)
     VALUES (?, ?, ?, ?)`,
    [verification.id, verification.userId, verification.code, verification.expiresAt],
  );
}

async function findActiveCode(connection, userId, code) {
  const [rows] = await connection.execute(
    `SELECT * FROM verification_codes
     WHERE user_id = ? AND code = ? AND used_at IS NULL AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId, code],
  );

  return rows[0] || null;
}

async function consume(connection, id) {
  await connection.execute('UPDATE verification_codes SET used_at = NOW() WHERE id = ?', [id]);
}

module.exports = { create, findActiveCode, consume };
