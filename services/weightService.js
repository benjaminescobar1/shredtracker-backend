
const db = require('../db');

// Get all weight readings for a user
const getWeightEntries = async (userId) => {
    const [rows] = await db.query(
        `SELECT * FROM WeightEntry
         WHERE user_id = ?
         ORDER BY entry_date DESC`,
        [userId]
    );

    return rows;
};

// Get a specific weight reading
const getWeightEntryById = async (userId, entryId) => {
    const [rows] = await db.query(
        `SELECT * FROM WeightEntry
         WHERE user_id = ? AND weight_entry_id = ?`,
        [userId, entryId]
    );

    return rows[0] || null;
};

// Create a weight reading
const createWeightEntry = async (userId, entryDate, weightLb) => {
    const [result] = await db.query(
        `INSERT INTO WeightEntry
         (user_id, entry_date, weight_lb)
         VALUES (?, ?, ?)`,
        [userId, entryDate, weightLb]
    );

    return getWeightEntryById(userId, result.insertId);
};

// Update a weight reading
const updateWeightEntry = async (
    userId, entryId, entryDate, weightLb
) => {
    await db.query(
        `UPDATE WeightEntry
         SET entry_date = ?, weight_lb = ?
         WHERE user_id = ? AND weight_entry_id = ?`,
        [entryDate, weightLb, userId, entryId]
    );

    return getWeightEntryById(userId, entryId);
};

// Delete a weight reading
const deleteWeightEntry = async (userId, entryId) => {
    const [result] = await db.query(
        `DELETE FROM WeightEntry
         WHERE user_id = ? AND weight_entry_id = ?`,
        [userId, entryId]
    );

    return result.affectedRows > 0;
};

// Get the user's weight-loss goal
const getWeightGoal = async (userId) => {
    const [rows] = await db.query(
        `SELECT * FROM WeightGoal
         WHERE user_id = ?`,
        [userId]
    );

    return rows[0] || null;
};

// Create or update the user's weight-loss goal
const saveWeightGoal = async (
    userId, startDate, startWeightLb, targetWeightLb
) => {
    await db.query(
        `INSERT INTO WeightGoal
         (user_id, start_date, start_weight_lb, target_weight_lb)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         start_date = ?,
         start_weight_lb = ?,
         target_weight_lb = ?`,
        [
            userId,
            startDate,
            startWeightLb,
            targetWeightLb,
            startDate,
            startWeightLb,
            targetWeightLb
        ]
    );

    return getWeightGoal(userId);
};

// Round calculated values to two decimal places
const roundValue = (value) => {
    return Number(value.toFixed(2));
};

// Calculate weight-loss progress
const getWeightProgress = async (userId) => {
    const goal = await getWeightGoal(userId);

    // No weight-loss goal exists
    if (!goal) {
        return null;
    }

    const startWeight = Number(goal.start_weight_lb);
    const targetWeight = Number(goal.target_weight_lb);

    // Get the latest reading on or after the goal start date
    const [rows] = await db.query(
        `SELECT weight_lb, entry_date
         FROM WeightEntry
         WHERE user_id = ?
         AND entry_date >= ?
         ORDER BY entry_date DESC
         LIMIT 1`,
        [userId, goal.start_date]
    );

    // Use starting weight if no readings exist
    const currentWeight = rows.length > 0
        ? Number(rows[0].weight_lb)
        : startWeight;

    const totalGoal = startWeight - targetWeight;

    const weightLost = startWeight - currentWeight;

    const weightRemaining = Math.max(
        0,
        currentWeight - targetWeight
    );

    const progressPercentage = totalGoal > 0
        ? Math.min(
            100,
            Math.max(0, (weightLost / totalGoal) * 100)
        )
        : 0;

    return {
        start_date: goal.start_date,
        start_weight_lb: startWeight,
        target_weight_lb: targetWeight,
        current_weight_lb: currentWeight,
        latest_entry_date: rows[0]?.entry_date || null,
        total_goal_lb: roundValue(totalGoal),
        weight_lost_lb: roundValue(weightLost),
        weight_remaining_lb: roundValue(weightRemaining),
        progress_percentage: roundValue(progressPercentage),
        goal_achieved: totalGoal > 0 &&
            currentWeight <= targetWeight
    };
};

module.exports = {
    getWeightEntries,
    getWeightEntryById,
    createWeightEntry,
    updateWeightEntry,
    deleteWeightEntry,
    getWeightGoal,
    saveWeightGoal,
    getWeightProgress
};
