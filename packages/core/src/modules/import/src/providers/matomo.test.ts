import { describe, expect, test } from 'bun:test';
import type { FetchPage } from '../fetch-json';
import { MatomoProvider, type MatomoRawEvent } from './matomo';

const config = {
  provider: 'matomo',
  type: 'api',
  apiUrl: 'https://matomo.example.com/index.php?module=CoreHome',
  token: 'matomo-token',
  siteId: '3',
  from: '2025-01-01',
  to: '2025-01-01',
} as const;

const STARTED = Date.UTC(2025, 0, 1, 10, 0, 0) / 1000;
const HOUR = 3600;

/** A visit as Matomo sends it: actions in the site's zone (here UTC+1). */
const visit = (over: Record<string, unknown> = {}) => ({
  idVisit: 11,
  visitorId: 'abc123',
  userId: null,
  firstActionTimestamp: STARTED,
  referrerType: 'search',
  referrerName: 'Google',
  referrerUrl: 'https://www.google.com/search?q=x',
  deviceType: 'Smartphone',
  deviceBrand: 'Samsung',
  operatingSystemName: 'Android',
  operatingSystemVersion: '14',
  browserName: 'Chrome Mobile',
  browserVersion: '130.0',
  countryCode: 'es',
  regionCode: 'VC',
  city: 'Valencia',
  latitude: '39.470000',
  longitude: '-0.380000',
  languageCode: 'es',
  resolution: '360x640',
  browserIcon: 'plugins/x.png',
  dimension1: 'member',
  actionDetails: [
    {
      type: 'action',
      url: 'https://example.com/jobs?ref=a&token=secret',
      pageTitle: 'Jobs',
      timestamp: STARTED + HOUR,
      timeSpent: 12,
    },
    {
      type: 'event',
      url: 'https://example.com/jobs',
      eventCategory: 'Shop',
      eventAction: 'Cart change',
      eventName: 'added',
      eventValue: 1,
      timestamp: STARTED + HOUR + 12,
    },
  ],
  ...over,
});

function server(pages: unknown[]) {
  const bodies: URLSearchParams[] = [];
  const urls: string[] = [];
  const fetchPage = ((url: string, options: { body: string }) => {
    const answer = pages[urls.length] ?? [];
    urls.push(url);
    bodies.push(new URLSearchParams(options.body));
    return Promise.resolve({
      status: 200,
      headers: new Headers(),
      body: Buffer.from(JSON.stringify(answer)),
      finalUrl: url,
      chain: [],
    });
  }) as unknown as FetchPage;
  return { urls, bodies, network: { fetchPage } };
}

async function collect(pages: unknown[]) {
  const source = server(pages);
  const provider = new MatomoProvider('p1', config, undefined, source.network);
  const events: MatomoRawEvent[] = [];
  for await (const raw of provider.parseSource()) {
    events.push(raw);
  }
  return { events, source, provider };
}

describe('MatomoProvider', () => {
  test('pages until an empty page and counts a repeated visit once', async () => {
    const { events, source } = await collect([
      [visit()],
      [visit(), visit({ idVisit: 12 })],
      [],
    ]);
    expect(events).toHaveLength(4);
    expect(source.urls).toEqual(
      new Array(3).fill('https://matomo.example.com/index.php')
    );
    expect(source.bodies.map((body) => body.get('filter_offset'))).toEqual([
      '0',
      '250',
      '500',
    ]);
    // In the body: an address ends up in server logs.
    expect(source.bodies[0]?.get('token_auth')).toBe('matomo-token');
    expect(source.bodies[0]?.get('idSite')).toBe('3');
  });

  test('stops when the server repeats the same visits', async () => {
    const { source } = await collect([
      [visit()],
      [visit()],
      [visit()],
      [visit()],
    ]);
    expect(source.urls).toHaveLength(2);
  });

  test('turns a visit into events in UTC', async () => {
    const { events, provider } = await collect([[visit()]]);
    expect(events.every((raw) => provider.validate(raw))).toBe(true);
    const [view, cart] = events.map((raw) => provider.transformEvent(raw));
    expect(view).toMatchObject({
      name: 'screen_view',
      project_id: 'p1',
      device_id: 'abc123',
      profile_id: 'abc123',
      session_id: 'matomo-3-11',
      created_at: '2025-01-01 10:00:00',
      path: '/jobs',
      origin: 'https://example.com',
      referrer: 'https://www.google.com/search',
      referrer_name: 'Google',
      referrer_type: 'search',
      country: 'ES',
      region: 'VC',
      latitude: 39.47,
      os: 'Android',
      device: 'mobile',
      duration: 12_000,
    });
    expect(view?.properties).toMatchObject({
      __title: 'Jobs',
      __language: 'es',
      __screen: '360x640',
      dimension1: 'member',
      '__query.ref': 'a',
    });
    expect(JSON.stringify(view)).not.toContain('secret');
    expect(cart).toMatchObject({
      name: 'Cart change',
      created_at: '2025-01-01 10:00:12',
      properties: { category: 'Shop', name: 'added', value: '1' },
    });
  });

  test('maps orders, goals, links and campaigns', async () => {
    const at = STARTED + HOUR;
    const { events, provider } = await collect([
      [
        visit({
          referrerType: 'campaign',
          referrerName: 'spring',
          referrerUrl: null,
          campaignSource: 'newsletter',
          userId: 'user-7',
          actionDetails: [
            { type: 'crash', timestamp: at },
            { type: 'action', url: 'https://example.com/', timestamp: at },
            { type: 'outlink', url: 'https://other.com/a?b=1', timestamp: at },
            { type: 'goal', goalName: 'Sign up', revenue: 2, timestamp: at },
            {
              type: 'ecommerceOrder',
              orderId: 'o-1',
              revenue: 49.99,
              items: 2,
              timestamp: at,
            },
          ],
        }),
      ],
    ]);
    const rows = events.map((raw) => provider.transformEvent(raw));
    expect(rows.map((row) => row.name)).toEqual([
      'screen_view',
      'link_out',
      'Sign up',
      'revenue',
    ]);
    expect(rows[0]).toMatchObject({
      profile_id: 'user-7',
      referrer_name: 'newsletter',
      properties: {
        '__query.utm_campaign': 'spring',
        '__query.utm_source': 'newsletter',
      },
    });
    expect(rows[1]).toMatchObject({
      path: '',
      properties: { href: 'https://other.com/a' },
    });
    expect(rows[2]?.revenue).toBeUndefined();
    expect(rows[3]?.revenue).toBe(4999);
    expect(provider.transformEventToProfile(events[0]!)?.id).toBe('user-7');
  });

  test('keeps visits apart when the site hides visitor ids', async () => {
    const { events, provider } = await collect([
      [visit({ visitorId: false }), visit({ idVisit: 12, visitorId: false })],
    ]);
    const devices = new Set(
      events.map((raw) => provider.transformEvent(raw).device_id)
    );
    expect(devices).toEqual(new Set(['matomo-visit-11', 'matomo-visit-12']));
    expect(provider.transformEventToProfile(events[0]!)).toBeNull();
  });

  test('passes on what Matomo says is wrong', async () => {
    await expect(
      collect([{ result: 'error', message: 'Unable to authenticate' }])
    ).rejects.toThrow('Matomo: Unable to authenticate');
  });
});
