const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const {
  calculateWarrantyStatus,
  generateClaimId
} = require('../utils/qrHelper');

/**
 * GET /api/public/warranty/:token
 * Public QR Code landing endpoint.
 * Evaluates the 5 dynamic statuses:
 * - NOT_FOUND
 * - NOT_ACTIVATED
 * - EXPIRED
 * - CLAIMED (Strict: Already Claimed)
 * - ACTIVE (Eligible for First-Time Claim)
 * Strictly hides customer PII (no phone, email, address, invoice URL).
 */
async function getPublicWarrantyByToken(req, res) {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({
        success: false,
        status: 'NOT_FOUND',
        message: 'Invalid or missing QR token.'
      });
    }

    const unit = await prisma.productUnit.findUnique({
      where: { qrToken: token },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            modelNumber: true,
            mainImage: true,
            description: true,
            category: { select: { name: true, slug: true } }
          }
        },
        warrantyClaim: {
          select: {
            id: true,
            claimId: true,
            claimStatus: true,
            issueCategory: true,
            customerNotes: true,
            createdAt: true,
            updatedAt: true
          }
        }
      }
    });

    if (!unit) {
      return res.status(404).json({
        success: false,
        status: 'NOT_FOUND',
        message: 'PRODUCT NOT FOUND. This QR code is invalid or not registered with GS Computer / GS Vision.'
      });
    }

    // Public sanitized product info (no customer PII)
    const publicProductInfo = {
      productName: unit.product?.name || 'GS Vision Security Product',
      category: unit.product?.category?.name || 'CCTV & Security',
      modelNumber: unit.product?.modelNumber || 'N/A',
      serialNumber: unit.serialNumber,
      unitId: unit.unitId,
      productImage: unit.product?.mainImage || '/assets/products/placeholder.jpg',
      purchaseDate: unit.purchaseDate,
      warrantyStartDate: unit.warrantyStartDate,
      warrantyEndDate: unit.warrantyEndDate,
      warrantyDurationMonths: unit.warrantyDurationMonths
    };

    // 1. Check if unit is sold / activated
    if (unit.inventoryStatus !== 'SOLD' || !unit.warrantyStartDate || !unit.warrantyEndDate) {
      return res.json({
        success: true,
        status: 'NOT_ACTIVATED',
        eligibleForClaim: false,
        message: 'WARRANTY NOT YET ACTIVATED. This product is in stock or pending verified delivery.',
        product: publicProductInfo
      });
    }

    // 2. Check if a claim already exists (STRICT INVARIANT: MAX ONE CLAIM)
    if (unit.warrantyClaim) {
      return res.json({
        success: true,
        status: 'CLAIMED',
        alreadyClaimed: true,
        eligibleForClaim: false,
        message: 'WARRANTY ALREADY CLAIMED. A warranty claim has already been submitted for this physical product unit.',
        product: publicProductInfo,
        existingClaim: {
          claimId: unit.warrantyClaim.claimId,
          claimStatus: unit.warrantyClaim.claimStatus,
          issueCategory: unit.warrantyClaim.issueCategory,
          customerNotes: unit.warrantyClaim.customerNotes,
          submittedAt: unit.warrantyClaim.createdAt,
          lastUpdatedAt: unit.warrantyClaim.updatedAt
        }
      });
    }

    // 3. Check if warranty has expired
    const dynamicStatus = calculateWarrantyStatus(unit.inventoryStatus, unit.warrantyStartDate, unit.warrantyEndDate);
    if (dynamicStatus === 'EXPIRED') {
      return res.json({
        success: true,
        status: 'EXPIRED',
        eligibleForClaim: false,
        message: 'WARRANTY EXPIRED. The standard warranty coverage period has ended.',
        product: publicProductInfo
      });
    }

    // 4. ACTIVE WARRANTY - Eligible for first-time claim
    return res.json({
      success: true,
      status: 'ACTIVE',
      eligibleForClaim: true,
      message: 'ACTIVE WARRANTY. Your product is under warranty and eligible for service support.',
      product: publicProductInfo
    });
  } catch (error) {
    console.error('Error fetching public warranty by token:', error);
    return res.status(500).json({
      success: false,
      status: 'SERVER_ERROR',
      message: 'An error occurred while verifying the warranty QR code.',
      error: error.message
    });
  }
}

/**
 * POST /api/public/warranty/:token/claim
 * Submit First-Time Warranty Claim.
 * STRICT 3-LEVEL DEFENSE:
 * 1. Pre-check in DB -> returns 409 Conflict if claim exists.
 * 2. Mandatory field validation (invoice is required).
 * 3. PostgreSQL Unique Constraint on productUnitId atomically prevents race condition duplicates.
 */
