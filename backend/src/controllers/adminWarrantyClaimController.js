const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const {
  generateToken,
  hashToken,
  generateUnitQrCode,
  generateUnitId
} = require('../utils/qrHelper');

/**
 * GET /api/admin/warranty-claims
 * List claims with metrics and filter by pipeline status
 */
async function getWarrantyClaims(req, res) {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      search = ''
    } = req.query;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const where = {};
    if (status && status !== 'ALL') {
      where.claimStatus = status;
    }

    if (search) {
      where.OR = [
        { claimId: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { mobile: { contains: search, mode: 'insensitive' } },
        { serialNumber: { contains: search, mode: 'insensitive' } },
        { issueCategory: { contains: search, mode: 'insensitive' } },
        { productUnit: { product: { name: { contains: search, mode: 'insensitive' } } } }
      ];
    }

    const [total, claims, metricsRaw] = await Promise.all([
      prisma.warrantyClaim.count({ where }),
      prisma.warrantyClaim.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          productUnit: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  modelNumber: true,
                  mainImage: true,
                  category: { select: { name: true } }
                }
              }
            }
          },
          _count: {
            select: { serviceRecords: true }
          }
        }
      }),
      prisma.warrantyClaim.groupBy({
        by: ['claimStatus'],
        _count: { _all: true }
      })
    ]);

    const metrics = {
      TOTAL: 0,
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

    metricsRaw.forEach(m => {
      metrics[m.claimStatus] = m._count._all;
      metrics.TOTAL += m._count._all;
    });

    return res.json({
      success: true,
      metrics,
      claims,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Error fetching admin claims:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch warranty claims',
      error: error.message
    });
  }
}

/**
 * GET /api/admin/warranty-claims/:id
 * Full claim detail view
 */
async function getWarrantyClaimById(req, res) {
  try {
    const { id } = req.params;

    const claim = await prisma.warrantyClaim.findFirst({
      where: {
        OR: [
          { id },
          { claimId: id }
        ]
      },
      include: {
        productUnit: {
          include: {
            product: {
              include: {
                category: true,
                specifications: true
              }
            }
          }
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' }
        },
        serviceRecords: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Warranty claim not found'
      });
    }

    return res.json({
      success: true,
      claim
    });
  } catch (error) {
    console.error('Error fetching claim details:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch claim details',
      error: error.message
    });
  }
}

/**
 * PUT /api/admin/warranty-claims/:id/status
 * Update claim status along with audit history and technician notes
 */
async function updateClaimStatus(req, res) {
  try {
    const { id } = req.params;
    const {
      claimStatus,
      rejectionReason,
      assignedTechnician,
      internalNotes,
      customerNotes,
      repairDetails,
      replacementDetails,
      note,
      customerMessage
    } = req.body;

    const adminName = req.admin?.name || 'Administrator';

    const claim = await prisma.warrantyClaim.findFirst({
      where: {
        OR: [{ id }, { claimId: id }]
      }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Warranty claim not found'
      });
    }

    if (claimStatus === 'REJECTED' && !rejectionReason && !claim.rejectionReason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is strictly required when rejecting a warranty claim.'
      });
    }

    const fromStatus = claim.claimStatus;
    const toStatus = claimStatus || fromStatus;

    const updateData = {
      claimStatus: toStatus
    };

    if (rejectionReason !== undefined) updateData.rejectionReason = rejectionReason;
    if (assignedTechnician !== undefined) updateData.assignedTechnician = assignedTechnician;
    if (internalNotes !== undefined) updateData.internalNotes = internalNotes;
    if (customerNotes !== undefined) updateData.customerNotes = customerNotes;
    if (repairDetails !== undefined) updateData.repairDetails = repairDetails;
    if (replacementDetails !== undefined) updateData.replacementDetails = replacementDetails;

    if (toStatus === 'RESOLVED' && !claim.resolvedAt) {
      updateData.resolvedAt = new Date();
    }
    if (toStatus === 'CLOSED' && !claim.closedAt) {
      updateData.closedAt = new Date();
    }

    const [updatedClaim] = await prisma.$transaction([
      prisma.warrantyClaim.update({
        where: { id: claim.id },
        data: updateData
      }),
      prisma.warrantyClaimStatusHistory.create({
        data: {
          claimId: claim.id,
          fromStatus,
          toStatus,
          note: note || `Status changed from ${fromStatus} to ${toStatus}`,
          customerMessage: customerMessage || customerNotes || null,
          changedBy: adminName
        }
      })
    ]);

    return res.json({
      success: true,
      message: `Claim status updated to ${toStatus}.`,
      claim: updatedClaim
    });
  } catch (error) {
    console.error('Error updating claim status:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update claim status',
      error: error.message
    });
  }
}

