const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const {
  generateToken,
  hashToken,
  generateUnitQrCode,
  generateUnitId,
  calculateWarrantyStatus
} = require('../utils/qrHelper');

/**
 * POST /api/admin/product-units
 * Create a single physical product unit with unique Serial Number and Box QR Code
 */
async function createProductUnit(req, res) {
  try {
    const {
      productId,
      serialNumber,
      batchNumber,
      warrantyDurationMonths = 12,
      warrantyPolicy = 'STANDARD_REPLACEMENT',
      sellingPrice
    } = req.body;

    if (!productId || !serialNumber) {
      return res.status(400).json({
        success: false,
        message: 'Product model and Serial Number are strictly required.'
      });
    }

    const trimmedSerial = String(serialNumber).trim();
    if (!trimmedSerial) {
      return res.status(400).json({
        success: false,
        message: 'Serial Number cannot be empty.'
      });
    }

    // Check serial uniqueness
    const existingSerial = await prisma.productUnit.findUnique({
      where: { serialNumber: trimmedSerial }
    });

    if (existingSerial) {
      return res.status(409).json({
        success: false,
        message: `Serial Number "${trimmedSerial}" already exists in the system (Unit ID: ${existingSerial.unitId}). Duplicate serial numbers are strictly prohibited.`
      });
    }

    // Verify catalog product exists
    const catalogProduct = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!catalogProduct) {
      return res.status(404).json({
        success: false,
        message: 'Selected product model not found in catalog.'
      });
    }

    // Generate cryptographic token and box QR code
    const unitId = generateUnitId();
    const qrToken = generateToken();
    const qrTokenHash = hashToken(qrToken);
    const { dataUrl } = await generateUnitQrCode(qrToken);

    const unit = await prisma.productUnit.create({
      data: {
        unitId,
        productId,
        serialNumber: trimmedSerial,
        batchNumber: batchNumber ? String(batchNumber).trim() : null,
        inventoryStatus: 'IN_STOCK',
        warrantyPolicy,
        warrantyDurationMonths: parseInt(warrantyDurationMonths, 10) || 12,
        warrantyStatus: 'NOT_ACTIVATED',
        sellingPrice: sellingPrice ? parseFloat(sellingPrice) : (catalogProduct.price ? parseFloat(catalogProduct.price) : null),
        qrToken,
        qrTokenHash,
        qrCodeDataUrl: dataUrl
      },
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
    });

    return res.status(201).json({
      success: true,
      message: `Product Unit "${unit.serialNumber}" created successfully with unique Box QR Code.`,
      unit
    });
  } catch (error) {
    console.error('Error creating product unit:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create product unit',
      error: error.message
    });
  }
}

/**
 * POST /api/admin/product-units/bulk
 * Bulk create physical units for a product model
 */
async function bulkCreateProductUnits(req, res) {
  try {
    const {
      productId,
      serialNumbers, // array of strings or newline/comma separated string
      batchNumber,
      warrantyDurationMonths = 12,
      warrantyPolicy = 'STANDARD_REPLACEMENT'
    } = req.body;

    if (!productId || !serialNumbers) {
      return res.status(400).json({
        success: false,
        message: 'Product ID and list of serial numbers are required.'
      });
    }

    let serialList = [];
    if (Array.isArray(serialNumbers)) {
      serialList = serialNumbers.map(s => String(s).trim()).filter(Boolean);
    } else if (typeof serialNumbers === 'string') {
      serialList = serialNumbers.split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean);
    }

    if (serialList.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid serial numbers provided.'
      });
    }

    // Check internal duplicates in payload
    const uniqueInPayload = new Set(serialList);
    if (uniqueInPayload.size !== serialList.length) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate serial numbers found in the provided list. All serials in batch must be unique.'
      });
    }

    // Check DB for existing serials
    const existingInDb = await prisma.productUnit.findMany({
      where: { serialNumber: { in: serialList } },
      select: { serialNumber: true }
    });

    if (existingInDb.length > 0) {
      const dups = existingInDb.map(d => d.serialNumber).join(', ');
      return res.status(409).json({
        success: false,
        message: `The following serial numbers already exist in database: ${dups}. Batch rejected to prevent collisions.`
      });
    }

    const catalogProduct = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!catalogProduct) {
      return res.status(404).json({
        success: false,
        message: 'Catalog product not found.'
      });
    }

    const createdUnits = [];
    for (const serial of serialList) {
      const unitId = generateUnitId();
      const qrToken = generateToken();
      const qrTokenHash = hashToken(qrToken);
      const { dataUrl } = await generateUnitQrCode(qrToken);

      const unit = await prisma.productUnit.create({
        data: {
          unitId,
          productId,
          serialNumber: serial,
          batchNumber: batchNumber ? String(batchNumber).trim() : null,
          inventoryStatus: 'IN_STOCK',
          warrantyPolicy,
          warrantyDurationMonths: parseInt(warrantyDurationMonths, 10) || 12,
          warrantyStatus: 'NOT_ACTIVATED',
          sellingPrice: catalogProduct.price ? parseFloat(catalogProduct.price) : null,
          qrToken,
          qrTokenHash,
          qrCodeDataUrl: dataUrl
        }
      });
      createdUnits.push(unit);
    }

    return res.status(201).json({
      success: true,
      message: `Successfully created ${createdUnits.length} physical units with unique QR codes.`,
      count: createdUnits.length,
      units: createdUnits
    });
  } catch (error) {
    console.error('Error in bulk creation:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to bulk create product units',
      error: error.message
    });
  }
}