async function submitWarrantyClaim(req, res) {
  try {
    const { token } = req.params;
    const {
      customerName,
      mobile,
      email,
      issueCategory,
      problemDescription,
      issueOccurredDate,
      productImages, // string or JSON array
      videoUrl,
      preferredContactMethod = 'MOBILE'
    } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'QR token is required.'
      });
    }

    // Locate product unit
    const unit = await prisma.productUnit.findUnique({
      where: { qrToken: token },
      include: {
        product: true,
        warrantyClaim: true
      }
    });

    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Product unit not found. Invalid QR token.'
      });
    }

    // DEFENSE LEVEL 1 & 2: Check existing claim
    if (unit.warrantyClaim) {
      return res.status(409).json({
        success: false,
        alreadyClaimed: true,
        message: 'WARRANTY ALREADY CLAIMED. A claim has already been registered for this unit.',
        claimId: unit.warrantyClaim.claimId,
        claimStatus: unit.warrantyClaim.claimStatus,
        submittedAt: unit.warrantyClaim.createdAt
      });
    }

    // Check warranty eligibility
    if (unit.inventoryStatus !== 'SOLD' || !unit.warrantyStartDate || !unit.warrantyEndDate) {
      return res.status(400).json({
        success: false,
        message: 'Cannot claim warranty: Product warranty has not been activated yet.'
      });
    }

    const dynamicStatus = calculateWarrantyStatus(unit.inventoryStatus, unit.warrantyStartDate, unit.warrantyEndDate);
    if (dynamicStatus === 'EXPIRED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot claim warranty: The warranty period for this product has expired.'
      });
    }

    // Form validation
    if (!customerName || !mobile || !issueCategory || !problemDescription) {
      return res.status(400).json({
        success: false,
        message: 'Customer name, mobile number, problem category, and problem description are strictly mandatory.'
      });
    }

    // Handle invoice upload: either req.file or req.body.invoiceUrl
    let invoiceUrl = null;
    if (req.file) {
      invoiceUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.invoiceUrl) {
      invoiceUrl = req.body.invoiceUrl.trim();
    }

    if (!invoiceUrl) {
      return res.status(400).json({
        success: false,
        message: 'Original purchase bill / invoice upload is strictly mandatory to submit a warranty claim.'
      });
    }

    const claimId = generateClaimId();

    // Atomic execution with DB Unique Constraint handling
    try {
      const [claim] = await prisma.$transaction([
        prisma.warrantyClaim.create({
          data: {
            claimId,
            productUnitId: unit.id,
            customerName: customerName.trim(),
            mobile: mobile.trim(),
            email: email ? email.trim() : null,
            serialNumber: unit.serialNumber,
            purchaseDate: unit.purchaseDate,
            invoiceUrl,
            issueCategory: issueCategory.trim(),
            problemDescription: problemDescription.trim(),
            issueOccurredDate: issueOccurredDate ? new Date(issueOccurredDate) : new Date(),
            productImages: productImages ? (typeof productImages === 'string' ? productImages : JSON.stringify(productImages)) : null,
            videoUrl: videoUrl ? videoUrl.trim() : null,
            preferredContactMethod,
            claimStatus: 'SUBMITTED',
            statusHistory: {
              create: {
                fromStatus: 'INITIAL',
                toStatus: 'SUBMITTED',
                note: 'Claim submitted by customer via Box QR code verification.',
                customerMessage: 'Your warranty claim has been received and is currently under review by our technical team.',
                changedBy: 'CUSTOMER'
              }
            }
          }
        }),
        prisma.productUnit.update({
          where: { id: unit.id },
          data: { warrantyStatus: 'CLAIMED' }
        })
      ]);

      return res.status(201).json({
        success: true,
        message: `Warranty claim submitted successfully! Your Claim ID is ${claimId}.`,
        claim: {
          claimId: claim.claimId,
          serialNumber: claim.serialNumber,
          claimStatus: claim.claimStatus,
          submittedAt: claim.createdAt
        }
      });
    } catch (txError) {
      // Prisma P2002 is Unique constraint failed
      if (txError.code === 'P2002' || txError.message?.includes('Unique constraint failed')) {
        const existing = await prisma.warrantyClaim.findUnique({
          where: { productUnitId: unit.id }
        });
        return res.status(409).json({
          success: false,
          alreadyClaimed: true,
          message: 'WARRANTY ALREADY CLAIMED. Another request already created a claim for this unit.',
          claimId: existing?.claimId,
          claimStatus: existing?.claimStatus
        });
      }
      throw txError;
    }
  } catch (error) {
    console.error('Error submitting warranty claim:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process warranty claim submission.',
      error: error.message
    });
  }
}

/**
 * POST /api/public/warranty/track
 * Customer claim tracking with Claim ID or Serial Number + Mobile verification
 */
