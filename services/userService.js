
const db = require('../db');
const bcrypt = require('bcrypt');

// Register a new user
const createUser = async (name, username, email, password) => {
  const passwordHash = await bcrypt.hash(password, 12);

  const [result] = await db.query(
    `INSERT INTO User (name, username, email, password_hash)
     VALUES (?, ?, ?, ?)`,
    [name, username, email, passwordHash]
  );

  return {
    user_id: result.insertId,
    name,
    username,
    email
  };
};

// Update account information
const updateUser = async (userId, name, username) => {
  await db.query(
    `UPDATE User
     SET name = ?, username = ?
     WHERE user_id = ?`,
    [name, username, userId]
  );

  const [rows] = await db.query(
    `SELECT user_id, name, username, email
     FROM User
     WHERE user_id = ?`,
    [userId]
  );

  return rows[0] || null;
};

// Change the authenticated user's password
const changePassword = async (
  userId,
  currentPassword,
  newPassword
) => {
  const [rows] = await db.query(
    `SELECT password_hash
     FROM User
     WHERE user_id = ?`,
    [userId]
  );

  if (rows.length === 0) {
    return { success: false, reason: 'USER_NOT_FOUND' };
  }

  const currentHash = rows[0].password_hash;

  const passwordMatches = currentHash
    ? await bcrypt.compare(currentPassword, currentHash)
    : false;

  if (!passwordMatches) {
    return { success: false, reason: 'INVALID_PASSWORD' };
  }

  const samePassword = await bcrypt.compare(
    newPassword,
    currentHash
  );

  if (samePassword) {
    return { success: false, reason: 'SAME_PASSWORD' };
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 12);

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `UPDATE User
       SET password_hash = ?
       WHERE user_id = ?
       AND password_hash = ?`,
      [newPasswordHash, userId, currentHash]
    );

    if (result.affectedRows !== 1) {
      await connection.rollback();

      return {
        success: false,
        reason: 'PASSWORD_CHANGED'
      };
    }

    // Invalidate sessions belonging to this user only
    await connection.query(
      `DELETE FROM sessions
       WHERE CASE
         WHEN JSON_VALID(data)
         THEN JSON_UNQUOTE(
           JSON_EXTRACT(data, '$.userId')
         )
         ELSE NULL
       END = ?`,
      [String(userId)]
    );

    await connection.commit();

    return { success: true };

  } catch (error) {
    await connection.rollback();
    throw error;

  } finally {
    connection.release();
  }
};

module.exports = {
  createUser,
  updateUser,
  changePassword
};
