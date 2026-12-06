const db = require('../db');

const {
  getWeightEntries,
  getWeightProgress
} = require('./weightService');

// Round calculated values to two decimal places
const roundValue = (value) => Number(value.toFixed(2));

// Calculate the latest bench press performance
const getBenchPressSummary = async (userId) => {
  const [rows] = await db.query(
    `SELECT
       w.workout_id,
       w.workout_date,
       SUM(ws.weight_lb * ws.repetitions) AS volume_lb
     FROM Workout w
     JOIN WorkoutSet ws ON w.workout_id = ws.workout_id
     JOIN Exercise e ON ws.exercise_id = e.exercise_id
     WHERE w.user_id = ?
       AND e.name = 'Bench Press'
     GROUP BY w.workout_id, w.workout_date
     ORDER BY w.workout_date DESC, w.workout_id DESC
     LIMIT 2`,
    [userId]
  );

  // No bench press workouts recorded
  if (rows.length === 0) {
    return null;
  }

  const latest = rows[0];
  const previous = rows[1] || null;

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

  return {
    workout_id: latest.workout_id,
    workout_date: latest.workout_date,
    current_volume_lb: currentVolume,
    previous_workout_id: previous?.workout_id || null,
    previous_workout_date: previous?.workout_date || null,
    previous_volume_lb: previousVolume,
    volume_change_lb: volumeChange,
    percentage_change: percentageChange
  };
};

// Calculate weight change from earliest to latest reading
const getWeightSummary = (entries) => {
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
const getDashboardSummary = async (userId) => {
  const [benchPress, weightEntries, goalProgress] =
    await Promise.all([
      getBenchPressSummary(userId),
      getWeightEntries(userId),
      getWeightProgress(userId)
    ]);

  // Arrange readings from oldest to newest for the chart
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
    bench_press: benchPress,
    weight_summary: getWeightSummary(orderedEntries),
    weight_readings: orderedEntries,
    goal_progress: goalProgress
  };
};

module.exports = {
  getDashboardSummary
};
