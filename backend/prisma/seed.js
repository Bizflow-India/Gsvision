const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting GS Vision Database Seeding ---');

  // 1. Create Default Admin
  const adminPassword = await bcrypt.hash('Admin@GsVision2026', 10);
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@gsvision.com' },
    update: {},
    create: {
      name: 'GS Vision Master Admin',
      email: 'admin@gsvision.com',
      passwordHash: adminPassword,
      role: 'SUPER_ADMIN'
    }
  });
  console.log('Seeded Admin:', admin.email);

  // 2. Seed Website Settings
  const settings = await prisma.websiteSetting.upsert({
    where: { id: 'default-settings' },
    update: {},
    create: {
      id: 'default-settings',
      siteName: 'GS Vision - Smart Vision, Smart Security',
      tagline: 'Smart Vision, Smart Security Systems',
      phone: '+91 83082 09470',
      whatsappNumber: '918308209470',
      email: 'sales@gsvision.com',
      supportEmail: 'contact@gsvision.com',
      address: 'Orange Corner, Sangamner, Dist. Ahilyanagar, Maharashtra - 422605',
      workingHours: 'Mon - Sat: 9:30 AM - 7:30 PM (Sunday Closed)',
      metaTitle: 'GS Vision - Smart Vision.. Smart Security | CCTV & Surveillance Solutions',
      metaDesc: 'GS Vision offers premium HD Bullet, Dome, PTZ, Fisheye, Solar 4G CCTV cameras, high performance SMPS power supplies, smart PoE switches, and CAT6 networking infrastructure.'
    }
  });
  console.log('Seeded Website Settings');

  // 3. Seed Banners
  await prisma.banner.deleteMany({});
  await prisma.banner.createMany({
    data: [
      {
        title: 'Smart Vision.. Smart Security Systems',
        subtitle: 'Complete CCTV surveillance range, HD cameras, SMPS power supplies, and 200+ accessories with NO Minimum Order Quantity (No MOQ).',
        ctaText: 'Explore Catalogue',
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
  console.log('Seeded Banners');

  // 4. Seed Categories
  const categoriesData = [
    {
      name: 'HD Bullet Cameras',
      slug: 'bullet-cameras',
      description: 'Rugged outdoor weatherproof bullet cameras with full-color night vision, audio capture, and long-range optical clarity.',
      imageUrl: '/uploads/categories/hd-cam.jpg',
      icon: 'Shield',
      orderIndex: 1
    },
    {
      name: 'HD Dome Cameras',
      slug: 'dome-cameras',
      description: 'Discreet indoor and outdoor dome surveillance cameras with wide angle lenses, built-in microphones, and vandal-resistant casing.',
      imageUrl: '/uploads/categories/ip-cam.jpg',
      icon: 'Eye',
      orderIndex: 2
    },
    {
      name: 'Solar 4G PTZ Cameras',
      slug: 'solar-ptz-cameras',
      description: 'Completely wire-free standalone security cameras powered by monocrystalline solar panels and 4G SIM connectivity.',
      imageUrl: '/uploads/categories/wifi-cam.jpg',
      icon: 'Sun',
      orderIndex: 3
    },
    {
      name: 'CCTV Power Supplies (SMPS)',
      slug: 'power-supplies',
      description: 'Enterprise grade regulated CCTV power units (4, 8, 16 Channel) with pure copper transformers and short-circuit protection.',
      imageUrl: '/uploads/categories/power.jpg',
      icon: 'Zap',
      orderIndex: 4
    },
    {
      name: 'Smart PoE Switches',
      slug: 'poe-switches',
      description: 'Fast Ethernet and Gigabit PoE switches with 250m extended transmission mode and smart power watchdog.',
      imageUrl: '/uploads/categories/extender.jpg',
      icon: 'Network',
      orderIndex: 5
    },
    {
      name: 'Junction Boxes & Mounts',
      slug: 'junction-boxes',
      description: 'Heavy-duty ABS weatherproof 4x4 junction boxes, bracket mounts, and pole adapters for clean CCTV cable concealing.',
      imageUrl: '/uploads/categories/junction.jpg',
      icon: 'Box',
      orderIndex: 6
    },
    {
      name: 'BNC / DC Connectors & 3+1 Wire',
      slug: 'connectors-cables',
      description: 'High conductivity pure copper pin gold BNC connectors, molded DC jacks, and low-loss 3+1 CCTV copper cables.',
      imageUrl: '/uploads/categories/connectors.jpg',
      icon: 'Cable',
      orderIndex: 7
    },
    {
      name: 'DVR / NVR Recorders & Racks',
      slug: 'recorders-racks',
      description: 'H.265+ digital and network video recorders, alongside 2U, 4U, and 6U lockable wall-mount DVR equipment racks.',
      imageUrl: '/uploads/categories/rack.jpg',
      icon: 'Server',
      orderIndex: 8
    }
  ];

  const categoryMap = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat
    });
    categoryMap[cat.slug] = created.id;
  }
  console.log('Seeded Categories:', Object.keys(categoryMap).length);

  // 5. Seed Products with Specifications
  const productsData = [
    {
      categoryId: categoryMap['bullet-cameras'],
      name: 'GS Vision 3MP HD Color Bullet Camera',
      slug: 'gs-vision-3mp-hd-color-bullet-camera',
      modelNumber: 'GS-B300-CLR',
      shortDescription: '3MP Full HD All DVR Supported Outdoor Bullet Camera with Full-Color Night Vision and In-Built Mic.',
      description: 'The GS Vision GS-B300-CLR is a commercial-grade 3MP outdoor bullet surveillance camera engineered for crystal-clear 24/7 video security. Featuring ultra-low light sensors and high-intensity warm dual light LEDs, it captures vibrant full-color video even in pitch-black darkness. Designed with universal 4-in-1 video output (AHD, HD-TVI, HD-CVI, CVBS), it integrates seamlessly with any existing DVR brand like CP Plus, Hikvision, Dahua, and GS Vision.',
      mainImage: '/uploads/categories/hd-cam.jpg',
      price: 1350.00,
      showPrice: false,
      isFeatured: true,
      isNew: true,
      stockStatus: 'in_stock',
      seoTitle: 'GS Vision 3MP HD Color Bullet Camera with Audio | GS-B300-CLR',
      seoDescription: 'Buy GS-B300-CLR 3MP full color night vision bullet camera with embedded microphone and universal DVR support from GS Vision.',
      specs: [
        { specKey: 'Resolution', specValue: '3 Megapixel (2048 x 1536)' },
        { specKey: 'Lens', specValue: '3.6 mm High Definition Fixed Lens' },
        { specKey: 'Color Vision', specValue: 'Full HD True Color Night Vision' },
        { specKey: 'Audio', specValue: 'In-Built High Sensitivity Microphone' },
        { specKey: 'IR / Warm Light Distance', specValue: 'Up to 25–30 Meters' },
        { specKey: 'DVR Compatibility', specValue: 'Universal All DVR Supported (TVI/AHD/CVI/CVBS)' },
        { specKey: 'Weatherproof Rating', specValue: 'IP66 Weatherproof Metal Housing' },
        { specKey: 'Power Supply', specValue: 'DC 12V (+/- 10%)' },
        { specKey: 'Warranty', specValue: '2 Years Manufacturer Replacement Warranty' }
      ]
    },
    {
      categoryId: categoryMap['bullet-cameras'],
      name: 'GS Vision 5MP Ultra HD Outdoor Bullet Camera',
      slug: 'gs-vision-5mp-ultra-hd-bullet-camera',
      modelNumber: 'GS-B500-PRO',
      shortDescription: '5MP Ultra HD Bullet Camera with Smart Hybrid Light and Two-Way Audio Capability.',
      description: 'Engineered for high-security perimeters, bank surroundings, and industrial yards. The GS-B500-PRO delivers ultra-crisp 5MP imagery, wide dynamic range (WDR) to handle backlit scenes, and dual-light illumination switching between IR and full-color when motion is detected.',
      mainImage: '/uploads/categories/hd-cam.jpg',
      price: 1850.00,
      showPrice: false,
      isFeatured: true,
      isNew: false,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Resolution', specValue: '5 Megapixel Ultra HD' },
        { specKey: 'Lens', specValue: '3.6 mm / 2.8 mm Wide Angle' },
        { specKey: 'Night Vision', specValue: 'Smart Dual Light (IR + White LEDs) up to 35m' },
        { specKey: 'Audio', specValue: 'Integrated Audio Over Coaxial Cable' },
        { specKey: 'Housing', specValue: 'Vandal-proof & IP67 Rated Metal Enclosure' },
        { specKey: 'DVR Support', specValue: 'Compatible with all 5MP / 4K DVRs' },
        { specKey: 'Operating Temp', specValue: '-30°C to +60°C' },
        { specKey: 'Warranty', specValue: '2 Years Comprehensive Warranty' }
      ]
    },
    {
      categoryId: categoryMap['dome-cameras'],
      name: 'GS Vision 3MP HD Color Dome Camera',
      slug: 'gs-vision-3mp-hd-color-dome-camera',
      modelNumber: 'GS-D300-CLR',
      shortDescription: '3MP Indoor Full Color Dome Camera with In-Built Audio Microphone and Wide Angle Viewing.',
      description: 'The GS-D300-CLR is ideal for retail shops, offices, residential living rooms, and classroom monitoring. With its compact dome form factor, high-clarity microphone, and warm light LEDs, it provides discreet yet highly visible full-color surveillance without blind spots.',
      mainImage: '/uploads/categories/ip-cam.jpg',
      price: 1250.00,
      showPrice: false,
      isFeatured: true,
      isNew: true,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Resolution', specValue: '3 Megapixel High Definition' },
        { specKey: 'Lens', specValue: '2.8 mm Wide Viewing Angle (105° FOV)' },
        { specKey: 'Audio', specValue: 'In-Built High Fidelity Microphone' },
        { specKey: 'Night Vision', specValue: 'Full-Color 24/7 Night Vision up to 20m' },
        { specKey: 'Form Factor', specValue: 'Compact Indoor Aesthetic Dome' },
        { specKey: 'Compatibility', specValue: 'Universal 4-in-1 Analog HD (All DVRs)' },
        { specKey: 'Power', specValue: '12V DC, 0.4A Low Power Consumption' },
        { specKey: 'Warranty', specValue: '2 Years Warranty' }
      ]
    },
    {
      categoryId: categoryMap['solar-ptz-cameras'],
      name: 'GS Vision 4G Solar PTZ 360° Outdoor Camera',
      slug: 'gs-vision-4g-solar-ptz-360-camera',
      modelNumber: 'GS-SOLAR-4G-PTZ',
      shortDescription: 'Standalone 4G SIM Powered Solar CCTV Camera with 360° Pan-Tilt-Zoom and Two-Way Audio.',
      description: 'The ultimate zero-wire security solution for construction sites, agriculture farms, remote warehouses, and bungalows. Requires no electrical wiring and no WiFi connection. Equipped with a high-efficiency monocrystalline solar panel, long-life lithium battery pack, 4G LTE SIM slot, and dual lens panoramic PTZ tracking.',
      mainImage: '/uploads/categories/wifi-cam.jpg',
      price: 4999.00,
      showPrice: false,
      isFeatured: true,
      isNew: true,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Connectivity', specValue: '4G LTE SIM Card (Jio, Airtel, Vi Supported)' },
        { specKey: 'Power Source', specValue: '8W Monocrystalline Solar Panel + 12000mAh Battery' },
        { specKey: 'PTZ Range', specValue: '355° Horizontal Pan & 90° Vertical Tilt' },
        { specKey: 'Resolution', specValue: '3MP Full HD + Dual Lens Digital Zoom' },
        { specKey: 'Audio', specValue: 'Two-Way Audio Talkback with Speaker & Mic' },
        { specKey: 'Storage', specValue: 'MicroSD Card up to 128GB + Cloud Support' },
        { specKey: 'Motion Sensor', specValue: 'PIR Human Detection with Instant Mobile App Alert' },
        { specKey: 'App Support', specValue: 'Android & iOS Mobile Live Viewing' },
        { specKey: 'Warranty', specValue: '1 Year Warranty' }
      ]
    },
    {
      categoryId: categoryMap['power-supplies'],
      name: 'GS Vision 8 Channel CCTV Power Supply (SMPS)',
      slug: 'gs-vision-8-channel-cctv-smps-power-supply',
      modelNumber: 'GS-SMPS-8CH',
      shortDescription: 'Enterprise 8-Channel 12V 10A CCTV SMPS with 100% Pure Copper Transformer.',
      description: 'Professional grade regulated 8-channel CCTV SMPS power supply. Built with 100% pure copper coils, premium capacitors, individual PTC fuse protection per channel, and thermal overload cutoff. Ensures zero video hum, zero ripple, and stable power across long cable runs.',
      mainImage: '/uploads/categories/power.jpg',
      price: 750.00,
      showPrice: false,
      isFeatured: true,
      isNew: false,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Channels', specValue: '8 Output Channels' },
        { specKey: 'Output Voltage', specValue: '12V DC Regulated (+/- 5%)' },
        { specKey: 'Output Current', specValue: '10 Amperes Total' },
        { specKey: 'Coil Material', specValue: '100% Pure Electrolytic Copper' },
        { specKey: 'Protection', specValue: 'Short Circuit, Overload, Surge & Thermal Cutoff' },
        { specKey: 'Input Voltage', specValue: '150V - 285V AC (Wide Indian Voltage Range)' },
        { specKey: 'Enclosure', specValue: 'Perforated Heavy Duty Metal Case with LED Indication' },
        { specKey: 'Warranty', specValue: '2 Years Replacement Guarantee' }
      ]
    },
    {
      categoryId: categoryMap['power-supplies'],
      name: 'GS Vision 16 Channel CCTV Power Supply (SMPS)',
      slug: 'gs-vision-16-channel-cctv-smps-power-supply',
      modelNumber: 'GS-SMPS-16CH',
      shortDescription: 'Heavy-Duty 16-Channel 12V 20A CCTV SMPS for Large Commercial Installations.',
      description: 'Industrial grade 16-channel CCTV SMPS designed for large campuses, apartment complexes, and factories. Built with high amperage dual transformers, active cooling fan, and auto-reset fuses for uninterrupted operation.',
      mainImage: '/uploads/categories/power.jpg',
      price: 1350.00,
      showPrice: false,
      isFeatured: false,
      isNew: false,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Channels', specValue: '16 Individual Channel Terminals' },
        { specKey: 'Output', specValue: '12V DC, 20 Amperes Max' },
        { specKey: 'Transformer', specValue: 'Dual Heavy Copper Transformers' },
        { specKey: 'Cooling', specValue: 'Built-in Low Noise Cooling Fan' },
        { specKey: 'Warranty', specValue: '2 Years Warranty' }
      ]
    },
    {
      categoryId: categoryMap['poe-switches'],
      name: 'GS Vision 8-Port Smart PoE Switch with 2 Gigabit Uplink',
      slug: 'gs-vision-8-port-smart-poe-switch',
      modelNumber: 'GS-POE-082G',
      shortDescription: '8-Port 10/100M PoE + 2 Gigabit Uplink Switch with 250m Extended Range Mode.',
      description: 'Smart PoE network switch engineered specifically for IP CCTV surveillance. Delivers up to 30W IEEE 802.3af/at power per port. Includes a dedicated one-key extend switch enabling data and power transmission up to 250 meters over CAT6 cable without signal degradation.',
      mainImage: '/uploads/categories/extender.jpg',
      price: 2450.00,
      showPrice: false,
      isFeatured: true,
      isNew: true,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'PoE Ports', specValue: '8 x 10/100 Mbps RJ45 Ports' },
        { specKey: 'Uplink Ports', specValue: '2 x 10/100/1000 Mbps Gigabit Uplink Ports' },
        { specKey: 'PoE Standard', specValue: 'IEEE 802.3af / IEEE 802.3at (Auto Detect)' },
        { specKey: 'Total PoE Budget', specValue: '120 Watts' },
        { specKey: 'Extended Mode', specValue: 'Support 250 Meters Long Range Transmission' },
        { specKey: 'VLAN Support', specValue: 'Port Isolation Switch to Prevent Broadcast Storms' },
        { specKey: 'Surge Immunity', specValue: '6KV Lightning and ESD Protection' },
        { specKey: 'Warranty', specValue: '2 Years Warranty' }
      ]
    },
    {
      categoryId: categoryMap['junction-boxes'],
      name: 'GS Vision Weatherproof 4x4 Deep CCTV Junction Box',
      slug: 'gs-vision-weatherproof-4x4-deep-junction-box',
      modelNumber: 'GS-JB-4X4',
      shortDescription: 'Heavy-Duty Waterproof ABS 4x4 Junction Box with Rubber Grommets and Brass Screws.',
      description: 'Manufactured from high-grade virgin ABS plastic with UV stabilization. Designed to protect camera BNC/DC connectors, baluns, and wire splices from rainwater, dust, and insects. Universal mounting holes align with bullet and dome camera bases.',
      mainImage: '/uploads/categories/junction.jpg',
      price: 65.00,
      showPrice: false,
      isFeatured: false,
      isNew: false,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Size', specValue: '4 x 4 Inches (Deep Enclosure)' },
        { specKey: 'Material', specValue: 'High Impact UV-Stabilized ABS Plastic' },
        { specKey: 'Protection', specValue: 'IP65 Dust & Water Jet Resistant' },
        { specKey: 'Grommets', specValue: 'Rubber Cable Entry Plugs Included' },
        { specKey: 'Hardware', specValue: 'Corrosion-Resistant Screws Included' }
      ]
    },
    {
      categoryId: categoryMap['connectors-cables'],
      name: 'GS Vision Pure Copper 3+1 CCTV Cable (90 Meters Roll)',
      slug: 'gs-vision-pure-copper-3-plus-1-cctv-cable-90m',
      modelNumber: 'GS-CBL-31-90M',
      shortDescription: '90m High Conductivity 3+1 Pure Copper CCTV Cable with Heavy PVC Sheathing.',
      description: 'Premium CCTV composite cable combining 1 solid copper coaxial conductor for HD video signal with 3 stranded copper conductors for DC power and audio. Low attenuation guarantees zero signal loss and flicker-free video up to 100 meters.',
      mainImage: '/uploads/categories/cables.jpg',
      price: 1100.00,
      showPrice: false,
      isFeatured: false,
      isNew: false,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Length', specValue: '90 Meters (Full Meter Guaranteed)' },
        { specKey: 'Conductor', specValue: '100% Electrolytic Solid Copper' },
        { specKey: 'Shielding', specValue: 'Bonded Aluminum Mylar + High Density Copper Braiding' },
        { specKey: 'Insulation', specValue: 'Flame Retardant PVC Outer Jacket' },
        { specKey: 'Suitability', specValue: 'Indoor & Outdoor Conduit Routing' }
      ]
    },
    {
      categoryId: categoryMap['recorders-racks'],
      name: 'GS Vision 4U Heavy Lockable Wall-Mount DVR Rack',
      slug: 'gs-vision-4u-wall-mount-dvr-rack',
      modelNumber: 'GS-RCK-4U',
      shortDescription: '4U Sturdy Metal Enclosure with Glass Door, Cable Entry, and 3-Socket Power Strip.',
      description: 'Safeguard your DVR/NVR recorders, SMPS, and routers against tampering and theft. Fabricated from precision cold-rolled steel with electrostatic powder coating, toughened glass front door, lock with keys, and built-in electrical power distribution unit.',
      mainImage: '/uploads/categories/rack.jpg',
      price: 1450.00,
      showPrice: false,
      isFeatured: false,
      isNew: false,
      stockStatus: 'in_stock',
      specs: [
        { specKey: 'Rack Size', specValue: '4U Height Standard Wall Mount' },
        { specKey: 'Sheet Metal', specValue: 'Cold Rolled Steel (0.8mm Thickness)' },
        { specKey: 'Door', specValue: 'Toughened Glass Front Door with Lock & 2 Keys' },
        { specKey: 'Accessories', specValue: 'Built-in 3-Pin Power Strip + Mounting Hardware' },
        { specKey: 'Ventilation', specValue: 'Side Louver Vents with Fan Cutout' }
      ]
    }
  ];

  for (const prod of productsData) {
    const { specs, ...pData } = prod;
    const createdProduct = await prisma.product.upsert({
      where: { slug: pData.slug },
      update: pData,
      create: pData
    });

    // Delete existing specs and recreate
    await prisma.productSpecification.deleteMany({ where: { productId: createdProduct.id } });
    if (specs && specs.length > 0) {
      await prisma.productSpecification.createMany({
        data: specs.map((s, idx) => ({
          productId: createdProduct.id,
          specKey: s.specKey,
          specValue: s.specValue,
          orderIndex: idx + 1
        }))
      });
    }

    // Ensure at least one image in ProductImage table
    await prisma.productImage.deleteMany({ where: { productId: createdProduct.id } });
    await prisma.productImage.create({
      data: {
        productId: createdProduct.id,
        imageUrl: pData.mainImage,
        altText: pData.name,
        orderIndex: 1
      }
    });
  }
  console.log('Seeded Products & Specs:', productsData.length);

  // 6. Seed Solutions
  const solutionsData = [
    {
      title: 'Residential & Villa Security',
      slug: 'residential-villa-security',
      summary: 'Complete home perimeter protection, smart video door stations, and crystal-clear night vision for your family.',
      description: 'Safeguard your home and loved ones with GS Vision intelligent residential security solutions. Our systems offer 24/7 full-color night vision, embedded audio detection, intrusion alerts on your smartphone, and continuous recording so you never miss an event.',
      icon: 'Home',
      imageUrl: '/uploads/categories/hd-cam.jpg',
      keyPoints: JSON.stringify([
        'Full-Color Night Vision to see facial details and vehicle numbers in darkness',
        'In-built Microphone to capture critical voice and sound events',
        'Mobile Live View with instant push notifications on smartphone',
        'Weatherproof cameras for boundary walls, gates, and parking areas'
      ]),
      orderIndex: 1
    },
    {
      title: 'Commercial Office & Corporate Security',
      slug: 'commercial-office-security',
      summary: 'Discreet 3MP dome and panoramic surveillance for corporate floors, server rooms, and reception lobbies.',
      description: 'Streamline corporate workplace safety, asset protection, and employee time management. High-definition dome cameras integrate seamlessly into corporate interiors while maintaining clean aesthetics.',
      icon: 'Building2',
      imageUrl: '/uploads/categories/ip-cam.jpg',
      keyPoints: JSON.stringify([
        'Wide Angle 2.8mm lenses for 105° room coverage with minimal cameras',
        'Clear two-way audio and sensitive reception desk monitoring',
        'Centralized DVR / NVR rack management with lockable security',
        'PoE structured cabling for clean, cable-free ceiling spaces'
      ]),
      orderIndex: 2
    },
    {
      title: 'Industrial CCTV & Manufacturing Plants',
      slug: 'industrial-cctv-manufacturing',
      summary: 'Heavy-duty weatherproof PTZ, multi-port SMPS, and long-range optics for demanding factory environments.',
      description: 'Industrial facilities require surveillance systems that withstand high dust, machine vibrations, voltage surges, and extreme temperature swings. GS Vision delivers industrial-rated cameras with heavy copper power supplies.',
      icon: 'Factory',
      imageUrl: '/uploads/categories/cctv.png',
      keyPoints: JSON.stringify([
        'Rugged IP66/IP67 metal casings proof against chemical and dust exposure',
        'Regulated SMPS with 100% pure copper coils ensuring voltage stability',
        'Long-range optical bullet cameras for perimeter fence monitoring',
        'Vandal-resistant housing for assembly lines and hazardous machinery zones'
      ]),
      orderIndex: 3
    },
    {
      title: 'Warehouse & Logistics Hub Security',
      slug: 'warehouse-logistics-security',
      summary: '250m extended PoE networking and high-resolution cameras to monitor dispatch docks and cargo storage.',
      description: 'Eliminate theft, misplaced parcels, and vehicle congestion across expansive warehouse floors. Our smart PoE switches transmit power and 4K video up to 250 meters over CAT6 cable without repeaters.',
      icon: 'Warehouse',
      imageUrl: '/uploads/categories/extender.jpg',
      keyPoints: JSON.stringify([
        'Extended 250m PoE transmission for expansive high-ceiling warehouses',
        'High frame-rate cameras for precise barcode and consignment tracking',
        '360° loading bay monitoring with automatic night illumination',
        'Multi-terabyte recording racks with redundant storage'
      ]),
      orderIndex: 4
    },
    {
      title: 'Shop & Retail Store Surveillance',
      slug: 'shop-retail-surveillance',
      summary: 'Fisheye 360° overview and crisp cash counter cameras to eliminate blind spots and deter shoplifting.',
      description: 'Designed specifically for retail stores, supermarkets, jewelry showrooms, and pharmacies. Provides indisputable currency denomination visibility at billing counters and full aisle coverage.',
      icon: 'Store',
      imageUrl: '/uploads/categories/ip-cam.jpg',
      keyPoints: JSON.stringify([
        'Macro lens focus for cash counter and billing screen recording',
        'Discreet dome cameras preventing customer obstruction',
        'Tamper-proof DVR lockbox to safeguard evidence footage',
        'Remote monitoring from owner smartphone anytime, anywhere'
      ]),
      orderIndex: 5
    },
    {
      title: 'Solar 4G Remote Sites & Agriculture',
      slug: 'solar-4g-remote-sites',
      summary: 'Wire-free solar powered surveillance for construction, farmhouses, and outdoor perimeters without WiFi.',
      description: 'No electricity? No broadband WiFi? No problem. The GS Vision Solar 4G PTZ camera operates 100% off-grid using high-efficiency solar cells and a 4G SIM card to stream live video directly to your mobile.',
      icon: 'Sun',
      imageUrl: '/uploads/categories/wifi-cam.jpg',
      keyPoints: JSON.stringify([
        'Monocrystalline high-wattage solar panel with all-weather battery backup',
        'Operates on standard 4G SIM cards (Jio, Airtel, Vodafone-Idea)',
        '355° Pan and 90° Tilt control directly from your phone screen',
        'PIR thermal human detection with loud siren alarm and spotlight deterrence'
      ]),
      orderIndex: 6
    }
  ];

  for (const sol of solutionsData) {
    await prisma.solution.upsert({
      where: { slug: sol.slug },
      update: sol,
      create: sol
    });
  }
  console.log('Seeded Solutions:', solutionsData.length);

  console.log('--- Database Seeding Completed Successfully! ---');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
