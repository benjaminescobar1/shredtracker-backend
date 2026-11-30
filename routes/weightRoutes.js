const express = require('express');
const router = express.Router();

const {
    listWeightEntries,
    viewWeightEntry,
    addWeightEntry,
    editWeightEntry,
    removeWeightEntry,
    viewWeightGoal,
    setWeightGoal,
    viewWeightProgress
} = require('../controllers/weightController');

const requireAuth = require('../middleware/requireAuth');

// Protect all weight tracking routes
router.use(requireAuth);

// Weight goal routes
router.get('/goal', viewWeightGoal);
router.put('/goal', setWeightGoal);

// Weight progress route
router.get('/progress', viewWeightProgress);

// Weight reading routes
router.get('/', listWeightEntries);
router.post('/', addWeightEntry);
router.get('/:id', viewWeightEntry);
router.put('/:id', editWeightEntry);
router.delete('/:id', removeWeightEntry);

module.exports = router;