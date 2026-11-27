const Review = require('../models/Review');
const Property = require('../models/Property');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const appEvents = require('../events/appEvents');

// @desc  Get all reviews for a property
// @route GET /api/properties/:id/reviews
const getPropertyReviews = asyncHandler(async (req, res, next) => {
  const property = await Property.findById(req.params.id).select('_id');
  if (!property) {
    return next(new AppError('Property not found.', 404));
  }

  const reviews = await Review.find({ propertyId: req.params.id })
    .populate('userId', 'name initials')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: reviews.length, data: reviews });
});

// @desc  Create or update a review for a property
// @route POST /api/properties/:id/reviews
const createReview = asyncHandler(async (req, res, next) => {
  const property = await Property.findById(req.params.id);
  if (!property) {
    return next(new AppError('Property not found.', 404));
  }

  const existing = await Review.findOne({
    propertyId: req.params.id,
    userId: req.user._id,
  });

  if (existing) {
    existing.rating = Number(req.body.rating);
    existing.title = req.body.title;
    existing.comment = req.body.comment;
    await existing.save();

    const populated = await Review.findById(existing._id).populate('userId', 'name initials');
    return res.json({
      success: true,
      message: 'Your review has been updated!',
      data: populated,
    });
  }

  const review = await Review.create({
    propertyId: req.params.id,
    userId: req.user._id,
    rating: Number(req.body.rating),
    title: req.body.title,
    comment: req.body.comment,
  });

  appEvents.emit('review:created', {
    reviewId: review._id.toString(),
    propertyId: req.params.id,
    userId: req.user._id.toString(),
    rating: review.rating,
  });

  const populated = await Review.findById(review._id).populate('userId', 'name initials');

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    data: populated,
  });
});

// @desc  Delete a review (author or admin)
// @route DELETE /api/properties/:id/reviews/:reviewId
const deleteReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findOne({
    _id: req.params.reviewId,
    propertyId: req.params.id,
  });

  if (!review) {
    return next(new AppError('Review not found.', 404));
  }

  const isAuthor = review.userId.toString() === req.user._id.toString();
  if (!isAuthor && req.user.role !== 'admin') {
    return next(new AppError('Not authorized to delete this review.', 403));
  }

  await Review.findOneAndDelete({ _id: review._id });

  res.json({ success: true, message: 'Review deleted.' });
});

module.exports = { getPropertyReviews, createReview, deleteReview };
