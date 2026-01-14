import pool from '../config/database.js';

export const createNotification = async ({
  userId,
  type,
  relatedId,
  title,
  message
}) => {
  await pool.execute(
    `INSERT INTO notifications
     (user_id, type, related_id, title, message, is_read)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [userId, type, relatedId, title, message]
  );
};
