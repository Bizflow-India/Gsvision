require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

const prisma = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const solutionRoutes = require('./routes/solutionRoutes');
const enquiryRoutes = require('./routes/enquiryRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const registrationRoutes = require('./routes/registrationRoutes');
const warrantyClaimRoutes = require('./routes/warrantyClaimRoutes');
const serviceHistoryRoutes = require('./routes/serviceHistoryRoutes');
const warrantyStatsRoutes = require('./routes/warrantyStatsRoutes');

// NEW ENTERPRISE QR-BASED PRODUCT WARRANTY & CLAIM ROUTES
const productUnitRoutes = require('./routes/productUnitRoutes');
const publicWarrantyRoutes = require('./routes/publicWarrantyRoutes');
const adminWarrantyClaimRoutes = require('./routes/adminWarrantyClaimRoutes');
const serviceRecordRoutes = require('./routes/serviceRecordRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Rate limiting for enquiry abuse prevention
const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // limit each IP to 30 requests per windowMs
  message: { success: false, message: 'Too many requests from this IP. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads serving
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'GS Vision API Server',
    database: 'Connected'
  });
});

// Mount Routes: Core & Catalog
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/solutions', solutionRoutes);
app.use('/api/enquiries', enquiryLimiter, enquiryRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/uploads', uploadRoutes);

// Mount Routes: New QR-Based Product Unit & Warranty System
app.use('/api/admin/product-units', productUnitRoutes);
app.use('/api/admin/warranty-claims', adminWarrantyClaimRoutes);
app.use('/api/admin/service-records', serviceRecordRoutes);
app.use('/api/public/warranty', publicWarrantyRoutes);

// Mount Routes: Backward Compatibility for Admin Dashboard Stats & Legacy
app.use('/api/registrations', registrationRoutes);
app.use('/api/claims', warrantyClaimRoutes);
app.use('/api/services', serviceHistoryRoutes);
app.use('/api/warranties', warrantyStatsRoutes);

// 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Centralized error handler
app.use(errorHandler);

// Start server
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

module.exports = app;
