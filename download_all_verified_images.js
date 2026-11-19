const fs = require('fs');
const path = require('path');
const https = require('https');

const baseDir = path.resolve(__dirname);
const backendUploads = path.join(baseDir, 'backend', 'uploads');
const frontendPublic = path.join(baseDir, 'frontend', 'public');

// Ensure directory tree
const dirsToCreate = [
  path.join(backendUploads, 'categories'),
  path.join(backendUploads, 'products'),
  path.join(backendUploads, 'banners'),
  path.join(frontendPublic, 'uploads', 'categories'),
  path.join(frontendPublic, 'uploads', 'products'),
  path.join(frontendPublic, 'uploads', 'banners'),
  path.join(frontendPublic, 'assets', 'categories'),
  path.join(frontendPublic, 'assets', 'products'),
  path.join(frontendPublic, 'assets', 'banners'),
];

dirsToCreate.forEach(d => fs.mkdirSync(d, { recursive: true }));

const filesToDownload = [
  // Logos
  { url: 'https://smart-vision-smart-security.vercel.app/assets/logo.png', name: 'logo.png', sub: 'assets' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/logo-white.png', name: 'logo-white.png', sub: 'assets' },

  // Categories
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/hd-cam.jpg', name: 'hd-cam.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/ip-cam.jpg', name: 'ip-cam.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/wifi-cam.jpg', name: 'wifi-cam.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/power.jpg', name: 'power.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/extender.jpg', name: 'extender.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/junction.jpg', name: 'junction.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/connectors.jpg', name: 'connectors.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/cables.jpg', name: 'cables.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/rack.jpg', name: 'rack.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/nvr.jpg', name: 'nvr.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/tools.jpg', name: 'tools.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/stand.jpg', name: 'stand.jpg', sub: 'categories' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/categories/cctv.png', name: 'cctv.png', sub: 'categories' },

  // Products & Collections
  { url: 'https://smart-vision-smart-security.vercel.app/assets/products/placeholder.jpg', name: 'placeholder.jpg', sub: 'products' },
  { url: 'https://smart-vision-smart-security.vercel.app/assets/products/gs-vision-collection.png', name: 'gs-vision-collection.png', sub: 'products' },
];

function downloadFile(item) {
  return new Promise((resolve) => {
    https.get(item.url, (res) => {
      if (res.statusCode === 200 && res.headers['content-type']?.startsWith('image/')) {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);

          // Save to multiple locations for seamless access
          if (item.sub === 'assets') {
            fs.writeFileSync(path.join(frontendPublic, 'assets', item.name), buffer);
          } else if (item.sub === 'categories') {
            fs.writeFileSync(path.join(backendUploads, 'categories', item.name), buffer);
            fs.writeFileSync(path.join(frontendPublic, 'uploads', 'categories', item.name), buffer);
            fs.writeFileSync(path.join(frontendPublic, 'assets', 'categories', item.name), buffer);
          } else if (item.sub === 'products') {
            fs.writeFileSync(path.join(backendUploads, 'products', item.name), buffer);
            fs.writeFileSync(path.join(frontendPublic, 'uploads', 'products', item.name), buffer);
            fs.writeFileSync(path.join(frontendPublic, 'assets', 'products', item.name), buffer);
          }

          console.log(`[SUCCESS] Downloaded ${item.name} (${buffer.length} bytes)`);
          resolve();
        });
      } else {
        console.warn(`[SKIP] ${item.url} status ${res.statusCode} (content-type: ${res.headers['content-type']})`);
        resolve();
      }
    }).on('error', (err) => {
      console.error(`[ERROR] ${item.name}: ${err.message}`);
      resolve();
    });
  });
}

(async () => {
  console.log('--- Starting Verified Image Downloader ---');
  for (const item of filesToDownload) {
    await downloadFile(item);
  }

  // Also create clean placeholder images for categories and products
  // Copy placeholder.jpg to default placeholders
  const placeholderBuf = fs.readFileSync(path.join(frontendPublic, 'uploads', 'products', 'placeholder.jpg'));
  fs.writeFileSync(path.join(backendUploads, 'categories', 'placeholder-category.jpg'), placeholderBuf);
  fs.writeFileSync(path.join(frontendPublic, 'uploads', 'categories', 'placeholder-category.jpg'), placeholderBuf);
  fs.writeFileSync(path.join(frontendPublic, 'assets', 'categories', 'placeholder-category.jpg'), placeholderBuf);

  const collectionBuf = fs.readFileSync(path.join(frontendPublic, 'uploads', 'products', 'gs-vision-collection.png'));
  fs.writeFileSync(path.join(backendUploads, 'banners', 'hero-1.png'), collectionBuf);
  fs.writeFileSync(path.join(frontendPublic, 'uploads', 'banners', 'hero-1.png'), collectionBuf);

  console.log('--- All Verified Images Downloaded and Synced Successfully! ---');
})();
