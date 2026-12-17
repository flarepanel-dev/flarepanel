import { describe, expect, it } from 'bun:test';
import { testCoreConfig } from '../../../test/config-fixture';
import type {
  PaymentBatchResult,
  PaymentRecord,
} from '../ingest/cloudflare/payment-store';
import {
  connectPayments,
  getPaymentSetup,
  runPaymentProjectSync,
} from './payment-connections.service';

const TOKEN = `${'x'.repeat(24)}WXYZ`;
const NOW = Date.parse('2026-12-17T12:35:00Z');
const KEY = { projectId: 'p1', provider: 'polar' as const };
type Row = Record<string, unknown>;

function order(id: string, extra: Row = {}): Row {
  return {
    id,
    created_at: '2026-12-10T10:00:00Z',
    status: 'paid',
    net_amount: 1500,
    total_amount: 1800,
    currency: 'usd',
    billing_reason: 'purchase',
    customer_id: 'c1',
    metadata: { flarepanel_session_id: 's1' },
    customer: { email: 'ada@example.com', external_id: 'u1' },
    product: { name: 'Pro' },
    ...extra,
  };
}

function refund(id: string, orderId: string, extra: Row = {}): Row {
  return {
    id,
    order_id: orderId,
    created_at: '2026-12-12T10:00:00Z',
    status: 'succeeded',
    amount: 500,
    currency: 'usd',
    customer_id: 'c1',
    ...extra,
  };
}

/** Polar with these orders and refunds; `fail` answers with a status. */
function fakePolar(data: {
  orders?: Row[];
  refunds?: Row[];
  refundsForbidden?: boolean;
  pageSize?: number;
  fail?: (url: URL) => number | null;
}) {
  const calls: URL[] = [];
  const fetcher = async (input: string) => {
    const url = new URL(input);
    calls.push(url);
    const failed = data.fail?.(url);
    if (failed) {
      return new Response('{}', { status: failed });
    }
    const isRefunds = url.pathname === '/v1/refunds/';
    if (isRefunds && data.refundsForbidden) {
      return new Response('{"error":"insufficient_scope"}', { status: 403 });
    }
    const since = url.searchParams.get('created_after');
    const rows = ((isRefunds ? data.refunds : data.orders) ?? []).filter(
      (row) => !since || String(row.created_at) > since
    );
    const size = data.pageSize ?? 100;
    const page = Number(url.searchParams.get('page') ?? 1);
    return Response.json({
      items: rows.slice((page - 1) * size, page * size),
      pagination: { max_page: Math.ceil(rows.length / size) },
    });
  };
  return {
    calls,
    options: { fetcher, sleep: async () => undefined, now: NOW },
  };
}

function setup(options: { withStore?: boolean; encryptionKey?: string } = {}) {
  const rows: Row[] = [];
  const recorded = new Map<string, PaymentRecord>();
  const matches = (row: Row, where: Row) =>
    Object.entries(where).every(([key, value]) => row[key] === value);
  const db = {
    paymentConnection: {
      findMany: async () => rows,
      findUnique: async () => rows[0] ?? null,
      upsert: async ({ create, update }: { create: Row; update: Row }) => {
        if (rows[0]) {
          Object.assign(rows[0], update);
        } else {
          rows.push({ paymentCount: 0, matchedCount: 0, ...create });
        }
        return rows[0];
      },
      updateMany: async ({ where, data }: { where: Row; data: Row }) => {
        for (const row of rows.filter((item) => matches(item, where))) {
          Object.assign(row, data);
        }
      },
    },
  };
  const recordPayments = async (
    _projectId: string,
    payments: PaymentRecord[]
  ): Promise<PaymentBatchResult> => {
    const fresh = payments.filter((item) => !recorded.has(item.id));
    for (const item of fresh) {
      recorded.set(item.id, item);
    }
    return {
      recorded: fresh.length,
      duplicates: payments.length - fresh.length,
      orphanedRefunds: 0,
      total: [...recorded.values()].filter((item) => item.amount > 0).length,
      matched: 0,
    };
  };
  const noop = () => undefined;
  const logger = { info: noop, warn: noop, error: noop, child: () => logger };
  const deps = {
    db,
    logger,
    config: testCoreConfig({
      encryptionKey: options.encryptionKey ?? 'b'.repeat(64),
    }),
    eventStore: options.withStore === false ? undefined : { recordPayments },
  } as unknown as Parameters<typeof connectPayments>[0];
  return { deps, rows, recorded };
}

const connect = (
  t: ReturnType<typeof setup>,
  polar: ReturnType<typeof fakePolar>
) =>
  connectPayments(t.deps, { ...KEY, token: TOKEN, userId: 'u' }, polar.options);

