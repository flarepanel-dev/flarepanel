// Payment connections: one per project and provider (token encrypted at
// rest), and the hourly sync that records the provider's payments as revenue.

import {
  decryptCredential,
  encryptCredential,
} from '@flarepanel/shared/server';
import type { Logger } from '../../logger';
import type { ServiceDeps, Services } from '../../services';
import type {
  IPaymentConnection,
  IPaymentSetup,
  PaymentConnectInput,
  PaymentProvider,
  PaymentSyncStatus,
} from './payment-connections.constants';
import {
  checkPolarToken,
  PaymentApiError,
  type PaymentErrorKind,
  type PolarApiOptions,
} from './src/polar';
import { runPaymentSync } from './src/sync';

const TOKEN_HINT_LENGTH = 4;
const SYNC_NOW_WINDOW_MS = 60_000;

/** A problem the person connecting can fix; shown to them as is. */
export class PaymentConnectError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentConnectError';
  }
}

type Deps = Pick<ServiceDeps, 'db' | 'config' | 'eventStore' | 'logger'>;

interface ConnectionKey {
  projectId: string;
  provider: PaymentProvider;
}

interface ConnectionRow {
  provider: string;
  tokenHint: string;
  currency: string | null;
  lastSyncedAt: Date | null;
  lastSyncStatus: string | null;
  lastSyncError: string | null;
  refundsReadable: boolean;
  paymentCount: number;
  matchedCount: number;
  otherCurrencyCount: number;
  createdAt: Date;
}

function view(row: ConnectionRow): IPaymentConnection {
  return {
    provider: row.provider as PaymentProvider,
    tokenHint: row.tokenHint,
    currency: row.currency,
    lastSyncedAt: row.lastSyncedAt,
    lastSyncStatus: row.lastSyncStatus as PaymentSyncStatus | null,
    lastSyncError: row.lastSyncError,
    refundsReadable: row.refundsReadable,
    paymentCount: row.paymentCount,
    matchedCount: row.matchedCount,
    otherCurrencyCount: row.otherCurrencyCount,
    createdAt: row.createdAt,
  };
}

function storeAvailable(deps: Deps): boolean {
  return typeof deps.eventStore?.recordPayments === 'function';
}

export async function getPaymentSetup(
  deps: Deps,
  projectId: string
): Promise<IPaymentSetup> {
  const rows = await deps.db.paymentConnection.findMany({
    where: { projectId },
    orderBy: { createdAt: 'asc' },
  });
  return { available: storeAvailable(deps), connections: rows.map(view) };
}

/** Checks that the token reads orders, then stores it encrypted. */
export async function connectPayments(
  deps: Deps,
  input: PaymentConnectInput & { userId: string },
  api: PolarApiOptions = {}
): Promise<IPaymentConnection> {
  if (!storeAvailable(deps)) {
    throw new PaymentConnectError(
      'Payment connections need the Cloudflare Workers deployment of FlarePanel.'
    );
  }
  if (!deps.config.encryptionKey) {
    throw new PaymentConnectError(
      'This server has no ENCRYPTION_KEY, so it cannot store tokens safely.'
    );
  }
  let refundsReadable: boolean;
  try {
    ({ refundsReadable } = await checkPolarToken(input.token, api));
  } catch (error) {
    if (error instanceof PaymentApiError) {
      throw new PaymentConnectError(
        error.kind === 'auth'
          ? 'Polar rejected this token. Create an organization access token with the orders:read and refunds:read scopes.'
          : error.message
      );
    }
    throw error;
  }
  const data = {
    encryptedToken: encryptCredential(deps.config.encryptionKey, input.token),
    tokenHint: input.token.slice(-TOKEN_HINT_LENGTH),
    refundsReadable,
    createdByUserId: input.userId,
    // The token may belong to another organization, so read everything again;
    // payments already recorded are skipped by their id.
    currency: null,
    syncedThrough: null,
    lastDeepSyncAt: null,
    lastSyncedAt: null,
    lastSyncStatus: null,
    lastSyncError: null,
    otherCurrencyCount: 0,
  };
  const { projectId, provider } = input;
  const row = await deps.db.paymentConnection.upsert({
    where: { projectId_provider: { projectId, provider } },
    create: { projectId, provider, ...data },
    update: data,
  });
  return view(row);
}

const SYNC_STATUS: Record<PaymentErrorKind, PaymentSyncStatus> = {
  auth: 'auth_error',
  rate_limit: 'rate_limited',
  unavailable: 'error',
  request: 'error',
};

/**
 * The `paymentProjectSync` job body. A rate limit or an unreachable provider
 * rethrows so the queue retries; a rejected token waits for the user.
 */
