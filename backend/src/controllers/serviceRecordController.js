const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { generateServiceId } = require('../utils/qrHelper');

/**
 * POST /api/admin/warranty-claims/:id/service-records
 * Create a multi-activity service/repair log against the original claim
 */
async function createServiceRecord(req, res) {
  try {
    const { id } = req.params; // claim ID or claim.id
    const {
      technicianName,
      inspectionDate,
      technicalFindings,
      faultDetails,
      repairDescription,
      partsReplaced,
      repairCost,
      serviceCompletionDate,
      resolutionDetails,
      updateClaimStatusTo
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

    if (!technicianName || !repairDescription) {
      return res.status(400).json({
        success: false,
        message: 'Technician name and repair description are required.'
      });
    }

    const serviceId = generateServiceId();

    const operations = [
      prisma.serviceRecord.create({
        data: {
          serviceId,
          claimId: claim.id,
          productUnitId: claim.productUnitId,
          serialNumber: claim.serialNumber,
          technicianName: technicianName.trim(),
          inspectionDate: inspectionDate ? new Date(inspectionDate) : new Date(),
          technicalFindings: technicalFindings ? technicalFindings.trim() : null,
          faultDetails: faultDetails ? faultDetails.trim() : null,
          repairDescription: repairDescription.trim(),
          partsReplaced: partsReplaced ? partsReplaced.trim() : null,
          repairCost: repairCost ? parseFloat(repairCost) : null,
          serviceCompletionDate: serviceCompletionDate ? new Date(serviceCompletionDate) : null,
          resolutionDetails: resolutionDetails ? resolutionDetails.trim() : null
        }
      })
    ];

    if (updateClaimStatusTo && updateClaimStatusTo !== claim.claimStatus) {
      operations.push(
        prisma.warrantyClaim.update({
          where: { id: claim.id },
          data: {
            claimStatus: updateClaimStatusTo,
            assignedTechnician: technicianName.trim(),
            repairDetails: repairDescription.trim(),
            ...(updateClaimStatusTo === 'RESOLVED' && !claim.resolvedAt ? { resolvedAt: new Date() } : {})
          }
        }),
        prisma.warrantyClaimStatusHistory.create({
          data: {
            claimId: claim.id,
            fromStatus: claim.claimStatus,
            toStatus: updateClaimStatusTo,
            note: `Service activity recorded (${serviceId}): ${repairDescription.trim().substring(0, 80)}`,
            customerMessage: `Service update: ${repairDescription.trim().substring(0, 100)}`,
            changedBy: adminName
          }
        })
      );
    }

    const [record] = await prisma.$transaction(operations);

    return res.status(201).json({
      success: true,
      message: `Service record ${serviceId} created successfully.`,
      serviceRecord: record
    });
  } catch (error) {
    console.error('Error creating service record:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create service record',
      error: error.message
    });
  }
}

/**
 * GET /api/admin/service-records
 * List all service activities across claims
 */
async function getServiceRecords(req, res) {
  try {
    const {
      page = 1,
      limit = 20,
      claimId,
      serialNumber,
      search = ''
    } = req.query;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const where = {};
    if (claimId) {
      where.claim = {
        OR: [{ id: claimId }, { claimId }]
      };
    }
    if (serialNumber) {
      where.serialNumber = serialNumber;
    }
    if (search) {
      where.OR = [
        { serviceId: { contains: search, mode: 'insensitive' } },
        { serialNumber: { contains: search, mode: 'insensitive' } },
        { technicianName: { contains: search, mode: 'insensitive' } },
        { repairDescription: { contains: search, mode: 'insensitive' } },
        { claim: { claimId: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const [total, records] = await Promise.all([
      prisma.serviceRecord.count({ where }),
      prisma.serviceRecord.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          claim: {
            select: {
              id: true,
              claimId: true,
              claimStatus: true,
              customerName: true,
              mobile: true
            }
          },
          productUnit: {
            select: {
              unitId: true,
              product: { select: { name: true, modelNumber: true } }
            }
          }
        }
      })
    ]);

    return res.json({
      success: true,
      serviceRecords: records,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Error fetching service records:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch service records',
      error: error.message
    });
  }
}

module.exports = {
  createServiceRecord,
  getServiceRecords
};
