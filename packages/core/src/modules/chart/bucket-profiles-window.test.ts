import { describe, expect, it } from 'bun:test';
import { bucketProfilesWindow } from './chart.service';

const iso = (ms: number) => new Date(ms).toISOString();

describe('bucketProfilesWindow (Workers "View Users")', () => {
  it('covers the whole week when the report covers it', () => {
    const { from, to } = bucketProfilesWindow(
      { date: '2026-12-14T00:00:00.000Z', interval: 'week' },
      'UTC'
    );
    expect(iso(from)).toBe('2026-12-14T00:00:00.000Z');
    expect(iso(to)).toBe('2026-12-20T23:59:59.999Z');
  });

  it('cuts a week to the report dates at its edges', () => {
    const { from, to } = bucketProfilesWindow(
      {
        date: '2026-12-14T00:00:00.000Z',
        interval: 'week',
        startDate: '2026-12-16 00:00:00',
        endDate: '2026-12-18 23:59:59',
      },
      'UTC'
    );
    expect(iso(from)).toBe('2026-12-16T00:00:00.000Z');
    expect(to).toBeLessThan(Date.parse('2026-12-19T00:00:00Z'));
    expect(to).toBeGreaterThanOrEqual(Date.parse('2026-12-18T23:59:59Z'));
  });

  it('reads the report dates in the organization timezone', () => {
    const { from } = bucketProfilesWindow(
      {
        date: '2026-12-01T00:00:00.000Z',
        interval: 'month',
        startDate: '2026-12-10 00:00:00',
      },
      'Europe/Istanbul'
    );
    expect(iso(from)).toBe('2026-12-09T21:00:00.000Z');
  });
});
