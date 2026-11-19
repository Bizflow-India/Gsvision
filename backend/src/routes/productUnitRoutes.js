const express = require('express');
const router = express.Router();
const productUnitController = require('../controllers/productUnitController');
const { authenticateAdmin } = require('../middleware/authMiddleware');

router.use(authenticateAdmin);

router.post('/', productUnitController.createProductUnit);
router.post('/bulk', productUnitController.bulkCreateProductUnits);
router.post('/batch-sale', productUnitController.batchSaleUnits);
router.get('/types-summary', productUnitController.getProductTypesSummary);
router.get('/', productUnitController.getProductUnits);
router.get('/:id', productUnitController.getProductUnitById);
router.put('/:id/sell', productUnitController.markUnitSold);
router.put('/:id/adjust-dates', productUnitController.adjustWarrantyDates);

module.exports = router;
