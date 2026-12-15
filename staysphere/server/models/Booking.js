const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    // bookingReference: {
    //   type: String
    // },
    bookingReference: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    propertyName: {
      type: String,
      required: true,
    },
    guestName: {
      type: String,
      default: 'Guest',
    },
    guestEmail: {
      type: String,
      default: '',
    },
    checkIn: {
      type: Date,
      required: true,
    },
    checkOut: {
      type: Date,
      required: true,
    },
    guests: {
      type: Number,
      required: true,
      min: 1,
    },
    // Embedded breakdown for transparent billing & receipts
    priceBreakdown: {
      nightlyRate: { type: Number, default: 0 },
      nights: { type: Number, default: 1 },
      subtotal: { type: Number, default: 0 },
      taxes: { type: Number, default: 0 },
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['demo', 'confirmed', 'pending', 'cancelled'],
      default: 'confirmed',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded'],
      default: 'paid',
    },
    paymentMethod: {
      type: String,
      enum: ['Card', 'UPI', 'NetBanking', 'PayAtHotel'],
      default: 'Card',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    specialRequests: {
      type: String,
      maxlength: [500, 'Special requests cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for availability conflict engine & user history queries
bookingSchema.index({ propertyId: 1, status: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ status: 1, paymentStatus: 1, createdAt: -1 });

bookingSchema.virtual('nights').get(function () {
  if (!this.checkIn || !this.checkOut) return 0;
  return Math.max(0, Math.round((new Date(this.checkOut) - new Date(this.checkIn)) / (1000 * 60 * 60 * 24)));
});

// Ensure valid reference & date order before saving
bookingSchema.pre('validate', function () {
  if (!this.bookingReference) {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.bookingReference = `SS-${ts}-${rand}`;
  }
  if (this.checkIn && this.checkOut && new Date(this.checkOut) <= new Date(this.checkIn)) {
    this.invalidate('checkOut', 'Check-out date must be after check-in date');
  }
});

// Reusable availability conflict check
bookingSchema.statics.hasOverlap = async function (propertyId, checkInDate, checkOutDate) {
  const conflict = await this.findOne({
    propertyId,
    status: { $in: ['confirmed', 'pending'] },
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
  }).lean();
  return Boolean(conflict);
};

// Upcoming booked date windows for property calendar indicators
bookingSchema.statics.getBookedRanges = function (propertyId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return this.find({
    propertyId,
    status: { $in: ['confirmed', 'pending'] },
    checkOut: { $gte: today },
  })
    .select('checkIn checkOut status -_id')
    .sort({ checkIn: 1 })
    .lean();
};

module.exports = mongoose.model('Booking', bookingSchema);
