const express = require('express');
const router = express.Router();
const adminWarrantyClaimController = require('../controllers/adminWarrantyClaimController');
const serviceRecordController = require('../controllers/serviceRecordController');
const { authenticateAdmin } = require('../middleware/authMiddleware');

router.use(authenticateAdmin);

router.get('/', adminWarrantyClaimController.getWarrantyClaims);
router.get('/:id', adminWarrantyClaimController.getWarrantyClaimById);
router.put('/:id/status', adminWarrantyClaimController.updateClaimStatus);
router.post('/:id/replacement', adminWarrantyClaimController.recordReplacementUnit);
router.post('/:id/service-records', serviceRecordController.createServiceRecord);

module.exports = router;