export async function runPaymentProjectSync(
  deps: Deps,
  key: ConnectionKey,
  options: PolarApiOptions & { now?: number; logger?: Logger } = {}
): Promise<void> {
  const logger = options.logger ?? deps.logger;
  const row = await deps.db.paymentConnection.findUnique({
    where: { projectId_provider: key },
  });
  const store = deps.eventStore;
  if (!(row && store?.recordPayments)) {
    logger.info({ ...key }, 'Payment sync skipped: not connected');
    return;
  }
  const recordPayments = store.recordPayments.bind(store);
  const now = options.now ?? Date.now();
  // Only while the same token is stored: a sync that outlives a reconnect
  // must not move the new connection's cursor.
  const save = (data: Record<string, unknown>) =>
    deps.db.paymentConnection.updateMany({
      where: { ...key, encryptedToken: row.encryptedToken },
      data,
    });

  let token: string;
  try {
    token = decryptCredential(deps.config.encryptionKey, row.encryptedToken);
  } catch {
    await save({
      lastSyncedAt: new Date(now),
      lastSyncStatus: 'auth_error',
      lastSyncError:
        'The stored token can no longer be read. Paste the token again.',
    });
    return;
  }

  try {
    const outcome = await runPaymentSync({
      ...options,
      token,
      now,
      syncedThrough: row.syncedThrough,
      lastDeepSyncAt: row.lastDeepSyncAt,
      currency: row.currency,
      record: (payments) => recordPayments(key.projectId, payments),
      saveProgress: async (progress) => {
        await save(progress);
      },
    });
    await save({
      lastSyncedAt: new Date(now),
      lastSyncStatus: 'success',
      lastSyncError: null,
      otherCurrencyCount: outcome.otherCurrency,
      ...(outcome.complete ? { refundsReadable: outcome.refundsReadable } : {}),
      ...(outcome.complete && outcome.deep
        ? { lastDeepSyncAt: new Date(now) }
        : {}),
      ...(outcome.totals
        ? {
            paymentCount: outcome.totals.total,
            matchedCount: outcome.totals.matched,
          }
        : {}),
    });
    logger.info(
      {
        ...key,
        recorded: outcome.recorded,
        otherCurrency: outcome.otherCurrency,
        complete: outcome.complete,
      },
      'Payment sync completed'
    );
  } catch (error) {
    const known = error instanceof PaymentApiError ? error : null;
    await save({
      lastSyncedAt: new Date(now),
      lastSyncStatus: known ? SYNC_STATUS[known.kind] : 'error',
      lastSyncError: known
        ? known.message
        : 'The sync failed. It tries again within the hour.',
    });
    logger.warn({ err: error, ...key }, 'Payment sync failed');
    if (known?.kind !== 'auth' && known?.kind !== 'request') {
      throw error;
    }
  }
}

/** `ctx.services.paymentConnections`. */
export function createPaymentConnectionsService(
  deps: ServiceDeps,
  _services: () => Services
) {
  const logger = deps.logger.child({ module: 'payment-connections' });

  /** Repeated clicks within a minute queue one sync. */
  async function queueSync(key: ConnectionKey, salt = ''): Promise<void> {
    const window = Math.floor(Date.now() / SYNC_NOW_WINDOW_MS);
    await deps.queues.gsc.paymentProjectSync.add(key, {
      deduplicationId: `payment-sync-now:${key.projectId}:${key.provider}:${salt}${window}`,
    });
  }

  return {
    getSetup: (projectId: string): Promise<IPaymentSetup> =>
      getPaymentSetup(deps, projectId),
    /** Also queues the first sync. */
    connect: async (
      input: PaymentConnectInput & { userId: string }
    ): Promise<IPaymentConnection> => {
      const connection = await connectPayments(deps, input);
      await queueSync(
        { projectId: input.projectId, provider: input.provider },
        'connect:'
      );
      return connection;
    },
    syncNow: async (key: ConnectionKey): Promise<void> => {
      const row = await deps.db.paymentConnection.findUnique({
        where: { projectId_provider: key },
        select: { id: true },
      });
      if (!row) {
        throw new PaymentConnectError('Connect a payment provider first.');
      }
      await queueSync(key);
    },
    /** Payments already recorded stay. */
    disconnect: async (key: ConnectionKey): Promise<void> => {
      await deps.db.paymentConnection.deleteMany({ where: key });
    },
    listConnectionsForSync: async (): Promise<ConnectionKey[]> => {
      const rows = await deps.db.paymentConnection.findMany({
        select: { projectId: true, provider: true },
      });
      return rows as ConnectionKey[];
    },
    runProjectSync: (key: ConnectionKey): Promise<void> =>
      runPaymentProjectSync(deps, key, { logger }),
  };
}
