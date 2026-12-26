import { describe, expect, test } from 'bun:test';
import { deflateRawSync } from 'node:zlib';
import {
  expandPlausibleDay,
  type PlausibleDay,
  PlausibleProvider,
  readPlausibleArchive,
} from './plausible';

const provider = new PlausibleProvider('p1', {
  provider: 'plausible',
  type: 'file',
  fileUrl: 'https://files.example.com/export.zip',
});

const day: PlausibleDay = {
  date: '2025-01-10',
  visitors: [
    {
      visitors: '80',
      visits: '100',
      pageviews: '260',
      bounces: '40',
      visit_duration: '6000',
    },
  ],
  pages: [
    { hostname: 'example.com', page: '/', visits: '90', pageviews: '200' },
    {
      hostname: 'example.com',
      page: '/pricing',
      visits: '40',
      pageviews: '60',
    },
  ],
  sources: [
    {
      source: 'Google',
      referrer: 'google.com',
      utm_source: '',
      visits: '60',
    },
    {
      source: 'newsletter',
      referrer: '',
      utm_source: 'newsletter',
      utm_campaign: 'spring',
      visits: '10',
    },
    { source: 'Direct / None', referrer: '', visits: '30' },
  ],
  locations: [
    { country: 'US', region: 'US-CA', city: '5391959', visits: '70' },
    { country: 'DE', region: '', city: '0', visits: '30' },
  ],
  devices: [
    { device: 'Desktop', visits: '55' },
    { device: 'Mobile', visits: '45' },
  ],
  browsers: [{ browser: 'Chrome', browser_version: '130.0', visits: '100' }],
  operating_systems: [
    {
      operating_system: 'Mac',
      operating_system_version: '10.15',
      visits: '55',
    },
  ],
  custom_events: [
    {
      name: 'Outbound Link: Click',
      link_url: 'https://other.com/',
      path: '',
      events: '5',
    },
    { name: 'pageview', link_url: '', path: '', events: '260' },
  ],
};

const tally = (values: string[]) => {
  const counts: Record<string, number> = {};
  for (const value of values) {
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
};

describe('PlausibleProvider', () => {
  const raws = [...expandPlausibleDay(day)];
  const events = raws.map((raw) => provider.transformEvent(raw));
  const views = events.filter((event) => event.name === 'screen_view');
  const sessions = [
    ...Map.groupBy(views, (event) => event.session_id).values(),
  ];
  const first = sessions.map((session) => session[0]!);

  test('adds up to the totals of the day', () => {
    expect(raws.every((raw) => provider.validate(raw))).toBe(true);
    expect(views).toHaveLength(260);
    expect(sessions).toHaveLength(100);
    expect(new Set(views.map((event) => event.device_id)).size).toBe(80);
    expect(sessions.filter((session) => session.length === 1)).toHaveLength(40);
    const seconds = sessions.map(
      (session) =>
        (Date.parse(`${session.at(-1)?.created_at}Z`) -
          Date.parse(`${session[0]?.created_at}Z`)) /
        1000
    );
    const total = seconds.reduce((sum, value) => sum + value, 0);
    expect(Math.abs(total - 6000)).toBeLessThan(100);
    expect(events.every((event) => event.created_at.startsWith(day.date))).toBe(
      true
    );
  });

  test('keeps the split by page, source, place and device', () => {
    expect(tally(views.map((event) => event.path))).toEqual({
      '/': 200,
      '/pricing': 60,
    });
    expect(tally(first.map((event) => event.referrer_name))).toEqual({
      Google: 60,
      newsletter: 10,
      '': 30,
    });
    expect(tally(first.map((event) => event.country))).toEqual({
      US: 70,
      DE: 30,
    });
    expect(tally(first.map((event) => event.device))).toEqual({
      desktop: 55,
      mobile: 45,
    });
    expect(tally(first.map((event) => event.os))).toEqual({
      macOS: 55,
      '': 45,
    });
    const us = first.find((event) => event.country === 'US');
    expect(us?.region).toBe('CA');
    const campaign = first.find(
      (event) => event.referrer_name === 'newsletter'
    );
    expect(campaign?.properties['__query.utm_campaign']).toBe('spring');
  });

  test('writes custom events under the names FlarePanel uses', () => {
    const links = events.filter((event) => event.name === 'link_out');
    expect(links).toHaveLength(5);
    expect(links[0]?.properties.href).toBe('https://other.com/');
    expect(events).toHaveLength(265);
  });

  test('builds the same visits again for a repeated step', () => {
    expect([...expandPlausibleDay(day)]).toEqual(raws);
  });

  test('copes with a day that has only totals, or none', () => {
    const bare = [
      ...expandPlausibleDay({
        date: '2025-01-11',
        visitors: [{ visitors: '1', visits: '1', pageviews: '1' }],
      }),
    ];
    expect(bare).toHaveLength(1);
    expect(provider.transformEvent(bare[0]!)).toMatchObject({
      path: '',
      country: '',
    });
    expect([...expandPlausibleDay({ date: '2025-01-12' })]).toEqual([]);
  });

  test('refuses a day no site has, before it writes one event', () => {
    for (const totals of [
      { visits: '1', pageviews: '1000000000000' },
      { visits: '1000000000000', pageviews: '1' },
    ]) {
      expect(() =>
        expandPlausibleDay({ date: '2025-01-13', visitors: [totals] }).next()
      ).toThrow('more than an import can hold');
    }
    expect(() =>
      expandPlausibleDay({
        date: '2025-01-13',
        visitors: [{ visits: '1', pageviews: '1' }],
        custom_events: [{ name: 'x', events: '1000000000000' }],
      }).next()
    ).toThrow('more than an import can hold');
  });

  test('stops unpacking a small ZIP that grows without end', async () => {
    const name = 'imported_pages.csv';
    const text = Buffer.from(`date,page\n${'0'.repeat(500_000)}`);
    const packed = deflateRawSync(text);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04_03_4b_50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02_01_4b_50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt16LE(name.length, 28);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06_05_4b_50, 0);
    end.writeUInt16LE(1, 10);
    end.writeUInt32LE(30 + name.length + packed.length, 16);
    const archive = new Uint8Array(
      Buffer.concat([
        local,
        Buffer.from(name),
        packed,
        central,
        Buffer.from(name),
        end,
      ])
    );
    expect(archive.length).toBeLessThan(2000);
    await expect(readPlausibleArchive(archive, 100_000)).rejects.toThrow(
      'too large once it is unpacked'
    );
  });
});
