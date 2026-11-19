const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { authenticateAdmin } = require('../middleware/authMiddleware');

// Public
router.get('/', settingsController.getSettings);
router.get('/banners', settingsController.getBanners);

// Admin Protected
router.put('/', authenticateAdmin, settingsController.updateSettings);
router.get('/dashboard-stats', authenticateAdmin, settingsController.getAdminDashboardStats);

router.post('/banners', authenticateAdmin, settingsController.createBanner);
router.put('/banners/:id', authenticateAdmin, settingsController.updateBanner);
router.delete('/banners/:id', authenticateAdmin, settingsController.deleteBanner);

module.exports = router;
