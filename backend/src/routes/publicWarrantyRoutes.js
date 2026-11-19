const express = require('express');
const router = express.Router();
const publicWarrantyController = require('../controllers/publicWarrantyController');
const upload = require('../middleware/uploadMiddleware');

// Public endpoints (no admin auth)
router.get('/:token', publicWarrantyController.getPublicWarrantyByToken);
router.post('/:token/claim', upload.single('invoice'), publicWarrantyController.submitWarrantyClaim);
router.post('/track', publicWarrantyController.trackWarrantyClaim);

module.exports = router;
