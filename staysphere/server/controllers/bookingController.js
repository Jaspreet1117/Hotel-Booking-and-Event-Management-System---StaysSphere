const { Readable } = require('stream');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const appEvents = require('../events/appEvents');

const generateRef = () => {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SS-${ts}-${rand}`;
};

// @desc  Get all bookings (admin) with optional status filter, search & pagination
// @route GET /api/bookings
const getBookings = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [
      { bookingReference: regex },
      { propertyName: regex },
      { guestName: regex },
      { guestEmail: regex },
    ];
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('propertyId', 'title city images type')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: bookings.length,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    data: bookings,
  });
});

// @desc  Get bookings for logged-in user
// @route GET /api/bookings/my
const getMyBookings = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }

  const bookings = await Booking.find(filter)
    .populate('propertyId', 'title city images type address')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: bookings.length, data: bookings });
});

// @desc  Get single booking by ID (owner or admin only)
// @route GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate('propertyId', 'title city address images basePrice type')
    .populate('userId', 'name email');

  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  const isOwner = booking.userId && booking.userId._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('Not authorized to view this booking.', 403));
  }

  res.json({ success: true, data: booking });
});

// @desc  Stream a downloadable booking receipt using Node Readable Stream + Buffer
// @route GET /api/bookings/:id/receipt
const downloadBookingReceipt = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id).populate('propertyId', 'title city address type');
  if (!booking) {
    return next(new AppError('Booking not found', 404));
  }

  const isOwner = booking.userId && booking.userId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('Not authorized to access this receipt.', 403));
  }

  const checkInStr = new Date(booking.checkIn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const checkOutStr = new Date(booking.checkOut).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const receiptText = [
    '====================================================',
    '               STAYSPHERE BOOKING RECEIPT            ',
    '====================================================',
    `Booking Reference : ${booking.bookingReference}`,
    `Status            : ${booking.status.toUpperCase()}`,
    `Payment Status    : ${booking.paymentStatus.toUpperCase()} (${booking.paymentMethod})`,
    `Issued At         : ${new Date(booking.createdAt).toLocaleString('en-IN')}`,
    '----------------------------------------------------',
    `Property          : ${booking.propertyName}`,
    `Location          : ${booking.propertyId?.address || booking.propertyId?.city || 'India'}`,
    `Guest Name        : ${booking.guestName}`,
    `Guest Email       : ${booking.guestEmail}`,
    `Check-in          : ${checkInStr}`,
    `Check-out         : ${checkOutStr}`,
    `Duration          : ${booking.nights} night(s)`,
    `Guests            : ${booking.guests}`,
    '----------------------------------------------------',
    `Nightly Rate      : INR ${(booking.priceBreakdown?.nightlyRate || 0).toLocaleString('en-IN')}`,
    `Subtotal          : INR ${(booking.priceBreakdown?.subtotal || booking.totalAmount).toLocaleString('en-IN')}`,
    `Taxes & Fees      : INR ${(booking.priceBreakdown?.taxes || 0).toLocaleString('en-IN')}`,
    `Total Amount      : INR ${booking.totalAmount.toLocaleString('en-IN')}`,
    '====================================================',
    'Thank you for choosing StaySphere!',
    '',
  ].join('\n');

  const buffer = Buffer.from(receiptText, 'utf8');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="receipt-${booking.bookingReference}.txt"`);
  res.setHeader('Content-Length', String(buffer.length));

  Readable.from(buffer).pipe(res);
});

