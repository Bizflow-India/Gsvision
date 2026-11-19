const app = require('./app');
const prisma = require('./config/db');

const PORT = process.env.PORT || 5000;

// Only start the permanent HTTP listener in standalone / local mode, not in Vercel serverless
if (!process.env.VERCEL) {
  const server = app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(` GS VISION BACKEND REST API SERVER RUNNING `);
    console.log(` URL: http://localhost:${PORT} `);
    console.log(` Health: http://localhost:${PORT}/api/health `);
    console.log(` Environment: ${process.env.NODE_ENV || 'development'} `);
    console.log(`=========================================`);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('Shutting down server gracefully...');
    await prisma.$disconnect();
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
  });

  process.on('SIGTERM', async () => {
    console.log('Received SIGTERM, closing gracefully...');
    await prisma.$disconnect();
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
  });
}

module.exports = app;
