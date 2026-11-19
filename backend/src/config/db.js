const { PrismaClient } = require('@prisma/client');

// Global singleton pattern to prevent multiple PrismaClient instances in serverless environments
const globalForPrisma = global;

if (!process.env.DATABASE_URL) {
  console.warn('[Prisma Warning] DATABASE_URL environment variable is not defined.');
} else if (process.env.VERCEL && (process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1'))) {
  console.error('[Prisma Error] DATABASE_URL points to localhost in Vercel environment. Please configure a cloud-hosted PostgreSQL database (Supabase, Neon, AWS RDS, etc.).');
}

const prisma = globalForPrisma.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
});

if (process.env.NODE_ENV !== 'production' || process.env.VERCEL) {
  globalForPrisma.prisma = prisma;
}

module.exports = prisma;
