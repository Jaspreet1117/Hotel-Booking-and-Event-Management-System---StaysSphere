import { useState } from 'react';
import { CreditCard, Smartphone, Building, Lock, X, CheckCircle, Loader } from 'lucide-react';

const PAYMENT_METHODS = [
  { id: 'Card', label: 'Card', icon: <CreditCard className="h-4 w-4" /> },
  { id: 'UPI', label: 'UPI', icon: <Smartphone className="h-4 w-4" /> },
  { id: 'PayAtHotel', label: 'Pay at Hotel', icon: <Building className="h-4 w-4" /> },
];

const PaymentModal = ({
  isOpen,
  onClose,
  onConfirmBooking,
  onComplete,
  subtotal,
  taxes,
  totalAmount,
  propertyName,
  nights,
}) => {
  const [step, setStep] = useState('form'); // form | processing | success
  const [method, setMethod] = useState('Card');
  const [form, setForm] = useState({ cardName: '', cardNumber: '', expiry: '', cvv: '', upiId: '' });
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === 'cardNumber') {
      value = value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    }
    if (name === 'expiry') {
      value = value.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2');
    }
    if (name === 'cvv') {
      value = value.replace(/\D/g, '').slice(0, 3);
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePay = async (e) => {
    e.preventDefault();
    setError('');

    if (method === 'Card') {
      if (!form.cardName.trim()) return setError('Enter cardholder name.');
      if (form.cardNumber.replace(/\s/g, '').length < 16) return setError('Enter a valid 16-digit card number.');
      if (form.expiry.length < 5) return setError('Enter a valid expiry date (MM/YY).');
      if (form.cvv.length < 3) return setError('Enter a valid 3-digit CVV.');
    } else if (method === 'UPI') {
      if (!/^\S+@\S+$/.test(form.upiId.trim())) {
        return setError('Enter a valid UPI ID (e.g. name@upi).');
      }
    }

    setStep('processing');
    try {
      await onConfirmBooking(method);
      setStep('success');
    } catch (err) {
      setStep('form');
      setError(err.message || 'Booking could not be completed. Please try again.');
    }
  };

  const handleDone = () => {
    setStep('form');
    setForm({ cardName: '', cardNumber: '', expiry: '', cvv: '', upiId: '' });
    setError('');
    onComplete();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Lock className="h-4 w-4" />
            <span className="font-semibold">Secure Checkout</span>
          </div>
          {step !== 'processing' && (
            <button
              type="button"
              onClick={onClose}
              className="text-emerald-200 hover:text-white transition-colors"
              aria-label="Close checkout"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="p-6">
          {/* Summary */}
          <div className="bg-gray-50 rounded-xl p-4 mb-5 border border-gray-100">
            <p className="text-xs text-gray-500 mb-1">Booking Summary</p>
            <p className="font-semibold text-gray-900 text-sm mb-2">{propertyName}</p>
            <div className="space-y-1 text-xs text-gray-500">
              <div className="flex justify-between">
                <span>
                  Stay ({nights} night{nights !== 1 ? 's' : ''})
                </span>
                <span>₹{subtotal?.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>GST & Taxes (12%)</span>
                <span>₹{taxes?.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="border-t border-gray-200 mt-2 pt-2 flex justify-between items-center">
              <span className="text-xs font-semibold text-gray-700">Total Payable</span>
              <span className="text-lg font-bold text-emerald-700">
                ₹{totalAmount?.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {step === 'form' && (
            <form onSubmit={handlePay} className="space-y-4">
              {/* Payment Method Selector */}
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => {
                      setMethod(pm.id);
                      setError('');
                    }}
                    className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-medium transition-colors ${
                      method === pm.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {pm.icon}
                    <span>{pm.label}</span>
                  </button>
                ))}
              </div>

              {method === 'Card' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Cardholder Name
                    </label>
                    <input
                      name="cardName"
                      value={form.cardName}
                      onChange={handleChange}
                      placeholder="Name on card"
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Card Number
                    </label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        name="cardNumber"
                        value={form.cardNumber}
                        onChange={handleChange}
                        placeholder="1234 5678 9012 3456"
                        className="w-full pl-10 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Expiry</label>
                      <input
                        name="expiry"
                        value={form.expiry}
                        onChange={handleChange}
                        placeholder="MM/YY"
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">CVV</label>
                      <input
                        name="cvv"
                        value={form.cvv}
                        onChange={handleChange}
                        type="password"
                        placeholder="•••"
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </>
              )}

              {method === 'UPI' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">UPI ID</label>
                  <input
                    name="upiId"
                    value={form.upiId}
                    onChange={handleChange}
                    placeholder="yourname@okaxis"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              {method === 'PayAtHotel' && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
                  Your dates will be reserved immediately as <strong>Pending</strong>. Complete
                  payment at the property check-in desk.
                </div>
              )}

              {error && (
                <p className="text-red-600 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <p className="text-xs text-gray-400 flex items-center gap-1">
                <Lock className="h-3 w-3" /> Your booking & payment details are encrypted.
              </p>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm"
              >
                {method === 'PayAtHotel'
                  ? 'Confirm Reservation'
                  : `Pay ₹${totalAmount?.toLocaleString('en-IN')}`}
              </button>
            </form>
          )}

          {step === 'processing' && (
            <div className="text-center py-10">
              <Loader className="h-12 w-12 text-emerald-600 animate-spin mx-auto mb-4" />
              <p className="font-semibold text-gray-900">Confirming your reservation…</p>
              <p className="text-sm text-gray-500 mt-1">Verifying availability and locking dates.</p>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center py-6">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-50 rounded-full mb-4">
                <CheckCircle className="h-10 w-10 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Reservation Confirmed!</h3>
              <p className="text-gray-500 text-sm mb-6">
                Your booking is saved. View your confirmation and download your receipt in My
                Bookings.
              </p>
              <button
                type="button"
                onClick={handleDone}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                View My Bookings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