describe('connect', () => {
  it('checks the token, stores it encrypted and shows only its end', async () => {
    const t = setup();
    const connection = await connect(t, fakePolar({}));
    expect(connection).toMatchObject({
      tokenHint: 'WXYZ',
      refundsReadable: true,
    });
    expect(JSON.stringify(t.rows)).not.toContain(TOKEN);
    expect(JSON.stringify(await getPaymentSetup(t.deps, 'p1'))).not.toContain(
      'encryptedToken'
    );
  });

  it('refuses a rejected token and stores nothing', async () => {
    const t = setup();
    await expect(connect(t, fakePolar({ fail: () => 401 }))).rejects.toThrow(
      'orders:read'
    );
    expect(t.rows).toHaveLength(0);
  });

  it('accepts a token without the refunds scope and says so', async () => {
    const connection = await connect(
      setup(),
      fakePolar({ refundsForbidden: true })
    );
    expect(connection.refundsReadable).toBe(false);
  });

  it('needs the event store of the Workers deployment', async () => {
    await expect(
      connect(setup({ withStore: false }), fakePolar({}))
    ).rejects.toThrow('Cloudflare Workers');
  });
});

describe('sync', () => {
  it('records paid orders before tax, and refunds as negative amounts', async () => {
    const t = setup();
    const polar = fakePolar({
      orders: [
        order('a'),
        order('trial', { net_amount: 0 }),
        order('open', { status: 'pending' }),
        order('b', { status: 'partially_refunded' }),
      ],
      refunds: [refund('r', 'b'), refund('p', 'b', { status: 'pending' })],
    });
    await connect(t, polar);
    await runPaymentProjectSync(t.deps, KEY, polar.options);
    expect([...t.recorded.keys()]).toEqual([
      'polar:order:a',
      'polar:order:b',
      'polar:refund:r',
    ]);
    expect(t.recorded.get('polar:order:a')).toMatchObject({
      amount: 1500,
      sessionId: 's1',
      profileId: 'u1',
    });
    expect(t.recorded.get('polar:refund:r')).toMatchObject({
      amount: -500,
      refundOf: 'polar:order:b',
    });
    expect(t.rows[0]).toMatchObject({
      lastSyncStatus: 'success',
      currency: 'usd',
      paymentCount: 2,
      syncedThrough: new Date(NOW),
    });
  });

  it('counts one currency and reports the others', async () => {
    const t = setup();
    const polar = fakePolar({
      orders: [order('a'), order('b', { currency: 'eur' })],
    });
    await connect(t, polar);
    await runPaymentProjectSync(t.deps, KEY, polar.options);
    expect(t.recorded.size).toBe(1);
    expect(t.rows[0]).toMatchObject({ currency: 'usd', otherCurrencyCount: 1 });
  });

  it('reads every page, then only recent days, and a month once a day', async () => {
    const t = setup();
    const orders = ['a', 'b', 'c'].map((id) => order(id));
    const polar = fakePolar({ orders, pageSize: 2 });
    await connect(t, polar);
    await runPaymentProjectSync(t.deps, KEY, polar.options);
    expect(t.recorded.size).toBe(3);
    const sinceOf = async (now: number) => {
      const next = fakePolar({ orders });
      await runPaymentProjectSync(t.deps, KEY, { ...next.options, now });
      return next.calls[0]?.searchParams.get('created_after');
    };
    const HOUR = 60 * 60 * 1000;
    expect(await sinceOf(NOW + HOUR)).toBe('2026-12-15T12:35:00.000Z');
    expect(await sinceOf(NOW + 25 * HOUR)).toBe('2026-11-17T13:35:00.000Z');
  });

  it('keeps the progress of a run that stops, and lets the queue retry', async () => {
    const t = setup();
    const orders = ['a', 'b'].map((id) => order(id));
    await connect(t, fakePolar({}));
    const polar = fakePolar({
      orders,
      pageSize: 1,
      fail: (url) => (url.searchParams.get('page') === '2' ? 503 : null),
    });
    await expect(
      runPaymentProjectSync(t.deps, KEY, polar.options)
    ).rejects.toThrow();
    expect(t.rows[0]).toMatchObject({
      lastSyncStatus: 'error',
      syncedThrough: new Date('2026-12-10T10:00:00Z'),
    });
    await runPaymentProjectSync(t.deps, KEY, fakePolar({ orders }).options);
    expect(t.recorded.size).toBe(2);
  });

  it('waits for the user when the token is revoked', async () => {
    const t = setup();
    await connect(t, fakePolar({}));
    await runPaymentProjectSync(
      t.deps,
      KEY,
      fakePolar({ fail: () => 401 }).options
    );
    expect(t.rows[0]).toMatchObject({ lastSyncStatus: 'auth_error' });
  });

  it('backs off on a rate limit', async () => {
    const t = setup();
    await connect(t, fakePolar({}));
    const polar = fakePolar({ fail: () => 429 });
    await expect(
      runPaymentProjectSync(t.deps, KEY, polar.options)
    ).rejects.toThrow();
    expect(polar.calls).toHaveLength(3);
    expect(t.rows[0]).toMatchObject({ lastSyncStatus: 'rate_limited' });
  });
});
