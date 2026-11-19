const express = require('express');
const router = express.Router();
const serviceHistoryController = require('../controllers/serviceHistoryController');
const { authenticateAdmin } = require('../middleware/authMiddleware');

router.use(authenticateAdmin);

router.post('/', serviceHistoryController.createService);
router.get('/', serviceHistoryController.getServices);
router.get('/product/:serialNumber', serviceHistoryController.getServicesBySerialNumber);
router.put('/:id', serviceHistoryController.updateService);

module.exports = router;
