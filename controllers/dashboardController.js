const {
  getDashboardSummary
} = require('../services/dashboardService');

// Retrieve the signed-in user's dashboard summary
const viewDashboard = async (req, res) => {
  try {
    const userId = req.session.userId;

    const dashboard = await getDashboardSummary(userId);

    return res.status(200).json({ dashboard });

  } catch (error) {
    console.error('Error retrieving dashboard:', error);

    return res.status(500).json({
      error: 'Unable to retrieve dashboard summary'
    });
  }
};

module.exports = {
  viewDashboard
};
