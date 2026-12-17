import type { IPaymentConnection } from '@flarepanel/core/modules/payment-connections/payment-connections.constants';

export const PAYMENTS_DOCS_URL =
  'https://docs.flarepanel.dev/tracking/payments';

const NUMBER = new Intl.NumberFormat('en');

const STATUS_TEXT = {
  success: 'Up to date',
  error: 'Failed, tries again within the hour',
  auth_error: 'Needs a new token',
  rate_limited: 'Waiting for Polar’s rate limit',
} as const;

/** The state of the last sync, in words. */
export function paymentSyncSummary(
  connection: Pick<IPaymentConnection, 'lastSyncStatus'>
): { text: string; tone: 'muted' | 'error' } {
  const status = connection.lastSyncStatus;
  if (!status) {
    return { text: 'First sync is running', tone: 'muted' };
  }
  return {
    text: STATUS_TEXT[status],
    tone: status === 'success' || status === 'rate_limited' ? 'muted' : 'error',
  };
}

/** "8 of 12 (67%)", or a dash before the first payment. */
export function matchedPaymentsText(
  connection: Pick<IPaymentConnection, 'matchedCount' | 'paymentCount'>
): string {
  const { matchedCount, paymentCount } = connection;
  if (paymentCount === 0) {
    return '–';
  }
  const share = Math.round((matchedCount / paymentCount) * 100);
  return `${NUMBER.format(matchedCount)} of ${NUMBER.format(paymentCount)} (${share}%)`;
}

/** True until at least half of the payments have a source. */
export function needsMatchGuide(
  connection: Pick<IPaymentConnection, 'matchedCount' | 'paymentCount'>
): boolean {
  return connection.matchedCount * 2 < Math.max(connection.paymentCount, 1);
}

/** What the numbers leave out or cannot say, one sentence each. */
export function paymentNotices(
  connection: Pick<
    IPaymentConnection,
    'currency' | 'otherCurrencyCount' | 'refundsReadable'
  >
): string[] {
  const notices: string[] = [];
  const currency = connection.currency?.toUpperCase();
  if (!connection.refundsReadable) {
    notices.push(
      'Refunds are not subtracted: this token cannot read them. Use a token that also has the refunds:read scope.'
    );
  }
  if (connection.otherCurrencyCount > 0) {
    notices.push(
      `Only ${currency} payments are counted. The last sync left out ${NUMBER.format(connection.otherCurrencyCount)} in other currencies.`
    );
  }
  if (currency && currency !== 'USD') {
    notices.push(
      `Your payments are in ${currency}. The dashboard shows them with a $ sign, without converting them.`
    );
  }
  return notices;
}