async function trackWarrantyClaim(req, res) {
  try {
    const { claimId, mobile } = req.body;

    if (!claimId || !mobile) {
      return res.status(400).json({
        success: false,
        message: 'Both Claim ID (or Serial Number) and Registered Mobile Number are required.'
      });
    }

    const trimmedIdentifier = claimId.trim();
    const cleanMobile = mobile.replace(/\D/g, '');

    // 1. Try finding by Claim ID or Serial Number in warrantyClaim
    const claim = await prisma.warrantyClaim.findFirst({
      where: {
        OR: [
          { claimId: { equals: trimmedIdentifier, mode: 'insensitive' } },
          { serialNumber: { equals: trimmedIdentifier, mode: 'insensitive' } }
        ]
      },
      include: {
        productUnit: {
          include: {
            product: {
              select: {
                name: true,
                modelNumber: true,
                mainImage: true
              }
            }
          }
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' }
        },
        serviceRecords: {
          orderBy: { createdAt: 'desc' },
          select: {
            serviceId: true,
            inspectionDate: true,
            repairDescription: true,
            serviceCompletionDate: true,
            resolutionDetails: true
          }
        }
      }
    });

    if (claim) {
      // Verify phone number (last 4-10 digits match or exact match)
      const claimCleanMobile = claim.mobile.replace(/\D/g, '');
      const mobileMatch = claimCleanMobile === cleanMobile ||
        (cleanMobile.length >= 4 && claimCleanMobile.endsWith(cleanMobile)) ||
        (claimCleanMobile.length >= 4 && cleanMobile.endsWith(claimCleanMobile));

      if (!mobileMatch) {
        return res.status(401).json({
          success: false,
          message: 'Security verification failed: Mobile number does not match registered records.'
        });
      }

      return res.json({
        success: true,
        claim: {
          claimId: claim.claimId,
          serialNumber: claim.serialNumber,
          productName: claim.productUnit?.product?.name || 'GS Vision CCTV',
          modelNumber: claim.productUnit?.product?.modelNumber || 'N/A',
          productImage: claim.productUnit?.product?.mainImage,
          claimStatus: claim.claimStatus,
          issueCategory: claim.issueCategory,
          problemDescription: claim.problemDescription,
          submittedAt: claim.createdAt,
          updatedAt: claim.updatedAt,
          assignedTechnician: claim.assignedTechnician,
          customerNotes: claim.customerNotes,
          rejectionReason: claim.rejectionReason,
          replacementDetails: claim.replacementDetails,
          replacementUnitId: claim.replacementUnitId,
          statusHistory: claim.statusHistory,
          serviceActivities: claim.serviceRecords
        }
      });
    }

    // 2. If no claim found, check if a Product Unit exists for this Serial Number or Unit ID
    const unit = await prisma.productUnit.findFirst({
      where: {
        OR: [
          { serialNumber: { equals: trimmedIdentifier, mode: 'insensitive' } },
          { unitId: { equals: trimmedIdentifier, mode: 'insensitive' } }
        ]
      },
      include: {
        product: {
          select: {
            name: true,
            modelNumber: true,
            mainImage: true
          }
        },
        warrantyClaim: true
      }
    });

    if (unit) {
      // Verify phone number
      const unitCleanMobile = (unit.customerMobile || '').replace(/\D/g, '');
      const mobileMatch = !unitCleanMobile || unitCleanMobile === cleanMobile ||
        (cleanMobile.length >= 4 && unitCleanMobile.endsWith(cleanMobile)) ||
        (unitCleanMobile.length >= 4 && cleanMobile.endsWith(unitCleanMobile));

      if (!mobileMatch) {
        return res.status(401).json({
          success: false,
          message: 'Security verification failed: Mobile number does not match registered product owner.'
        });
      }

      // If unit has a claim that was missed, return it
      if (unit.warrantyClaim) {
        return trackWarrantyClaim({ body: { claimId: unit.warrantyClaim.claimId, mobile } }, res);
      }

      // Unit found, but NO claim submitted yet!
      return res.json({
        success: true,
        noClaimYet: true,
        message: 'Product found with active warranty, but no warranty claim has been submitted yet for this product.',
        unit: {
          serialNumber: unit.serialNumber,
          unitId: unit.unitId,
          productName: unit.product?.name || 'GS Vision CCTV & Hardware',
          modelNumber: unit.product?.modelNumber || 'N/A',
          productImage: unit.product?.mainImage,
          customerName: unit.customerName,
          warrantyStatus: unit.warrantyStatus,
          warrantyEndDate: unit.warrantyEndDate,
          qrToken: unit.qrToken
        }
      });
    }

    // 3. Neither claim nor unit found
    return res.status(404).json({
      success: false,
      message: 'No claim or registered product unit found with the provided Claim ID or Serial Number.'
    });
  } catch (error) {
    console.error('Error tracking claim:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to track warranty claim.',
      error: error.message
    });
  }
}

module.exports = {
  getPublicWarrantyByToken,
  submitWarrantyClaim,
  trackWarrantyClaim
};
