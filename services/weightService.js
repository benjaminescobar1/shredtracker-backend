const db = require('../db');

// Create an error for restricted starting weight operations
const startingWeightError = () => {
    const error = new Error(
        'Starting weight can only be modified through the Weight-Loss Goal.'
    );

    error.code = 'STARTING_WEIGHT_PROTECTED';

    return error;
};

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

// Update a weight reading while protecting the starting weight
const updateWeightEntry = async (
    userId, entryId, entryDate, weightLb
) => {
    const [result] = await db.query(
        `UPDATE WeightEntry AS we
         LEFT JOIN WeightGoal AS wg
         ON we.user_id = wg.user_id
         SET we.entry_date = ?, we.weight_lb = ?
         WHERE we.user_id = ?
         AND we.weight_entry_id = ?
         AND (
             wg.goal_id IS NULL
             OR (
                 we.entry_date <> wg.start_date
                 AND ? <> wg.start_date
             )
         )`,
        [entryDate, weightLb, userId, entryId, entryDate]
    );

    const entry = await getWeightEntryById(userId, entryId);

    if (!entry) {
        return null;
    }

    if (result.affectedRows === 0) {
        throw startingWeightError();
    }

    return entry;
};

// Delete a weight reading while protecting the starting weight
const deleteWeightEntry = async (userId, entryId) => {
    const [result] = await db.query(
        `DELETE we FROM WeightEntry AS we
         LEFT JOIN WeightGoal AS wg
         ON we.user_id = wg.user_id
         WHERE we.user_id = ?
         AND we.weight_entry_id = ?
         AND (
             wg.goal_id IS NULL
             OR we.entry_date <> wg.start_date
         )`,
        [userId, entryId]
    );

    if (result.affectedRows === 0) {
        const entry = await getWeightEntryById(userId, entryId);

        if (entry) {
            throw startingWeightError();
        }

        return false;
    }

    return true;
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

// Save the weight-loss goal and synchronize
// the starting weight with the weight history
const saveWeightGoal = async (
    userId, startDate, startWeightLb, targetWeightLb
) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Create or update the weight-loss goal
        await connection.query(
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

        // Create or update the starting weight reading
        await connection.query(
            `INSERT INTO WeightEntry
             (user_id, entry_date, weight_lb)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
             weight_lb = ?`,
            [
                userId,
                startDate,
                startWeightLb,
                startWeightLb
            ]
        );

        await connection.commit();

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }

    return getWeightGoal(userId);
};

// Round calculated values to two decimal places
const roundValue = (value) => {
    return Number(value.toFixed(2));
};

// Calculate weight-loss progress
const getWeightProgress = async (userId) => {
    const goal = await getWeightGoal(userId);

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

    // Keep goal completion between 0% and 100%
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