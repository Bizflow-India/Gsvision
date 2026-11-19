const { PrismaClient } = require('../node_modules/@prisma/client');
const prisma = new PrismaClient();

async function migrate() {
  console.log('--- Starting Migration from registered_products to product_units ---');
  const legacyList = await prisma.registeredProduct.findMany();
  console.log(`Found ${legacyList.length} legacy registered product(s) to migrate.`);

  // Fetch catalog products
  const products = await prisma.product.findMany();
  if (products.length === 0) {
    throw new Error('No catalog products found. Cannot link physical units.');
  }

  let migratedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < legacyList.length; i++) {
    const legacy = legacyList[i];
    
    // Check if unit already exists
    const existingUnit = await prisma.productUnit.findUnique({
      where: { serialNumber: legacy.serialNumber }
    });

    if (existingUnit) {
      console.log(`Skipping serial ${legacy.serialNumber}: already exists as unitId ${existingUnit.unitId}`);
      skippedCount++;
      continue;
    }

    // Match catalog product by modelNumber or slug or fallback to first product
    let matchedProduct = products.find(p => p.modelNumber && legacy.modelNumber && p.modelNumber.toLowerCase() === legacy.modelNumber.toLowerCase());
    if (!matchedProduct) {
      matchedProduct = products[0];
      console.log(`Model ${legacy.modelNumber} not exact match in catalog; mapped to fallback ${matchedProduct.name} (${matchedProduct.modelNumber})`);
    }

    const unitId = `GS-UNIT-2026-${String(10001 + i).padStart(5, '0')}`;
    
    await prisma.productUnit.create({
      data: {
        unitId,
        productId: matchedProduct.id,
        serialNumber: legacy.serialNumber,
        batchNumber: 'MIGRATED-LEGACY-BATCH',
        inventoryStatus: 'SOLD',
        customerName: legacy.customerName,
        customerMobile: legacy.mobile,
        customerEmail: legacy.email,
        customerAddress: legacy.address,
        customerCity: legacy.city,
        customerState: legacy.state,
        customerPinCode: legacy.pinCode,
        purchaseDate: legacy.purchaseDate,
        saleDate: legacy.purchaseDate,
        invoiceNumber: legacy.invoiceNumber,
        invoiceUrl: legacy.invoiceUrl,
        sellingPrice: matchedProduct.price || 2999.00,
        dealerName: legacy.dealerName || 'GS Computers & Electronics',
        purchaseLocation: legacy.purchaseLocation || 'Sangamner, Maharashtra',
        warrantyPolicy: 'STANDARD_REPLACEMENT',
        warrantyDurationMonths: legacy.warrantyDurationMonths || 12,
        warrantyStartDate: legacy.warrantyStartDate,
        warrantyEndDate: legacy.warrantyEndDate,
        warrantyStatus: legacy.warrantyStatus === 'ACTIVE' ? 'ACTIVE' : 'NOT_ACTIVATED',
        qrToken: legacy.qrCodeToken,
        qrTokenHash: legacy.qrCodeTokenHash,
        qrCodeDataUrl: legacy.qrCodeDataUrl
      }
    });

    console.log(`✅ Migrated: Serial ${legacy.serialNumber} -> Unit ID ${unitId} (${matchedProduct.name})`);
    migratedCount++;
  }

  console.log(`\nMigration completed: ${migratedCount} migrated, ${skippedCount} skipped.`);
  const totalUnits = await prisma.productUnit.count();
  console.log(`Total Product Units now in DB: ${totalUnits}`);
  await prisma.$disconnect();
}

migrate().catch(e => {
  console.error('Migration failed:', e);
  process.exit(1);
});
