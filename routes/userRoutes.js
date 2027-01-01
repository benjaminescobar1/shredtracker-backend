const express = require('express');
const router = express.Router();

const requireAuth = require('../middleware/requireAuth');

const {
  registerUser,
  updateAccount,
  updatePassword
} = require('../controllers/userController');

// Register a new user
router.post('/', registerUser);

// Update account information
router.patch('/me', requireAuth, updateAccount);

// Change account password
router.patch('/me/password', requireAuth, updatePassword);

module.exports = router;
