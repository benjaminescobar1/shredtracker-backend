
const {
  getDashboardSummary
} = require('../services/dashboardService');

// Retrieve the signed-in user's dashboard summary
const viewDashboard = async (req, res) => {
  try {
    const userId = req.session.userId;

    // Default to All Exercises
    const exerciseId = req.query.exercise_id === undefined
      ? 0
      : Number(req.query.exercise_id);

    // Validate the selected exercise ID
    if (
      !Number.isSafeInteger(exerciseId) ||
      exerciseId < 0
    ) {
      return res.status(400).json({
        error: 'Invalid exercise ID'
      });
    }

    const dashboard = await getDashboardSummary(
      userId,
      exerciseId
    );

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
