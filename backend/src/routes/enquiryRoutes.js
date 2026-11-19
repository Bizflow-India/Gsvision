const express = require('express');
const router = express.Router();
const enquiryController = require('../controllers/enquiryController');
const { authenticateAdmin } = require('../middleware/authMiddleware');

// Public enquiry submissions
router.post('/product', enquiryController.submitProductEnquiry);
router.post('/contact', enquiryController.submitContactEnquiry);

// Admin enquiry management
router.get('/', authenticateAdmin, enquiryController.getAllEnquiries);
router.put('/:id/status', authenticateAdmin, enquiryController.updateEnquiryStatus);
router.delete('/:id', authenticateAdmin, enquiryController.deleteEnquiry);

module.exports = router;
