/**
 * Polar's API with the customer's organization access token (read-only:
 * `orders:read`, plus `refunds:read` so refunds are subtracted).
 * Amounts are in cents, after discounts and before taxes.
 */
import type { PaymentRecord } from '../../ingest/cloudflare/payment-store';
import { PAYMENT_METADATA_KEYS } from '../payment-connections.constants';

export const POLAR_API = 'https://api.polar.sh';
export const POLAR_PAGE_SIZE = 100;
const RATE_LIMIT_ATTEMPTS = 3;
const RATE_LIMIT_BASE_DELAY_MS = 2000;
const RETRY_AFTER_MAX_MS = 30_000;
const REQUEST_TIMEOUT_MS = 30_000;
const METADATA_MAX_LENGTH = 256;

export type PaymentErrorKind =
  /** The token is wrong, expired or misses a scope. */
  'auth' | 'rate_limit' | 'unavailable' | 'request';

export class PaymentApiError extends Error {
  readonly kind: PaymentErrorKind;

  constructor(kind: PaymentErrorKind, message: string) {
    super(message);
    this.name = 'PaymentApiError';
    this.kind = kind;
  }
}

export interface PolarApiOptions {
  fetcher?: (input: string, init?: RequestInit) => Promise<Response>;
  sleep?: (ms: number) => Promise<void>;
  /** Polar's sandbox, in tests. */
  baseUrl?: string;
}

type Metadata = Record<string, unknown> | null | undefined;

interface PolarOrder {
  id: string;
  created_at: string;
  status: string;
  net_amount: number;
  currency: string;
  billing_reason?: string | null;
  customer_id: string;
  subscription_id?: string | null;
  metadata?: Metadata;
  billing_address?: { country?: string | null } | null;
  customer?: { email?: string | null; external_id?: string | null } | null;
  product?: { name?: string | null } | null;
}

interface PolarRefund {
  id: string;
  created_at: string;
  status: string;
  amount: number;
  currency: string;
  order_id: string;
  customer_id: string;
}

export interface PolarPage<T> {
  items: T[];
  maxPage: number;
}

/** A payment or refund, with the currency the caller decides on. */
export interface ProviderPayment {
  currency: string;
  record: PaymentRecord;
}

/** Statuses of an order that was paid, refunded later or not. */
const PAID_STATUSES = new Set(['paid', 'refunded', 'partially_refunded']);

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function retryDelay(response: Response, attempt: number): number {
  const seconds = Number(response.headers.get('retry-after'));
  return seconds > 0
    ? Math.min(seconds * 1000, RETRY_AFTER_MAX_MS)
    : RATE_LIMIT_BASE_DELAY_MS * 2 ** (attempt - 1);
}

async function request(
  token: string,
  url: string,
  fetcher: NonNullable<PolarApiOptions['fetcher']>
): Promise<Response> {
  try {
    return await fetcher(url, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new PaymentApiError('unavailable', 'Polar could not be reached.');
  }
}

async function list<T>(
  token: string,
  path: string,
  params: Record<string, string>,
  options: PolarApiOptions
): Promise<PolarPage<T>> {
  const url = `${options.baseUrl ?? POLAR_API}${path}?${new URLSearchParams(params)}`;
  const sleep = options.sleep ?? defaultSleep;
  const fetcher =
    options.fetcher ??
    ((input: string, init?: RequestInit) => fetch(input, init));
  for (let attempt = 1; ; attempt += 1) {
    const response = await request(token, url, fetcher);
    if (response.ok) {
      const body = (await response.json().catch(() => null)) as {
        items?: T[];
        pagination?: { max_page?: number };
      } | null;
      if (!Array.isArray(body?.items)) {
        throw new PaymentApiError(
          'unavailable',
          'Polar sent an answer that could not be read.'
        );
      }
      return { items: body.items, maxPage: body.pagination?.max_page ?? 1 };
    }
    if (response.status === 429) {
      if (attempt < RATE_LIMIT_ATTEMPTS) {
        await sleep(retryDelay(response, attempt));
        continue;
      }
      throw new PaymentApiError(
        'rate_limit',
        'Polar is limiting requests. The sync tries again later.'
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new PaymentApiError('auth', 'Polar rejected the token.');
    }
    throw new PaymentApiError(
      response.status >= 500 ? 'unavailable' : 'request',
      `Polar answered with status ${response.status}.`
    );
  }
}

function text(metadata: Metadata, key: string): string | undefined {
  const value = metadata?.[key];
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).slice(0, METADATA_MAX_LENGTH) || undefined
    : undefined;
}

function dropEmpty(
  values: Record<string, string | null | undefined>
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).filter((entry): entry is [string, string] =>
      Boolean(entry[1])
    )
  );
}

