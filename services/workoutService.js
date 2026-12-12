const db = require('../db');

class WorkoutService {
  constructor(database) {
    this.db = database;
  }

  // Execute database operations within a transaction
  async runTransaction(operation) {
    const connection = await this.db.getConnection();

    try {
      await connection.beginTransaction();

      const result = await operation(connection);

      await connection.commit();

      return result;

    } catch (error) {
      await connection.rollback();
      throw error;

    } finally {
      connection.release();
    }
  }

  // Save exercise sets belonging to a workout
  async saveSets(connection, workoutId, sets) {
    for (const set of sets) {
      await connection.query(
        `INSERT INTO WorkoutSet
         (workout_id, exercise_id, set_number, weight_lb, repetitions)
         VALUES (?, ?, ?, ?, ?)`,
        [
          workoutId,
          set.exercise_id,
          set.set_number,
          set.weight_lb,
          set.repetitions
        ]
      );
    }
  }

  // Verify ownership and lock a workout during modification
  async lockWorkout(connection, workoutId, userId) {
    const [rows] = await connection.query(
      `SELECT workout_id
       FROM Workout
       WHERE workout_id = ? AND user_id = ?
       FOR UPDATE`,
      [workoutId, userId]
    );

    return rows.length > 0;
  }

  // Create a workout and its exercise sets
  async createWorkout(userId, workoutDate, notes, sets) {
    return this.runTransaction(async (connection) => {
      const [result] = await connection.query(
        `INSERT INTO Workout (user_id, workout_date, notes)
         VALUES (?, ?, ?)`,
        [userId, workoutDate, notes]
      );

      const workoutId = result.insertId;

      await this.saveSets(connection, workoutId, sets);

      return {
        workout_id: workoutId,
        user_id: userId,
        workout_date: workoutDate,
        notes,
        sets
      };
    });
  }

  // Get all workouts belonging to the logged-in user
  async getWorkoutsByUser(userId) {
    const [rows] = await this.db.query(
      `SELECT workout_id, user_id, workout_date, notes
       FROM Workout
       WHERE user_id = ?
       ORDER BY workout_date DESC, workout_id DESC`,
      [userId]
    );

    return rows;
  }

  // Get one workout and its exercise sets
  async getWorkoutById(workoutId, userId) {
    const [workouts] = await this.db.query(
      `SELECT workout_id, user_id, workout_date, notes
       FROM Workout
       WHERE workout_id = ? AND user_id = ?`,
      [workoutId, userId]
    );

    if (workouts.length === 0) {
      return null;
    }

    const [sets] = await this.db.query(
      `SELECT
         ws.set_id,
         ws.exercise_id,
         e.name AS exercise_name,
         ws.set_number,
         ws.weight_lb,
         ws.repetitions
       FROM WorkoutSet ws
       JOIN Exercise e ON ws.exercise_id = e.exercise_id
       WHERE ws.workout_id = ?
       ORDER BY ws.exercise_id, ws.set_number, ws.set_id`,
      [workoutId]
    );

    return {
      ...workouts[0],
      sets
    };
  }

  // Delete a workout and all its exercise sets
  async deleteWorkout(workoutId, userId) {
    return this.runTransaction(async (connection) => {
      const ownsWorkout = await this.lockWorkout(
        connection,
        workoutId,
        userId
      );

      if (!ownsWorkout) {
        return false;
      }

      await connection.query(
        'DELETE FROM WorkoutSet WHERE workout_id = ?',
        [workoutId]
      );

      await connection.query(
        `DELETE FROM Workout
         WHERE workout_id = ? AND user_id = ?`,
        [workoutId, userId]
      );

      return true;
    });
  }

  // Update a workout and replace its exercise sets
  async updateWorkout(workoutId, userId, workoutDate, notes, sets) {
    return this.runTransaction(async (connection) => {
      const ownsWorkout = await this.lockWorkout(
        connection,
        workoutId,
        userId
      );

      if (!ownsWorkout) {
        return null;
      }

      await connection.query(
        `UPDATE Workout
         SET workout_date = ?, notes = ?
         WHERE workout_id = ? AND user_id = ?`,
        [workoutDate, notes, workoutId, userId]
      );

      await connection.query(
        'DELETE FROM WorkoutSet WHERE workout_id = ?',
        [workoutId]
      );

      await this.saveSets(connection, workoutId, sets);

      return {
        workout_id: Number(workoutId),
        user_id: userId,
        workout_date: workoutDate,
        notes,
        sets
      };
    });
  }

