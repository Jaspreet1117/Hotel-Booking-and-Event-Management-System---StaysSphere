const mongoose = require('mongoose');

const PROPERTY_TYPES = [
  'Hotel',
  'Villa',
  'Resort',
  'Homestay',
  'Hostel',
  'Apartment',
  'Event Venue',
];

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    type: {
      type: String,
      required: [true, 'Property type is required'],
      enum: PROPERTY_TYPES,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    // Embedded subdocument for structured location metadata
    location: {
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'India' },
      pincode: { type: String, trim: true, default: '' },
    },
    // Embedded subdocument for stay policies
    policies: {
      checkInTime: { type: String, default: '14:00' },
      checkOutTime: { type: String, default: '11:00' },
      cancellationPolicy: {
        type: String,
        enum: ['Flexible', 'Moderate', 'Strict'],
        default: 'Flexible',
      },
    },
    images: {
      type: [String],
      default: [],
    },
    amenities: {
      type: [String],
      default: [],
    },
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Price cannot be negative'],
    },
    maxGuests: {
      type: Number,
      required: [true, 'Max guests is required'],
      min: [1, 'At least 1 guest required'],
    },
    rating: {
      type: Number,
      default: 4.5,
      min: 1,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound & text indexes for scalable filtering, sorting, and search
propertySchema.index({ city: 1, type: 1, basePrice: 1 });
propertySchema.index({ isFeatured: 1, rating: -1 });
propertySchema.index({ basePrice: 1, maxGuests: 1 });
propertySchema.index({ title: 'text', city: 'text', description: 'text', address: 'text' });

propertySchema.virtual('formattedPrice').get(function () {
  return `₹${Number(this.basePrice || 0).toLocaleString('en-IN')}`;
});

propertySchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'propertyId',
});

// Aggregation helper for city-level discovery chips and analytics
propertySchema.statics.getCityStats = function () {
  return this.aggregate([
    {
      $group: {
        _id: '$city',
        propertyCount: { $sum: 1 },
        avgPrice: { $avg: '$basePrice' },
        minPrice: { $min: '$basePrice' },
        avgRating: { $avg: '$rating' },
      },
    },
    { $sort: { propertyCount: -1, avgRating: -1 } },
    {
      $project: {
        _id: 0,
        city: '$_id',
        propertyCount: 1,
        avgPrice: { $round: ['$avgPrice', 0] },
        minPrice: 1,
        avgRating: { $round: ['$avgRating', 1] },
      },
    },
  ]);
};

propertySchema.statics.PROPERTY_TYPES = PROPERTY_TYPES;

module.exports = mongoose.model('Property', propertySchema);