/**
 * GET /api/admin/product-units
 * List all product units with filtering, search, pagination
 */
async function getProductUnits(req, res) {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      inventoryStatus,
      warrantyStatus,
      productId
    } = req.query;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const where = {};

    if (productId) {
      where.productId = productId;
    }

    if (inventoryStatus) {
      where.inventoryStatus = inventoryStatus;
    }

    if (warrantyStatus) {
      where.warrantyStatus = warrantyStatus;
    }

    if (search) {
      where.OR = [
        { serialNumber: { contains: search, mode: 'insensitive' } },
        { unitId: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerMobile: { contains: search, mode: 'insensitive' } },
        { invoiceNumber: { contains: search, mode: 'insensitive' } },
        { product: { name: { contains: search, mode: 'insensitive' } } },
        { product: { modelNumber: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const [total, units] = await Promise.all([
      prisma.productUnit.count({ where }),
      prisma.productUnit.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              modelNumber: true,
              mainImage: true,
              category: { select: { name: true } }
            }
          },
          warrantyClaim: {
            select: {
              id: true,
              claimId: true,
              claimStatus: true,
              createdAt: true
            }
          }
        }
      })
    ]);

    // Recalculate dynamic warranty statuses for sold units
    const formattedUnits = units.map(u => {
      let dynamicStatus = u.warrantyStatus;
      if (u.inventoryStatus === 'SOLD' && u.warrantyStartDate && u.warrantyEndDate) {
        if (u.warrantyClaim) {
          dynamicStatus = 'CLAIMED';
        } else {
          dynamicStatus = calculateWarrantyStatus(u.inventoryStatus, u.warrantyStartDate, u.warrantyEndDate);
        }
      }
      return {
        ...u,
        computedWarrantyStatus: dynamicStatus
      };
    });

    return res.json({
      success: true,
      units: formattedUnits,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Error fetching product units:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch product units',
      error: error.message
    });
  }
}

/**
 * GET /api/admin/product-units/:id
 * Get single unit detail with claim & service history
 */
async function getProductUnitById(req, res) {
  try {
    const { id } = req.params;

    const unit = await prisma.productUnit.findFirst({
      where: {
        OR: [
          { id },
          { unitId: id },
          { serialNumber: id }
        ]
      },
      include: {
        product: {
          include: {
            category: true,
            specifications: true
          }
        },
        warrantyClaim: {
          include: {
            statusHistory: { orderBy: { createdAt: 'desc' } },
            serviceRecords: { orderBy: { createdAt: 'desc' } }
          }
        },
        serviceRecords: { orderBy: { createdAt: 'desc' } },
        warrantyAuditLogs: { orderBy: { createdAt: 'desc' } }
      }
    });

    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Product unit not found'
      });
    }

    return res.json({
      success: true,
      unit
    });
  } catch (error) {
    console.error('Error fetching unit detail:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch unit details',
      error: error.message
    });
  }
}

/**
 * PUT /api/admin/product-units/:id/sell
 * Record verified sale / delivery and activate warranty
 */
