// Fakes are handed in as `deps.db` / `deps.ch` and no module is mocked: a mock
// of `@flarepanel/db/src/clickhouse/client` would replace that specifier for
// every other file in the process (bare `bun test` shares one module registry).

import { beforeAll, expect, mock, test } from 'bun:test';
import { createMemoryStores } from '@flarepanel/platform';
import { testCoreConfig } from '../../../test/config-fixture';
import { testServices } from '../../../test/service-deps';
import type { AppDeps, Buffers } from '../../context';
import { createRecordingProducers } from '../../jobs/testing';
import { queues } from '../../jobs.registry';
import type { Logger } from '../../logger';

function stubLogger(): Logger {
  const noop = () => undefined;
  const logger: Logger = {
    fatal: noop,
    error: noop,
    warn: noop,
    info: noop,
    debug: noop,
    trace: noop,
    child: () => logger,
  };
  return logger;
}

const chInsert = mock(async (_opts: { values: unknown[] }) => ({
  summary: { written_rows: '2' },
}));
// The real client, spread into the fake below so a method the subject does
// not exercise is still the real one rather than `undefined`. Imported, not
// mocked: nothing here replaces the specifier for the rest of the process.
const actualClickhouseClient = await import(
  '@flarepanel/db/src/clickhouse/client'
);

const importUpdate = mock(
  async (_opts: { where: { id: string }; data: unknown }) => undefined
);

const deps = {
  db: { import: { update: importUpdate } },
  ch: {
    ...actualClickhouseClient.ch,
    insert: chInsert,
    command: mock(async () => undefined),
  },
} as unknown as import('../../services').ServiceDeps;

let insertRawEventsBatch: typeof import('./import.service').insertRawEventsBatch;
let insertImportBatch: typeof import('./import.service').insertImportBatch;
let moveImportsToProduction: typeof import('./import.service').moveImportsToProduction;
let updateImportStatus: typeof import('./import.service').updateImportStatus;
let createImportService: typeof import('./import.service').createImportService;

beforeAll(async () => {
  ({
    insertImportBatch,
    insertRawEventsBatch,
    moveImportsToProduction,
    updateImportStatus,
    createImportService,
  } = await import('./import.service'));
});

test('insertRawEventsBatch stamps project_id/imported_at and flattens properties', async () => {
  chInsert.mockClear();

  const result = await insertRawEventsBatch(
    deps,
    'proj_1',
    [
      {
        id: 'evt_1',
        name: 'screen_view',
        project_id: 'wrong_project',
        properties: { nested: { a: 1 } },
        created_at: '2025-01-01 00:00:00',
      } as never,
    ],
    stubLogger()
  );

  expect(result).toEqual({ writtenRows: 2 });
  expect(chInsert).toHaveBeenCalledTimes(1);

  const [{ values }] = chInsert.mock.calls[0] as [{ values: any[] }];
  expect(values).toHaveLength(1);
  expect(values[0]).toMatchObject({
    id: 'evt_1',
    project_id: 'proj_1',
    properties: { 'nested.a': '1' },
  });
  expect(values[0].imported_at).toBeTruthy();
});

test('an import keeps the amount and the groups of an event', async () => {
  chInsert.mockClear();
  await insertImportBatch(
    deps,
    [{ name: 'revenue', revenue: 12.6, groups: ['acme'] }, {}] as never,
    'imp_1'
  );
  const [{ values }] = chInsert.mock.calls[0] as [{ values: any[] }];
  expect(values[0]).toMatchObject({ revenue: 13, groups: ['acme'] });
  expect(values[1]).toMatchObject({ revenue: 0, groups: [] });

  const command = mock(async (_opts: { query: string }) => undefined);
  await moveImportsToProduction(
    { ...deps, ch: { ...deps.ch, command } } as never,
    'imp_1',
    '2025-01-01'
  );
  const query = command.mock.calls[0]?.[0].query ?? '';
  expect(query.match(/\brevenue, groups\b/g)).toHaveLength(2);
});

test('updateImportStatus writes the loading step through both the progress reporter and Postgres', async () => {
  importUpdate.mockClear();
  const progressed: unknown[] = [];

  await updateImportStatus(
    deps,
    stubLogger(),
    { updateProgress: (p) => progressed.push(p) },
    'imp_1',
    {
      step: 'loading',
      batch: '2025-01-01',
      totalEvents: 10,
      processedEvents: 5,
    }
  );

  expect(progressed).toEqual([
    {
      status: 'processing',
      currentStep: 'loading',
      currentBatch: '2025-01-01',
      statusMessage: 'Importing events from 2025-01-01',
      totalEvents: 10,
      processedEvents: 5,
    },
  ]);
  expect(importUpdate).toHaveBeenCalledTimes(1);
  const [{ where, data }] = importUpdate.mock.calls[0] as [
    { where: { id: string }; data: unknown },
  ];
  expect(where).toEqual({ id: 'imp_1' });
  expect(data).toEqual(progressed[0]);
});

test('updateImportStatus marks a failed step with its error message', async () => {
  importUpdate.mockClear();
  const progressed: unknown[] = [];

  await updateImportStatus(
    deps,
    stubLogger(),
    { updateProgress: (p) => progressed.push(p) },
    'imp_1',
    { step: 'failed', errorMessage: 'boom' }
  );

  expect(progressed).toEqual([
    { status: 'failed', statusMessage: 'Import failed', errorMessage: 'boom' },
  ]);
});

test('ImportService.enqueue adds the import job onto the import queue', async () => {
  const producers = createRecordingProducers(queues);
  const service = createImportService(
    {
      auth: null,
      db: {} as AppDeps['db'],
      prisma: {} as AppDeps['prisma'],
      ch: {} as AppDeps['ch'],
      redis: {} as AppDeps['redis'],
      stores: createMemoryStores(),
      clients: {} as AppDeps['clients'],
      buffers: {} as Buffers,
      logger: stubLogger(),
      queues: producers.queues,
      config: testCoreConfig(),
    },
    testServices()
  );

  const jobId = await service.enqueue('imp_1');

  expect(typeof jobId).toBe('string');
  expect(producers.recorded).toEqual([
    {
      queue: 'import',
      job: 'import',
      payload: { importId: 'imp_1' },
      meta: {},
    },
  ]);
});

test('a completed import drops its credentials, a failed one keeps them for a retry', async () => {
  importUpdate.mockClear();
  const config = {
    provider: 'matomo',
    type: 'api',
    apiUrl: 'https://matomo.example.com',
    token: 'enc:sealed',
    siteId: '1',
    from: '2025-01-01',
    to: '2025-01-31',
  };
  const withRecord = {
    ...deps,
    db: {
      import: { update: importUpdate, findUnique: async () => ({ config }) },
    },
  } as unknown as typeof deps;
  const progress = { updateProgress: () => undefined };

  await updateImportStatus(withRecord, stubLogger(), progress, 'imp_1', {
    step: 'completed',
  });
  await updateImportStatus(withRecord, stubLogger(), progress, 'imp_1', {
    step: 'failed',
    errorMessage: 'boom',
  });

  const [completed, failed] = importUpdate.mock.calls.map(
    ([{ data }]) => data as { config?: unknown }
  );
  expect(completed?.config).toEqual({ ...config, token: '' });
  expect(failed).not.toHaveProperty('config');
});
