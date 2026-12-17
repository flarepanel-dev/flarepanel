// Payment connections: a project's payment provider, read every hour so its
// payments show up as revenue, credited to the visit that brought the customer.
import { z } from 'zod';

export const PAYMENT_PROVIDERS = ['polar'] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

/** Days of payments the first sync reads back. */
export const PAYMENT_SYNC_FIRST_DAYS = 365;

/** Checkout metadata keys that tie a payment to a visit. */
export const PAYMENT_METADATA_KEYS = {
  sessionId: 'flarepanel_session_id',
  deviceId: 'flarepanel_device_id',
  profileId: 'flarepanel_profile_id',
} as const;

export const PAYMENT_SYNC_STATUSES = [
  'success',
  'error',
  'auth_error',
  'rate_limited',
] as const;
export type PaymentSyncStatus = (typeof PAYMENT_SYNC_STATUSES)[number];

const TOKEN = /^[A-Za-z0-9._-]{20,512}$/;

export const zPaymentProvider = z.enum(PAYMENT_PROVIDERS);

export const zPaymentConnectInput = z.object({
  projectId: z.string(),
  provider: zPaymentProvider,
  token: z
    .string()
    .trim()
    .regex(TOKEN, 'That does not look like an access token.'),
});
export type PaymentConnectInput = z.infer<typeof zPaymentConnectInput>;

export const zPaymentConnectionInput = z.object({
  projectId: z.string(),
  provider: zPaymentProvider,
});

/** What the dashboard sees of a connection: never the token itself. */
export interface IPaymentConnection {
  provider: PaymentProvider;
  /** Last 4 characters of the token. */
  tokenHint: string;
  /** Lower case, for example `usd`; null before the first payment. */
  currency: string | null;
  lastSyncedAt: Date | null;
  lastSyncStatus: PaymentSyncStatus | null;
  lastSyncError: string | null;
  /** False when the token cannot read refunds. */
  refundsReadable: boolean;
  paymentCount: number;
  /** Payments credited to a visit. */
  matchedCount: number;
  /** Payments in another currency the last sync left out. */
  otherCurrencyCount: number;
  createdAt: Date;
}

export interface IPaymentSetup {
  /** False where the event store cannot record payments (the Bun deployment). */
  available: boolean;
  connections: IPaymentConnection[];
}
