const express = require('express');
const router = express.Router();
const warrantyStatsController = require('../controllers/warrantyStatsController');
const { authenticateAdmin } = require('../middleware/authMiddleware');

router.use(authenticateAdmin);

router.get('/stats', warrantyStatsController.getWarrantyStats);

module.exports = router;
