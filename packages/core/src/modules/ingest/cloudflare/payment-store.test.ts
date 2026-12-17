import { Database, type SQLQueryBindings } from 'bun:sqlite';
import { describe, expect, it } from 'bun:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { IClickhouseProfile } from '../../profile/profile.service';
import type { IClickhouseSession } from '../../session/session.service';
import { type EngineSql, openProjectEventsEngine, type SqlRow } from './engine';
import {
  openPaymentStore,
  type PaymentRecord,
  UNKNOWN_PAYMENT_SOURCE,
} from './payment-store';
import { openProfileStore } from './profile-store';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 10, 12, 0, 0);

function chText(ms: number) {
  return new Date(ms).toISOString().replace('T', ' ').replace('Z', '');
}

function session(
  id: string,
  at: number,
  extra: Partial<IClickhouseSession> = {}
): IClickhouseSession {
  return {
    id,
    project_id: 'p1',
    profile_id: 'dev-1',
    device_id: 'dev-1',
    created_at: chText(at),
    ended_at: chText(at + 60_000),
    is_bounce: false,
    entry_origin: 'https://shop.test',
    entry_path: '/landing',
    exit_origin: 'https://shop.test',
    exit_path: '/pricing',
    referrer: 'https://google.com',
    referrer_name: 'Google',
    referrer_type: 'search',
    utm_source: 'news',
    utm_medium: '',
    utm_campaign: '',
    utm_term: '',
    utm_content: '',
    country: 'DE',
    region: '',
    city: 'Berlin',
    longitude: null,
    latitude: null,
    device: 'desktop',
    brand: '',
    model: '',
    browser: 'Chrome',
    browser_version: '148',
    os: 'macOS',
    os_version: '15',
    screen_view_count: 2,
    event_count: 0,
    revenue: 0,
    duration: 60_000,
    sign: 1,
    version: 1,
    groups: [],
    ...extra,
  };
}

function payment(
  id: string,
  extra: Partial<PaymentRecord> = {}
): PaymentRecord {
  return {
    id: `polar:order:${id}`,
    customer: 'polar:c1',
    amount: 1000,
    at: NOW - DAY,
    properties: { provider: 'polar' },
    ...extra,
  };
}

async function setup() {
  const db = new Database(':memory:');
  const sql: EngineSql = {
    exec: (query, ...bindings) =>
      db.query(query).all(...(bindings as SQLQueryBindings[])) as SqlRow[],
    transaction: (fn) => db.transaction(fn)(),
  };
  const engine = await openProjectEventsEngine({
    sql,
    clock: {
      now: () => NOW,
      setTimeout: () => 0,
      clearTimeout: () => undefined,
    },
    codec: {
      compress: async (bytes) => gzipSync(bytes),
      decompress: async (bytes) => gunzipSync(bytes),
    },
  });
  const profiles = openProfileStore(sql);
  const store = openPaymentStore(sql, () => NOW);
  const record = (payments: PaymentRecord[]) =>
    store.record(payments, {
      projectId: 'p1',
      getSession: (id) => engine.getSession(id),
      firstSession: (id) => engine.firstSession(id),
      appendEvents: (events) => engine.importEvents(events),
    });
  const events = async () =>
    (await engine.listEvents({ names: ['revenue'], take: 100 })).events;
  const bySource = async () => {
    const rows = await engine.topDimension(
      'referrer_name',
      new Date(NOW - 400 * DAY),
      new Date(NOW + DAY)
    );
    return Object.fromEntries(rows.map((row) => [row.name, row.revenue]));
  };
  const identify = (id: string, email: string) =>
    profiles.upsert({
      id,
      email,
      first_name: '',
      last_name: '',
      avatar: '',
      properties: {},
      project_id: 'p1',
      is_external: true,
      created_at: chText(NOW),
      last_seen_at: chText(NOW),
      groups: [],
    } as IClickhouseProfile);
  return { engine, record, events, bySource, identify };
}

