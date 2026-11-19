const prisma = require('../config/db');
const { generateClaimId, generateServiceId, calculateWarrantyStatus } = require('../utils/qrHelper');

/**
 * 1. Public Customer Submit Warranty Claim
 */
async function submitClaimPublic(req, res, next) {
  try {
    const {
      serialNumber,
      customerName,
      mobile,
      email,
      issueCategory,
      problemDescription,
      preferredContactMethod = 'MOBILE',
      videoUrl
    } = req.body;

    if (!serialNumber || !customerName || !mobile || !issueCategory || !problemDescription) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: Serial Number, Customer Name, Mobile, Issue Category, and Problem Description are mandatory.'
      });
    }

    const trimmedSerial = serialNumber.trim();

    // Verify registration
    const registration = await prisma.registeredProduct.findUnique({
      where: { serialNumber: trimmedSerial }
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: `No registration found for Serial Number "${trimmedSerial}". Please ensure your product has been registered first before claiming warranty.`
      });
    }

    if (registration.registrationStatus !== 'APPROVED') {
      return res.status(403).json({
        success: false,
        message: `Your product registration is currently ${registration.registrationStatus}. Only approved registrations are eligible for warranty claims. Please contact GS Vision support.`
      });
    }

    // Dynamic warranty check
    const dynamicWarranty = calculateWarrantyStatus(registration.warrantyStartDate, registration.warrantyEndDate);

    // Multi-file upload handling
    let productImages = [];
    let invoiceUrl = null;

    if (req.files && Array.isArray(req.files)) {
      req.files.forEach(file => {
        if (file.fieldname === 'invoice') {
          invoiceUrl = `/uploads/${file.filename}`;
        } else {
          productImages.push(`/uploads/${file.filename}`);
        }
      });
    } else if (req.body.productImages) {
      try {
        productImages = typeof req.body.productImages === 'string'
          ? JSON.parse(req.body.productImages)
          : req.body.productImages;
      } catch (e) {
        productImages = [req.body.productImages];
      }
    }

    const claimId = generateClaimId();

    const claim = await prisma.warrantyClaim.create({
      data: {
        claimId,
        registeredProductId: registration.id,
        customerName: customerName.trim(),
        mobile: mobile.trim(),
        email: email ? email.trim() : null,
        serialNumber: trimmedSerial,
        issueCategory: issueCategory.trim(),
        problemDescription: problemDescription.trim(),
        productImages: JSON.stringify(productImages),
        videoUrl: videoUrl ? videoUrl.trim() : null,
        invoiceUrl: invoiceUrl || registration.invoiceUrl,
        preferredContactMethod,
        claimStatus: 'NEW',
        warrantyStatusAtClaim: dynamicWarranty,
        statusLogs: {
          create: {
            fromStatus: 'NONE',
            toStatus: 'NEW',
            note: 'Warranty claim initiated by customer.',
            changedBy: 'CUSTOMER'
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Warranty claim submitted successfully. Our technical support team will contact you shortly.',
      data: {
        claimId: claim.claimId,
        serialNumber: claim.serialNumber,
        productName: registration.productName,
        claimStatus: claim.claimStatus,
        warrantyStatusAtClaim: claim.warrantyStatusAtClaim,
        createdAt: claim.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 2. Admin Get Claims with filters & pagination
 */
async function getClaims(req, res, next) {
  try {
    const {
      search,
      claimStatus,
      warrantyStatusAtClaim,
      page = 1,
      limit = 15,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const take = Math.max(1, parseInt(limit, 10));
    const skip = (pageNum - 1) * take;

    const where = {};

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { claimId: { contains: q, mode: 'insensitive' } },
        { customerName: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q, mode: 'insensitive' } },
        { serialNumber: { contains: q, mode: 'insensitive' } },
        { assignedTechnician: { contains: q, mode: 'insensitive' } }
      ];
    }

    if (claimStatus) {
      where.claimStatus = claimStatus;
    }

    if (warrantyStatusAtClaim) {
      where.warrantyStatusAtClaim = warrantyStatusAtClaim;
    }

    const [total, items] = await Promise.all([
      prisma.warrantyClaim.count({ where }),
      prisma.warrantyClaim.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: {
          registeredProduct: {
            select: {
              productName: true,
              modelNumber: true,
              category: true,
              warrantyStartDate: true,
              warrantyEndDate: true
            }
          }
        }
      })
    ]);

    res.json({
      success: true,
      data: items,
      pagination: {
        total,
        page: pageNum,
        limit: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 3. Admin Get Single Claim by ID
 */
async function getClaimById(req, res, next) {
  try {
    const { id } = req.params;

    const claim = await prisma.warrantyClaim.findUnique({
      where: { id },
      include: {
        registeredProduct: true,
        statusLogs: {
          orderBy: { createdAt: 'desc' }
        },
        serviceHistories: {
          orderBy: { serviceDate: 'desc' }
        }
      }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Warranty claim not found.'
      });
    }

    res.json({
      success: true,
      data: claim
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 4. Admin Update Claim Status (Workflow pipeline)
 */
async function updateClaimStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { claimStatus, note, repairDetails, replacementDetails, assignedTechnician } = req.body;

    const validStatuses = ['NEW', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'RESOLVED', 'CLOSED'];
    if (!validStatuses.includes(claimStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Status must be one of: ${validStatuses.join(', ')}`
      });
    }

    const claim = await prisma.warrantyClaim.findUnique({
      where: { id }
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found.'
      });
    }

    const adminName = req.admin ? req.admin.name : 'System Admin';

    const updateData = {
      claimStatus,
      internalNotes: note ? note.trim() : claim.internalNotes,
      repairDetails: repairDetails !== undefined ? repairDetails : claim.repairDetails,
      replacementDetails: replacementDetails !== undefined ? replacementDetails : claim.replacementDetails,
      assignedTechnician: assignedTechnician !== undefined ? assignedTechnician : claim.assignedTechnician
    };

    if (claimStatus === 'RESOLVED' && !claim.resolvedAt) {
      updateData.resolvedAt = new Date();
    }
    if (claimStatus === 'CLOSED' && !claim.closedAt) {
      updateData.closedAt = new Date();
    }

    // Atomic update with status log
    const [updated, statusLog] = await prisma.$transaction([
      prisma.warrantyClaim.update({
        where: { id },
        data: {
          ...updateData,
          statusLogs: {
            create: {
              fromStatus: claim.claimStatus,
              toStatus: claimStatus,
              note: note ? note.trim() : `Status changed from ${claim.claimStatus} to ${claimStatus}`,
              changedBy: adminName
            }
          }
        }
      }),
      // If status is RESOLVED or REPAIRED/REPLACED, auto-create or link service history record
      ...(claimStatus === 'RESOLVED' ? [
        prisma.serviceHistory.create({
          data: {
            serviceId: generateServiceId(),
            registeredProductId: claim.registeredProductId,
            claimId: claim.id,
            serialNumber: claim.serialNumber,
            problemDescription: claim.problemDescription,
            technicianName: assignedTechnician || claim.assignedTechnician || adminName,
            repairDetails: repairDetails || 'Warranty claim resolved and product serviced.',
            partsReplaced: replacementDetails || null,
            serviceStatus: replacementDetails ? 'REPLACED' : 'REPAIRED',
            resolutionDate: new Date(),
            adminNotes: note || null
          }
        })
      ] : [])
    ]);

    res.json({
      success: true,
      message: `Claim status successfully updated to ${claimStatus}.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 5. Admin Assign Technician
 */
async function assignTechnician(req, res, next) {
  try {
    const { id } = req.params;
    const { technicianName, internalNotes } = req.body;

    if (!technicianName || !technicianName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Technician name is required.'
      });
    }

    const adminName = req.admin ? req.admin.name : 'System Admin';

    const updated = await prisma.warrantyClaim.update({
      where: { id },
      data: {
        assignedTechnician: technicianName.trim(),
        internalNotes: internalNotes ? internalNotes.trim() : undefined,
        claimStatus: 'UNDER_REVIEW',
        statusLogs: {
          create: {
            fromStatus: 'NEW',
            toStatus: 'UNDER_REVIEW',
            note: `Assigned to technician ${technicianName.trim()}`,
            changedBy: adminName
          }
        }
      }
    });

    res.json({
      success: true,
      message: `Technician ${technicianName} assigned successfully.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  submitClaimPublic,
  getClaims,
  getClaimById,
  updateClaimStatus,
  assignTechnician
};
