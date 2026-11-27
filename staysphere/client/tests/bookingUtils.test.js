import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateNights,
  calculatePriceBreakdown,
  formatINR,
} from '../src/utils/bookingUtils.js';

describe('StaySphere Frontend Booking Utilities', () => {
  it('calculateNights computes positive night count and guards invalid dates', () => {
    assert.equal(calculateNights('2026-12-10', '2026-12-13'), 3);
    assert.equal(calculateNights('2026-12-13', '2026-12-10'), 0);
    assert.equal(calculateNights('', '2026-12-10'), 0);
  });

  it('calculatePriceBreakdown computes subtotal, 12% GST taxes, and total', () => {
    const result = calculatePriceBreakdown(5000, 3);
    assert.deepEqual(result, {
      nightlyRate: 5000,
      nights: 3,
      subtotal: 15000,
      taxes: 1800,
      totalAmount: 16800,
    });
  });

  it('formatINR formats Indian rupee values cleanly', () => {
    assert.equal(formatINR(12500), '₹12,500');
    assert.equal(formatINR(0), '₹0');
  });
});
