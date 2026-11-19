const prisma = require('../config/db');
const slugify = require('slugify');

exports.getAllSolutions = async (req, res, next) => {
  try {
    const { includeInactive } = req.query;
    const where = includeInactive === 'true' ? {} : { isActive: true };

    const solutions = await prisma.solution.findMany({
      where,
      orderBy: { orderIndex: 'asc' },
      include: {
        solutionProducts: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                modelNumber: true,
                mainImage: true,
                shortDescription: true
              }
            }
          }
        }
      }
    });

    res.json({
      success: true,
      solutions
    });
  } catch (error) {
    next(error);
  }
};

exports.getSolutionBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const solution = await prisma.solution.findUnique({
      where: { slug },
      include: {
        solutionProducts: {
          include: {
            product: {
              include: {
                category: true,
                specifications: { take: 4 }
              }
            }
          }
        }
      }
    });

    if (!solution) {
      return res.status(404).json({
        success: false,
        message: 'Solution not found.'
      });
    }

    res.json({
      success: true,
      solution
    });
  } catch (error) {
    next(error);
  }
};

exports.createSolution = async (req, res, next) => {
  try {
    const { title, summary, description, icon, imageUrl, keyPoints, orderIndex, isActive, productIds } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required.' });
    }

    const slug = slugify(title, { lower: true, strict: true });

    const solution = await prisma.solution.create({
      data: {
        title,
        slug,
        summary: summary || title,
        description,
        icon: icon || 'Shield',
        imageUrl: imageUrl || '/assets/categories/cctv.png',
        keyPoints: Array.isArray(keyPoints) ? JSON.stringify(keyPoints) : (keyPoints || '[]'),
        orderIndex: orderIndex ? parseInt(orderIndex) : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        solutionProducts: {
          create: (productIds || []).map(pid => ({ productId: pid }))
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Solution created successfully.',
      solution
    });
  } catch (error) {
    next(error);
  }
};

exports.updateSolution = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, summary, description, icon, imageUrl, keyPoints, orderIndex, isActive, productIds } = req.body;

    const data = {};
    if (title) {
      data.title = title;
      data.slug = slugify(title, { lower: true, strict: true });
    }
    if (summary !== undefined) data.summary = summary;
    if (description !== undefined) data.description = description;
    if (icon !== undefined) data.icon = icon;
    if (imageUrl !== undefined) data.imageUrl = imageUrl;
    if (keyPoints !== undefined) {
      data.keyPoints = Array.isArray(keyPoints) ? JSON.stringify(keyPoints) : keyPoints;
    }
    if (orderIndex !== undefined) data.orderIndex = parseInt(orderIndex);
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    if (productIds && Array.isArray(productIds)) {
      await prisma.solutionProduct.deleteMany({ where: { solutionId: id } });
      data.solutionProducts = {
        create: productIds.map(pid => ({ productId: pid }))
      };
    }

    const updated = await prisma.solution.update({
      where: { id },
      data
    });

    res.json({
      success: true,
      message: 'Solution updated successfully.',
      solution: updated
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteSolution = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.solution.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Solution deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};