  // Calculate workout volume using weight multiplied by repetitions
  async calculateWorkoutVolume(workoutId, userId) {
    const [rows] = await this.db.query(
      `SELECT
         e.exercise_id,
         e.name AS exercise_name,
         COALESCE(SUM(ws.weight_lb * ws.repetitions), 0) AS volume_lb
       FROM Workout w
       JOIN WorkoutSet ws ON w.workout_id = ws.workout_id
       JOIN Exercise e ON ws.exercise_id = e.exercise_id
       WHERE w.workout_id = ? AND w.user_id = ?
       GROUP BY e.exercise_id, e.name
       ORDER BY e.name ASC`,
      [workoutId, userId]
    );

    const exercises = rows.map((row) => ({
      exercise_id: row.exercise_id,
      exercise_name: row.exercise_name,
      volume_lb: Number(row.volume_lb)
    }));

    const totalVolume = exercises.reduce(
      (total, exercise) => total + exercise.volume_lb,
      0
    );

    return {
      total_volume_lb: Number(totalVolume.toFixed(2)),
      exercises
    };
  }

  // Calculate absolute and percentage volume changes
  calculateVolumeChange(currentVolume, previousVolume) {
    if (previousVolume === null) {
      return {
        volume_change_lb: null,
        percentage_change: null
      };
    }

    const volumeChange = Number(
      (currentVolume - previousVolume).toFixed(2)
    );

    const percentageChange =
      previousVolume > 0
        ? Number(
            ((volumeChange / previousVolume) * 100).toFixed(2)
          )
        : null;

    return {
      volume_change_lb: volumeChange,
      percentage_change: percentageChange
    };
  }

  // Find the most recent earlier workout containing a matching exercise
  async getPreviousMatchingWorkout(workoutId, userId) {
    const [rows] = await this.db.query(
      `SELECT DISTINCT w.workout_id, w.workout_date
       FROM Workout w
       JOIN WorkoutSet ws ON w.workout_id = ws.workout_id
       JOIN Workout current_workout
         ON current_workout.workout_id = ?
         AND current_workout.user_id = ?
       WHERE w.user_id = ?
         AND (
           w.workout_date < current_workout.workout_date
           OR (
             w.workout_date = current_workout.workout_date
             AND w.workout_id < current_workout.workout_id
           )
         )
         AND ws.exercise_id IN (
           SELECT exercise_id
           FROM WorkoutSet
           WHERE workout_id = current_workout.workout_id
         )
       ORDER BY w.workout_date DESC, w.workout_id DESC
       LIMIT 1`,
      [workoutId, userId, userId]
    );

    return rows.length > 0 ? rows[0] : null;
  }

  // Find the previous session for one specific exercise
  async getPreviousExerciseVolume(workoutId, userId, exerciseId) {
    const [rows] = await this.db.query(
      `SELECT
         w.workout_id,
         w.workout_date,
         SUM(ws.weight_lb * ws.repetitions) AS volume_lb
       FROM Workout w
       JOIN WorkoutSet ws ON w.workout_id = ws.workout_id
       JOIN Workout current_workout
         ON current_workout.workout_id = ?
         AND current_workout.user_id = ?
       WHERE w.user_id = ?
         AND ws.exercise_id = ?
         AND (
           w.workout_date < current_workout.workout_date
           OR (
             w.workout_date = current_workout.workout_date
             AND w.workout_id < current_workout.workout_id
           )
         )
       GROUP BY w.workout_id, w.workout_date
       ORDER BY w.workout_date DESC, w.workout_id DESC
       LIMIT 1`,
      [workoutId, userId, userId, exerciseId]
    );

    if (rows.length === 0) {
      return null;
    }

    return {
      workout_id: rows[0].workout_id,
      volume_lb: Number(rows[0].volume_lb)
    };
  }

  // Compare workout volume and individual exercise performance
  async compareWorkoutVolume(workoutId, userId) {
    const currentWorkout = await this.getWorkoutById(
      workoutId,
      userId
    );

    if (!currentWorkout) {
      return null;
    }

    const currentVolumeData = await this.calculateWorkoutVolume(
      workoutId,
      userId
    );

    const currentVolume = currentVolumeData.total_volume_lb;

    const previousWorkout = await this.getPreviousMatchingWorkout(
      workoutId,
      userId
    );

    let previousWorkoutId = null;
    let previousVolume = null;

    if (previousWorkout) {
      previousWorkoutId = previousWorkout.workout_id;

      const previousVolumeData = await this.calculateWorkoutVolume(
        previousWorkoutId,
        userId
      );

      previousVolume = previousVolumeData.total_volume_lb;
    }

    // Compare each exercise against its own previous session
    const exerciseComparisons = await Promise.all(
      currentVolumeData.exercises.map(async (exercise) => {
        const previousExercise = await this.getPreviousExerciseVolume(
          workoutId,
          userId,
          exercise.exercise_id
        );

        const previousExerciseVolume = previousExercise
          ? previousExercise.volume_lb
          : null;

        const changes = this.calculateVolumeChange(
          exercise.volume_lb,
          previousExerciseVolume
        );

        return {
          exercise_id: exercise.exercise_id,
          exercise_name: exercise.exercise_name,
          previous_workout_id: previousExercise
            ? previousExercise.workout_id
            : null,
          current_volume_lb: exercise.volume_lb,
          previous_volume_lb: previousExerciseVolume,
          ...changes
        };
      })
    );

    const overallChanges = this.calculateVolumeChange(
      currentVolume,
      previousVolume
    );

    return {
      workout_id: Number(workoutId),
      previous_workout_id: previousWorkoutId,
      current_volume_lb: currentVolume,
      previous_volume_lb: previousVolume,
      ...overallChanges,
      exercise_comparisons: exerciseComparisons
    };
  }

