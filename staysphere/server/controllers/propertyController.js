const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const appEvents = require('../events/appEvents');
const { removeLocalImages } = require('../middleware/upload');

const SORT_MAP = {
  price_asc: { basePrice: 1 },
  price_desc: { basePrice: -1 },
  rating: { rating: -1, reviewCount: -1 },
  newest: { createdAt: -1 },
};

// @desc  Get all properties with filtering, availability engine, sorting & pagination
// @route GET /api/properties
const getProperties = asyncHandler(async (req, res) => {
  const {
    search,
    city,
    type,
    minPrice,
    maxPrice,
    guests,
    amenities,
    checkIn,
    checkOut,
    sort,
  } = req.query;

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter = {};

  if (search) {
    const searchRegex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { title: searchRegex },
      { city: searchRegex },
      { address: searchRegex },
      { description: searchRegex },
    ];
  }

  if (city) {
    filter.city = { $regex: city.trim(), $options: 'i' };
  }

  if (type && type !== 'All') {
    filter.type = type;
  }

  if (guests) {
    filter.maxGuests = { $gte: Number(guests) };
  }

  if (minPrice !== undefined && minPrice !== '' || maxPrice !== undefined && maxPrice !== '') {
    filter.basePrice = {};
    if (minPrice !== undefined && minPrice !== '') filter.basePrice.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.basePrice.$lte = Number(maxPrice);
  }

  if (amenities) {
    const amenityList = String(amenities)
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    if (amenityList.length > 0) {
      filter.amenities = { $all: amenityList };
    }
  }

  // Availability engine: exclude properties with overlapping confirmed/pending bookings
  if (checkIn && checkOut) {
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    if (!Number.isNaN(checkInDate.getTime()) && !Number.isNaN(checkOutDate.getTime()) && checkOutDate > checkInDate) {
      const bookedPropertyIds = await Booking.find({
        status: { $in: ['confirmed', 'pending'] },
        checkIn: { $lt: checkOutDate },
        checkOut: { $gt: checkInDate },
      }).distinct('propertyId');

      if (bookedPropertyIds.length > 0) {
        filter._id = { $nin: bookedPropertyIds };
      }
    }
  }

  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;

  const [properties, total] = await Promise.all([
    Property.find(filter).sort(sortOrder).skip(skip).limit(limit),
    Property.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: properties.length,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    data: properties,
  });
});

// @desc  Get featured properties
// @route GET /api/properties/featured
const getFeaturedProperties = asyncHandler(async (_req, res) => {
  const properties = await Property.find({ isFeatured: true }).sort({ rating: -1 }).limit(6);
  res.json({ success: true, count: properties.length, data: properties });
});

// @desc  Get city-level property aggregations
// @route GET /api/properties/cities
const getCityStats = asyncHandler(async (_req, res) => {
  const cities = await Property.getCityStats();
  res.json({ success: true, count: cities.length, data: cities });
});

// @desc  Get single property by ID (with virtual reviews)
// @route GET /api/properties/:id
const getPropertyById = asyncHandler(async (req, res, next) => {
  const property = await Property.findById(req.params.id).populate({
    path: 'reviews',
    options: { sort: { createdAt: -1 } },
    populate: { path: 'userId', select: 'name initials' },
  });

  if (!property) {
    return next(new AppError('Property not found', 404));
  }

  const bookedRanges = await Booking.getBookedRanges(property._id);

  res.json({
    success: true,
    data: property,
    bookedRanges,
  });
});

// @desc  Check property availability for given dates
// @route GET /api/properties/:id/availability?checkIn=&checkOut=
const checkAvailability = asyncHandler(async (req, res, next) => {
  const { checkIn, checkOut } = req.query;
  if (!checkIn || !checkOut) {
    return next(new AppError('checkIn and checkOut query parameters are required.', 400));
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
    return next(new AppError('Invalid date format.', 400));
  }

  if (checkOutDate <= checkInDate) {
    return next(new AppError('Check-out must be after check-in.', 400));
  }

  const hasConflict = await Booking.hasOverlap(req.params.id, checkInDate, checkOutDate);
  res.json({ success: true, available: !hasConflict });
});