async function markUnitSold(req, res) {
  try {
    const { id } = req.params;
    const {
      customerName,
      customerMobile,
      customerEmail,
      customerAddress,
      customerCity,
      customerState = 'Maharashtra',
      customerPinCode,
      purchaseDate,
      invoiceNumber,
      invoiceUrl,
      sellingPrice,
      dealerName = 'GS Computers & Electronics',
      purchaseLocation = 'Sangamner, Maharashtra'
    } = req.body;

    if (!customerName || !customerMobile) {
      return res.status(400).json({
        success: false,
        message: 'Customer name and mobile number are required to record a sale.'
      });
    }

    const unit = await prisma.productUnit.findUnique({
      where: { id }
    });

    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Product unit not found'
      });
    }

    const pDate = purchaseDate ? new Date(purchaseDate) : new Date();
    const durationMonths = unit.warrantyDurationMonths || 12;
    const eDate = new Date(pDate);
    eDate.setMonth(eDate.getMonth() + durationMonths);

    const dynamicStatus = calculateWarrantyStatus('SOLD', pDate, eDate);

    const updated = await prisma.productUnit.update({
      where: { id },
      data: {
        inventoryStatus: 'SOLD',
        customerName: customerName.trim(),
        customerMobile: customerMobile.trim(),
        customerEmail: customerEmail ? customerEmail.trim() : null,
        customerAddress: customerAddress ? customerAddress.trim() : null,
        customerCity: customerCity ? customerCity.trim() : null,
        customerState: customerState.trim(),
        customerPinCode: customerPinCode ? customerPinCode.trim() : null,
        purchaseDate: pDate,
        saleDate: pDate,
        invoiceNumber: invoiceNumber ? invoiceNumber.trim() : null,
        invoiceUrl: invoiceUrl || null,
        sellingPrice: sellingPrice ? parseFloat(sellingPrice) : unit.sellingPrice,
        dealerName,
        purchaseLocation,
        warrantyStartDate: pDate,
        warrantyEndDate: eDate,
        warrantyStatus: dynamicStatus
      },
      include: {
        product: { select: { name: true, modelNumber: true } }
      }
    });

    return res.json({
      success: true,
      message: `Unit "${updated.serialNumber}" marked as SOLD. Warranty activated until ${eDate.toLocaleDateString('en-IN')}.`,
      unit: updated
    });
  } catch (error) {
    console.error('Error marking unit sold:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record product sale',
      error: error.message
    });
  }
}

/**
 * PUT /api/admin/product-units/:id/adjust-dates
 * Manual adjustment of warranty dates with audit trail
 */
async function adjustWarrantyDates(req, res) {
  try {
    const { id } = req.params;
    const { newStartDate, newEndDate, reason } = req.body;
    const adminName = req.admin?.name || 'Administrator';

    if (!newStartDate || !newEndDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'New start date, new end date, and justification reason are strictly required.'
      });
    }

    const unit = await prisma.productUnit.findUnique({
      where: { id }
    });

    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Product unit not found'
      });
    }

    const start = new Date(newStartDate);
    const end = new Date(newEndDate);

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Warranty end date must be after start date.'
      });
    }

    const dynamicStatus = calculateWarrantyStatus(unit.inventoryStatus, start, end);

    const [updatedUnit] = await prisma.$transaction([
      prisma.productUnit.update({
        where: { id },
        data: {
          warrantyStartDate: start,
          warrantyEndDate: end,
          warrantyStatus: dynamicStatus
        }
      }),
      prisma.warrantyAuditLog.create({
        data: {
          productUnitId: unit.id,
          previousStartDate: unit.warrantyStartDate,
          previousEndDate: unit.warrantyEndDate,
          newStartDate: start,
          newEndDate: end,
          reason: reason.trim(),
          adminName
        }
      })
    ]);

    return res.json({
      success: true,
      message: 'Warranty dates adjusted and audit log created successfully.',
      unit: updatedUnit
    });
  } catch (error) {
    console.error('Error adjusting dates:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to adjust warranty dates',
      error: error.message
    });
  }
}

/**
 * GET /api/admin/product-units/types-summary
 * Get catalog products with live inventory and warranty counts
 */