/**
 * POST /api/admin/warranty-claims/:id/replacement
 * Issue physical replacement unit for an approved claim
 */
async function recordReplacementUnit(req, res) {
  try {
    const { id } = req.params;
    const {
      newSerialNumber,
      batchNumber,
      warrantyDurationMonths = 12,
      replacementDetails
    } = req.body;

    const adminName = req.admin?.name || 'Administrator';

    const claim = await prisma.warrantyClaim.findFirst({
      where: {
        OR: [{ id }, { claimId: id }]
      },
      include: { productUnit: true }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Warranty claim not found'
      });
    }

    if (!newSerialNumber) {
      return res.status(400).json({
        success: false,
        message: 'New Serial Number for the replacement physical unit is strictly required.'
      });
    }

    const trimmedSerial = String(newSerialNumber).trim();

    // Check if new serial already exists
    const existingSerial = await prisma.productUnit.findUnique({
      where: { serialNumber: trimmedSerial }
    });

    if (existingSerial) {
      return res.status(409).json({
        success: false,
        message: `Serial Number "${trimmedSerial}" is already assigned to another unit.`
      });
    }

    // Generate new physical unit and box QR for replacement
    const unitId = generateUnitId();
    const qrToken = generateToken();
    const qrTokenHash = hashToken(qrToken);
    const { dataUrl } = await generateUnitQrCode(qrToken);

    const now = new Date();
    const duration = parseInt(warrantyDurationMonths, 10) || 12;
    const endDate = new Date(now);
    endDate.setMonth(endDate.getMonth() + duration);

    // Atomic creation of new unit and update of original claim
    const [newUnit, updatedClaim] = await prisma.$transaction([
      prisma.productUnit.create({
        data: {
          unitId,
          productId: claim.productUnit.productId,
          serialNumber: trimmedSerial,
          batchNumber: batchNumber || 'REPLACEMENT-BATCH',
          inventoryStatus: 'SOLD',
          customerName: claim.customerName,
          customerMobile: claim.mobile,
          customerEmail: claim.email,
          purchaseDate: now,
          saleDate: now,
          warrantyPolicy: 'REPLACEMENT_UNIT',
          warrantyDurationMonths: duration,
          warrantyStartDate: now,
          warrantyEndDate: endDate,
          warrantyStatus: 'ACTIVE',
          qrToken,
          qrTokenHash,
          qrCodeDataUrl: dataUrl
        }
      }),
      prisma.warrantyClaim.update({
        where: { id: claim.id },
        data: {
          claimStatus: 'REPLACEMENT_APPROVED',
          replacementDetails: replacementDetails || `Replaced with new physical unit: Serial ${trimmedSerial} (Unit ID: ${unitId})`,
          replacementUnitId: unitId
        }
      }),
      prisma.warrantyClaimStatusHistory.create({
        data: {
          claimId: claim.id,
          fromStatus: claim.claimStatus,
          toStatus: 'REPLACEMENT_APPROVED',
          note: `Replacement physical unit registered: Serial ${trimmedSerial} (Unit ID: ${unitId})`,
          customerMessage: `A new replacement camera (Serial: ${trimmedSerial}) has been approved and issued.`,
          changedBy: adminName
        }
      })
    ]);

    return res.status(201).json({
      success: true,
      message: `Replacement unit "${trimmedSerial}" registered and linked to Claim ${claim.claimId}.`,
      replacementUnit: newUnit,
      claim: updatedClaim
    });
  } catch (error) {
    console.error('Error recording replacement:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record replacement unit',
      error: error.message
    });
  }
}

module.exports = {
  getWarrantyClaims,
  getWarrantyClaimById,
  updateClaimStatus,
  recordReplacementUnit
};
