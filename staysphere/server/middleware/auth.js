const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getJwtSecret = () => process.env.JWT_SECRET || 'staysphere_dev_secret_key_2024';

// Protect routes — verify Bearer JWT and attach req.user
const protect = asyncHandler(async (req, _res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Not authorized. Please log in.', 401));
  }

  const decoded = jwt.verify(token, getJwtSecret());
  const user = await User.findById(decoded.id).select('-password');

  if (!user || !user.isActive) {
    return next(new AppError('User account no longer exists or is inactive.', 401));
  }

  req.user = user;
  next();
});

// Role-based access control middleware factory
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('Access denied. Insufficient permissions.', 403));
  }
  next();
};

const adminOnly = authorize('admin');

module.exports = { protect, adminOnly, authorize, getJwtSecret };
