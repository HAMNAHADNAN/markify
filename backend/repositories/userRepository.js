const db = require('../config/db');

async function findByEmail(email) {
  const [rows] = await db.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await db.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function create(connection, user) {
  await connection.execute(
    `INSERT INTO users (
      id, name, email, password, role, university, department, \`year\`, \`section\`, isVerified
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      user.name,
      user.email,
      user.passwordHash,
      user.role,
      user.university,
      user.department,
      user.year ?? null,
      user.section ?? null,
      0,
    ],
  );
}

async function updateProfile(connection, user) {
  await connection.execute(
    `UPDATE users
     SET name = ?, university = ?, department = ?, \`year\` = ?, \`section\` = ?
     WHERE id = ?`,
    [
      user.name,
      user.university,
      user.department,
      user.year ?? null,
      user.section ?? null,
      user.id,
    ],
  );
}

async function markVerified(connection, userId) {
  await connection.execute('UPDATE users SET isVerified = 1 WHERE id = ?', [userId]);
}

module.exports = { findByEmail, findById, create, updateProfile, markVerified };
