import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Users,
  Hash,
  Clock,
  CheckCircle,
  XCircle,
  FileText,
  MapPin,
  X,
  Download,
} from 'lucide-react';
import Loading from '../components/Loading';
import ConfirmModal from '../components/ConfirmModal';
import { bookingAPI, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const statusConfig = {
  confirmed: {
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <CheckCircle className="h-3.5 w-3.5" />,
    label: 'Confirmed',
  },
  pending: {
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: <Clock className="h-3.5 w-3.5" />,
    label: 'Pending',
  },
  cancelled: {
    color: 'bg-red-50 text-red-600 border-red-200',
    icon: <XCircle className="h-3.5 w-3.5" />,
    label: 'Cancelled',
  },
};

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'pending', label: 'Pending' },
  { id: 'cancelled', label: 'Cancelled' },
];

const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const BookingCard = ({ booking, onCancelRequest, onDownloadReceipt, downloadingId }) => {
  const status = statusConfig[booking.status] || statusConfig.confirmed;
  const nights =
    booking.nights ||
    Math.round((new Date(booking.checkOut) - new Date(booking.checkIn)) / (1000 * 60 * 60 * 24));
  const canCancel = booking.status === 'confirmed' || booking.status === 'pending';
  const image = booking.propertyId?.images?.[0]
    ? resolveImageUrl(booking.propertyId.images[0])
    : null;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        {image && (
          <div className="sm:w-44 h-40 sm:h-auto flex-shrink-0">
            <img
              src={image}
              alt={booking.propertyName}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        )}

        <div className="flex-1 p-5">
          <div className="flex items-start justify-between mb-3 gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <Hash className="h-3 w-3 text-gray-400 flex-shrink-0" />
                <span className="text-xs font-mono text-gray-400">{booking.bookingReference}</span>
              </div>
              <h3 className="font-semibold text-gray-900 text-base leading-tight">
                {booking.propertyName}
              </h3>
              {booking.propertyId?.city && (
                <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                  <MapPin className="h-3 w-3" /> {booking.propertyId.city}
                </div>
              )}
            </div>
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border flex-shrink-0 ${status.color}`}
            >
              {status.icon} {status.label}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            <div className="bg-gray-50 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-gray-400 text-xs mb-1">
                <CalendarCheck className="h-3 w-3" /> Check-in
              </div>
              <p className="text-sm font-medium text-gray-800">{formatDate(booking.checkIn)}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-gray-400 text-xs mb-1">
                <CalendarCheck className="h-3 w-3" /> Check-out
              </div>
              <p className="text-sm font-medium text-gray-800">{formatDate(booking.checkOut)}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-gray-400 text-xs mb-1">
                <Users className="h-3 w-3" /> Guests
              </div>
              <p className="text-sm font-medium text-gray-800">{booking.guests}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-gray-400 text-xs mb-1">
                <Clock className="h-3 w-3" /> Duration
              </div>
              <p className="text-sm font-medium text-gray-800">
                {nights} night{nights !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-50">
            <div>
              {booking.totalAmount > 0 && (
                <div>
                  <span className="text-xs text-gray-400">
                    Total ({booking.paymentStatus || 'paid'} · {booking.paymentMethod || 'Card'})
                  </span>
                  <p className="text-base font-bold text-gray-900">
                    ₹{booking.totalAmount.toLocaleString('en-IN')}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/bookings/${booking._id}`}
                className="flex items-center gap-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
              >
                <FileText className="h-3.5 w-3.5" /> Invoice
              </Link>
              <button
                type="button"
                onClick={() => onDownloadReceipt(booking)}
                disabled={downloadingId === booking._id}
                className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingId === booking._id ? 'Downloading…' : 'Receipt'}
              </button>

              {canCancel && (
                <button
                  type="button"
                  onClick={() => onCancelRequest(booking._id)}
                  className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 border border-red-200 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const MyBookings = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingAPI.getMy();
      setBookings(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      try {
        const res = await bookingAPI.getMy();
        if (active) setBookings(res.data || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load bookings.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTargetId) return;
    setCancelLoading(true);
    try {
      await bookingAPI.cancel(cancelTargetId);
      setBookings((prev) =>
        prev.map((b) =>
          b._id === cancelTargetId ? { ...b, status: 'cancelled', paymentStatus: 'refunded' } : b
        )
      );
      showToast('Booking cancelled and refund initiated.', 'success');
      setCancelTargetId(null);
    } catch (err) {
      showToast(err.message || 'Failed to cancel booking.', 'error');
    } finally {
      setCancelLoading(false);
    }
  };

  const handleDownloadReceipt = async (booking) => {
    setDownloadingId(booking._id);
    try {
      await bookingAPI.downloadReceipt(booking._id, booking.bookingReference);
      showToast(`Downloaded receipt for ${booking.bookingReference}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to download receipt.', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const visibleBookings =
    statusFilter === 'all' ? bookings : bookings.filter((b) => b.status === statusFilter);

  return (
    <div className="min-h-screen bg-gray-50">
      <ConfirmModal
        isOpen={Boolean(cancelTargetId)}
        title="Cancel Booking"
        message="Are you sure you want to cancel this reservation? This will release the dates and mark any payment as refunded."
        confirmLabel="Yes, Cancel Booking"
        loading={cancelLoading}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTargetId(null)}
      />

      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-1">
            <div className="bg-emerald-50 p-2 rounded-xl">
              <FileText className="h-5 w-5 text-emerald-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
          </div>
          <p className="text-gray-500 text-sm">Hello {user?.name} — manage your reservations and download receipts.</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Pills */}
        {!loading && bookings.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap mb-6">
            {FILTER_TABS.map((t) => {
              const count =
                t.id === 'all'
                  ? bookings.length
                  : bookings.filter((b) => b.status === t.id).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusFilter(t.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    statusFilter === t.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {t.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <Loading message="Fetching your bookings…" />
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
            <p className="text-red-600 font-semibold mb-2">Failed to load bookings</p>
            <p className="text-red-500 text-sm mb-4">{error}</p>
            <button
              type="button"
              onClick={fetchBookings}
              className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        ) : visibleBookings.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="h-14 w-14 text-gray-200 mx-auto mb-4" />
            <p className="text-gray-600 font-semibold text-lg mb-2">No bookings found</p>
            <p className="text-gray-400 text-sm mb-6">
              {statusFilter === 'all'
                ? 'Your confirmed reservations will appear here.'
                : `No ${statusFilter} bookings at the moment.`}
            </p>
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-6 py-3 rounded-xl transition-colors text-sm"
            >
              Explore Properties
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleBookings.map((b) => (
              <BookingCard
                key={b._id}
                booking={b}
                onCancelRequest={setCancelTargetId}
                onDownloadReceipt={handleDownloadReceipt}
                downloadingId={downloadingId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
