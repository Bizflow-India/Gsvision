const prisma = require('../config/db');

// Submit product enquiry
exports.submitProductEnquiry = async (req, res, next) => {
  try {
    const { productId, fullName, email, mobile, companyName, quantity, message } = req.body;

    if (!fullName || !mobile || !message) {
      return res.status(400).json({
        success: false,
        message: 'Full Name, Mobile Number, and Message are required fields.'
      });
    }

    const enquiry = await prisma.productEnquiry.create({
      data: {
        productId: productId || null,
        fullName: fullName.trim(),
        email: email ? email.trim() : '',
        mobile: mobile.trim(),
        companyName: companyName ? companyName.trim() : null,
        quantity: quantity ? parseInt(quantity) : 1,
        message: message.trim()
      },
      include: {
        product: { select: { id: true, name: true, modelNumber: true } }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your enquiry! Our security specialist will contact you shortly.',
      enquiry
    });
  } catch (error) {
    next(error);
  }
};

// Submit general / contact enquiry
exports.submitContactEnquiry = async (req, res, next) => {
  try {
    const { fullName, email, mobile, companyName, subject, message } = req.body;

    if (!fullName || !mobile || !message) {
      return res.status(400).json({
        success: false,
        message: 'Full Name, Mobile Number, and Message are required.'
      });
    }

    const enquiry = await prisma.contactEnquiry.create({
      data: {
        fullName: fullName.trim(),
        email: email ? email.trim() : '',
        mobile: mobile.trim(),
        companyName: companyName ? companyName.trim() : null,
        subject: subject ? subject.trim() : 'General Security Query',
        message: message.trim()
      }
    });

    res.status(201).json({
      success: true,
      message: 'Your message has been sent successfully. We will get back to you soon!',
      enquiry
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all enquiries
exports.getAllEnquiries = async (req, res, next) => {
  try {
    const { type = 'product', status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    if (type === 'contact') {
      const where = status ? { status } : {};
      const [total, enquiries] = await Promise.all([
        prisma.contactEnquiry.count({ where }),
        prisma.contactEnquiry.findMany({
          where,
          skip,
          take,
          orderBy: { createdAt: 'desc' }
        })
      ]);
      return res.json({
        success: true,
        type: 'contact',
        enquiries,
        pagination: { total, page: parseInt(page), pages: Math.ceil(total / take) }
      });
    }

    // Default to product enquiries
    const where = status ? { status } : {};
    const [total, enquiries] = await Promise.all([
      prisma.productEnquiry.count({ where }),
      prisma.productEnquiry.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: { id: true, name: true, modelNumber: true, mainImage: true }
          }
        }
      })
    ]);

    res.json({
      success: true,
      type: 'product',
      enquiries,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / take) }
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Update enquiry status
exports.updateEnquiryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type = 'product', status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required.' });
    }

    if (type === 'contact') {
      const updated = await prisma.contactEnquiry.update({
        where: { id },
        data: { status }
      });
      return res.json({ success: true, message: 'Contact enquiry status updated.', enquiry: updated });
    }

    const updated = await prisma.productEnquiry.update({
      where: { id },
      data: { status }
    });

    res.json({ success: true, message: 'Product enquiry status updated.', enquiry: updated });
  } catch (error) {
    next(error);
  }
};

// Admin: Delete enquiry
exports.deleteEnquiry = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type = 'product' } = req.query;

    if (type === 'contact') {
      await prisma.contactEnquiry.delete({ where: { id } });
    } else {
      await prisma.productEnquiry.delete({ where: { id } });
    }

    res.json({ success: true, message: 'Enquiry deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
