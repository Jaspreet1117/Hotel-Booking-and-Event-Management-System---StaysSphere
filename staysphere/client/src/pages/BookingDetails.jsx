import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronLeft,
  Download,
  Printer,
  Calendar,
  MapPin,
  Users,
  CheckCircle,
  Hash,
  CreditCard,
} from 'lucide-react';
import Loading from '../components/Loading';
import { bookingAPI, resolveImageUrl } from '../services/api';
import { formatDisplayDate, formatINR } from '../utils/bookingUtils';
import { useToast } from '../context/ToastContext';

const BookingDetails = () => {
  const { id } = useParams();
  const { showToast } = useToast();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      try {
        const res = await bookingAPI.getById(id);
        if (active) setBooking(res.data);
      } catch (err) {
        if (active) setError(err.message || 'Could not load booking details.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleDownload = async () => {
    if (!booking) return;
    setDownloading(true);
    try {
      await bookingAPI.downloadReceipt(booking._id, booking.bookingReference);
      showToast('Receipt downloaded!', 'success');
    } catch (err) {
      showToast(err.message || 'Download failed.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading message="Loading booking invoice…" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-red-500 font-semibold mb-3">{error || 'Booking not found.'}</p>
          <Link to="/bookings" className="text-emerald-600 text-sm hover:underline">
            ← Back to My Bookings
          </Link>
        </div>
      </div>
    );
  }

  const image = booking.propertyId?.images?.[0]
    ? resolveImageUrl(booking.propertyId.images[0])
    : null;
  const nights = booking.nights || booking.priceBreakdown?.nights || 1;
  const subtotal = booking.priceBreakdown?.subtotal || booking.totalAmount;
  const taxes = booking.priceBreakdown?.taxes || 0;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-emerald-600"
          >
            <ChevronLeft className="h-4 w-4" /> Back to My Bookings
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50"
            >
              <Printer className="h-3.5 w-3.5" /> Print Voucher
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading ? 'Streaming…' : 'Download Receipt'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-mono mb-1">
                <Hash className="h-3.5 w-3.5" /> {booking.bookingReference}
              </div>
              <h1 className="text-xl font-bold">{booking.propertyName}</h1>
              {booking.propertyId?.address && (
                <p className="text-xs text-slate-300 flex items-center gap-1 mt-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                  {booking.propertyId.address}
                </p>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold uppercase">
              <CheckCircle className="h-3.5 w-3.5" /> {booking.status}
            </span>
          </div>

          {image && (
            <img
              src={image}
              alt={booking.propertyName}
              className="w-full h-52 object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          )}

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                  <Calendar className="h-3 w-3" /> Check-in
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {formatDisplayDate(booking.checkIn)}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                  <Calendar className="h-3 w-3" /> Check-out
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {formatDisplayDate(booking.checkOut)}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                  <Users className="h-3 w-3" /> Guests
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {booking.guests} ({nights} night{nights !== 1 ? 's' : ''})
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                  <CreditCard className="h-3 w-3" /> Payment
                </p>
                <p className="text-sm font-semibold text-gray-900 capitalize">
                  {booking.paymentStatus} · {booking.paymentMethod}
                </p>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5 space-y-2 text-sm">
              <h2 className="font-semibold text-gray-900 mb-3">Itemized Invoice</h2>
              <div className="flex justify-between text-gray-600">
                <span>
                  Accommodation ({nights} night{nights !== 1 ? 's' : ''})
                </span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>GST & Hospitality Taxes (12%)</span>
                <span>{formatINR(taxes)}</span>
              </div>
              <div className="border-t border-gray-200 pt-3 mt-2 flex justify-between font-bold text-base text-gray-900">
                <span>Total Amount</span>
                <span className="text-emerald-700">{formatINR(booking.totalAmount)}</span>
              </div>
            </div>

            {booking.specialRequests && (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-xs text-amber-800">
                <strong>Special Requests:</strong> {booking.specialRequests}
              </div>
            )}

            <div className="text-xs text-gray-400 flex justify-between pt-4 border-t border-gray-100">
              <span>Guest: {booking.guestName} ({booking.guestEmail})</span>
              <span>Booked on {formatDisplayDate(booking.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingDetails;
