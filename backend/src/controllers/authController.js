const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { JWT_SECRET } = require('../middleware/authMiddleware');

const DEFAULT_ADMIN = {
  id: 'admin_default',
  name: 'GS Vision Admin',
  email: 'admin@gsvision.com',
  role: 'SUPER_ADMIN'
};

exports.login = async (req, res, next) => {
  try {
    const { email } = req.body;

    // Direct login bypass
    return res.json({
      success: true,
      message: 'Direct login successful.',
      token: 'mock_admin_token_bypass_auth_2026',
      admin: {
        ...DEFAULT_ADMIN,
        email: email || DEFAULT_ADMIN.email
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    return res.json({
      success: true,
      admin: req.admin || DEFAULT_ADMIN
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      admin: DEFAULT_ADMIN
    });
  } catch (error) {
    next(error);
  }
};
