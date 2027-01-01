const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');

const { loginUser } = require('../controllers/sessionController');
const { getAuthenticatedUser } = require('../services/sessionService');

// Login endpoint
router.post('/', loginUser);

// Retrieve the currently authenticated user
router.get('/', requireAuth, async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req.session.userId);

    if (!user) {
      return res.status(401).json({
        error: 'Not authenticated'
      });
    }

    return res.status(200).json({
      message: 'Session is active',
      ...user
    });

  } catch (error) {
    console.error('Session retrieval error:', error);

    return res.status(500).json({
      error: 'Failed to retrieve session'
    });
  }
});

// Log out the current user
router.delete('/', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error('Logout error:', error);
      return res.status(500).json({
        error: 'Failed to log out'
      });
    }

    res.clearCookie('shredtracker.sid');

    return res.status(200).json({
      message: 'Logout successful'
    });
  });
});

// Test a protected endpoint
router.get('/protected', requireAuth, (req, res) => {
  return res.status(200).json({
    message: 'Access granted',
    user_id: req.session.userId
  });
});

module.exports = router;