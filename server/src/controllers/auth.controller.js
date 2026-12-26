const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logAudit } = require('../middleware/auditLogger');
const { AppError } = require('../middleware/errorHandler');

/**
 * POST /api/v1/auth/login
 * Authenticate user and return JWT with role claims
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.', code: 'AUTH_MISSING_CREDENTIALS' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password').populate('departmentId', 'name code');
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.', code: 'AUTH_INVALID_CREDENTIALS' });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.', code: 'AUTH_INVALID_CREDENTIALS' });
    }

    // Generate JWT with role claims
    const tokenPayload = {
      userId: user._id,
      role: user.role,
      departmentId: user.departmentId?._id || user.departmentId,
    };
    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });

    // Update last login
    await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

    // Audit log
    await logAudit({ action: 'LOGIN', entity: 'User', entityId: user._id, performedBy: user, description: 'User logged in', req });

    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.departmentId,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/auth/me
 * Get current authenticated user profile
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('departmentId', 'name code description');
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/auth/change-password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new password are required.', code: 'MISSING_FIELDS' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters.', code: 'PASSWORD_TOO_SHORT' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.', code: 'WRONG_PASSWORD' });
    }

    user.password = newPassword;
    await user.save();

    await logAudit({ action: 'UPDATE', entity: 'User', entityId: user._id, performedBy: req.user, description: 'Password changed', req });
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { login, getMe, changePassword };
