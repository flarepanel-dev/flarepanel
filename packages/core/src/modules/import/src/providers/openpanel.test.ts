import { describe, expect, test } from 'bun:test';
import type { FetchPage } from '../fetch-json';
import { OpenPanelProvider, type OpenPanelRawEvent } from './openpanel';

const config = {
  provider: 'openpanel',
  type: 'api',
  apiUrl: 'https://stats.example.com/api/',
  clientId: 'client',
  clientSecret: 'top-secret',
  projectId: 'source-project',
  from: '2025-01-01',
  to: '2025-01-02',
} as const;

const event = (over: Partial<OpenPanelRawEvent> = {}): OpenPanelRawEvent => ({
  id: '0b8f7a3e-6a52-4a0e-9a35-0d6d3e2f9c11',
  name: 'screen_view',
  createdAt: '2025-01-01T10:00:00.000Z',
  deviceId: 'device-1',
  profileId: 'device-1',
  sessionId: 'session-1',
  ...over,
});

interface Call {
  url: URL;
  headers: Record<string, string>;
}

function server(answers: { status?: number; body: unknown }[]) {
  const calls: Call[] = [];
  const sleeps: number[] = [];
  const fetchPage = ((url: string, options: Record<string, unknown>) => {
    const answer = answers[calls.length];
    calls.push({
      url: new URL(url),
      headers: options.headers as Record<string, string>,
    });
    return Promise.resolve({
      status: answer?.status ?? 200,
      headers: new Headers(),
      body: Buffer.from(
        typeof answer?.body === 'string'
          ? answer.body
          : JSON.stringify(answer?.body)
      ),
      finalUrl: url,
      chain: [],
    });
  }) as unknown as FetchPage;
  const sleep = (ms: number) => {
    sleeps.push(ms);
    return Promise.resolve();
  };
  return { calls, sleeps, network: { fetchPage, sleep } };
}

const page = (data: unknown[], pages = 1) => ({
  body: { meta: { count: data.length, pages, current: 1 }, data },
});

async function collect(provider: OpenPanelProvider) {
  const events: OpenPanelRawEvent[] = [];
  for await (const raw of provider.parseSource()) {
    events.push(raw);
  }
  return events;
}

