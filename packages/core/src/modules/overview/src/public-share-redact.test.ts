import { describe, expect, it } from 'bun:test';
import {
  isPrivateAddress,
  keepsPublicSpike,
  OTHER_VALUES,
  OTHER_WEBSITES,
  redactSeriesRows,
  redactTopRows,
} from './public-share-redact';

const row = (name: string, sessions: number, pageviews = sessions) => ({
  name,
  sessions,
  pageviews,
});

describe('isPrivateAddress', () => {
  it('flags IPs, ports, localhost and intranet names', () => {
    for (const value of [
      '192.168.0.108:3000',
      'http://192.168.0.108:3000/dashboard',
      'infra.example.it:3000',
      'localhost',
      'http://[::1]:8080',
      'nas.local',
      'grafana.internal',
      '10.0.0.5',
    ]) {
      expect(isPrivateAddress(value)).toBe(true);
    }
  });

  it('leaves public websites alone', () => {
    for (const value of [
      'google.com',
      'https://github.com/flarepanel-dev',
      'alternativeto.net',
      'Google',
    ]) {
      expect(isPrivateAddress(value)).toBe(false);
    }
  });
});

describe('redactTopRows', () => {
  it('folds private and one-off referrers into "Other websites"', () => {
    const rows = redactTopRows('referrer_name', [
      row('', 58, 117),
      row('Google', 5, 24),
      row('GitHub', 2, 2),
      row('infra.crypteia.example:3000', 2, 2),
      row('dokploy.someone.example', 1, 5),
      row('news.ycombinator.com', 4, 6),
    ]);
    expect(rows.map((r) => r.name)).toEqual([
      '',
      'Google',
      'GitHub',
      'news.ycombinator.com',
      OTHER_WEBSITES,
    ]);
    expect(rows.at(-1)).toEqual({
      name: OTHER_WEBSITES,
      sessions: 3,
      pageviews: 7,
    });
  });

  it('hides a private host even when it has many sessions', () => {
    const rows = redactTopRows('referrer', [row('http://10.1.2.3:3000/x', 40)]);
    expect(rows).toEqual([
      { name: OTHER_WEBSITES, sessions: 40, pageviews: 40 },
    ]);
  });

  it('uses "Other" for campaign values', () => {
    const rows = redactTopRows('utm_campaign', [
      row('spring', 9),
      row('alice-personal-link', 1),
    ]);
    expect(rows.map((r) => r.name)).toEqual(['spring', OTHER_VALUES]);
  });

  it('does not touch other columns', () => {
    const rows = [row('Surabaya', 1), row('192.168.0.1', 1)];
    expect(redactTopRows('city', rows)).toBe(rows);
  });

  it('adds no "Other" row when nothing is folded', () => {
    expect(redactTopRows('referrer_name', [row('Google', 1)])).toEqual([
      row('Google', 1),
    ]);
  });
});

describe('redactSeriesRows', () => {
  it('merges folded series by date', () => {
    const series = (name: string, points: [string, number][]) => ({
      name,
      data: points.map(([date, sessions]) => ({
        date,
        sessions,
        pageviews: sessions,
      })),
      total: {
        sessions: points.reduce((n, [, s]) => n + s, 0),
        pageviews: points.reduce((n, [, s]) => n + s, 0),
      },
    });
    const items = redactSeriesRows('referrer_name', [
      series('Google', [['2026-12-01', 3]]),
      series('a.example:3000', [
        ['2026-12-01', 1],
        ['2026-12-02', 1],
      ]),
      series('b.example', [['2026-12-02', 1]]),
    ]);
    expect(items.map((i) => i.name)).toEqual(['Google', OTHER_WEBSITES]);
    expect(items[1]?.data).toEqual([
      { date: '2026-12-01', sessions: 1, pageviews: 1 },
      { date: '2026-12-02', sessions: 2, pageviews: 2 },
    ]);
    expect(items[1]?.total).toEqual({ sessions: 3, pageviews: 3 });
  });
});

describe('keepsPublicSpike', () => {
  it('keeps named or well-used public referrers only', () => {
    expect(keepsPublicSpike({ referrer_name: 'Google', sessions: 1 })).toBe(
      true
    );
    expect(
      keepsPublicSpike({ referrer_name: 'news.ycombinator.com', sessions: 12 })
    ).toBe(true);
    expect(keepsPublicSpike({ referrer_name: 'x.example', sessions: 1 })).toBe(
      false
    );
    expect(
      keepsPublicSpike({ referrer_name: '192.168.1.4:3000', sessions: 50 })
    ).toBe(false);
  });
});
