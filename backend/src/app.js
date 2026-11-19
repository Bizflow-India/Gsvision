require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

const prisma = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Core & Catalog Routes
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const solutionRoutes = require('./routes/solutionRoutes');
const enquiryRoutes = require('./routes/enquiryRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

// QR-Based Product Warranty & Claim Routes
const productUnitRoutes = require('./routes/productUnitRoutes');
const publicWarrantyRoutes = require('./routes/publicWarrantyRoutes');
const adminWarrantyClaimRoutes = require('./routes/adminWarrantyClaimRoutes');
const serviceRecordRoutes = require('./routes/serviceRecordRoutes');

// Backward Compatibility for Admin Dashboard Stats & Legacy
const registrationRoutes = require('./routes/registrationRoutes');
const warrantyClaimRoutes = require('./routes/warrantyClaimRoutes');
const serviceHistoryRoutes = require('./routes/serviceHistoryRoutes');
const warrantyStatsRoutes = require('./routes/warrantyStatsRoutes');

const app = express();

// Rate limiting for enquiry submission abuse prevention
const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: { success: false, message: 'Too many requests from this IP. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Dynamic CORS configuration supporting Vercel production, preview branches, and local dev
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'https://gs-computer-eosin.vercel.app',
  'https://gs-computer.vercel.app'
];

if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL.replace(/\/+$/, ''));
}

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');

    try {
      const parsedUrl = new URL(origin);
      if (
        allowedOrigins.includes(normalized) ||
        parsedUrl.hostname.endsWith('.vercel.app') ||
        process.env.NODE_ENV !== 'production'
      ) {
        return callback(null, true);
      }
    } catch (e) {
      // invalid URL format
    }

    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads serving (local fallback)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Root landing endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'GS Vision API',
    status: 'online',
    version: '1.0.0',
    documentation: '/api/health'
  });
});

// Production-Safe Health Check & Diagnostic Endpoint
app.get('/api/health', async (req, res) => {
  let dbStatus = 'Checking...';
  let isDbConnected = false;

  try {
    // Quick probe to verify database query execution without locking
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'Connected';
    isDbConnected = true;
  } catch (error) {
    console.error('[Health Check DB Probe Error]:', error.message);
    if (!process.env.DATABASE_URL) {
      dbStatus = 'DATABASE_URL is not set';
    } else if (process.env.DATABASE_URL.includes('localhost') && process.env.VERCEL) {
      dbStatus = 'DATABASE_URL points to localhost in Vercel environment (cloud PostgreSQL required)';
    } else {
      dbStatus = `Unavailable (${error.code || 'Connection refused'})`;
    }
  }

  const responsePayload = {
    status: isDbConnected ? 'ok' : 'degraded',
    service: 'GS Vision REST API Server',
    environment: process.env.NODE_ENV || 'development',
    runtime: process.env.VERCEL ? 'Vercel Serverless' : 'Node.js Standalone',
    database: dbStatus,
    timestamp: new Date().toISOString()
  };

  // Return 200 so monitoring tools can read diagnostic JSON payload
  return res.status(isDbConnected ? 200 : 503).json(responsePayload);
});

// Mount Routes: Core & Catalog
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/solutions', solutionRoutes);
app.use('/api/enquiries', enquiryLimiter, enquiryRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/uploads', uploadRoutes);

// Mount Routes: QR-Based Product Unit & Warranty System
app.use('/api/admin/product-units', productUnitRoutes);
app.use('/api/admin/warranty-claims', adminWarrantyClaimRoutes);
app.use('/api/admin/service-records', serviceRecordRoutes);
app.use('/api/public/warranty', publicWarrantyRoutes);

// Mount Routes: Backward Compatibility for Admin Dashboard Stats & Legacy
app.use('/api/registrations', registrationRoutes);
app.use('/api/claims', warrantyClaimRoutes);
app.use('/api/services', serviceHistoryRoutes);
app.use('/api/warranties', warrantyStatsRoutes);

// 404 handler for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
