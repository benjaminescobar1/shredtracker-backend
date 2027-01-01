
const {
  createUser,
  updateUser
} = require('../services/userService');

// Register a new user
const registerUser = async (req, res) => {
  try {
    const { name, username, email, password } = req.body || {};

    // Validate required fields
    if (
      typeof name !== 'string' ||
      typeof username !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !username.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: 'Name, username, email, and password are required'
      });
    }

    // Normalize account information
    const normalizedName = name.trim();
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    // Validate username format
    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      return res.status(400).json({
        error: 'Username must contain 3-30 letters, numbers, or underscores'
      });
    }

    // Validate input lengths
    if (
      normalizedName.length > 100 ||
      normalizedEmail.length > 255 ||
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        error: 'Invalid name, email, or password length'
      });
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        error: 'Invalid email format'
      });
    }

    // Create the user in MySQL
    const user = await createUser(
      normalizedName,
      normalizedUsername,
      normalizedEmail,
      password
    );

    return res.status(201).json({
      message: 'User registered successfully',
      user
    });

  } catch (error) {
    // Handle duplicate account information
    if (error.code === 'ER_DUP_ENTRY') {
      if (error.sqlMessage?.includes('uq_user_username')) {
        return res.status(409).json({
          error: 'Username is already taken'
        });
      }

      if (
        error.sqlMessage?.includes("'email'") ||
        error.sqlMessage?.includes(".email'")
      ) {
        return res.status(409).json({
          error: 'Email is already registered'
        });
      }

      return res.status(409).json({
        error: 'Username or email is already registered'
      });
    }

    console.error('Registration error:', error);

    return res.status(500).json({
      error: 'Failed to register user'
    });
  }
};

// Update the authenticated user's account
const updateAccount = async (req, res) => {
  try {
    const userId = req.session?.userId;
    const { name, username } = req.body || {};

    // Verify authentication
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    // Validate required fields
    if (
      typeof name !== 'string' ||
      typeof username !== 'string' ||
      !name.trim() ||
      !username.trim()
    ) {
      return res.status(400).json({
        error: 'Name and username are required'
      });
    }

    // Normalize account information
    const normalizedName = name.trim();
    const normalizedUsername = username.trim().toLowerCase();

    // Validate name length
    if (normalizedName.length > 100) {
      return res.status(400).json({
        error: 'Name cannot exceed 100 characters'
      });
    }

    // Validate username format
    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      return res.status(400).json({
        error: 'Username must contain 3-30 letters, numbers, or underscores'
      });
    }

    // Update the authenticated user's account
    const user = await updateUser(
      userId,
      normalizedName,
      normalizedUsername
    );

    if (!user) {
      return res.status(404).json({
        error: 'User account not found'
      });
    }

    return res.status(200).json({
      message: 'Account updated successfully',
      user
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'Username is already taken'
      });
    }

    console.error('Account update error:', error);

    return res.status(500).json({
      error: 'Failed to update account'
    });
  }
};

module.exports = {
  registerUser,
  updateAccount
};
