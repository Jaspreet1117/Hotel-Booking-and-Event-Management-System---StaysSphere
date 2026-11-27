const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  getAllUsers,
} = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/sanitize');
const {
  registerValidator,
  loginValidator,
  updateProfileValidator,
  changePasswordValidator,
} = require('../middleware/validators');

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many authentication attempts. Please wait a few minutes.',
});

router.post('/register', authLimiter, registerValidator, register);
router.post('/login', authLimiter, loginValidator, login);
router.get('/me', protect, getMe);
router.patch('/me', protect, updateProfileValidator, updateProfile);
router.patch('/password', protect, changePasswordValidator, changePassword);
router.get('/users', protect, adminOnly, getAllUsers);

module.exports = router;
