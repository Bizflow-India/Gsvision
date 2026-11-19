const prisma = require('../config/db');
const {
  generateToken,
  hashToken,
  generateQrDataUrl,
  generateRegistrationId,
  calculateWarrantyStatus
} = require('../utils/qrHelper');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5174';

/**
 * 1. Admin Product Registration
 */
async function registerProductByAdmin(req, res, next) {
  try {
    const {
      customerName,
      mobile,
      email,
      companyName,
      address,
      city,
      state,
      pinCode,
      productName,
      category,
      modelNumber,
      serialNumber,
      productDescription,
      productImage,
      purchaseDate,
      invoiceNumber,
      dealerName,
      purchaseLocation,
      warrantyDurationMonths = 12,
      warrantyStartDate,
      warrantyEndDate,
      productId
    } = req.body;

    // Validation
    if (!customerName || !mobile || !productName || !category || !modelNumber || !serialNumber || !purchaseDate) {
      return res.status(400).json({
        success: false,
        message: 'Required fields missing: Customer Name, Mobile, Product Name, Category, Model Number, Serial Number, and Purchase Date are mandatory.'
      });
    }

    const trimmedSerial = serialNumber.trim();

    // Check duplicate serial number
    const existing = await prisma.registeredProduct.findUnique({
      where: { serialNumber: trimmedSerial }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Serial Number "${trimmedSerial}" is already registered (Registration ID: ${existing.registrationId}). Serial numbers must be unique.`
      });
    }

    // Purchase & Warranty Date Calculations
    const purchaseDt = new Date(purchaseDate);
    if (purchaseDt > new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Purchase date cannot be in the future.'
      });
    }

    const startDt = warrantyStartDate ? new Date(warrantyStartDate) : new Date(purchaseDt);
    const durationMonths = parseInt(warrantyDurationMonths, 10) || 12;

    let endDt;
    if (warrantyEndDate) {
      endDt = new Date(warrantyEndDate);
    } else {
      endDt = new Date(startDt);
      endDt.setMonth(endDt.getMonth() + durationMonths);
    }

    if (endDt <= startDt) {
      return res.status(400).json({
        success: false,
        message: 'Warranty Expiry Date must be strictly after the Warranty Start Date.'
      });
    }

    // Invoice upload handle
    let invoiceUrl = req.body.invoiceUrl || null;
    if (req.file) {
      invoiceUrl = `/uploads/${req.file.filename}`;
    }

    // Token and QR Code generation
    const qrCodeToken = generateToken();
    const qrCodeTokenHash = hashToken(qrCodeToken);
    const qrVerifyUrl = `${FRONTEND_URL}/product/warranty/${qrCodeToken}`;
    const qrCodeDataUrl = await generateQrDataUrl(qrVerifyUrl);
    const registrationId = generateRegistrationId();
    const dynamicStatus = calculateWarrantyStatus(startDt, endDt);

    // Save in PostgreSQL
    const registration = await prisma.registeredProduct.create({
      data: {
        registrationId,
        productId: productId || null,
        customerName: customerName.trim(),
        mobile: mobile.trim(),
        email: email ? email.trim() : null,
        companyName: companyName ? companyName.trim() : null,
        address: address ? address.trim() : null,
        city: city ? city.trim() : null,
        state: state ? state.trim() : null,
        pinCode: pinCode ? pinCode.trim() : null,
        productName: productName.trim(),
        category: category.trim(),
        modelNumber: modelNumber.trim(),
        serialNumber: trimmedSerial,
        productDescription: productDescription ? productDescription.trim() : null,
        productImage: productImage || null,
        purchaseDate: purchaseDt,
        invoiceNumber: invoiceNumber ? invoiceNumber.trim() : null,
        invoiceUrl,
        dealerName: dealerName ? dealerName.trim() : null,
        purchaseLocation: purchaseLocation ? purchaseLocation.trim() : null,
        warrantyDurationMonths: durationMonths,
        warrantyStartDate: startDt,
        warrantyEndDate: endDt,
        warrantyStatus: dynamicStatus,
        qrCodeToken,
        qrCodeTokenHash,
        qrCodeDataUrl,
        registrationStatus: 'APPROVED',
        source: 'ADMIN'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Product registered successfully.',
      data: {
        ...registration,
        qrVerifyUrl
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 2. Public Customer Product Registration
 */
async function registerProductByPublic(req, res, next) {
  try {
    const {
      customerName,
      mobile,
      email,
      companyName,
      address,
      city,
      state,
      pinCode,
      productName,
      category = 'CCTV Camera',
      modelNumber,
      serialNumber,
      purchaseDate,
      dealerName,
      invoiceNumber
    } = req.body;

    // Validation
    if (!customerName || !mobile || !productName || !modelNumber || !serialNumber || !purchaseDate) {
      return res.status(400).json({
        success: false,
        message: 'Required fields missing. Customer Name, Mobile Number, Product Name, Model Number, Serial Number, and Purchase Date are required.'
      });
    }

    const trimmedSerial = serialNumber.trim();

    // Check duplicate serial
    const existing = await prisma.registeredProduct.findUnique({
      where: { serialNumber: trimmedSerial }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This product serial number is already registered. If you believe this is an error or need warranty assistance, please contact GS Vision support.'
      });
    }

    const purchaseDt = new Date(purchaseDate);
    if (purchaseDt > new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Purchase date cannot be in the future.'
      });
    }

    // Default 12 months warranty for customer registration
    const startDt = new Date(purchaseDt);
    const endDt = new Date(startDt);
    endDt.setMonth(endDt.getMonth() + 12);

    let invoiceUrl = req.body.invoiceUrl || null;
    if (req.file) {
      invoiceUrl = `/uploads/${req.file.filename}`;
    }

    // Generate secure QR
    const qrCodeToken = generateToken();
    const qrCodeTokenHash = hashToken(qrCodeToken);
    const qrVerifyUrl = `${FRONTEND_URL}/product/warranty/${qrCodeToken}`;
    const qrCodeDataUrl = await generateQrDataUrl(qrVerifyUrl);
    const registrationId = generateRegistrationId();
    const dynamicStatus = calculateWarrantyStatus(startDt, endDt);

    const registration = await prisma.registeredProduct.create({
      data: {
        registrationId,
        customerName: customerName.trim(),
        mobile: mobile.trim(),
        email: email ? email.trim() : null,
        companyName: companyName ? companyName.trim() : null,
        address: address ? address.trim() : null,
        city: city ? city.trim() : null,
        state: state ? state.trim() : null,
        pinCode: pinCode ? pinCode.trim() : null,
        productName: productName.trim(),
        category: category.trim(),
        modelNumber: modelNumber.trim(),
        serialNumber: trimmedSerial,
        purchaseDate: purchaseDt,
        invoiceNumber: invoiceNumber ? invoiceNumber.trim() : null,
        invoiceUrl,
        dealerName: dealerName ? dealerName.trim() : null,
        warrantyDurationMonths: 12,
        warrantyStartDate: startDt,
        warrantyEndDate: endDt,
        warrantyStatus: dynamicStatus,
        qrCodeToken,
        qrCodeTokenHash,
        qrCodeDataUrl,
        registrationStatus: 'PENDING', // Awaiting Admin approval
        source: 'PUBLIC'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Product registration submitted successfully. Our team will review and activate your warranty.',
      data: {
        registrationId: registration.registrationId,
        productName: registration.productName,
        modelNumber: registration.modelNumber,
        serialNumber: registration.serialNumber,
        registrationStatus: registration.registrationStatus,
        qrCodeDataUrl,
        qrVerifyUrl
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 3. Admin Get All Registered Products with search, filters, pagination
 */
async function getRegistrations(req, res, next) {
  try {
    const {
      search,
      category,
      registrationStatus,
      warrantyStatus,
      source,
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
        { customerName: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q, mode: 'insensitive' } },
        { serialNumber: { contains: q, mode: 'insensitive' } },
        { productName: { contains: q, mode: 'insensitive' } },
        { modelNumber: { contains: q, mode: 'insensitive' } },
        { registrationId: { contains: q, mode: 'insensitive' } }
      ];
    }

    if (category) {
      where.category = { equals: category, mode: 'insensitive' };
    }

    if (registrationStatus) {
      where.registrationStatus = registrationStatus;
    }

    if (warrantyStatus) {
      where.warrantyStatus = warrantyStatus;
    }

    if (source) {
      where.source = source;
    }

    const [total, items] = await Promise.all([
      prisma.registeredProduct.count({ where }),
      prisma.registeredProduct.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: {
            select: {
              warrantyClaims: true,
              serviceHistories: true
            }
          }
        }
      })
    ]);

    // Recalculate dynamic warranty statuses
    const enrichedItems = items.map(item => {
      const currentDynamicStatus = calculateWarrantyStatus(item.warrantyStartDate, item.warrantyEndDate);
      return {
        ...item,
        warrantyStatus: currentDynamicStatus,
        qrVerifyUrl: `${FRONTEND_URL}/product/warranty/${item.qrCodeToken}`
      };
    });

    res.json({
      success: true,
      data: enrichedItems,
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
 * 4. Admin Get Single Registration Details
 */
async function getRegistrationById(req, res, next) {
  try {
    const { id } = req.params;

    const registration = await prisma.registeredProduct.findUnique({
      where: { id },
      include: {
        warrantyClaims: {
          orderBy: { createdAt: 'desc' }
        },
        serviceHistories: {
          orderBy: { serviceDate: 'desc' }
        },
        warrantyAuditLogs: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registered product not found.'
      });
    }

    const currentDynamicStatus = calculateWarrantyStatus(
      registration.warrantyStartDate,
      registration.warrantyEndDate
    );

    res.json({
      success: true,
      data: {
        ...registration,
        warrantyStatus: currentDynamicStatus,
        qrVerifyUrl: `${FRONTEND_URL}/product/warranty/${registration.qrCodeToken}`
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 5. Admin Update Registration Details
 */
async function updateRegistration(req, res, next) {
  try {
    const { id } = req.params;
    const {
      customerName,
      mobile,
      email,
      companyName,
      address,
      city,
      state,
      pinCode,
      productName,
      category,
      modelNumber,
      productDescription,
      productImage,
      invoiceNumber,
      dealerName,
      purchaseLocation
    } = req.body;

    const updated = await prisma.registeredProduct.update({
      where: { id },
      data: {
        customerName: customerName ? customerName.trim() : undefined,
        mobile: mobile ? mobile.trim() : undefined,
        email: email !== undefined ? (email ? email.trim() : null) : undefined,
        companyName: companyName !== undefined ? (companyName ? companyName.trim() : null) : undefined,
        address: address !== undefined ? (address ? address.trim() : null) : undefined,
        city: city !== undefined ? (city ? city.trim() : null) : undefined,
        state: state !== undefined ? (state ? state.trim() : null) : undefined,
        pinCode: pinCode !== undefined ? (pinCode ? pinCode.trim() : null) : undefined,
        productName: productName ? productName.trim() : undefined,
        category: category ? category.trim() : undefined,
        modelNumber: modelNumber ? modelNumber.trim() : undefined,
        productDescription: productDescription !== undefined ? (productDescription ? productDescription.trim() : null) : undefined,
        productImage: productImage !== undefined ? productImage : undefined,
        invoiceNumber: invoiceNumber !== undefined ? (invoiceNumber ? invoiceNumber.trim() : null) : undefined,
        dealerName: dealerName !== undefined ? (dealerName ? dealerName.trim() : null) : undefined,
        purchaseLocation: purchaseLocation !== undefined ? (purchaseLocation ? purchaseLocation.trim() : null) : undefined
      }
    });

    res.json({
      success: true,
      message: 'Registration details updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 6. Admin Approve / Reject Customer Registration
 */
async function updateRegistrationStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { registrationStatus, rejectionReason } = req.body;

    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(registrationStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Status must be APPROVED, REJECTED, or PENDING.'
      });
    }

    const updated = await prisma.registeredProduct.update({
      where: { id },
      data: {
        registrationStatus,
        rejectionReason: registrationStatus === 'REJECTED' ? (rejectionReason || 'Documents or serial number could not be verified') : null
      }
    });

    res.json({
      success: true,
      message: `Registration marked as ${registrationStatus}.`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 7. Admin Extend / Correct Warranty Dates with Audit Log
 */
async function updateWarrantyDates(req, res, next) {
  try {
    const { id } = req.params;
    const { newStartDate, newEndDate, reason } = req.body;

    if (!newStartDate || !newEndDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'New Start Date, New End Date, and a valid Reason are mandatory for warranty adjustment.'
      });
    }

    const startDt = new Date(newStartDate);
    const endDt = new Date(newEndDate);

    if (endDt <= startDt) {
      return res.status(400).json({
        success: false,
        message: 'Warranty Expiry Date must be strictly after the Warranty Start Date.'
      });
    }

    const existing = await prisma.registeredProduct.findUnique({
      where: { id }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found.'
      });
    }

    const adminName = req.admin ? req.admin.name : 'System Admin';
    const dynamicStatus = calculateWarrantyStatus(startDt, endDt);

    // Run transaction to update dates and record audit log
    const [updated, auditLog] = await prisma.$transaction([
      prisma.registeredProduct.update({
        where: { id },
        data: {
          warrantyStartDate: startDt,
          warrantyEndDate: endDt,
          warrantyStatus: dynamicStatus
        }
      }),
      prisma.warrantyAuditLog.create({
        data: {
          registeredProductId: id,
          previousStartDate: existing.warrantyStartDate,
          previousEndDate: existing.warrantyEndDate,
          newStartDate: startDt,
          newEndDate: endDt,
          reason: reason.trim(),
          adminName
        }
      })
    ]);

    res.json({
      success: true,
      message: 'Warranty dates adjusted and audit log recorded.',
      data: {
        registration: updated,
        auditLog
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 8. Public QR Code Verification endpoint: GET /api/registrations/verify/:token
 * NO customer PII is exposed!
 */
async function verifyQrCodeToken(req, res, next) {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({
        success: false,
        status: 'REGISTRATION_NOT_FOUND',
        message: 'Verification token is required.'
      });
    }

    const registration = await prisma.registeredProduct.findUnique({
      where: { qrCodeToken: token }
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        status: 'REGISTRATION_NOT_FOUND',
        message: 'Registration record not found for this QR code.'
      });
    }

    const dynamicStatus = calculateWarrantyStatus(
      registration.warrantyStartDate,
      registration.warrantyEndDate
    );

    // Formatted status response
    const statusText = dynamicStatus === 'EXPIRED' ? 'WARRANTY EXPIRED' : 'ACTIVE WARRANTY';

    // Strictly return only non-PII details
    res.json({
      success: true,
      status: statusText,
      data: {
        registrationId: registration.registrationId,
        productName: registration.productName,
        category: registration.category,
        modelNumber: registration.modelNumber,
        serialNumber: registration.serialNumber,
        productDescription: registration.productDescription,
        productImage: registration.productImage,
        registrationDate: registration.createdAt,
        warrantyStartDate: registration.warrantyStartDate,
        warrantyEndDate: registration.warrantyEndDate,
        warrantyDurationMonths: registration.warrantyDurationMonths,
        warrantyStatus: statusText,
        registrationStatus: registration.registrationStatus,
        isEligibleForClaim: registration.registrationStatus === 'APPROVED' && dynamicStatus !== 'EXPIRED'
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * 9. Public Lookup by Serial Number or Registration ID for Warranty Claim
 */
async function lookupForClaim(req, res, next) {
  try {
    const { identifier } = req.query;

    if (!identifier || !identifier.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid Serial Number or Registration ID.'
      });
    }

    const query = identifier.trim();

    const registration = await prisma.registeredProduct.findFirst({
      where: {
        OR: [
          { serialNumber: { equals: query, mode: 'insensitive' } },
          { registrationId: { equals: query, mode: 'insensitive' } },
          { qrCodeToken: { equals: query } }
        ]
      }
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'No registered product found matching the provided Serial Number or Registration ID. Please check the serial number and try again.'
      });
    }

    const dynamicStatus = calculateWarrantyStatus(
      registration.warrantyStartDate,
      registration.warrantyEndDate
    );

    res.json({
      success: true,
      data: {
        id: registration.id,
        registrationId: registration.registrationId,
        productName: registration.productName,
        category: registration.category,
        modelNumber: registration.modelNumber,
        serialNumber: registration.serialNumber,
        purchaseDate: registration.purchaseDate,
        warrantyStartDate: registration.warrantyStartDate,
        warrantyEndDate: registration.warrantyEndDate,
        warrantyStatus: dynamicStatus,
        registrationStatus: registration.registrationStatus,
        // Mask mobile and email for privacy: e.g. "98****1234"
        maskedMobile: registration.mobile ? registration.mobile.replace(/(\d{2})\d+(\d{4})/, '$1****$2') : '',
        maskedEmail: registration.email ? registration.email.replace(/(.{2})(.*)(?=@)/, '$1***') : ''
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  registerProductByAdmin,
  registerProductByPublic,
  getRegistrations,
  getRegistrationById,
  updateRegistration,
  updateRegistrationStatus,
  updateWarrantyDates,
  verifyQrCodeToken,
  lookupForClaim
};
