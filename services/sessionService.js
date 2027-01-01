const db = require('../db');
const bcrypt = require('bcrypt');

const authenticateUser = async (identifier, password) => {
  // Determine whether the user entered an email or username
  const isEmail = identifier.includes('@');

  // Find the account using the appropriate field
  const query = isEmail
    ? 'SELECT user_id, name, username, email, password_hash FROM User WHERE email = ?'
    : 'SELECT user_id, name, username, email, password_hash FROM User WHERE username = ?';

  const [rows] = await db.query(query, [identifier]);

  // Check whether the user exists
  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];

  // Verify the password
  const passwordMatches = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!passwordMatches) {
    return null;
  }

  // Return safe account information
  return {
    user_id: user.user_id,
    name: user.name,
    username: user.username,
    email: user.email
  };
};

// Retrieve the authenticated user's account information
const getAuthenticatedUser = async (userId) => {
  const [rows] = await db.query(
    'SELECT user_id, name, username, email FROM User WHERE user_id = ?',
    [userId]
  );

  return rows[0] || null;
};

module.exports = {
  authenticateUser,
  getAuthenticatedUser
};