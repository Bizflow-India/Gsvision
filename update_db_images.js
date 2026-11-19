const prisma = require('./backend/src/config/db');

async function updateAllImages() {
  console.log('--- Updating Category & Product Images in PostgreSQL ---');

  // Category image updates
  const categoryImageMap = {
    'bullet-cameras': '/uploads/categories/hd-cam.jpg',
    'dome-cameras': '/uploads/categories/ip-cam.jpg',
    'solar-ptz-cameras': '/uploads/categories/wifi-cam.jpg',
    'power-supplies': '/uploads/categories/power.jpg',
    'poe-switches': '/uploads/categories/extender.jpg',
    'junction-boxes': '/uploads/categories/junction.jpg',
    'connectors-cables': '/uploads/categories/connectors.jpg',
    'recorders-racks': '/uploads/categories/rack.jpg'
  };

  for (const [slug, imgPath] of Object.entries(categoryImageMap)) {
    const updated = await prisma.category.updateMany({
      where: { slug },
      data: { imageUrl: imgPath }
    });
    console.log(`Updated Category ${slug} -> ${imgPath} (${updated.count} row)`);
  }

  // Product image updates
  const productImageMap = {
    'gs-vision-3mp-hd-color-bullet-camera': '/uploads/categories/hd-cam.jpg',
    'gs-vision-5mp-ultra-hd-bullet-camera': '/uploads/categories/hd-cam.jpg',
    'gs-vision-3mp-hd-color-dome-camera': '/uploads/categories/ip-cam.jpg',
    'gs-vision-4g-solar-ptz-360-camera': '/uploads/categories/wifi-cam.jpg',
    'gs-vision-8-channel-cctv-smps-power-supply': '/uploads/categories/power.jpg',
    'gs-vision-16-channel-cctv-smps-power-supply': '/uploads/categories/power.jpg',
    'gs-vision-8-port-smart-poe-switch': '/uploads/categories/extender.jpg',
    'gs-vision-weatherproof-4x4-deep-junction-box': '/uploads/categories/junction.jpg',
    'gs-vision-pure-copper-3-plus-1-cctv-cable-90m': '/uploads/categories/cables.jpg',
    'gs-vision-4u-wall-mount-dvr-rack': '/uploads/categories/rack.jpg'
  };

  for (const [slug, imgPath] of Object.entries(productImageMap)) {
    const prod = await prisma.product.findUnique({ where: { slug } });
    if (prod) {
      await prisma.product.update({
        where: { id: prod.id },
        data: { mainImage: imgPath }
      });
      // Also update ProductImage table
      await prisma.productImage.deleteMany({ where: { productId: prod.id } });
      await prisma.productImage.create({
        data: {
          productId: prod.id,
          imageUrl: imgPath,
          altText: prod.name,
          orderIndex: 1
        }
      });
      console.log(`Updated Product ${slug} -> ${imgPath}`);
    }
  }

  // Update Banners
  await prisma.banner.deleteMany({});
  await prisma.banner.createMany({
    data: [
      {
        title: 'Smart Vision.. Smart Security Systems',
        subtitle: 'Complete CCTV surveillance range, HD cameras, SMPS power supplies, and 200+ accessories with NO Minimum Order Quantity (No MOQ).',
        ctaText: 'Explore Products',
        ctaUrl: '/products',
        imageUrl: '/uploads/products/gs-vision-collection.png',
        orderIndex: 1,
        isActive: true
      },
      {
        title: 'Solar Powered 4G PTZ Security Cameras',
        subtitle: 'Continuous 360° outdoor surveillance without WiFi or AC power grid dependency. Built-in battery & solar panel.',
        ctaText: 'View Solar Cameras',
        ctaUrl: '/products?category=solar-ptz-cameras',
        imageUrl: '/uploads/categories/wifi-cam.jpg',
        orderIndex: 2,
        isActive: true
      },
      {
        title: 'High Performance CCTV SMPS & PoE Switches',
        subtitle: '100% pure copper transformer coils, overload and surge protection for uncompromised 24/7 system uptime.',
        ctaText: 'View Power & Network',
        ctaUrl: '/products?category=power-supplies',
        imageUrl: '/uploads/categories/power.jpg',
        orderIndex: 3,
        isActive: true
      }
    ]
  });
  console.log('Updated Banners');

  // Update Solutions
  const solutionImageMap = {
    'residential-villa-security': '/uploads/categories/hd-cam.jpg',
    'commercial-office-security': '/uploads/categories/ip-cam.jpg',
    'industrial-cctv-manufacturing': '/uploads/categories/cctv.png',
    'warehouse-logistics-security': '/uploads/categories/extender.jpg',
    'shop-retail-surveillance': '/uploads/categories/ip-cam.jpg',
    'solar-4g-remote-sites': '/uploads/categories/wifi-cam.jpg'
  };

  for (const [slug, imgPath] of Object.entries(solutionImageMap)) {
    await prisma.solution.updateMany({
      where: { slug },
      data: { imageUrl: imgPath }
    });
    console.log(`Updated Solution ${slug} -> ${imgPath}`);
  }

  console.log('--- Database Image Paths Updated Successfully! ---');
  await prisma.$disconnect();
}

updateAllImages().catch(console.error);
