const express = require('express');
const router = express.Router();
const solutionController = require('../controllers/solutionController');
const { authenticateAdmin } = require('../middleware/authMiddleware');

// Public
router.get('/', solutionController.getAllSolutions);
router.get('/:slug', solutionController.getSolutionBySlug);

// Admin Protected
router.post('/', authenticateAdmin, solutionController.createSolution);
router.put('/:id', authenticateAdmin, solutionController.updateSolution);
router.delete('/:id', authenticateAdmin, solutionController.deleteSolution);

module.exports = router;
