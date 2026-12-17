/**
 * One sync of a Polar connection: orders oldest first, then refunds. Each
 * payment is recorded once by its id, so reading some days again is safe and
 * catches orders that were paid, or refunded, after they were created.
 */
import {
  PAYMENTS_PER_BATCH,
  type PaymentBatchResult,
  type PaymentRecord,
} from '../../ingest/cloudflare/payment-store';
import { PAYMENT_SYNC_FIRST_DAYS } from '../payment-connections.constants';
import {
  listPolarOrders,
  listPolarRefunds,
  orderToPayment,
  PaymentApiError,
  type PolarApiOptions,
  type ProviderPayment,
  refundToPayment,
} from './polar';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Every sync reads this far back again… */
const OVERLAP_MS = 2 * DAY_MS;
/** …and once a day this far: failed renewals are retried for weeks. */
const DEEP_OVERLAP_MS = 30 * DAY_MS;
/** API pages one run reads per list; the next run continues. */
export const SYNC_MAX_PAGES = 100;

export interface PaymentSyncInput extends PolarApiOptions {
  token: string;
  now: number;
  syncedThrough: Date | null;
  lastDeepSyncAt: Date | null;
  currency: string | null;
  record(payments: PaymentRecord[]): Promise<PaymentBatchResult>;
  /** Saved after every page, so a run that stops resumes there. */
  saveProgress(progress: {
    syncedThrough: Date;
    currency: string | null;
  }): Promise<void>;
}

export interface PaymentSyncOutcome {
  recorded: number;
  otherCurrency: number;
  refundsReadable: boolean;
  deep: boolean;
  /** False when the page limit stopped the run early. */
  complete: boolean;
  totals: { total: number; matched: number } | null;
}

export async function runPaymentSync(
  input: PaymentSyncInput
): Promise<PaymentSyncOutcome> {
  const { token, now } = input;
  const deep =
    !input.lastDeepSyncAt || now - input.lastDeepSyncAt.getTime() >= DAY_MS;
  const since = new Date(
    input.syncedThrough
      ? input.syncedThrough.getTime() - (deep ? DEEP_OVERLAP_MS : OVERLAP_MS)
      : now - PAYMENT_SYNC_FIRST_DAYS * DAY_MS
  );
  let currency = input.currency;
  const outcome: PaymentSyncOutcome = {
    recorded: 0,
    otherCurrency: 0,
    refundsReadable: true,
    deep,
    complete: false,
    totals: null,
  };

  const store = async (payments: ProviderPayment[]) => {
    currency ??= payments[0]?.currency ?? null;
    const counted = payments.filter((item) => item.currency === currency);
    outcome.otherCurrency += payments.length - counted.length;
    for (let at = 0; at < counted.length; at += PAYMENTS_PER_BATCH) {
      const result = await input.record(
        counted.slice(at, at + PAYMENTS_PER_BATCH).map((item) => item.record)
      );
      outcome.recorded += result.recorded;
      outcome.totals = { total: result.total, matched: result.matched };
    }
  };

  let reached = input.syncedThrough?.getTime() ?? since.getTime();
  for (let page = 1; page <= SYNC_MAX_PAGES; page += 1) {
    const { items, maxPage } = await listPolarOrders(token, since, page, input);
    await store(items.map(orderToPayment).filter((item) => item !== null));
    const last = items.at(-1);
    if (last) {
      reached = Math.max(reached, Date.parse(last.created_at));
    }
    outcome.complete = items.length === 0 || page >= maxPage;
    await input.saveProgress({
      syncedThrough: new Date(outcome.complete ? now : reached),
      currency,
    });
    if (outcome.complete) {
      break;
    }
  }
  // Refunds need the payments they refund, so they wait for all orders.
  if (outcome.complete) {
    outcome.refundsReadable = await syncRefunds(input, since, store);
  }
  return outcome;
}

async function syncRefunds(
  input: PaymentSyncInput,
  since: Date,
  store: (payments: ProviderPayment[]) => Promise<void>
): Promise<boolean> {
  for (let page = 1; page <= SYNC_MAX_PAGES; page += 1) {
    let result: Awaited<ReturnType<typeof listPolarRefunds>>;
    try {
      result = await listPolarRefunds(input.token, page, input);
    } catch (error) {
      if (error instanceof PaymentApiError && error.kind === 'auth') {
        return false;
      }
      throw error;
    }
    const { items, maxPage } = result;
    await store(items.map(refundToPayment).filter((item) => item !== null));
    const oldest = items.at(-1);
    if (
      !oldest ||
      page >= maxPage ||
      Date.parse(oldest.created_at) < since.getTime()
    ) {
      break;
    }
  }
  return true;
}
