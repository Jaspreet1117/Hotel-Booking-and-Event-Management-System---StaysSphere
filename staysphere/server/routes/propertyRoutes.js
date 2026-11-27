const express = require('express');
const router = express.Router();
const {
  getProperties,
  getFeaturedProperties,
  getCityStats,
  getPropertyById,
  checkAvailability,
  uploadImages,
  createProperty,
  updateProperty,
  deleteProperty,
  getAdminStats,
} = require('../controllers/propertyController');
const {
  getPropertyReviews,
  createReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect, adminOnly } = require('../middleware/auth');
const { uploadPropertyImages } = require('../middleware/upload');
const {
  mongoIdParamValidator,
  propertyQueryValidator,
  createPropertyValidator,
  updatePropertyValidator,
  reviewValidator,
} = require('../middleware/validators');

// Public collection & aggregation routes
router.get('/featured', getFeaturedProperties);
router.get('/cities', getCityStats);
router.get('/admin/stats', protect, adminOnly, getAdminStats);
router.get('/', propertyQueryValidator, getProperties);

// Admin Multer image upload route
router.post(
  '/upload',
  protect,
  adminOnly,
  uploadPropertyImages.array('images', 5),
  uploadImages
);

// Public single property & availability routes
router.get('/:id', mongoIdParamValidator, getPropertyById);
router.get('/:id/availability', mongoIdParamValidator, checkAvailability);

// Property reviews
router.get('/:id/reviews', mongoIdParamValidator, getPropertyReviews);
router.post('/:id/reviews', protect, reviewValidator, createReview);
router.delete('/:id/reviews/:reviewId', protect, mongoIdParamValidator, deleteReview);

// Admin CRUD routes
router.post('/', protect, adminOnly, createPropertyValidator, createProperty);
router.put('/:id', protect, adminOnly, updatePropertyValidator, updateProperty);
router.delete('/:id', protect, adminOnly, mongoIdParamValidator, deleteProperty);

module.exports = router;