// @desc  Upload property images via Multer
// @route POST /api/properties/upload
const uploadImages = asyncHandler(async (req, res, next) => {
  if (!req.files || req.files.length === 0) {
    return next(new AppError('Please select at least one image file to upload.', 400));
  }

  const files = req.files.map((file) => ({
    filename: file.filename,
    originalName: file.originalname,
    size: file.size,
    mimetype: file.mimetype,
    url: `/uploads/properties/${file.filename}`,
  }));

  res.status(201).json({
    success: true,
    message: `${files.length} image(s) uploaded successfully.`,
    files,
    urls: files.map((f) => f.url),
  });
});

// @desc  Create a new property (admin)
// @route POST /api/properties
const createProperty = asyncHandler(async (req, res) => {
  const property = await Property.create({
    ...req.body,
    createdBy: req.user._id,
  });

  appEvents.emit('property:created', {
    propertyId: property._id.toString(),
    title: property.title,
    createdBy: req.user._id.toString(),
  });

  res.status(201).json({
    success: true,
    message: 'Property created successfully.',
    data: property,
  });
});

// @desc  Update a property (admin)
// @route PUT /api/properties/:id
const updateProperty = asyncHandler(async (req, res, next) => {
  const property = await Property.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!property) {
    return next(new AppError('Property not found', 404));
  }

  appEvents.emit('property:updated', {
    propertyId: property._id.toString(),
    title: property.title,
    updatedBy: req.user._id.toString(),
  });

  res.json({
    success: true,
    message: 'Property updated successfully.',
    data: property,
  });
});

// @desc  Delete a property (admin) + clean up local uploaded files & related reviews
// @route DELETE /api/properties/:id
const deleteProperty = asyncHandler(async (req, res, next) => {
  const property = await Property.findByIdAndDelete(req.params.id);
  if (!property) {
    return next(new AppError('Property not found', 404));
  }

  await Promise.all([
    Review.deleteMany({ propertyId: property._id }),
    removeLocalImages(property.images),
  ]);

  appEvents.emit('property:deleted', {
    propertyId: property._id.toString(),
    deletedBy: req.user._id.toString(),
  });

  res.json({ success: true, message: 'Property deleted successfully.' });
});

// @desc  Admin analytics via Mongoose Aggregation
// @route GET /api/properties/admin/stats
const getAdminStats = asyncHandler(async (_req, res) => {
  const [
    totalProperties,
    totalUsers,
    totalReviews,
    bookingSummary,
    revenueByType,
    cityStats,
  ] = await Promise.all([
    Property.countDocuments(),
    User.countDocuments(),
    Review.countDocuments(),
    Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$status', 'confirmed'] }, { $eq: ['$paymentStatus', 'paid'] }] },
                '$totalAmount',
                0,
              ],
            },
          },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { status: 'confirmed', paymentStatus: 'paid' } },
      {
        $lookup: {
          from: 'properties',
          localField: 'propertyId',
          foreignField: '_id',
          as: 'property',
        },
      },
      { $unwind: '$property' },
      {
        $group: {
          _id: '$property.type',
          bookings: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { revenue: -1 } },
      { $project: { _id: 0, type: '$_id', bookings: 1, revenue: 1 } },
    ]),
    Property.getCityStats(),
  ]);

  const statusBreakdown = {};
  let totalBookings = 0;
  let totalRevenue = 0;

  for (const row of bookingSummary) {
    statusBreakdown[row._id] = row.count;
    if (row._id !== 'demo') {
      totalBookings += row.count;
    }
    totalRevenue += row.revenue;
  }

  res.json({
    success: true,
    data: {
      totalProperties,
      totalBookings,
      totalRevenue,
      totalUsers,
      totalReviews,
      statusBreakdown,
      revenueByType,
      cityStats,
    },
  });
});

module.exports = {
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
};
