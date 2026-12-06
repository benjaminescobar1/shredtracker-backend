const express = require('express');
const router = express.Router();

const {
  viewDashboard
} = require('../controllers/dashboardController');

const requireAuth = require('../middleware/requireAuth');

// Protect dashboard data
router.use(requireAuth);

// Retrieve dashboard summary
router.get('/', viewDashboard);

module.exports = router;