describe('OpenPanelProvider', () => {
  test('reads every page of every day with the client credentials', async () => {
    const source = server([
      page([event({ id: 'a' })], 2),
      page([event({ id: 'b' })], 2),
      page([event({ id: 'c', createdAt: '2025-01-02T09:00:00.000Z' })]),
    ]);
    const provider = new OpenPanelProvider(
      'p1',
      config,
      undefined,
      source.network
    );

    expect((await collect(provider)).map((raw) => raw.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
    const [first, second, third] = source.calls;
    expect(first?.url.origin).toBe('https://stats.example.com');
    expect(first?.url.pathname).toBe('/api/export/events');
    expect(first?.url.searchParams.get('projectId')).toBe('source-project');
    expect(first?.url.searchParams.get('start')).toBe(
      '2025-01-01T00:00:00.000Z'
    );
    expect(first?.url.searchParams.get('end')).toBe('2025-01-01T23:59:59.999Z');
    expect(second?.url.searchParams.get('page')).toBe('2');
    expect(third?.url.searchParams.get('start')).toBe(
      '2025-01-02T00:00:00.000Z'
    );
    expect(first?.headers['openpanel-client-id']).toBe('client');
    expect(first?.headers['openpanel-client-secret']).toBe('top-secret');
    expect(first?.url.toString()).not.toContain('top-secret');
  });

  test('leaves out session edges and events of another day', async () => {
    const source = server([
      page([
        event({ id: 'start', name: 'session_start' }),
        event({ id: 'view' }),
        event({ id: 'end', name: 'session_end' }),
        event({ id: 'other', createdAt: '2025-01-02T00:00:00.000Z' }),
      ]),
      page([]),
    ]);
    const provider = new OpenPanelProvider(
      'p1',
      config,
      undefined,
      source.network
    );
    expect((await collect(provider)).map((raw) => raw.id)).toEqual(['view']);
  });

  test('waits out a rate limit and names a refused client', async () => {
    const limited = server([
      { status: 429, body: 'slow down' },
      page([event()]),
      page([]),
    ]);
    const provider = new OpenPanelProvider(
      'p1',
      config,
      undefined,
      limited.network
    );
    expect(await collect(provider)).toHaveLength(1);
    expect(limited.sleeps).toEqual([10_000]);

    const refused = server([{ status: 401, body: 'Invalid client' }]);
    await expect(
      collect(new OpenPanelProvider('p1', config, undefined, refused.network))
    ).rejects.toThrow('OpenPanel answered 401: Invalid client');

    const website = server([{ body: '<html>' }]);
    await expect(
      collect(new OpenPanelProvider('p1', config, undefined, website.network))
    ).rejects.toThrow('Check the address');
  });

  test('stops at an empty page, whatever page count the server claims', async () => {
    const source = server([
      page([event()], 1_000_000),
      page([], 1_000_000),
      page([]),
    ]);
    const events = await collect(
      new OpenPanelProvider('p1', config, undefined, source.network)
    );
    expect(events).toHaveLength(1);
    expect(source.calls).toHaveLength(3);
  });

  test('gives a day as JSON lines', async () => {
    const source = server([page([event({ id: 'a' }), event({ id: 'b' })])]);
    const provider = new OpenPanelProvider(
      'p1',
      config,
      undefined,
      source.network
    );
    const response = await provider.fetchDayExport('2025-01-01');
    const lines = (await response?.text())?.trim().split('\n') ?? [];
    expect(lines.map((line) => JSON.parse(line).id)).toEqual(['a', 'b']);
  });

  test('keeps the event as it was, in the new project', () => {
    const provider = new OpenPanelProvider('p1', config);
    const raw = event({
      name: 'revenue',
      path: '/pay?utm_source=x&token=abc#done',
      origin: 'https://example.com',
      referrer: 'https://google.com/search?q=me',
      referrerName: 'Google',
      referrerType: 'search',
      properties: { '__query.utm_source': 'x', plan: { name: 'pro' } },
      country: 'PL',
      revenue: 4900,
      groups: ['acme'],
      sdkName: 'web',
      sdkVersion: '2.0.0',
    });
    expect(provider.validate(raw)).toBe(true);
    expect(provider.transformEvent(raw)).toMatchObject({
      id: raw.id,
      name: 'revenue',
      project_id: 'p1',
      device_id: 'device-1',
      session_id: 'session-1',
      created_at: '2025-01-01 10:00:00',
      path: '/pay?utm_source=x',
      referrer: 'https://google.com/search',
      referrer_name: 'Google',
      country: 'PL',
      revenue: 4900,
      groups: ['acme'],
      sdk_name: 'openpanel (web)',
      properties: { '__query.utm_source': 'x', 'plan.name': 'pro' },
    });
    expect(provider.validate({ ...raw, createdAt: 'soon' })).toBe(false);
  });

  test('makes a profile only for an identified person', () => {
    const provider = new OpenPanelProvider('p1', config);
    expect(provider.transformEventToProfile(event())).toBeNull();
    expect(
      provider.transformEventToProfile(
        event({ profile: { id: 'device-1', properties: {} } })
      )
    ).toBeNull();
    expect(
      provider.transformEventToProfile(
        event({
          profileId: 'user-7',
          profile: {
            id: 'user-7',
            firstName: 'Ada',
            email: 'ada@example.com',
            createdAt: '2024-06-01T00:00:00.000Z',
            properties: { plan: 'pro' },
          },
        })
      )
    ).toMatchObject({
      id: 'user-7',
      project_id: 'p1',
      first_name: 'Ada',
      last_name: '',
      email: 'ada@example.com',
      created_at: '2024-06-01 00:00:00',
      last_seen_at: '2025-01-01 10:00:00',
      properties: { plan: 'pro' },
    });
  });
});
