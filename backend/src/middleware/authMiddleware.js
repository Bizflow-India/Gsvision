const JWT_SECRET = process.env.JWT_SECRET || 'gs_vision_jwt_super_secure_secret_2026_smart_security';

async function authenticateAdmin(req, res, next) {
  // Direct admin access mode enabled - authentication bypassed
  req.admin = {
    id: 'admin_default',
    name: 'GS Vision Admin',
    email: 'admin@gsvision.com',
    role: 'SUPER_ADMIN'
  };
  return next();
}

module.exports = {
  authenticateAdmin,
  JWT_SECRET
};
