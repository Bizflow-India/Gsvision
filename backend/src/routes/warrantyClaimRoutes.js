const express = require('express');
const router = express.Router();
const warrantyClaimController = require('../controllers/warrantyClaimController');
const { authenticateAdmin } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Public route: submit claim
router.post('/public', upload.any(), warrantyClaimController.submitClaimPublic);

// Admin protected routes
router.use(authenticateAdmin);

router.get('/', warrantyClaimController.getClaims);
router.get('/:id', warrantyClaimController.getClaimById);
router.patch('/:id/status', warrantyClaimController.updateClaimStatus);
router.patch('/:id/assign', warrantyClaimController.assignTechnician);

module.exports = router;
