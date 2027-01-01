const express = require('express');
const router = express.Router();

const requireAuth = require('../middleware/requireAuth');

const {
  registerUser,
  updateAccount
} = require('../controllers/userController');

// Register a new user
router.post('/', registerUser);

// Update the authenticated user's account
router.patch('/me', requireAuth, updateAccount);

module.exports = router;