  // Get the highest recorded weight for each exercise
  async getPersonalRecords(userId) {
    const [records] = await this.db.query(
      `SELECT
         e.exercise_id,
         e.name AS exercise_name,
         MAX(ws.weight_lb) AS highest_weight_lb
       FROM WorkoutSet ws
       JOIN Workout w ON ws.workout_id = w.workout_id
       JOIN Exercise e ON ws.exercise_id = e.exercise_id
       WHERE w.user_id = ?
       GROUP BY e.exercise_id, e.name
       ORDER BY e.name ASC`,
      [userId]
    );

    return records.map((record) => ({
      exercise_id: record.exercise_id,
      exercise_name: record.exercise_name,
      highest_weight_lb: Number(record.highest_weight_lb)
    }));
  }

  // Detect personal records achieved during a workout
  async detectWorkoutPRs(workoutId, userId) {
    const workout = await this.getWorkoutById(
      workoutId,
      userId
    );

    if (!workout) {
      return null;
    }

    const [currentRecords] = await this.db.query(
      `SELECT
         ws.exercise_id,
         e.name AS exercise_name,
         MAX(ws.weight_lb) AS weight_lb
       FROM WorkoutSet ws
       JOIN Exercise e ON ws.exercise_id = e.exercise_id
       WHERE ws.workout_id = ?
       GROUP BY ws.exercise_id, e.name`,
      [workoutId]
    );

    const results = [];

    for (const record of currentRecords) {
      const [previousRows] = await this.db.query(
        `SELECT MAX(ws.weight_lb) AS previous_record_lb
         FROM WorkoutSet ws
         JOIN Workout w ON ws.workout_id = w.workout_id
         JOIN Workout current_workout
           ON current_workout.workout_id = ?
           AND current_workout.user_id = ?
         WHERE w.user_id = ?
           AND ws.exercise_id = ?
           AND (
             w.workout_date < current_workout.workout_date
             OR (
               w.workout_date = current_workout.workout_date
               AND w.workout_id < current_workout.workout_id
             )
           )`,
        [
          workoutId,
          userId,
          userId,
          record.exercise_id
        ]
      );

      const previousRecord =
        previousRows[0].previous_record_lb === null
          ? null
          : Number(previousRows[0].previous_record_lb);

      const currentWeight = Number(record.weight_lb);

      results.push({
        exercise_id: record.exercise_id,
        exercise_name: record.exercise_name,
        weight_lb: currentWeight,
        previous_record_lb: previousRecord,

        // First recorded weight establishes a baseline
        is_new_pr:
          previousRecord !== null &&
          currentWeight > previousRecord
      });
    }

    return {
      workout_id: Number(workoutId),
      records: results
    };
  }
}

// Create a service instance using the MySQL connection pool
const workoutService = new WorkoutService(db);

// Preserve compatibility with existing controllers
module.exports = {
  createWorkout: workoutService.createWorkout.bind(workoutService),

  getWorkoutsByUser:
    workoutService.getWorkoutsByUser.bind(workoutService),

  getWorkoutById:
    workoutService.getWorkoutById.bind(workoutService),

  deleteWorkout:
    workoutService.deleteWorkout.bind(workoutService),

  updateWorkout:
    workoutService.updateWorkout.bind(workoutService),

  calculateWorkoutVolume:
    workoutService.calculateWorkoutVolume.bind(workoutService),

  compareWorkoutVolume:
    workoutService.compareWorkoutVolume.bind(workoutService),

  getPersonalRecords:
    workoutService.getPersonalRecords.bind(workoutService),

  detectWorkoutPRs:
    workoutService.detectWorkoutPRs.bind(workoutService)
};