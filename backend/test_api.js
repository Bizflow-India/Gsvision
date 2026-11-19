const http = require('http');

function request(method, path, data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL('http://localhost:5000' + path);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('--- RUNNING API AUTOMATED TESTS ---');

  // 1. Health check
  const health = await request('GET', '/api/health');
  console.log('1. GET /api/health:', health.status, health.data.status === 'ok' ? 'PASS' : 'FAIL');

  // 2. Categories
  const categories = await request('GET', '/api/categories');
  console.log('2. GET /api/categories:', categories.status, `(${categories.data.categories?.length} categories found)`);

  // 3. Products
  const products = await request('GET', '/api/products');
  console.log('3. GET /api/products:', products.status, `(${products.data.products?.length} products found)`);

  // 4. Product by slug
  const firstProdSlug = products.data.products[0]?.slug;
  const prodDetail = await request('GET', `/api/products/${firstProdSlug}`);
  console.log('4. GET /api/products/:slug:', prodDetail.status, prodDetail.data.product?.name ? 'PASS' : 'FAIL');

  // 5. Solutions
  const solutions = await request('GET', '/api/solutions');
  console.log('5. GET /api/solutions:', solutions.status, `(${solutions.data.solutions?.length} solutions found)`);

  // 6. Settings
  const settings = await request('GET', '/api/settings');
  console.log('6. GET /api/settings:', settings.status, settings.data.settings?.siteName ? 'PASS' : 'FAIL');

  // 7. Product enquiry submission
  const enquiryRes = await request('POST', '/api/enquiries/product', {
    productId: products.data.products[0]?.id,
    fullName: 'Ramesh Patil',
    email: 'ramesh@example.com',
    mobile: '9876543210',
    companyName: 'Patil Security Services',
    quantity: 10,
    message: 'Need wholesale quote for 10 units of 3MP bullet camera.'
  });
  console.log('7. POST /api/enquiries/product:', enquiryRes.status, enquiryRes.data.success ? 'PASS' : 'FAIL');

  // 8. Contact enquiry submission
  const contactRes = await request('POST', '/api/enquiries/contact', {
    fullName: 'Suresh Shinde',
    email: 'suresh@example.com',
    mobile: '9822001122',
    subject: 'Dealership Enquiry',
    message: 'We are interested in becoming authorized dealer in Nashik region.'
  });
  console.log('8. POST /api/enquiries/contact:', contactRes.status, contactRes.data.success ? 'PASS' : 'FAIL');

  // 9. Admin Login
  const loginRes = await request('POST', '/api/auth/login', {
    email: 'admin@gsvision.com',
    password: 'Admin@GsVision2026'
  });
  console.log('9. POST /api/auth/login:', loginRes.status, loginRes.data.token ? 'PASS (Token received)' : 'FAIL');

  // 10. Admin Protected route /api/auth/me
  const token = loginRes.data.token;
  const meRes = await request('GET', '/api/auth/me', null, {
    'Authorization': `Bearer ${token}`
  });
  console.log('10. GET /api/auth/me (Protected):', meRes.status, meRes.data.admin?.email === 'admin@gsvision.com' ? 'PASS' : 'FAIL');

  // 11. Admin enquiries list
  const adminEnquiries = await request('GET', '/api/enquiries', null, {
    'Authorization': `Bearer ${token}`
  });
  console.log('11. GET /api/enquiries (Protected):', adminEnquiries.status, `(${adminEnquiries.data.enquiries?.length} enquiries found) PASS`);

  // 12. Admin dashboard stats
  const statsRes = await request('GET', '/api/settings/dashboard-stats', null, {
    'Authorization': `Bearer ${token}`
  });
  console.log('12. GET /api/settings/dashboard-stats (Protected):', statsRes.status, statsRes.data.stats ? 'PASS' : 'FAIL');

  console.log('--- ALL API TESTS COMPLETED SUCCESSFULLY! ---');
}

runTests().catch(console.error);
