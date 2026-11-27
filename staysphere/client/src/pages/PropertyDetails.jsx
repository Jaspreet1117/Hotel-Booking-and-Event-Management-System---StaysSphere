import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Users,
  Star,
  Tag,
  Calendar,
  ChevronLeft,
  Wifi,
  Coffee,
  Car,
  Dumbbell,
  Waves,
  Utensils,
  CheckCircle,
  AlertCircle,
  Info,
  Clock,
  ShieldCheck,
  Trash2,
  MessageSquarePlus,
} from 'lucide-react';
import Loading from '../components/Loading';
import PaymentModal from '../components/PaymentModal';
import ConfirmModal from '../components/ConfirmModal';
import StarRating from '../components/StarRating';
import { propertyAPI, bookingAPI, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLocalStorage } from '../hooks/useLocalStorage';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80';

const getToday = () => new Date().toISOString().split('T')[0];

const getNextDay = (dateStr) => {
  if (!dateStr) return getToday();
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

const amenityIcons = {
  'Free WiFi': <Wifi className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  'High-Speed WiFi': <Wifi className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  'Swimming Pool': <Waves className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  'Private Pool': <Waves className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  'Rooftop Pool': <Waves className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  Restaurant: <Utensils className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  'Fine Dining': <Utensils className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  Gym: <Dumbbell className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  'Gym Access': <Dumbbell className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  Parking: <Car className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  'Valet Parking': <Car className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
  Breakfast: <Coffee className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />,
};

const PropertyDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [recentIds, setRecentIds] = useLocalStorage('ss_recent_properties', []);

  const [property, setProperty] = useState(null);
  const [bookedRanges, setBookedRanges] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState(0);

  const [today] = useState(getToday);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [specialRequests, setSpecialRequests] = useState('');

  const [availability, setAvailability] = useState(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [showPayment, setShowPayment] = useState(false);

  // Review state
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [deleteReviewId, setDeleteReviewId] = useState(null);
  const [deletingReview, setDeletingReview] = useState(false);

  const fetchProperty = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await propertyAPI.getById(id);
      setProperty(res.data);
      setBookedRanges(res.bookedRanges || []);
      setReviews(res.data?.reviews || []);
    } catch (err) {
      setError(err.message || 'Property not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError('');
      try {
        const res = await propertyAPI.getById(id);
        if (!active) return;
        setProperty(res.data);
        setBookedRanges(res.bookedRanges || []);
        setReviews(res.data?.reviews || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Property not found.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!id) return;
    setRecentIds((prev) => [id, ...prev.filter((item) => item !== id)].slice(0, 6));
  }, [id, setRecentIds]);

  useEffect(() => {
    if (!checkIn || !checkOut || !id || checkOut <= checkIn) return;
    let active = true;
    const check = async () => {
      setCheckingAvail(true);
      try {
        const res = await propertyAPI.checkAvail(id, checkIn, checkOut);
        if (active) setAvailability(res.available);
      } catch {
        if (active) setAvailability(null);
      } finally {
        if (active) setCheckingAvail(false);
      }
    };
    check();
    return () => {
      active = false;
    };
  }, [checkIn, checkOut, id]);

  const nights =
    checkIn && checkOut
      ? Math.max(0, Math.round((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24)))
      : 0;

  const subtotal = nights > 0 && property ? nights * property.basePrice : 0;
  const taxes = Math.round(subtotal * 0.12);
  const totalPrice = subtotal + taxes;

  const handleReserve = () => {
    setBookingError('');
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/property/${id}` } } });
      return;
    }
    if (!checkIn || !checkOut) {
      return setBookingError('Please select check-in and check-out dates.');
    }
    if (nights <= 0) {
      return setBookingError('Check-out must be after check-in.');
    }
    if (guests < 1 || guests > property.maxGuests) {
      return setBookingError(`Guests must be between 1 and ${property.maxGuests}.`);
    }
    if (availability === false) {
      return setBookingError('Property is not available for these dates.');
    }
    setShowPayment(true);
  };

  const handleConfirmBooking = async (paymentMethod) => {
    await bookingAPI.create({
      propertyId: id,
      checkIn,
      checkOut,
      guests,
      specialRequests,
      paymentMethod,
    });
    showToast('Booking confirmed! Redirecting to your bookings…', 'success');
  };

  const handlePaymentComplete = () => {
    setShowPayment(false);
    navigate('/bookings');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.title.trim() || !reviewForm.comment.trim()) {
      return showToast('Please enter a review title and comment.', 'error');
    }
    setReviewSubmitting(true);
    try {
      const res = await propertyAPI.addReview(id, reviewForm);
      showToast(res.message || 'Review saved!', 'success');
      setReviewForm({ rating: 5, title: '', comment: '' });
      await fetchProperty();
    } catch (err) {
      showToast(err.message || 'Could not submit review.', 'error');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleConfirmDeleteReview = async () => {
    if (!deleteReviewId) return;
    setDeletingReview(true);
    try {
      await propertyAPI.deleteReview(id, deleteReviewId);
      showToast('Review deleted.', 'info');
      setDeleteReviewId(null);
      await fetchProperty();
    } catch (err) {
      showToast(err.message || 'Could not delete review.', 'error');
    } finally {
      setDeletingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading message="Loading property details…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <p className="text-red-500 font-medium text-lg mb-3">{error}</p>
          <Link
            to="/explore"
            className="text-emerald-600 hover:underline text-sm flex items-center gap-1 justify-center"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  if (!property) return null;

  const images = (property.images?.length ? property.images : [FALLBACK_IMAGE]).map(resolveImageUrl);

  return (
    <div className="min-h-screen bg-gray-50">
      <PaymentModal
        isOpen={showPayment}
        onClose={() => setShowPayment(false)}
        onConfirmBooking={handleConfirmBooking}
        onComplete={handlePaymentComplete}
        subtotal={subtotal}
        taxes={taxes}
        totalAmount={totalPrice}
        propertyName={property.title}
        nights={nights}
      />

      <ConfirmModal
        isOpen={Boolean(deleteReviewId)}
        title="Delete Review"
        message="Are you sure you want to remove this review? The property rating will be recalculated."
        confirmLabel="Delete"
        loading={deletingReview}
        onConfirm={handleConfirmDeleteReview}
        onCancel={() => setDeleteReviewId(null)}
      />

      {/* Back */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-emerald-600 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Explore
          </Link>
          {recentIds.length > 1 && (
            <span className="text-xs text-gray-400">
              {recentIds.length} recently viewed stays saved
            </span>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Image Gallery */}
        <div className="mb-8">
          <div className="relative rounded-2xl overflow-hidden h-80 sm:h-[440px] mb-3 shadow-md">
            <img
              src={images[activeImage]}
              alt={property.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = FALLBACK_IMAGE;
              }}
            />
            <span className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm text-sm font-semibold px-3 py-1 rounded-full text-emerald-700">
              {property.type}
            </span>
            {property.rating && (
              <span className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm text-sm font-semibold px-3 py-1 rounded-full flex items-center gap-1 text-amber-600">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(property.rating).toFixed(1)}
                <span className="text-gray-400 text-xs font-normal">
                  ({property.reviewCount || reviews.length} reviews)
                </span>
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`flex-shrink-0 h-16 w-24 rounded-lg overflow-hidden border-2 transition-all ${
                    i === activeImage
                      ? 'border-emerald-500'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = FALLBACK_IMAGE;
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Details */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                {property.title}
              </h1>
              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <MapPin className="h-4 w-4 text-emerald-500" /> {property.address}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              {[
                {
                  label: 'Price/Night',
                  value: `₹${property.basePrice?.toLocaleString('en-IN')}`,
                  icon: <Tag className="h-4 w-4 text-emerald-500" />,
                },
                {
                  label: 'Max Guests',
                  value: `${property.maxGuests} guests`,
                  icon: <Users className="h-4 w-4 text-emerald-500" />,
                },
                {
                  label: 'Rating',
                  value: `${Number(property.rating || 4.5).toFixed(1)} / 5`,
                  icon: <Star className="h-4 w-4 text-amber-400" />,
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="bg-white rounded-xl p-4 border border-gray-100 text-center"
                >
                  <div className="flex justify-center mb-1">{s.icon}</div>
                  <p className="text-sm font-semibold text-gray-900">{s.value}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Description */}
            <div className="bg-white rounded-xl p-5 border border-gray-100">
              <h2 className="font-semibold text-gray-900 mb-3">About this property</h2>
              <p className="text-gray-600 text-sm leading-relaxed">{property.description}</p>
            </div>

            {/* Policies */}
            {property.policies && (
              <div className="bg-white rounded-xl p-5 border border-gray-100">
                <h2 className="font-semibold text-gray-900 mb-3">House Rules & Policies</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-emerald-500" />
                    <div>
                      <p className="text-xs text-gray-400">Check-in</p>
                      <p className="font-medium text-gray-800">
                        {property.policies.checkInTime || '14:00'}
                      </p>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-emerald-500" />
                    <div>
                      <p className="text-xs text-gray-400">Check-out</p>
                      <p className="font-medium text-gray-800">
                        {property.policies.checkOutTime || '11:00'}
                      </p>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    <div>
                      <p className="text-xs text-gray-400">Cancellation</p>
                      <p className="font-medium text-gray-800">
                        {property.policies.cancellationPolicy || 'Flexible'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <div className="bg-white rounded-xl p-5 border border-gray-100">
                <h2 className="font-semibold text-gray-900 mb-4">Amenities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {property.amenities.map((a) => (
                    <div
                      key={a}
                      className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-lg"
                    >
                      {amenityIcons[a] || (
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                      )}
                      {a}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews Section */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">
                  Guest Reviews ({reviews.length})
                </h2>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-600">
                  <StarRating value={property.rating || 4.5} />
                  <span>{Number(property.rating || 4.5).toFixed(1)}</span>
                </div>
              </div>

              {user ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                      <MessageSquarePlus className="h-4 w-4 text-emerald-600" />
                      Share your experience
                    </span>
                    <StarRating
                      value={reviewForm.rating}
                      size="md"
                      onChange={(r) => setReviewForm((prev) => ({ ...prev, rating: r }))}
                    />
                  </div>
                  <input
                    type="text"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Review headline (e.g. Wonderful hospitality!)"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <textarea
                    rows={2}
                    value={reviewForm.comment}
                    onChange={(e) =>
                      setReviewForm((prev) => ({ ...prev, comment: e.target.value }))
                    }
                    placeholder="Tell future guests about the rooms, location, and service…"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors"
                  >
                    {reviewSubmitting ? 'Submitting…' : 'Post Review'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-gray-500 bg-gray-50 rounded-xl px-4 py-3">
                  <Link to="/login" className="text-emerald-600 font-semibold hover:underline">
                    Sign in
                  </Link>{' '}
                  to write a review for this property.
                </p>
              )}

              {reviews.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">
                  No reviews yet. Be the first to review!
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => {
                    const authorId = rev.userId?._id || rev.userId;
                    const canDelete =
                      user && (isAdmin || String(authorId) === String(user._id));
                    return (
                      <div
                        key={rev._id}
                        className="border border-gray-100 rounded-xl p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">
                              {rev.userId?.initials || rev.userId?.name?.charAt(0) || 'G'}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900">
                                {rev.userId?.name || 'Verified Guest'}
                              </p>
                              <p className="text-xs text-gray-400">
                                {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <StarRating value={rev.rating} />
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleteReviewId(rev._id)}
                                className="text-gray-400 hover:text-red-600 p-1"
                                aria-label="Delete review"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm font-medium text-gray-800">{rev.title}</p>
                        <p className="text-sm text-gray-600 leading-relaxed">{rev.comment}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Booking Widget */}
          <div>
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sticky top-24">
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-2xl font-bold text-gray-900">
                  ₹{property.basePrice?.toLocaleString('en-IN')}
                </span>
                <span className="text-gray-400 text-sm">/night</span>
              </div>

              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Check-in</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <input
                      type="date"
                      value={checkIn}
                      min={today}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCheckIn(val);
                        setAvailability(null);
                        if (checkOut && checkOut <= val) setCheckOut('');
                      }}
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Check-out</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <input
                      type="date"
                      value={checkOut}
                      min={getNextDay(checkIn)}
                      onChange={(e) => {
                        setCheckOut(e.target.value);
                        setAvailability(null);
                      }}
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Guests <span className="text-gray-400">(max {property.maxGuests})</span>
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <input
                      type="number"
                      value={guests}
                      min={1}
                      max={property.maxGuests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Special Requests <span className="text-gray-400">(optional)</span>
                  </label>
                  <textarea
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    rows={2}
                    placeholder="e.g. early check-in, ground floor…"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                  />
                </div>
              </div>

              {/* Upcoming Reserved Dates Hint */}
              {bookedRanges.length > 0 && (
                <div className="mb-3 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600">
                  <p className="font-semibold text-slate-700 mb-1">Upcoming Reserved Dates:</p>
                  <ul className="space-y-0.5">
                    {bookedRanges.slice(0, 3).map((r, idx) => (
                      <li key={idx}>
                        {new Date(r.checkIn).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}{' '}
                        –{' '}
                        {new Date(r.checkOut).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Availability status */}
              {checkIn && checkOut && nights > 0 && (
                <div
                  className={`mb-3 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 ${
                    checkingAvail
                      ? 'bg-gray-50 text-gray-500'
                      : availability === true
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : availability === false
                      ? 'bg-red-50 text-red-600 border border-red-200'
                      : 'bg-gray-50 text-gray-400'
                  }`}
                >
                  {checkingAvail ? (
                    <>
                      <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                      Checking availability…
                    </>
                  ) : availability === true ? (
                    <>
                      <CheckCircle className="h-3.5 w-3.5" /> Available for your dates!
                    </>
                  ) : availability === false ? (
                    <>
                      <AlertCircle className="h-3.5 w-3.5" /> Not available for these dates
                    </>
                  ) : null}
                </div>
              )}

              {/* Price breakdown */}
              {nights > 0 && (
                <div className="bg-emerald-50 rounded-xl p-3 mb-4 border border-emerald-100 space-y-1">
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>
                      ₹{property.basePrice?.toLocaleString('en-IN')} × {nights} night
                      {nights !== 1 ? 's' : ''}
                    </span>
                    <span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>GST & Taxes (12%)</span>
                    <span>₹{taxes.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="border-t border-emerald-200 pt-2 mt-1 flex justify-between font-semibold text-sm text-gray-900">
                    <span>Total</span>
                    <span>₹{totalPrice.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              )}

              {bookingError && (
                <div className="mb-3 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs text-red-600 flex items-start gap-2">
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" /> {bookingError}
                </div>
              )}

              <button
                type="button"
                onClick={handleReserve}
                disabled={availability === false}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
              >
                {user ? 'Reserve Now' : 'Sign In to Book'}
              </button>

              {!user && (
                <div className="mt-3 flex items-start gap-1.5">
                  <Info className="h-3.5 w-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-gray-400">You need to be logged in to make a booking.</p>
                </div>
              )}
              <p className="text-center text-xs text-gray-400 mt-2">
                Instant confirmation & downloadable receipt
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetails;