/** Null for an order that is not paid or costs nothing (a trial). */
export function orderToPayment(order: PolarOrder): ProviderPayment | null {
  if (!(PAID_STATUSES.has(order.status) && order.net_amount > 0)) {
    return null;
  }
  return {
    currency: order.currency.toLowerCase(),
    record: {
      id: `polar:order:${order.id}`,
      customer: `polar:${order.customer_id}`,
      amount: order.net_amount,
      at: Date.parse(order.created_at),
      sessionId: text(order.metadata, PAYMENT_METADATA_KEYS.sessionId),
      deviceId: text(order.metadata, PAYMENT_METADATA_KEYS.deviceId),
      profileId:
        text(order.metadata, PAYMENT_METADATA_KEYS.profileId) ??
        order.customer?.external_id ??
        undefined,
      email: order.customer?.email ?? undefined,
      country: order.billing_address?.country ?? undefined,
      properties: dropEmpty({
        provider: 'polar',
        payment_id: order.id,
        currency: order.currency.toUpperCase(),
        product: order.product?.name,
        reason: order.billing_reason,
        subscription_id: order.subscription_id,
      }),
    },
  };
}

export function refundToPayment(refund: PolarRefund): ProviderPayment | null {
  if (!(refund.status === 'succeeded' && refund.amount > 0)) {
    return null;
  }
  return {
    currency: refund.currency.toLowerCase(),
    record: {
      id: `polar:refund:${refund.id}`,
      refundOf: `polar:order:${refund.order_id}`,
      customer: `polar:${refund.customer_id}`,
      amount: -refund.amount,
      at: Date.parse(refund.created_at),
      properties: {
        provider: 'polar',
        payment_id: refund.order_id,
        refund_id: refund.id,
        currency: refund.currency.toUpperCase(),
        reason: 'refund',
      },
    },
  };
}

/** Orders created after `since`, oldest first. */
export function listPolarOrders(
  token: string,
  since: Date,
  page: number,
  options: PolarApiOptions = {}
): Promise<PolarPage<PolarOrder>> {
  return list(
    token,
    '/v1/orders/',
    {
      created_after: since.toISOString(),
      sorting: 'created_at',
      limit: String(POLAR_PAGE_SIZE),
      page: String(page),
    },
    options
  );
}

/** Succeeded refunds, newest first. */
export function listPolarRefunds(
  token: string,
  page: number,
  options: PolarApiOptions = {}
): Promise<PolarPage<PolarRefund>> {
  return list(
    token,
    '/v1/refunds/',
    {
      succeeded: 'true',
      sorting: '-created_at',
      limit: String(POLAR_PAGE_SIZE),
      page: String(page),
    },
    options
  );
}

/** Whether the token reads orders (throws if not) and refunds. */
export async function checkPolarToken(
  token: string,
  options: PolarApiOptions = {}
): Promise<{ refundsReadable: boolean }> {
  await list(token, '/v1/orders/', { limit: '1' }, options);
  try {
    await list(token, '/v1/refunds/', { limit: '1' }, options);
    return { refundsReadable: true };
  } catch (error) {
    if (error instanceof PaymentApiError && error.kind === 'auth') {
      return { refundsReadable: false };
    }
    throw error;
  }
}
