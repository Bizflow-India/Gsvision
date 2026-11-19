const prisma = require('../config/db');
const { calculateWarrantyStatus } = require('../utils/qrHelper');

async function getWarrantyStats(req, res, next) {
  try {
    const now = new Date();

    const [
      totalUnits,
      inStockCount,
      soldCount,
      soldUnits,
      claimsCount,
      claimsByStatus
    ] = await Promise.all([
      prisma.productUnit.count(),
      prisma.productUnit.count({ where: { inventoryStatus: 'IN_STOCK' } }),
      prisma.productUnit.count({ where: { inventoryStatus: 'SOLD' } }),
      prisma.productUnit.findMany({
        where: { inventoryStatus: 'SOLD' },
        select: {
          id: true,
          unitId: true,
          serialNumber: true,
          customerName: true,
          customerMobile: true,
          warrantyStartDate: true,
          warrantyEndDate: true,
          product: { select: { name: true, modelNumber: true } }
        }
      }),
      prisma.warrantyClaim.count(),
      prisma.warrantyClaim.groupBy({
        by: ['claimStatus'],
        _count: { id: true }
      })
    ]);

    let activeWarranties = 0;
    let expiredWarranties = 0;
    let expiringSoonCount = 0;
    const expiringSoonList = [];

    soldUnits.forEach(unit => {
      const status = calculateWarrantyStatus('SOLD', unit.warrantyStartDate, unit.warrantyEndDate);
      if (status === 'ACTIVE') {
        activeWarranties++;
      } else if (status === 'EXPIRING_SOON') {
        activeWarranties++;
        expiringSoonCount++;
        const msPerDay = 1000 * 60 * 60 * 24;
        const daysLeft = Math.ceil((new Date(unit.warrantyEndDate).getTime() - now.getTime()) / msPerDay);
        expiringSoonList.push({
          id: unit.id,
          unitId: unit.unitId,
          serialNumber: unit.serialNumber,
          customerName: unit.customerName,
          mobile: unit.customerMobile,
          productName: unit.product?.name,
          warrantyStartDate: unit.warrantyStartDate,
          warrantyEndDate: unit.warrantyEndDate,
          daysRemaining: daysLeft,
          warrantyStatus: 'EXPIRING_SOON'
        });
      } else if (status === 'EXPIRED') {
        expiredWarranties++;
      }
    });

    expiringSoonList.sort((a, b) => a.daysRemaining - b.daysRemaining);

    const claimStats = {
      total: claimsCount,
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      APPROVED: 0,
      REJECTED: 0,
      WAITING_FOR_PRODUCT: 0,
      IN_REPAIR: 0,
      PARTS_REQUIRED: 0,
      REPLACEMENT_APPROVED: 0,
      RESOLVED: 0,
      CLOSED: 0
    };

    claimsByStatus.forEach(group => {
      claimStats[group.claimStatus] = group._count.id;
    });

    res.json({
      success: true,
      data: {
        totalUnits,
        inStockCount,
        soldCount,
        activeWarranties,
        expiredWarranties,
        expiringSoonCount,
        claims: claimStats,
        expiringSoonProducts: expiringSoonList.slice(0, 10)
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getWarrantyStats
};
