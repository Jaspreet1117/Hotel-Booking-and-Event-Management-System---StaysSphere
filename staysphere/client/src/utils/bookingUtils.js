/**
 * Calculates number of nights between two ISO date strings.
 */
export const calculateNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
};

/**
 * Calculates itemized subtotal, 12% GST taxes, and total payable amount.
 */
export const calculatePriceBreakdown = (nightlyRate, nights) => {
  const rate = Math.max(0, Number(nightlyRate) || 0);
  const count = Math.max(0, Number(nights) || 0);
  const subtotal = rate * count;
  const taxes = Math.round(subtotal * 0.12);
  return {
    nightlyRate: rate,
    nights: count,
    subtotal,
    taxes,
    totalAmount: subtotal + taxes,
  };
};

export const formatINR = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

export const formatDisplayDate = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};