async function getProductTypesSummary(req, res) {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: { select: { id: true, name: true } },
        productUnits: {
          select: {
            id: true,
            inventoryStatus: true,
            warrantyStatus: true,
            warrantyClaim: { select: { id: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const summary = products.map(p => {
      const totalUnits = p.productUnits.length;
      const inStockUnits = p.productUnits.filter(u => u.inventoryStatus === 'IN_STOCK').length;
      const soldUnits = p.productUnits.filter(u => u.inventoryStatus === 'SOLD').length;
      const activeWarrantyUnits = p.productUnits.filter(u => u.inventoryStatus === 'SOLD' && u.warrantyStatus === 'ACTIVE').length;
      const expiredWarrantyUnits = p.productUnits.filter(u => u.inventoryStatus === 'SOLD' && u.warrantyStatus === 'EXPIRED').length;
      const claimedUnits = p.productUnits.filter(u => u.warrantyClaim !== null).length;

      return {
        id: p.id,
        name: p.name,
        modelNumber: p.modelNumber,
        mainImage: p.mainImage,
        categoryName: p.category?.name || 'Uncategorized',
        price: p.price,
        totalUnits,
        inStockUnits,
        soldUnits,
        activeWarrantyUnits,
        expiredWarrantyUnits,
        claimedUnits
      };
    });

    return res.json({
      success: true,
      types: summary
    });
  } catch (error) {
    console.error('Error fetching product types summary:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch product types summary',
      error: error.message
    });
  }
}

/**
 * POST /api/admin/product-units/batch-sale
 * Assign sale & activate warranty for multiple units
 */
async function batchSaleUnits(req, res) {
  try {
    const {
      unitIds,
      customerName,
      customerMobile,
      customerEmail,
      customerAddress,
      customerCity,
      customerState = 'Maharashtra',
      customerPinCode,
      purchaseDate,
      invoiceNumber,
      invoiceUrl,
      sellingPrice,
      warrantyDurationMonths,
      dealerName = 'GS Computers & Electronics',
      purchaseLocation = 'Sangamner, Maharashtra'
    } = req.body;

    if (!Array.isArray(unitIds) || unitIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one physical product unit must be selected for sale.'
      });
    }

    if (!customerName || !customerMobile) {
      return res.status(400).json({
        success: false,
        message: 'Customer Name and Mobile Number are required.'
      });
    }

    // Verify units exist and are IN_STOCK
    const units = await prisma.productUnit.findMany({
      where: { id: { in: unitIds } }
    });

    if (units.length !== unitIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more selected units could not be found.'
      });
    }

    const alreadySold = units.filter(u => u.inventoryStatus === 'SOLD');
    if (alreadySold.length > 0) {
      const serials = alreadySold.map(u => u.serialNumber).join(', ');
      return res.status(409).json({
        success: false,
        message: `Units with serials [${serials}] are already sold and cannot be reassigned.`
      });
    }

    const pDate = purchaseDate ? new Date(purchaseDate) : new Date();

    const updatedUnits = await prisma.$transaction(
      units.map(unit => {
        const duration = parseInt(warrantyDurationMonths, 10) || unit.warrantyDurationMonths || 12;
        const eDate = new Date(pDate);
        eDate.setMonth(eDate.getMonth() + duration);
        const dynamicStatus = calculateWarrantyStatus('SOLD', pDate, eDate);

        return prisma.productUnit.update({
          where: { id: unit.id },
          data: {
            inventoryStatus: 'SOLD',
            customerName: customerName.trim(),
            customerMobile: customerMobile.trim(),
            customerEmail: customerEmail ? customerEmail.trim() : null,
            customerAddress: customerAddress ? customerAddress.trim() : null,
            customerCity: customerCity ? customerCity.trim() : null,
            customerState: customerState.trim(),
            customerPinCode: customerPinCode ? customerPinCode.trim() : null,
            purchaseDate: pDate,
            saleDate: pDate,
            invoiceNumber: invoiceNumber ? invoiceNumber.trim() : null,
            invoiceUrl: invoiceUrl || null,
            sellingPrice: sellingPrice ? parseFloat(sellingPrice) : unit.sellingPrice,
            dealerName,
            purchaseLocation,
            warrantyDurationMonths: duration,
            warrantyStartDate: pDate,
            warrantyEndDate: eDate,
            warrantyStatus: dynamicStatus
          }
        });
      })
    );

    return res.json({
      success: true,
      message: `Successfully sold ${updatedUnits.length} product units to ${customerName}. Warranties activated.`,
      units: updatedUnits
    });
  } catch (error) {
    console.error('Error in batch sale:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process batch sale',
      error: error.message
    });
  }
}

module.exports = {
  createProductUnit,
  bulkCreateProductUnits,
  getProductUnits,
  getProductUnitById,
  markUnitSold,
  adjustWarrantyDates,
  getProductTypesSummary,
  batchSaleUnits
};