describe('payment store', () => {
  it('credits the session the site passed into the checkout', async () => {
    const t = await setup();
    t.engine.logImportedSessions([session('s1', NOW - 2 * DAY)]);
    expect(await t.record([payment('1', { sessionId: 's1' })])).toEqual({
      recorded: 1,
      duplicates: 0,
      orphanedRefunds: 0,
      total: 1,
      matched: 1,
    });
    const [event] = await t.events();
    expect(event).toMatchObject({
      name: 'revenue',
      revenue: 1000,
      session_id: 's1',
      path: '/landing',
      referrer_name: 'Google',
      country: 'DE',
      created_at: chText(NOW - DAY),
    });
    expect(event?.properties['__query.utm_source']).toBe('news');
    expect(await t.bySource()).toEqual({ Google: 1000 });
  });

  it('moves the credit to the person’s first session', async () => {
    const t = await setup();
    t.engine.logImportedSessions([
      session('first', NOW - 9 * DAY, {
        profile_id: 'u1',
        referrer_name: 'GitHub',
      }),
      session('buying', NOW - DAY - 60_000, {
        profile_id: 'u1',
        referrer_name: '',
      }),
    ]);
    await t.record([payment('1', { sessionId: 'buying' })]);
    expect(await t.bySource()).toEqual({ GitHub: 1000 });
    expect((await t.events())[0]?.session_id).toBe('buying');
  });

  it('records a payment once, also within one batch', async () => {
    const t = await setup();
    const first = await t.record([payment('1'), payment('1'), payment('2')]);
    expect(first).toMatchObject({ recorded: 2, duplicates: 1, total: 2 });
    const [a, b] = await Promise.all([
      t.record([payment('1'), payment('3')]),
      t.record([payment('3')]),
    ]);
    expect(a.recorded + b.recorded).toBe(1);
    expect(await t.events()).toHaveLength(3);
  });

  it('credits renewals and refunds to the source of the first payment', async () => {
    const t = await setup();
    t.engine.logImportedSessions([
      session('s1', NOW - 70 * DAY),
      session('s2', NOW - 5 * DAY, { referrer_name: 'Bing' }),
    ]);
    const result = await t.record([
      payment('renewal', { at: NOW - 4 * DAY, sessionId: 's2' }),
      payment('first', { at: NOW - 69 * DAY, sessionId: 's1' }),
      {
        ...payment('x'),
        id: 'polar:refund:1',
        refundOf: 'polar:order:renewal',
        amount: -400,
      },
    ]);
    expect(result).toMatchObject({ recorded: 3, total: 2, matched: 2 });
    expect(await t.bySource()).toEqual({ Google: 1600 });
  });

  it('leaves out a refund of an unknown payment until it is recorded', async () => {
    const t = await setup();
    const refund = {
      ...payment('r'),
      id: 'polar:refund:1',
      refundOf: 'polar:order:1',
      amount: -1000,
    };
    expect(await t.record([refund])).toMatchObject({
      recorded: 0,
      orphanedRefunds: 1,
    });
    await t.record([payment('1')]);
    expect((await t.record([refund])).recorded).toBe(1);
  });

  it('matches the customer’s email with an identified profile', async () => {
    const t = await setup();
    t.identify('u1', 'Ada@Example.com');
    t.engine.logImportedSessions([
      session('s1', NOW - 3 * DAY, { profile_id: 'u1' }),
    ]);
    await t.record([payment('1', { email: 'ada@example.com' })]);
    const [event] = await t.events();
    expect(event).toMatchObject({ profile_id: 'u1', referrer_name: 'Google' });
    expect(JSON.stringify(event).toLowerCase()).not.toContain('example.com');
  });

  it('does not credit a visit that came after the payment', async () => {
    const t = await setup();
    t.engine.logImportedSessions([
      session('s1', NOW - DAY, { profile_id: 'u1' }),
    ]);
    const old = { profileId: 'u1', country: 'PL' };
    await t.record([
      payment('1', { ...old, at: NOW - 90 * DAY }),
      payment('2', { ...old, at: NOW - 60_000 }),
    ]);
    expect(await t.bySource()).toEqual({ [UNKNOWN_PAYMENT_SOURCE]: 2000 });
    expect((await t.events())[0]).toMatchObject({
      country: 'PL',
      profile_id: 'u1',
    });
  });

  it('keeps nothing of a batch whose write failed', async () => {
    const db = new Database(':memory:');
    const sql: EngineSql = {
      exec: (query, ...bindings) =>
        db.query(query).all(...(bindings as SQLQueryBindings[])) as SqlRow[],
      transaction: (fn) => db.transaction(fn)(),
    };
    openProfileStore(sql);
    const store = openPaymentStore(sql, () => NOW);
    const hooks = {
      projectId: 'p1',
      getSession: () => null,
      firstSession: () => null,
      appendEvents: () => Promise.reject(new Error('disk')),
    };
    await expect(store.record([payment('1')], hooks)).rejects.toThrow('disk');
    expect(
      await store.record([payment('1')], {
        ...hooks,
        appendEvents: async () => undefined,
      })
    ).toMatchObject({ recorded: 1, duplicates: 0 });
  });
});
