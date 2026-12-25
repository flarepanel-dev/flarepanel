import { describe, expect, it } from 'bun:test';
import { isAlarmSetFor } from './alarm';

const NOW = Date.UTC(2026, 11, 23, 12);
const MINUTE = 60 * 1000;

describe('isAlarmSetFor', () => {
  it('keeps an alarm that comes in time', () => {
    expect(isAlarmSetFor(NOW + MINUTE, NOW + 5 * MINUTE, NOW)).toBe(true);
    // Just overdue: it is about to run, or a retry is.
    expect(isAlarmSetFor(NOW - MINUTE, NOW, NOW)).toBe(true);
  });

  it('sets one when none is set or it would come too late', () => {
    expect(isAlarmSetFor(null, NOW, NOW)).toBe(false);
    expect(isAlarmSetFor(NOW + 10 * MINUTE, NOW + MINUTE, NOW)).toBe(false);
  });

  it('replaces an alarm that is long overdue', () => {
    expect(isAlarmSetFor(NOW - 16 * 24 * 60 * MINUTE, NOW, NOW)).toBe(false);
  });
});
