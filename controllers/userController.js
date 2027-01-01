
const {
  createUser,
  updateUser,
  changePassword
} = require('../services/userService');

// Register a new user
const registerUser = async (req, res) => {
  try {
    const { name, username, email, password } = req.body || {};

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

    const normalizedName = name.trim();
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      return res.status(400).json({
        error: 'Username must contain 3-30 letters, numbers, or underscores'
      });
    }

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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        error: 'Invalid email format'
      });
    }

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

// Update authenticated account
const updateAccount = async (req, res) => {
  try {
    const userId = req.session?.userId;
    const { name, username } = req.body || {};

    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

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

    const normalizedName = name.trim();
    const normalizedUsername = username.trim().toLowerCase();

    if (normalizedName.length > 100) {
      return res.status(400).json({
        error: 'Name cannot exceed 100 characters'
      });
    }

    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      return res.status(400).json({
        error: 'Username must contain 3-30 letters, numbers, or underscores'
      });
    }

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

// Change authenticated user's password
const updatePassword = async (req, res) => {
  try {
    const userId = req.session?.userId;

    const {
      currentPassword,
      newPassword,
      confirmPassword
    } = req.body || {};

    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string' ||
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return res.status(400).json({
        error: 'All password fields are required'
      });
    }

    if (
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword, 'utf8') > 72
    ) {
      return res.status(400).json({
        error: 'New password must be at least 8 characters and no more than 72 bytes'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        error: 'New passwords do not match'
      });
    }

    const result = await changePassword(
      userId,
      currentPassword,
      newPassword
    );

    if (!result.success) {
      switch (result.reason) {
        case 'USER_NOT_FOUND':
          return res.status(404).json({
            error: 'User account not found'
          });

        case 'INVALID_PASSWORD':
          return res.status(403).json({
            error: 'Current password is incorrect'
          });

        case 'SAME_PASSWORD':
          return res.status(400).json({
            error: 'New password must be different from your current password'
          });

        case 'PASSWORD_CHANGED':
          return res.status(409).json({
            error: 'Password was recently changed. Please log in again.'
          });

        default:
          return res.status(500).json({
            error: 'Unable to change password'
          });
      }
    }

    // Destroy the current request's session
    req.session.destroy((error) => {
      if (error) {
        console.error('Session destruction failed after password change');
      }

      res.clearCookie('shredtracker.sid', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
      });

      return res.status(200).json({
        message: 'Password changed successfully. Please log in again.',
        requiresLogin: true
      });
    });

  } catch (error) {
    console.error('Password change operation failed');

    return res.status(500).json({
      error: 'Failed to change password'
    });
  }
};

module.exports = {
  registerUser,
  updateAccount,
  updatePassword
};
