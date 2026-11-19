const prisma = require('../config/db');

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await prisma.websiteSetting.findFirst();
    if (!settings) {
      settings = await prisma.websiteSetting.create({
        data: {
          id: 'default-settings',
          siteName: 'GS Vision - Smart Vision, Smart Security',
          tagline: 'Smart Vision, Smart Security Systems',
          phone: '+91 83082 09470',
          whatsappNumber: '918308209470',
          email: 'sales@gsvision.com',
          supportEmail: 'contact@gsvision.com',
          address: 'Orange Corner, Sangamner, Dist. Ahilyanagar, Maharashtra - 422605',
          workingHours: 'Mon - Sat: 9:30 AM - 7:30 PM'
        }
      });
    }

    const banners = await prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: 'asc' }
    });

    res.json({
      success: true,
      settings,
      banners
    });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const existing = await prisma.websiteSetting.findFirst();
    const id = existing ? existing.id : 'default-settings';

    const updated = await prisma.websiteSetting.upsert({
      where: { id },
      update: req.body,
      create: { id, ...req.body }
    });

    res.json({
      success: true,
      message: 'Website settings updated successfully.',
      settings: updated
    });
  } catch (error) {
    next(error);
  }
};

exports.getBanners = async (req, res, next) => {
  try {
    const { includeInactive } = req.query;
    const where = includeInactive === 'true' ? {} : { isActive: true };

    const banners = await prisma.banner.findMany({
      where,
      orderBy: { orderIndex: 'asc' }
    });

    res.json({
      success: true,
      banners
    });
  } catch (error) {
    next(error);
  }
};

exports.createBanner = async (req, res, next) => {
  try {
    const banner = await prisma.banner.create({
      data: req.body
    });

    res.status(201).json({
      success: true,
      message: 'Banner created successfully.',
      banner
    });
  } catch (error) {
    next(error);
  }
};

exports.updateBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updated = await prisma.banner.update({
      where: { id },
      data: req.body
    });

    res.json({
      success: true,
      message: 'Banner updated successfully.',
      banner: updated
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.banner.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Banner deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

exports.getAdminDashboardStats = async (req, res, next) => {
  try {
    const [
      totalProducts,
      totalCategories,
      totalSolutions,
      newProductEnquiries,
      newContactEnquiries,
      recentEnquiries
    ] = await Promise.all([
      prisma.product.count(),
      prisma.category.count(),
      prisma.solution.count(),
      prisma.productEnquiry.count({ where: { status: 'NEW' } }),
      prisma.contactEnquiry.count({ where: { status: 'NEW' } }),
      prisma.productEnquiry.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { product: { select: { name: true, modelNumber: true } } }
      })
    ]);

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalCategories,
        totalSolutions,
        newProductEnquiries,
        newContactEnquiries,
        totalNewEnquiries: newProductEnquiries + newContactEnquiries
      },
      recentEnquiries
    });
  } catch (error) {
    next(error);
  }
};
