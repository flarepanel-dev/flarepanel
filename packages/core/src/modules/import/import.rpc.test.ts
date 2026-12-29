import { expect, mock, test } from 'bun:test';
import { testCoreConfig } from '../../../test/config-fixture';
import { stubHttpCtx } from '../../../test/rpc-fixtures';
import { makeTrpcContext } from '../../rpc/base';
import { TRPCForbiddenError } from '../../rpc/errors';
import type { CookieOptions } from '../../shared/cookie';
import { importRouter } from './import.rpc';

const COOKIE_OPTIONS: CookieOptions = {
  domain: '.flarepanel.dev',
  secure: true,
  sameSite: 'lax',
  httpOnly: true,
  path: '/',
};

// `TrpcContext.session` is never literally `null`, only its `userId` is.
const EMPTY_SESSION = { session: null, user: null, userId: null };

async function anonCaller() {
  const { ctx } = stubHttpCtx({}, EMPTY_SESSION);
  const trpcCtx = await makeTrpcContext(ctx, new Headers(), {
    cookieOptions: COOKIE_OPTIONS,
  });
  return importRouter.createCaller(trpcCtx);
}

test('list rejects an unauthenticated caller before touching a project', async () => {
  const caller = await anonCaller();
  await expect(caller.list({ projectId: 'proj_1' })).rejects.toMatchObject({
    code: 'UNAUTHORIZED',
  });
});

