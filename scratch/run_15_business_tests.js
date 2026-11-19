const { PrismaClient } = require('../backend/node_modules/@prisma/client');
const prisma = new PrismaClient();

const API_BASE = 'http://localhost:5000/api';

async function runTestSuite() {
  console.log('===============================================================');
  console.log(' GS COMPUTER / GS VISION - 15 BUSINESS WORKFLOW TEST SUITE     ');
  console.log('===============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  }

  // Get Admin token
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@gsvision.com', password: 'Admin@GsVision2026' })
  });
  const loginData = await loginRes.json();
  const token = loginData.token;
  if (!token) throw new Error('Admin login failed for test suite');

  const catalogProducts = await prisma.product.findMany();
  const testProduct = catalogProducts[0];
  console.log(`Using Catalog Product: "${testProduct.name}" (${testProduct.modelNumber})\n`);

  // -------------------------------------------------------------------------
  // TEST 1: Admin creates one CCTV Product Unit
  // -------------------------------------------------------------------------
  const serial1 = `TEST-CAM-${Date.now()}-1`;
  const res1 = await fetch(`${API_BASE}/admin/product-units`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      productId: testProduct.id,
      serialNumber: serial1,
      warrantyDurationMonths: 12
    })
  });
  const unit1Data = await res1.json();
  const unit1 = unit1Data.unit;
  assert(
    unit1Data.success && unit1?.serialNumber === serial1 && unit1?.qrToken && unit1?.qrCodeDataUrl,
    `TEST 1: Admin creates Product Unit 1 -> S/N ${serial1}, Token: ${unit1?.qrToken?.substring(0, 10)}...`
  );

  // -------------------------------------------------------------------------
  // TEST 2: Admin creates another unit of the same model
  // -------------------------------------------------------------------------
  const serial2 = `TEST-CAM-${Date.now()}-2`;
  const res2 = await fetch(`${API_BASE}/admin/product-units`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      productId: testProduct.id,
      serialNumber: serial2,
      warrantyDurationMonths: 12
    })
  });
  const unit2Data = await res2.json();
  const unit2 = unit2Data.unit;
  assert(
    unit2Data.success && unit2?.serialNumber !== unit1.serialNumber && unit2?.qrToken !== unit1.qrToken,
    `TEST 2: Admin creates Product Unit 2 -> Different Serial (${serial2}) & Different QR Token`
  );

  // -------------------------------------------------------------------------
  // TEST 3: Customer scans the first QR Code -> Correct product details appear
  // -------------------------------------------------------------------------
  const scan1Res = await fetch(`${API_BASE}/public/warranty/${unit1.qrToken}`);
  const scan1Data = await scan1Res.json();
  assert(
    scan1Data.success && scan1Data.product?.serialNumber === serial1 && scan1Data.product?.modelNumber === testProduct.modelNumber,
    `TEST 3: Customer scans QR Code 1 -> Identifies Model "${scan1Data.product?.modelNumber}" & Serial "${scan1Data.product?.serialNumber}"`
  );

  // -------------------------------------------------------------------------
  // TEST 4: Customer scans QR before warranty activation -> WARRANTY NOT YET ACTIVATED
  // -------------------------------------------------------------------------
  assert(
    scan1Data.status === 'NOT_ACTIVATED' && scan1Data.eligibleForClaim === false,
    `TEST 4: QR scanned before sale -> Status is "${scan1Data.status}"`
  );

  // Now record verified sale to activate warranty for unit1
  const saleRes = await fetch(`${API_BASE}/admin/product-units/${unit1.id}/sell`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      customerName: 'Suresh Patil',
      customerMobile: '9822001122',
      customerEmail: 'suresh@example.com',
      purchaseDate: new Date().toISOString()
    })
  });
  const saleData = await saleRes.json();
  assert(saleData.success, 'Unit 1 marked as SOLD with warranty activated');

  // -------------------------------------------------------------------------
  // TEST 5: Customer scans QR during active warranty with no previous claim -> Claim Warranty eligible
  // -------------------------------------------------------------------------
  const scanActiveRes = await fetch(`${API_BASE}/public/warranty/${unit1.qrToken}`);
  const scanActiveData = await scanActiveRes.json();
  assert(
    scanActiveData.status === 'ACTIVE' && scanActiveData.eligibleForClaim === true,
    `TEST 5: Scanned during active warranty -> Status "${scanActiveData.status}", Claim Eligible: ${scanActiveData.eligibleForClaim}`
  );

  // -------------------------------------------------------------------------
  // TEST 6: Customer submits first claim -> Unique Claim ID generated
  // -------------------------------------------------------------------------
  const claimRes = await fetch(`${API_BASE}/public/warranty/${unit1.qrToken}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Suresh Patil',
      mobile: '9822001122',
      email: 'suresh@example.com',
      issueCategory: 'Camera Not Working',
      problemDescription: 'No power LED, completely dead after lightning surge.',
      invoiceUrl: '/uploads/invoices/test-invoice.pdf'
    })
  });
  const claimData = await claimRes.json();
  const createdClaim = claimData.claim;
  assert(
    claimData.success && createdClaim?.claimId && createdClaim.claimId.startsWith('GS-WC-'),
    `TEST 6: First claim submitted successfully -> Claim ID: "${createdClaim?.claimId}"`
  );

  // -------------------------------------------------------------------------
  // TEST 7: Customer scans the same QR again -> WARRANTY ALREADY CLAIMED
  // -------------------------------------------------------------------------
  const scanClaimedRes = await fetch(`${API_BASE}/public/warranty/${unit1.qrToken}`);
  const scanClaimedData = await scanClaimedRes.json();
  assert(
    scanClaimedData.status === 'CLAIMED' && scanClaimedData.alreadyClaimed === true && scanClaimedData.eligibleForClaim === false && scanClaimedData.existingClaim?.claimId === createdClaim.claimId,
    `TEST 7: Scanned again -> Status is "${scanClaimedData.status}", displays existing Claim ID "${scanClaimedData.existingClaim?.claimId}"`
  );

  // -------------------------------------------------------------------------
  // TEST 8: Customer attempts duplicate claim through API -> Backend rejects with 409 Conflict
  // -------------------------------------------------------------------------
  const dupRes = await fetch(`${API_BASE}/public/warranty/${unit1.qrToken}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Duplicate Attempter',
      mobile: '9999999999',
      issueCategory: 'Hardware Fault',
      problemDescription: 'Duplicate attempt',
      invoiceUrl: '/uploads/invoices/dup.pdf'
    })
  });
  const dupData = await dupRes.json();
  assert(
    dupRes.status === 409 && dupData.alreadyClaimed === true && dupData.claimId === createdClaim.claimId,
    `TEST 8: Duplicate API claim rejected with 409 Conflict -> Returns existing Claim ID "${dupData.claimId}"`
  );

  // -------------------------------------------------------------------------
  // TEST 9: Two simultaneous claim requests arrive -> Handled atomically
  // -------------------------------------------------------------------------
  // Unit 2 sold and activated
  await fetch(`${API_BASE}/admin/product-units/${unit2.id}/sell`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ customerName: 'Concurrent Tester', customerMobile: '9800000000' })
  });

  const [sim1, sim2] = await Promise.all([
    fetch(`${API_BASE}/public/warranty/${unit2.qrToken}/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Concurrent User 1',
        mobile: '9800000000',
        issueCategory: 'Night Vision Problem',
        problemDescription: 'IR LED not working',
        invoiceUrl: '/uploads/invoices/test.pdf'
      })
    }),
    fetch(`${API_BASE}/public/warranty/${unit2.qrToken}/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Concurrent User 2',
        mobile: '9800000000',
        issueCategory: 'Night Vision Problem',
        problemDescription: 'IR LED not working',
        invoiceUrl: '/uploads/invoices/test.pdf'
      })
    })
  ]);

  const [simData1, simData2] = await Promise.all([sim1.json(), sim2.json()]);
  const oneSucceeded = (sim1.status === 201 && sim2.status === 409) || (sim2.status === 201 && sim1.status === 409);
  assert(
    oneSucceeded,
    `TEST 9: Simultaneous submissions handled atomically -> Exactly one succeeded (201) and one rejected (409)`
  );

  // -------------------------------------------------------------------------
  // TEST 10: Admin updates claim status -> Customer sees updated status
  // -------------------------------------------------------------------------
  const updateRes = await fetch(`${API_BASE}/admin/warranty-claims/${createdClaim.claimId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      claimStatus: 'IN_REPAIR',
      assignedTechnician: 'Rahul Shinde',
      customerNotes: 'Replacement power IC ordered. Estimated completion in 2 days.'
    })
  });
  const updateData = await updateRes.json();

  const trackRes = await fetch(`${API_BASE}/public/warranty/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ claimId: createdClaim.claimId, mobile: '9822001122' })
  });
  const trackData = await trackRes.json();
  assert(
    updateData.success && trackData.claim?.claimStatus === 'IN_REPAIR' && trackData.claim?.assignedTechnician === 'Rahul Shinde',
    `TEST 10: Admin updates status to "IN_REPAIR" -> Customer track verifies status & assigned technician`
  );

  // -------------------------------------------------------------------------
  // TEST 11: Admin records multiple repair activities -> All appear under original claim
  // -------------------------------------------------------------------------
  await fetch(`${API_BASE}/admin/warranty-claims/${createdClaim.claimId}/service-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      technicianName: 'Rahul Shinde',
      repairDescription: 'Primary board inspection & component level soldering.',
      partsReplaced: 'Capacitor 470uF'
    })
  });
  await fetch(`${API_BASE}/admin/warranty-claims/${createdClaim.claimId}/service-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      technicianName: 'Rahul Shinde',
      repairDescription: 'Soak testing 24 hours under continuous video streaming.',
      resolutionDetails: 'Fully operational.'
    })
  });

  const srvRes = await fetch(`${API_BASE}/admin/service-records?claimId=${createdClaim.claimId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const srvData = await srvRes.json();
  assert(
    srvData.serviceRecords?.length >= 2,
    `TEST 11: Multi-activity service log -> Found ${srvData.serviceRecords?.length} service activities under Claim ${createdClaim.claimId}`
  );

  // -------------------------------------------------------------------------
  // TEST 12: Warranty expires -> New warranty claim is blocked
  // -------------------------------------------------------------------------
  const expiredSerial = `TEST-EXP-${Date.now()}`;
  const pastStart = new Date('2024-01-01');
  const pastEnd = new Date('2025-01-01');
  const expUnit = await prisma.productUnit.create({
    data: {
      unitId: `GS-UNIT-2024-${Math.floor(10000 + Math.random() * 90000)}`,
      productId: testProduct.id,
      serialNumber: expiredSerial,
      inventoryStatus: 'SOLD',
      warrantyDurationMonths: 12,
      warrantyStartDate: pastStart,
      warrantyEndDate: pastEnd,
      warrantyStatus: 'EXPIRED',
      qrToken: `token-${Date.now()}`
    }
  });

  const expScanRes = await fetch(`${API_BASE}/public/warranty/${expUnit.qrToken}`);
  const expScanData = await expScanRes.json();
  const expClaimRes = await fetch(`${API_BASE}/public/warranty/${expUnit.qrToken}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Expired User',
      mobile: '9811111111',
      issueCategory: 'Hardware Fault',
      problemDescription: 'Defect',
      invoiceUrl: '/uploads/invoice.pdf'
    })
  });
  assert(
    expScanData.status === 'EXPIRED' && expClaimRes.status === 400,
    `TEST 12: Expired warranty detected -> Public status is "EXPIRED" and claim is blocked (400)`
  );

  // -------------------------------------------------------------------------
  // TEST 13: Replacement product is issued -> New Product Unit & QR created & linked
  // -------------------------------------------------------------------------
  const replacementSerial = `REP-CAM-${Date.now()}`;
  const repRes = await fetch(`${API_BASE}/admin/warranty-claims/${createdClaim.claimId}/replacement`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      newSerialNumber: replacementSerial,
      warrantyDurationMonths: 12,
      replacementDetails: 'Brand new camera unit issued as warranty replacement.'
    })
  });
  const repData = await repRes.json();
  assert(
    repData.success && repData.replacementUnit?.serialNumber === replacementSerial && repData.replacementUnit?.qrToken,
    `TEST 13: Replacement physical unit registered -> S/N ${replacementSerial} with its own new Box QR Code linked to Claim ${createdClaim.claimId}`
  );

  // -------------------------------------------------------------------------
  // TEST 14: Invalid QR token is scanned -> PRODUCT NOT FOUND
  // -------------------------------------------------------------------------
  const invalidRes = await fetch(`${API_BASE}/public/warranty/completely-fake-unregistered-token`);
  const invalidData = await invalidRes.json();
  assert(
    invalidRes.status === 404 && invalidData.status === 'NOT_FOUND',
    `TEST 14: Invalid QR token -> Returned status 404 with "${invalidData.status}"`
  );

  // -------------------------------------------------------------------------
  // TEST 15: Existing historical warranty claims & migrated records preserved
  // -------------------------------------------------------------------------
  const migratedCount = await prisma.productUnit.count({
    where: { batchNumber: 'MIGRATED-LEGACY-BATCH' }
  });
  assert(
    migratedCount === 3,
    `TEST 15: Historical data preservation -> All 3 legacy records verified in product_units (count: ${migratedCount})`
  );

  console.log('\n===============================================================');
  console.log(` RESULTS: ${passed} PASSED, ${failed} FAILED (TOTAL 15 TESTS) `);
  console.log('===============================================================\n');

  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

runTestSuite().catch(e => {
  console.error('Test suite runner crashed:', e);
  process.exit(1);
});
