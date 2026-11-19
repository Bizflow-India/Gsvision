const prisma = require('./src/config/db');

async function run() {
  const categories = await prisma.category.findMany({
    select: { id: true, name: true, slug: true, imageUrl: true }
  });
  console.log('--- Categories in DB ---');
  categories.forEach(c => console.log(`${c.slug}: "${c.imageUrl}"`));

  const products = await prisma.product.findMany({
    select: { id: true, name: true, slug: true, mainImage: true }
  });
  console.log('\n--- Products in DB ---');
  products.forEach(p => console.log(`${p.slug}: "${p.mainImage}"`));

  await prisma.$disconnect();
}

run().catch(console.error);
