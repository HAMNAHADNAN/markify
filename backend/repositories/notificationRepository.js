const db = require('../config/db');

async function createMany(connection, notifications) {
  for (const notification of notifications) {
    await connection.execute(
      `INSERT INTO notifications (
        id, userId, type, title, message, metadata, isRead, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        notification.id,
        notification.userId,
        notification.type,
        notification.title,
        notification.message,
        notification.metadata ? JSON.stringify(notification.metadata) : null,
        0,
        notification.createdAt,
      ],
    );
  }
}

async function listByUser(userId) {
  const [rows] = await db.query(
    `SELECT id, userId, type, title, message, metadata, isRead, createdAt
     FROM notifications
     WHERE userId = ?
     ORDER BY createdAt DESC
     LIMIT 50`,
    [userId],
  );

  return rows;
}

async function hasNotificationForExam(userId, type, examId) {
  const [rows] = await db.query(
    `SELECT id
     FROM notifications
     WHERE userId = ?
       AND type = ?
       AND metadata LIKE ?
     LIMIT 1`,
    [userId, type, `%"examId":"${examId}"%`],
  );

  return Boolean(rows[0]);
}

async function markAllRead(connection, userId) {
  await connection.execute(
    'UPDATE notifications SET isRead = 1 WHERE userId = ? AND isRead = 0',
    [userId],
  );
}

module.exports = {
  createMany,
  listByUser,
  hasNotificationForExam,
  markAllRead,
};
