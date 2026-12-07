const {
    getWeightEntries,
    getWeightEntryById,
    createWeightEntry,
    updateWeightEntry,
    deleteWeightEntry,
    getWeightGoal,
    saveWeightGoal,
    getWeightProgress
} = require('../services/weightService');

// Validate calendar dates
const isValidDate = (value) => {
    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        Number(value.slice(0, 4)) < 1000) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
};

// Validate weight values
const isValidWeight = (value) => {
    return typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0.01 &&
        value <= 9999.99 &&
        Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
};

// Validate weight reading data
const validateWeightEntry = (body) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return 'Invalid weight entry data';
    }

    if (!isValidDate(body.entry_date)) {
        return 'Entry date must be a valid YYYY-MM-DD date';
    }

    if (!isValidWeight(body.weight_lb)) {
        return 'Weight must be between 0.01 and 9999.99 with at most two decimal places';
    }

    return null;
};

// Validate weight goal data
const validateWeightGoal = (body) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return 'Invalid weight goal data';
    }

    if (!isValidDate(body.start_date)) {
        return 'Start date must be a valid YYYY-MM-DD date';
    }

    if (!isValidWeight(body.start_weight_lb)) {
        return 'Invalid starting weight';
    }

    if (!isValidWeight(body.target_weight_lb)) {
        return 'Invalid target weight';
    }

    if (body.target_weight_lb >= body.start_weight_lb) {
        return 'Target weight must be lower than starting weight';
    }

    return null;
};

// Validate weight entry IDs
const isValidId = (id) => {
    return Number.isSafeInteger(id) && id > 0;
};

// Get all weight readings
const listWeightEntries = async (req, res) => {
    try {
        const entries = await getWeightEntries(
            req.session.userId
        );

        return res.status(200).json({ entries });

    } catch (error) {
        console.error('List weight entries error:', error);

        return res.status(500).json({
            error: 'Failed to retrieve weight entries'
        });
    }
};

// Get a specific weight reading
const viewWeightEntry = async (req, res) => {
    try {
        const entryId = Number(req.params.id);

        if (!isValidId(entryId)) {
            return res.status(400).json({
                error: 'Invalid weight entry ID'
            });
        }

        const entry = await getWeightEntryById(
            req.session.userId,
            entryId
        );

        if (!entry) {
            return res.status(404).json({
                error: 'Weight entry not found'
            });
        }

        return res.status(200).json({ entry });

    } catch (error) {
        console.error('View weight entry error:', error);

        return res.status(500).json({
            error: 'Failed to retrieve weight entry'
        });
    }
};

// Create a weight reading
const addWeightEntry = async (req, res) => {
    try {
        const validationError = validateWeightEntry(req.body);

        if (validationError) {
            return res.status(400).json({
                error: validationError
            });
        }

        const { entry_date, weight_lb } = req.body;

        const entry = await createWeightEntry(
            req.session.userId,
            entry_date,
            weight_lb
        );

        return res.status(201).json({
            message: 'Weight entry created successfully',
            entry
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                error: 'A weight entry already exists for this date'
            });
        }

        console.error('Create weight entry error:', error);

        return res.status(500).json({
            error: 'Failed to create weight entry'
        });
    }
};

// Update a weight reading
const editWeightEntry = async (req, res) => {
    try {
        const entryId = Number(req.params.id);

        if (!isValidId(entryId)) {
            return res.status(400).json({
                error: 'Invalid weight entry ID'
            });
        }

        const validationError = validateWeightEntry(req.body);

        if (validationError) {
            return res.status(400).json({
                error: validationError
            });
        }

        const { entry_date, weight_lb } = req.body;

        const entry = await updateWeightEntry(
            req.session.userId,
            entryId,
            entry_date,
            weight_lb
        );

        if (!entry) {
            return res.status(404).json({
                error: 'Weight entry not found'
            });
        }

        return res.status(200).json({
            message: 'Weight entry updated successfully',
            entry
        });

    } catch (error) {
        // Prevent direct modification of the starting weight
        if (error.code === 'STARTING_WEIGHT_PROTECTED') {
            return res.status(409).json({
                error: error.message
            });
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                error: 'A weight entry already exists for this date'
            });
        }

        console.error('Update weight entry error:', error);

        return res.status(500).json({
            error: 'Failed to update weight entry'
        });
    }
};

// Delete a weight reading
const removeWeightEntry = async (req, res) => {
    try {
        const entryId = Number(req.params.id);

        if (!isValidId(entryId)) {
            return res.status(400).json({
                error: 'Invalid weight entry ID'
            });
        }

        const deleted = await deleteWeightEntry(
            req.session.userId,
            entryId
        );

        if (!deleted) {
            return res.status(404).json({
                error: 'Weight entry not found'
            });
        }

        return res.status(200).json({
            message: 'Weight entry deleted successfully'
        });

    } catch (error) {
        // Prevent deletion of the starting weight
        if (error.code === 'STARTING_WEIGHT_PROTECTED') {
            return res.status(409).json({
                error: error.message
            });
        }

        console.error('Delete weight entry error:', error);

        return res.status(500).json({
            error: 'Failed to delete weight entry'
        });
    }
};

// Retrieve the user's weight goal
const viewWeightGoal = async (req, res) => {
    try {
        const goal = await getWeightGoal(
            req.session.userId
        );

        return res.status(200).json({ goal });

    } catch (error) {
        console.error('View weight goal error:', error);

        return res.status(500).json({
            error: 'Failed to retrieve weight goal'
        });
    }
};

// Create or update the user's weight goal
const setWeightGoal = async (req, res) => {
    try {
        const validationError = validateWeightGoal(req.body);

        if (validationError) {
            return res.status(400).json({
                error: validationError
            });
        }

        const {
            start_date,
            start_weight_lb,
            target_weight_lb
        } = req.body;

        const goal = await saveWeightGoal(
            req.session.userId,
            start_date,
            start_weight_lb,
            target_weight_lb
        );

        return res.status(200).json({
            message: 'Weight goal saved successfully',
            goal
        });

    } catch (error) {
        console.error('Save weight goal error:', error);

        return res.status(500).json({
            error: 'Failed to save weight goal'
        });
    }
};

// Retrieve calculated weight-loss progress
const viewWeightProgress = async (req, res) => {
    try {
        const progress = await getWeightProgress(
            req.session.userId
        );

        return res.status(200).json({ progress });

    } catch (error) {
        console.error('Weight progress error:', error);

        return res.status(500).json({
            error: 'Failed to calculate weight progress'
        });
    }
};

module.exports = {
    listWeightEntries,
    viewWeightEntry,
    addWeightEntry,
    editWeightEntry,
    removeWeightEntry,
    viewWeightGoal,
    setWeightGoal,
    viewWeightProgress
};