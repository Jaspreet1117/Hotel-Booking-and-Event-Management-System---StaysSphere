const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const appEvents = require('../events/appEvents');
const { getJwtSecret } = require('../middleware/auth');

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const signToken = (id) => jwt.sign({ id }, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });

// sanitizeUserPayload function 
const sanitizeUserPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || '',
  initials: user.initials,
  createdAt: user.createdAt,
});

// @route  POST /api/auth/register
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({ name, email, password, phone });
  const token = signToken(user._id);

  appEvents.emit('auth:register', { userId: user._id.toString(), email: user.email });

  res.status(201).json({
    success: true,
    message: 'Account created successfully!',
    token,
    user: sanitizeUserPayload(user),
  });
});

// @desc   Login user
// @route  POST /api/auth/login
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findByEmailWithPassword(email);
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user._id);

  appEvents.emit('auth:login', {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  res.json({
    success: true,
    message: 'Logged in successfully!',
    token,
    user: sanitizeUserPayload(user),
  });
});

// @desc   Get current logged-in user
// @route  GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: sanitizeUserPayload(req.user) });
});

// @desc   Update current logged-in user's profile
// @route  PATCH /api/auth/me
const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.phone !== undefined) updates.phone = req.body.phone;

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUserPayload(user),
  });
});

// @desc   Change current user's password
// @route  PATCH /api/auth/password
const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user || !(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect.', 400));
  }

  user.password=newPassword ;

  
  await user.save();

  const token = signToken(user._id);
  res.json({
    success: true,
    message: 'Password updated successfully.',
    token,
  });
});

// @desc   Get all users (admin) with optional search & pagination
// @route  GET /api/auth/users
const getAllUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: users.length,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    data: users.map(sanitizeUserPayload),
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  getAllUsers,
};
