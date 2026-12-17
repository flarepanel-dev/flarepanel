import { describe, expect, it } from 'vitest';
import {
  matchedPaymentsText,
  paymentNotices,
  paymentSyncSummary,
} from './payment-summary';

const CLEAN = { currency: 'usd', otherCurrencyCount: 0, refundsReadable: true };

describe('payment summary', () => {
  it('says how many payments have a source', () => {
    expect(matchedPaymentsText({ matchedCount: 0, paymentCount: 0 })).toBe('–');
    expect(matchedPaymentsText({ matchedCount: 8, paymentCount: 12 })).toBe(
      '8 of 12 (67%)'
    );
  });

  it('marks only states the user has to look at as errors', () => {
    expect(paymentSyncSummary({ lastSyncStatus: null }).tone).toBe('muted');
    expect(paymentSyncSummary({ lastSyncStatus: 'success' }).tone).toBe(
      'muted'
    );
    expect(paymentSyncSummary({ lastSyncStatus: 'auth_error' }).tone).toBe(
      'error'
    );
  });

  it('says what the revenue leaves out', () => {
    expect(paymentNotices(CLEAN)).toEqual([]);
    expect(paymentNotices({ ...CLEAN, currency: null })).toEqual([]);
    expect(
      paymentNotices({
        currency: 'eur',
        otherCurrencyCount: 2,
        refundsReadable: false,
      })
    ).toHaveLength(3);
  });
});