test('create rejects an unauthenticated caller before writing an import', async () => {
  const caller = await anonCaller();
  await expect(
    caller.create({
      projectId: 'proj_1',
      provider: 'umami',
      config: {
        provider: 'umami',
        type: 'file',
        fileUrl: 'https://example.com/export.csv',
        projectMapper: [],
      },
    })
  ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
});

test('delete rejects an unauthenticated caller before removing an import', async () => {
  const caller = await anonCaller();
  await expect(caller.delete({ id: 'imp_1' })).rejects.toMatchObject({
    code: 'UNAUTHORIZED',
  });
});

test('retry rejects an unauthenticated caller before re-enqueuing', async () => {
  const caller = await anonCaller();
  await expect(caller.retry({ id: 'imp_1' })).rejects.toMatchObject({
    code: 'UNAUTHORIZED',
  });
});

function memberCaller(
  overrides: Record<string, unknown>,
  writableProjectIds: string[] = ['proj_1']
) {
  const requireProjectAccess = mock(({ projectId }: { projectId: string }) =>
    writableProjectIds.includes(projectId)
      ? Promise.resolve({ level: 'write' })
      : Promise.reject(
          new TRPCForbiddenError('You do not have access to this project')
        )
  );
  const { ctx } = stubHttpCtx({
    services: { auth: { requireProjectAccess } },
    ...overrides,
  } as unknown as Parameters<typeof stubHttpCtx>[0]);
  return {
    requireProjectAccess,
    caller: async () =>
      importRouter.createCaller(
        await makeTrpcContext(ctx, new Headers(), {
          cookieOptions: COOKIE_OPTIONS,
        })
      ),
  };
}

test('list never returns provider credentials or a presigned query string', async () => {
  const findMany = mock(() =>
    Promise.resolve([
      {
        id: 'imp_1',
        projectId: 'proj_1',
        config: {
          provider: 'mixpanel',
          type: 'api',
          serviceAccount: 'svc-account',
          serviceSecret: 'svc-secret',
          projectId: '123',
          from: '2025-01-01',
          to: '2025-01-31',
        },
      },
      {
        id: 'imp_2',
        projectId: 'proj_1',
        config: {
          provider: 'amplitude',
          type: 'api',
          apiKey: 'amp-key',
          secretKey: 'amp-secret',
          from: '2025-01-01',
          to: '2025-01-31',
        },
      },
      {
        id: 'imp_3',
        projectId: 'proj_1',
        config: {
          provider: 'umami',
          type: 'file',
          fileUrl:
            'https://bucket.s3.amazonaws.com/export.csv?X-Amz-Signature=abc',
          projectMapper: [],
        },
      },
      {
        id: 'imp_4',
        projectId: 'proj_1',
        config: {
          provider: 'openpanel',
          type: 'api',
          apiUrl: 'https://name:url-password@api.openpanel.dev',
          clientId: 'client-id',
          clientSecret: 'op-secret',
          projectId: 'source',
          from: '2025-01-01',
          to: '2025-01-31',
        },
      },
      {
        id: 'imp_5',
        projectId: 'proj_1',
        config: {
          provider: 'matomo',
          type: 'api',
          apiUrl: 'https://matomo.example.com/index.php?token_auth=url-token',
          token: 'matomo-token',
          siteId: '1',
          from: '2025-01-01',
          to: '2025-01-31',
        },
      },
    ])
  );
  const t = memberCaller({ db: { import: { findMany } } });
  const caller = await t.caller();

  const imports = await caller.list({ projectId: 'proj_1' });

  expect(findMany).toHaveBeenCalledTimes(1);
  const serialized = JSON.stringify(imports);
  for (const secret of [
    'svc-account',
    'svc-secret',
    'amp-key',
    'amp-secret',
    'op-secret',
    'url-password',
    'matomo-token',
    'url-token',
  ]) {
    expect(serialized).not.toContain(secret);
  }
  expect(imports[2]?.config).toMatchObject({
    fileUrl: 'https://bucket.s3.amazonaws.com/export.csv',
  });
});

test('create refuses an Umami mapping into a project the caller cannot write', async () => {
  const create = mock(() => Promise.resolve({ id: 'imp_1' }));
  const t = memberCaller({ db: { import: { create } } });
  const caller = await t.caller();

  await expect(
    caller.create({
      projectId: 'proj_1',
      provider: 'umami',
      config: {
        provider: 'umami',
        type: 'file',
        fileUrl: 'https://example.com/export.csv',
        projectMapper: [{ from: 'website_1', to: 'proj_other' }],
      },
    })
  ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  expect(t.requireProjectAccess).toHaveBeenCalledWith({
    userId: 'user_1',
    projectId: 'proj_other',
    level: 'write',
  });
  expect(create).not.toHaveBeenCalled();
});

const MATOMO = {
  provider: 'matomo' as const,
  type: 'api' as const,
  apiUrl: 'https://matomo.example.com',
  token: 'matomo-token',
  siteId: '1',
  from: '2025-01-01',
  to: '2025-01-31',
};

const PAID = {
  id: 'org_1',
  subscriptionStatus: 'active',
  subscriptionEndsAt: null,
  subscriptionCanceledAt: null,
  subscriptionPauseAtPeriodEnd: false,
};

function createCaller(
  encryptionKey: string | undefined,
  organization: unknown = PAID,
  running: unknown = null
) {
  const create = mock(({ data }: { data: Record<string, unknown> }) =>
    Promise.resolve({ id: 'imp_1', ...data })
  );
  const t = memberCaller({
    config: { ...testCoreConfig(), encryptionKey },
    services: {
      auth: { requireProjectAccess: () => Promise.resolve({ level: 'write' }) },
      import: { enqueue: () => Promise.resolve('job_1') },
    },
    db: {
      import: {
        create,
        update: () => Promise.resolve({}),
        findFirst: () => Promise.resolve(running),
      },
      organization: { findFirst: () => Promise.resolve(organization) },
    },
  });
  return { create, caller: t.caller };
}

test('create stores the credential encrypted', async () => {
  const { create, caller } = createCaller('ab'.repeat(32));
  await (await caller()).create({
    projectId: 'proj_1',
    provider: 'matomo',
    config: MATOMO,
  });
  const stored = JSON.stringify(create.mock.calls[0]?.[0]);
  expect(stored).not.toContain('matomo-token');
  expect(stored).toContain('enc:');
});

test('create refuses a credential when the server has no usable key', async () => {
  const { create, caller } = createCaller('ab'.repeat(16));
  await expect(
    (await caller()).create({
      projectId: 'proj_1',
      provider: 'matomo',
      config: MATOMO,
    })
  ).rejects.toMatchObject({
    code: 'BAD_REQUEST',
    message: expect.stringContaining('ENCRYPTION_KEY'),
  });
  expect(create).not.toHaveBeenCalled();
});

const IMPORT_INPUT = {
  projectId: 'proj_1',
  provider: 'matomo' as const,
  config: MATOMO,
};

test('create accepts an import on the trial, one at a time', async () => {
  const trial = {
    ...PAID,
    subscriptionStatus: 'trialing',
    subscriptionEndsAt: new Date(Date.now() + 86_400_000),
  };
  const first = createCaller('ab'.repeat(32), trial);
  await (await first.caller()).create(IMPORT_INPUT);
  expect(first.create).toHaveBeenCalledTimes(1);

  const second = createCaller('ab'.repeat(32), trial, { id: 'imp_0' });
  await expect(
    (await second.caller()).create(IMPORT_INPUT)
  ).rejects.toMatchObject({
    code: 'BAD_REQUEST',
    message: expect.stringContaining('still running'),
  });
  expect(second.create).not.toHaveBeenCalled();
});

for (const [name, status] of [
  ['an ended trial', 'trialing'],
  ['an ended plan', 'canceled'],
] as const) {
  test(`create refuses an import on the Free plan after ${name}`, async () => {
    const free = createCaller('ab'.repeat(32), {
      ...PAID,
      subscriptionStatus: status,
      subscriptionEndsAt: new Date(Date.now() - 86_400_000),
    });
    await expect(
      (await free.caller()).create(IMPORT_INPUT)
    ).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: expect.stringContaining('needs a paid plan'),
    });
    expect(free.create).not.toHaveBeenCalled();
  });
}

test('create accepts an import on a plan that ends later', async () => {
  const canceling = createCaller('ab'.repeat(32), {
    ...PAID,
    subscriptionCanceledAt: new Date(),
    subscriptionEndsAt: new Date(Date.now() + 86_400_000),
  });
  await (await canceling.caller()).create(IMPORT_INPUT);
  expect(canceling.create).toHaveBeenCalledTimes(1);
});
