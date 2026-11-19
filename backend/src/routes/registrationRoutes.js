const express = require('express');
const router = express.Router();
const registrationController = require('../controllers/registrationController');
const { authenticateAdmin } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Public routes
router.post('/public', upload.single('invoice'), registrationController.registerProductByPublic);
router.get('/verify/:token', registrationController.verifyQrCodeToken);
router.get('/lookup', registrationController.lookupForClaim);

// Admin protected routes
router.use(authenticateAdmin);

router.post('/admin', upload.single('invoice'), registrationController.registerProductByAdmin);
router.get('/', registrationController.getRegistrations);
router.get('/:id', registrationController.getRegistrationById);
router.put('/:id', registrationController.updateRegistration);
router.patch('/:id/status', registrationController.updateRegistrationStatus);
router.patch('/:id/warranty', registrationController.updateWarrantyDates);

module.exports = router;
