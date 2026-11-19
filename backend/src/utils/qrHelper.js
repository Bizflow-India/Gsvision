const crypto = require('crypto');
const QRCode = require('qrcode');

/**
 * Generate a cryptographically secure random token (24 bytes = 48 hex characters)
 */
function generateToken() {
  return crypto.randomBytes(24).toString('hex');
}

/**
 * Hash a token with SHA-256 for secure lookup or integrity validation
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generate a high-resolution base64 PNG data URL for the given content
 */
async function generateQrDataUrl(content) {
  return await QRCode.toDataURL(content, {
    width: 380,
    margin: 2,
    color: {
      dark: '#0B192C', // Enterprise GS navy
      light: '#FFFFFF'
    },
    errorCorrectionLevel: 'H'
  });
}

/**
 * Generate QR code specifically for a product unit public warranty page
 */
async function generateUnitQrCode(qrToken) {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5174';
  const targetUrl = `${baseUrl}/warranty/${qrToken}`;
  const dataUrl = await generateQrDataUrl(targetUrl);
  return {
    targetUrl,
    dataUrl
  };
}

/**
 * Format Unit ID: GS-UNIT-YYYY-XXXXX
 */
function generateUnitId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `GS-UNIT-${year}-${rand}`;
}

/**
 * Format Claim ID: GS-WC-YYYY-XXXXX
 */
function generateClaimId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `GS-WC-${year}-${rand}`;
}

/**
 * Format Service ID: GS-SRV-YYYY-XXXXX
 */
function generateServiceId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `GS-SRV-${year}-${rand}`;
}

/**
 * Format legacy registration ID if needed
 */
function generateRegistrationId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `GSV-REG-${year}-${rand}`;
}

/**
 * Dynamic calculation of warranty status:
 * - NOT_ACTIVATED
 * - ACTIVE
 * - EXPIRING_SOON (within 30 days of expiry)
 * - EXPIRED
 */
function calculateWarrantyStatus(inventoryStatus, startDate, endDate) {
  if (inventoryStatus !== 'SOLD' || !startDate || !endDate) {
    return 'NOT_ACTIVATED';
  }

  const now = new Date();
  const end = new Date(endDate);

  if (now > end) {
    return 'EXPIRED';
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.ceil((end.getTime() - now.getTime()) / msPerDay);

  if (daysRemaining <= 30) {
    return 'EXPIRING_SOON';
  }

  return 'ACTIVE';
}

module.exports = {
  generateToken,
  hashToken,
  generateQrDataUrl,
  generateUnitQrCode,
  generateUnitId,
  generateClaimId,
  generateServiceId,
  generateRegistrationId,
  calculateWarrantyStatus
};
