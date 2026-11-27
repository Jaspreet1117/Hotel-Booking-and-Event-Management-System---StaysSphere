const express = require('express');
const router = express.Router();
const {
  getBookings,
  getMyBookings,
  getBookingById,
  downloadBookingReceipt,
  exportBookingsCsv,
  createBooking,
  cancelBooking,
  updateBookingStatus,
} = require('../controllers/bookingController');
const { protect, adminOnly } = require('../middleware/auth');
const { mongoIdParamValidator, createBookingValidator } = require('../middleware/validators');

router.get('/my', protect, getMyBookings);
router.get('/export/csv', protect, adminOnly, exportBookingsCsv);
router.get('/', protect, adminOnly, getBookings);
router.get('/:id', protect, mongoIdParamValidator, getBookingById);
router.get('/:id/receipt', protect, mongoIdParamValidator, downloadBookingReceipt);
router.post('/', protect, createBookingValidator, createBooking);
router.patch('/:id/cancel', protect, mongoIdParamValidator, cancelBooking);
router.patch('/:id/status', protect, adminOnly, mongoIdParamValidator, updateBookingStatus);

module.exports = router;
