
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

// Update an existing user's account information
const updateUser = async (userId, name, username) => {
  await db.query(
    `UPDATE User
     SET name = ?, username = ?
     WHERE user_id = ?`,
    [name, username, userId]
  );

  // Retrieve updated account information
  const [rows] = await db.query(
    `SELECT user_id, name, username, email
     FROM User
     WHERE user_id = ?`,
    [userId]
  );

  return rows[0] || null;
};

module.exports = {
  createUser,
  updateUser
};
