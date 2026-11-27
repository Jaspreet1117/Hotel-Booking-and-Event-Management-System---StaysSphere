const express = require('express');
const router = express.Router();
const { getSystemMetrics } = require('../controllers/systemController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/metrics', protect, adminOnly, getSystemMetrics);

module.exports = router;
