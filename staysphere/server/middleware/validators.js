const { body, param, query, validationResult } = require('express-validator');
const Property = require('../models/Property');
const AppError = require('../utils/AppError');

const handleValidation = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));
  return next(new AppError(errors.map((e) => e.message).join(', '), 400, errors));
};

const mongoIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid resource ID format'),
  handleValidation,
];

const registerValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 }).withMessage('Phone number is too long'),
  handleValidation,
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation,
];

const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('phone')
    .optional()
    .trim()
    .isLength({ max: 20 }).withMessage('Phone number is too long'),
  handleValidation,
];

const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  handleValidation,
];

const createPropertyValidator = [
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3–120 characters'),
  body('type').isIn(Property.PROPERTY_TYPES).withMessage('Invalid property type'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('address').trim().notEmpty().withMessage('Address is required'),
  body('basePrice').isFloat({ min: 0 }).withMessage('Base price must be a non-negative number'),
  body('maxGuests').isInt({ min: 1 }).withMessage('Max guests must be at least 1'),
  body('rating').optional().isFloat({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('images').optional().isArray().withMessage('Images must be an array of URLs'),
  body('amenities').optional().isArray().withMessage('Amenities must be an array'),
  handleValidation,
];

const updatePropertyValidator = [
  param('id').isMongoId().withMessage('Invalid property ID format'),
  body('title').optional().trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3–120 characters'),
  body('type').optional().isIn(Property.PROPERTY_TYPES).withMessage('Invalid property type'),
  body('description').optional().trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('basePrice').optional().isFloat({ min: 0 }).withMessage('Base price must be a non-negative number'),
  body('maxGuests').optional().isInt({ min: 1 }).withMessage('Max guests must be at least 1'),
  body('rating').optional().isFloat({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  handleValidation,
];

const propertyQueryValidator = [
  query('minPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('minPrice must be >= 0'),
  query('maxPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('maxPrice must be >= 0'),
  query('guests').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('guests must be >= 1'),
  query('page').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('page must be >= 1'),
  query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 50 }).withMessage('limit must be 1–50'),
  handleValidation,
];

const createBookingValidator = [
  body('propertyId').isMongoId().withMessage('Valid propertyId is required'),
  body('checkIn').isISO8601().withMessage('Valid check-in date is required'),
  body('checkOut').isISO8601().withMessage('Valid check-out date is required'),
  body('guests').isInt({ min: 1 }).withMessage('Guests must be at least 1'),
  body('paymentMethod')
    .optional()
    .isIn(['Card', 'UPI', 'NetBanking', 'PayAtHotel'])
    .withMessage('Invalid payment method'),
  body('specialRequests')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Special requests cannot exceed 500 characters'),
  handleValidation,
];

const reviewValidator = [
  param('id').isMongoId().withMessage('Invalid property ID format'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('title').trim().isLength({ min: 2, max: 100 }).withMessage('Review title must be 2–100 characters'),
  body('comment').trim().isLength({ min: 5, max: 800 }).withMessage('Review comment must be 5–800 characters'),
  handleValidation,
];

module.exports = {
  handleValidation,
  mongoIdParamValidator,
  registerValidator,
  loginValidator,
  updateProfileValidator,
  changePasswordValidator,
  createPropertyValidator,
  updatePropertyValidator,
  propertyQueryValidator,
  createBookingValidator,
  reviewValidator,
};
