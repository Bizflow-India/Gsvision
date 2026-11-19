const prisma = require('../config/db');
const { generateServiceId } = require('../utils/qrHelper');

/**
 * 1. Admin Create Service Record
 */
async function createService(req, res, next) {
  try {
    const {
      serialNumber,
      claimId,
      problemDescription,
      technicianName,
      repairDetails,
      partsReplaced,
      serviceStatus = 'IN_PROGRESS',
      resolutionDate,
      adminNotes
    } = req.body;

    if (!serialNumber || !technicianName || !problemDescription || !repairDetails) {
      return res.status(400).json({
        success: false,
        message: 'Serial Number, Technician Name, Problem Description, and Repair Details are mandatory.'
      });
    }

    const trimmedSerial = serialNumber.trim();

    // Verify registered product
    const registration = await prisma.registeredProduct.findUnique({
      where: { serialNumber: trimmedSerial }
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: `Registered product with Serial Number "${trimmedSerial}" was not found.`
      });
    }

    const serviceId = generateServiceId();

    const service = await prisma.serviceHistory.create({
      data: {
        serviceId,
        registeredProductId: registration.id,
        claimId: claimId || null,
        serialNumber: trimmedSerial,
        serviceDate: new Date(),
        problemDescription: problemDescription.trim(),
        technicianName: technicianName.trim(),
        repairDetails: repairDetails.trim(),
        partsReplaced: partsReplaced ? partsReplaced.trim() : null,
        serviceStatus,
        resolutionDate: resolutionDate ? new Date(resolutionDate) : (serviceStatus === 'REPAIRED' || serviceStatus === 'REPLACED' || serviceStatus === 'CLOSED' ? new Date() : null),
        adminNotes: adminNotes ? adminNotes.trim() : null
      }
    });

    res.status(201).json({
      success: true,
      message: 'Service record added successfully.',
      data: service
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 2. Admin Get All Service Records
 */
async function getServices(req, res, next) {
  try {
    const {
      search,
      serviceStatus,
      page = 1,
      limit = 15,
      sortBy = 'serviceDate',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const take = Math.max(1, parseInt(limit, 10));
    const skip = (pageNum - 1) * take;

    const where = {};

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { serviceId: { contains: q, mode: 'insensitive' } },
        { serialNumber: { contains: q, mode: 'insensitive' } },
        { technicianName: { contains: q, mode: 'insensitive' } },
        { problemDescription: { contains: q, mode: 'insensitive' } },
        { partsReplaced: { contains: q, mode: 'insensitive' } }
      ];
    }

    if (serviceStatus) {
      where.serviceStatus = serviceStatus;
    }

    const [total, items] = await Promise.all([
      prisma.serviceHistory.count({ where }),
      prisma.serviceHistory.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: {
          registeredProduct: {
            select: {
              customerName: true,
              mobile: true,
              productName: true,
              modelNumber: true,
              category: true
            }
          },
          claim: {
            select: {
              claimId: true,
              issueCategory: true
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
 * 3. Get Service Records for a specific product
 */
async function getServicesBySerialNumber(req, res, next) {
  try {
    const { serialNumber } = req.params;

    const items = await prisma.serviceHistory.findMany({
      where: { serialNumber: serialNumber.trim() },
      orderBy: { serviceDate: 'desc' },
      include: {
        claim: {
          select: {
            claimId: true,
            issueCategory: true
          }
        }
      }
    });

    res.json({
      success: true,
      data: items
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 4. Update Service Record
 */
async function updateService(req, res, next) {
  try {
    const { id } = req.params;
    const {
      technicianName,
      problemDescription,
      repairDetails,
      partsReplaced,
      serviceStatus,
      resolutionDate,
      adminNotes
    } = req.body;

    const updated = await prisma.serviceHistory.update({
      where: { id },
      data: {
        technicianName: technicianName ? technicianName.trim() : undefined,
        problemDescription: problemDescription ? problemDescription.trim() : undefined,
        repairDetails: repairDetails ? repairDetails.trim() : undefined,
        partsReplaced: partsReplaced !== undefined ? (partsReplaced ? partsReplaced.trim() : null) : undefined,
        serviceStatus: serviceStatus !== undefined ? serviceStatus : undefined,
        resolutionDate: resolutionDate ? new Date(resolutionDate) : undefined,
        adminNotes: adminNotes !== undefined ? (adminNotes ? adminNotes.trim() : null) : undefined
      }
    });

    res.json({
      success: true,
      message: 'Service record updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createService,
  getServices,
  getServicesBySerialNumber,
  updateService
};
