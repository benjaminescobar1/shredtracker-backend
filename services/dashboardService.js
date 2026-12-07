const db = require('../db');

const {
  getWeightEntries,
  getWeightProgress
} = require('./weightService');

// Round calculated values to two decimal places
const roundValue = (value) => Number(value.toFixed(2));

// Retrieve overall or individual exercise performance
const getExerciseSummary = async (userId, exerciseId) => {
  const allExercises = exerciseId === 0;

  const exerciseFilter = allExercises
    ? ''
    : 'AND ws.exercise_id = ?';

  const params = allExercises
    ? [userId]
    : [userId, exerciseId];

  const [rows] = await db.query(
    `SELECT
       w.workout_id,
       w.workout_date,
       SUM(ws.weight_lb * ws.repetitions) AS volume_lb
     FROM Workout w
     JOIN WorkoutSet ws ON w.workout_id = ws.workout_id
     WHERE w.user_id = ?
       ${exerciseFilter}
     GROUP BY w.workout_id, w.workout_date
     ORDER BY w.workout_date ASC, w.workout_id ASC`,
    params
  );

  if (rows.length === 0) {
    return null;
  }

  const latest = rows[rows.length - 1];

  const previous = rows.length > 1
    ? rows[rows.length - 2]
    : null;

  const currentVolume = Number(latest.volume_lb);

  const previousVolume = previous
    ? Number(previous.volume_lb)
    : null;

  const volumeChange = previous
    ? roundValue(currentVolume - previousVolume)
    : null;

  const percentageChange = previousVolume > 0
    ? roundValue((volumeChange / previousVolume) * 100)
    : null;

  // Find the highest recorded load and exercise name
  const [highestRows] = await db.query(
    `SELECT
       ws.weight_lb,
       e.name AS exercise_name
     FROM WorkoutSet ws
     JOIN Workout w ON ws.workout_id = w.workout_id
     JOIN Exercise e ON ws.exercise_id = e.exercise_id
     WHERE w.user_id = ?
       ${exerciseFilter}
     ORDER BY ws.weight_lb DESC, ws.set_id ASC
     LIMIT 1`,
    params
  );

  const highestRecord = highestRows[0];

  // Prepare chronological volume history
  const volumeHistory = rows.map((row) => ({
    workout_id: row.workout_id,
    workout_date: row.workout_date,
    volume_lb: Number(row.volume_lb)
  }));

  return {
    exercise_id: exerciseId,
    workout_id: latest.workout_id,
    workout_date: latest.workout_date,
    current_volume_lb: currentVolume,
    previous_workout_id: previous?.workout_id || null,
    previous_workout_date: previous?.workout_date || null,
    previous_volume_lb: previousVolume,
    volume_change_lb: volumeChange,
    percentage_change: percentageChange,
    highest_load_lb: highestRecord
      ? Number(highestRecord.weight_lb)
      : null,
    highest_load_exercise: highestRecord?.exercise_name || null,
    volume_history: volumeHistory
  };
};

// Calculate weight change using the saved goal when available
const getWeightSummary = (entries, goalProgress) => {
  if (goalProgress) {
    return {
      earliest_date: goalProgress.start_date,
      latest_date: goalProgress.latest_entry_date
        || goalProgress.start_date,
      starting_weight_lb: goalProgress.start_weight_lb,
      current_weight_lb: goalProgress.current_weight_lb,
      weight_change_lb: roundValue(
        goalProgress.current_weight_lb -
        goalProgress.start_weight_lb
      ),
      weight_lost_lb: goalProgress.weight_lost_lb
    };
  }

  // Without a goal, use the earliest and latest readings
  if (entries.length === 0) {
    return null;
  }

  const earliest = entries[0];
  const latest = entries[entries.length - 1];

  const startingWeight = Number(earliest.weight_lb);
  const currentWeight = Number(latest.weight_lb);

  return {
    earliest_date: earliest.entry_date,
    latest_date: latest.entry_date,
    starting_weight_lb: startingWeight,
    current_weight_lb: currentWeight,
    weight_change_lb: roundValue(
      currentWeight - startingWeight
    ),
    weight_lost_lb: roundValue(
      startingWeight - currentWeight
    )
  };
};

// Retrieve the complete dashboard summary
const getDashboardSummary = async (userId, exerciseId = 0) => {
  const [exerciseSummary, weightEntries, goalProgress] =
    await Promise.all([
      getExerciseSummary(userId, exerciseId),
      getWeightEntries(userId),
      getWeightProgress(userId)
    ]);

  const orderedEntries = [...weightEntries]
    .sort(
      (a, b) =>
        new Date(a.entry_date) - new Date(b.entry_date)
    )
    .map((entry) => ({
      weight_entry_id: entry.weight_entry_id,
      entry_date: entry.entry_date,
      weight_lb: Number(entry.weight_lb)
    }));

  return {
    selected_exercise_id: exerciseId,
    exercise_summary: exerciseSummary,
    weight_summary: getWeightSummary(
      orderedEntries,
      goalProgress
    ),
    weight_readings: orderedEntries,
    goal_progress: goalProgress
  };
};

module.exports = {
  getDashboardSummary
};