// @desc  Stream CSV export of bookings (admin)
// @route GET /api/bookings/export/csv
const exportBookingsCsv = asyncHandler(async (_req, res) => {
  const bookings = await Booking.find().sort({ createdAt: -1 }).lean();

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = ['Reference', 'Property', 'Guest', 'Email', 'CheckIn', 'CheckOut', 'Guests', 'TotalAmount', 'Status', 'PaymentStatus'];
  const rows = bookings.map((b) =>
    [
      b.bookingReference,
      b.propertyName,
      b.guestName,
      b.guestEmail,
      new Date(b.checkIn).toISOString().split('T')[0],
      new Date(b.checkOut).toISOString().split('T')[0],
      b.guests,
      b.totalAmount,
      b.status,
      b.paymentStatus,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvBuffer = Buffer.from([headers.join(','), ...rows].join('\n'), 'utf8');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="staysphere-bookings.csv"');
  res.setHeader('Content-Length', String(csvBuffer.length));

  Readable.from(csvBuffer).pipe(res);
});

// @desc  Create a new booking
// @route POST /api/bookings
const createBooking = asyncHandler(async (req, res, next) => {
  const { propertyId, checkIn, checkOut, guests, specialRequests, paymentMethod } = req.body;

  const property = await Property.findById(propertyId);
  if (!property) {
    return next(new AppError('Property not found.', 404));
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
    return next(new AppError('Invalid check-in or check-out date.', 400));
  }
  if (checkInDate < today) {
    return next(new AppError('Check-in date cannot be in the past.', 400));
  }
  if (checkOutDate <= checkInDate) {
    return next(new AppError('Check-out date must be after check-in date.', 400));
  }
  if (Number(guests) > property.maxGuests) {
    return next(new AppError(`This property allows a maximum of ${property.maxGuests} guests.`, 400));
  }

  const hasConflict = await Booking.hasOverlap(propertyId, checkInDate, checkOutDate);
  if (hasConflict) {
    return next(
      new AppError(
        'This property is not available for the selected dates. Please choose different dates.',
        409
      )
    );
  }

  const nights = Math.round((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
  const subtotal = nights * property.basePrice;
  const taxes = Math.round(subtotal * 0.12); // 12% GST
  const totalAmount = subtotal + taxes;
  const method = paymentMethod || 'Card';

  const booking = await Booking.create({
    bookingReference: generateRef(),
    userId: req.user._id,
    propertyId,
    propertyName: property.title,
    guestName: req.user.name,
    guestEmail: req.user.email,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    guests: Number(guests),
    priceBreakdown: {
      nightlyRate: property.basePrice,
      nights,
      subtotal,
      taxes,
    },
    totalAmount,
    status: method === 'PayAtHotel' ? 'pending' : 'confirmed',
    paymentStatus: method === 'PayAtHotel' ? 'unpaid' : 'paid',
    paymentMethod: method,
    specialRequests: specialRequests || '',
    isDemo: false,
  });

  appEvents.emit('booking:created', {
    bookingId: booking._id.toString(),
    bookingReference: booking.bookingReference,
    userId: req.user._id.toString(),
    propertyId: property._id.toString(),
    totalAmount,
  });

  const populated = await Booking.findById(booking._id).populate(
    'propertyId',
    'title city images type address'
  );

  res.status(201).json({
    success: true,
    message: 'Booking confirmed!',
    data: populated,
  });
});

// @desc  Cancel a booking
// @route PATCH /api/bookings/:id/cancel
const cancelBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  const isOwner = booking.userId && booking.userId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('Not authorized to cancel this booking.', 403));
  }
  if (booking.status === 'cancelled') {
    return next(new AppError('Booking is already cancelled.', 400));
  }

  booking.status = 'cancelled';
  booking.paymentStatus = booking.paymentStatus === 'paid' ? 'refunded' : 'unpaid';
  await booking.save();

  appEvents.emit('booking:cancelled', {
    bookingId: booking._id.toString(),
    bookingReference: booking.bookingReference,
    cancelledBy: req.user._id.toString(),
  });

  res.json({ success: true, message: 'Booking cancelled successfully.', data: booking });
});

// @desc  Update booking status (admin)
// @route PATCH /api/bookings/:id/status
const updateBookingStatus = asyncHandler(async (req, res, next) => {
  const { status, paymentStatus } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  if (status) {
    if (!['confirmed', 'pending', 'cancelled'].includes(status)) {
      return next(new AppError('Invalid status value.', 400));
    }
    booking.status = status;
  }
  if (paymentStatus) {
    if (!['unpaid', 'paid', 'refunded'].includes(paymentStatus)) {
      return next(new AppError('Invalid paymentStatus value.', 400));
    }
    booking.paymentStatus = paymentStatus;
  }

  await booking.save();

  appEvents.emit('booking:status_updated', {
    bookingId: booking._id.toString(),
    status: booking.status,
    updatedBy: req.user._id.toString(),
  });

  res.json({ success: true, message: 'Booking updated.', data: booking });
});

module.exports = {
  getBookings,
  getMyBookings,
  getBookingById,
  downloadBookingReceipt,
  exportBookingsCsv,
  createBooking,
  cancelBooking,
  updateBookingStatus,
};
