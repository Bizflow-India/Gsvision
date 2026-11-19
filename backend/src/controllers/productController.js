const prisma = require('../config/db');
const slugify = require('slugify');

exports.getAllProducts = async (req, res, next) => {
  try {
    const {
      category,
      search,
      featured,
      isNew,
      sort,
      page = 1,
      limit = 20,
      includeInactive
    } = req.query;

    const where = {};

    if (includeInactive !== 'true') {
      where.isActive = true;
    }

    if (category) {
      where.category = { slug: category };
    }

    if (featured === 'true') {
      where.isFeatured = true;
    }

    if (isNew === 'true') {
      where.isNew = true;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { modelNumber: { contains: search, mode: 'insensitive' } },
        { shortDescription: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    let orderBy = { createdAt: 'desc' };
    if (sort === 'name_asc') orderBy = { name: 'asc' };
    if (sort === 'name_desc') orderBy = { name: 'desc' };
    if (sort === 'price_asc') orderBy = { price: 'asc' };
    if (sort === 'price_desc') orderBy = { price: 'desc' };
    if (sort === 'model') orderBy = { modelNumber: 'asc' };

    const take = parseInt(limit);
    const skip = (parseInt(page) - 1) * take;

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        take,
        skip,
        orderBy,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { orderIndex: 'asc' } },
          specifications: { orderBy: { orderIndex: 'asc' } }
        }
      })
    ]);

    res.json({
      success: true,
      products,
      pagination: {
        total,
        page: parseInt(page),
        limit: take,
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        subcategory: true,
        images: { orderBy: { orderIndex: 'asc' } },
        specifications: { orderBy: { orderIndex: 'asc' } }
      }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.'
      });
    }

    // Related products in the same category
    const relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true
      },
      take: 4,
      include: {
        category: { select: { name: true, slug: true } },
        specifications: { take: 3 }
      }
    });

    res.json({
      success: true,
      product,
      relatedProducts
    });
  } catch (error) {
    next(error);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const {
      name,
      categoryId,
      subcategoryId,
      modelNumber,
      shortDescription,
      description,
      mainImage,
      price,
      showPrice,
      isFeatured,
      isNew,
      stockStatus,
      datasheetUrl,
      seoTitle,
      seoDescription,
      isActive,
      specifications,
      images
    } = req.body;

    if (!name || !categoryId || !modelNumber) {
      return res.status(400).json({
        success: false,
        message: 'Product name, category ID, and model number are required.'
      });
    }

    const slug = slugify(`${name}-${modelNumber}`, { lower: true, strict: true });

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        modelNumber,
        categoryId,
        subcategoryId: subcategoryId || null,
        shortDescription,
        description: description || shortDescription || name,
        mainImage: mainImage || '/assets/categories/cctv.png',
        price: price ? parseFloat(price) : null,
        showPrice: Boolean(showPrice),
        isFeatured: Boolean(isFeatured),
        isNew: Boolean(isNew),
        stockStatus: stockStatus || 'in_stock',
        datasheetUrl,
        seoTitle: seoTitle || name,
        seoDescription: seoDescription || shortDescription,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        specifications: {
          create: (specifications || []).map((s, idx) => ({
            specKey: s.specKey || s.name,
            specValue: s.specValue || s.value,
            orderIndex: idx + 1
          }))
        },
        images: {
          create: (images || [mainImage || '/assets/categories/cctv.png']).map((img, idx) => ({
            imageUrl: typeof img === 'string' ? img : img.imageUrl,
            altText: name,
            orderIndex: idx + 1
          }))
        }
      },
      include: {
        category: true,
        specifications: true,
        images: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      categoryId,
      subcategoryId,
      modelNumber,
      shortDescription,
      description,
      mainImage,
      price,
      showPrice,
      isFeatured,
      isNew,
      stockStatus,
      datasheetUrl,
      seoTitle,
      seoDescription,
      isActive,
      specifications,
      images
    } = req.body;

    const data = {};
    if (name) data.name = name;
    if (modelNumber) data.modelNumber = modelNumber;
    if (name || modelNumber) {
      data.slug = slugify(`${name || ''}-${modelNumber || ''}`, { lower: true, strict: true });
    }
    if (categoryId) data.categoryId = categoryId;
    if (subcategoryId !== undefined) data.subcategoryId = subcategoryId || null;
    if (shortDescription !== undefined) data.shortDescription = shortDescription;
    if (description !== undefined) data.description = description;
    if (mainImage !== undefined) data.mainImage = mainImage;
    if (price !== undefined) data.price = price ? parseFloat(price) : null;
    if (showPrice !== undefined) data.showPrice = Boolean(showPrice);
    if (isFeatured !== undefined) data.isFeatured = Boolean(isFeatured);
    if (isNew !== undefined) data.isNew = Boolean(isNew);
    if (stockStatus !== undefined) data.stockStatus = stockStatus;
    if (datasheetUrl !== undefined) data.datasheetUrl = datasheetUrl;
    if (seoTitle !== undefined) data.seoTitle = seoTitle;
    if (seoDescription !== undefined) data.seoDescription = seoDescription;
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    // Update specifications if provided
    if (specifications && Array.isArray(specifications)) {
      await prisma.productSpecification.deleteMany({ where: { productId: id } });
      await prisma.productSpecification.createMany({
        data: specifications.map((s, idx) => ({
          productId: id,
          specKey: s.specKey || s.name,
          specValue: s.specValue || s.value,
          orderIndex: idx + 1
        }))
      });
    }

    // Update images if provided
    if (images && Array.isArray(images)) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      await prisma.productImage.createMany({
        data: images.map((img, idx) => ({
          productId: id,
          imageUrl: typeof img === 'string' ? img : img.imageUrl,
          altText: name || 'Product image',
          orderIndex: idx + 1
        }))
      });
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data,
      include: {
        category: true,
        specifications: true,
        images: true
      }
    });

    res.json({
      success: true,
      message: 'Product updated successfully.',
      product: updatedProduct
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.product.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Product deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};
