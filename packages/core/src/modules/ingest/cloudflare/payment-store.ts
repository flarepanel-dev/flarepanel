// Payments of one project from a connected payment provider, recorded as
// `revenue` events in the project's Durable Object. Every payment has a
// provider id and is recorded once, however often a sync sends it.
//
// A payment is credited to the visit that first brought the customer:
// 1. a refund takes the credit of the payment it refunds;
// 2. a renewal takes the credit of the customer's first payment;
// 3. the session, profile or device id the site passed into the checkout;
// 4. the identified profile with the customer's email.
// From a session or profile the credit moves to that person's first stored
// session, if it began before the payment: somebody who paid before tracking
// started was not brought in by a later visit. A payment nothing matches still counts, with an unknown source.

import type { IClickhouseEvent } from '../../event/event.service';
import type { IClickhouseSession } from '../../session/session.service';
import type { EngineSql, SqlRow, SqlValue } from './engine';
import { eventTimeMs } from './time-buckets';

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, customer TEXT NOT NULL, at INT NOT NULL, amount INT NOT NULL, matched INT NOT NULL, credit TEXT NOT NULL) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS payments_customer ON payments (customer, at)',
];

/** A server clock may run a little behind the visitor's first event. */
const CLOCK_SLACK_MS = 5 * 60 * 1000;
/** Durable Object SQLite binds at most 100 values per statement. */
const EMAILS_PER_QUERY = 90;
export const PAYMENTS_PER_BATCH = 100;
export const UNKNOWN_PAYMENT_SOURCE = 'Unknown (payment not matched)';

const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const;

export interface PaymentRecord {
  /** Unique per project, for example `polar:order:<id>`. */
  id: string;
  /** Set on a refund: the id of the payment it refunds. */
  refundOf?: string;
  /** The provider's customer, for example `polar:<id>`. */
  customer: string;
  /** Minor units (cents); negative for a refund. */
  amount: number;
  /** Epoch ms. */
  at: number;
  /** What the site passed into the checkout. */
  sessionId?: string;
  deviceId?: string;
  profileId?: string;
  /** Only compared with identified profiles; never stored. */
  email?: string;
  /** Billing country, used when no visit is matched. */
  country?: string;
  /** Shown on the event. */
  properties: Record<string, string>;
}

export interface PaymentBatchResult {
  recorded: number;
  duplicates: number;
  /** Refunds whose payment is not recorded; they are left out. */
  orphanedRefunds: number;
  /** Everything recorded so far, refunds not counted. */
  total: number;
  matched: number;
}

/** The visit a payment is credited to, as the event's columns. */
type Credit = Partial<
  Pick<
    IClickhouseEvent,
    | 'profile_id'
    | 'device_id'
    | 'path'
    | 'origin'
    | 'referrer'
    | 'referrer_name'
    | 'referrer_type'
    | 'country'
    | 'region'
    | 'city'
    | 'longitude'
    | 'latitude'
    | 'device'
    | 'brand'
    | 'model'
    | 'browser'
    | 'browser_version'
    | 'os'
    | 'os_version'
  >
> & { utm?: Record<string, string> };

interface Resolved {
  credit: Credit;
  matched: boolean;
  /** The visit the purchase was made in, when the site passed it. */
  sessionId?: string;
}

export interface PaymentStoreHooks {
  projectId: string;
  getSession(sessionId: string): IClickhouseSession | null;
  /** The earliest stored session of a profile (or anonymous device). */
  firstSession(profileId: string): IClickhouseSession | null;
  /** Appends events to the engine and makes them durable. */
  appendEvents(events: IClickhouseEvent[]): Promise<void>;
}

function toNumber(value: SqlValue | undefined): number {
  return typeof value === 'number' ? value : Number(value ?? 0);
}

function chText(ms: number): string {
  return new Date(ms).toISOString().replace('T', ' ').replace('Z', '');
}

function creditFromSession(session: IClickhouseSession): Credit {
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    if (session[key]) {
      utm[key] = session[key];
    }
  }
  return {
    profile_id: session.profile_id,
    device_id: session.device_id,
    // The landing page: the one that brought the customer in.
    path: session.entry_path,
    origin: session.entry_origin,
    referrer: session.referrer,
    referrer_name: session.referrer_name,
    referrer_type: session.referrer_type,
    country: session.country,
    region: session.region,
    city: session.city,
    longitude: session.longitude,
    latitude: session.latitude,
    device: session.device,
    brand: session.brand,
    model: session.model,
    browser: session.browser,
    browser_version: session.browser_version,
    os: session.os,
    os_version: session.os_version,
    utm,
  };
}

function buildEvent(
  payment: PaymentRecord,
  { credit, sessionId }: Resolved,
  projectId: string,
  now: number
): IClickhouseEvent {
  const { utm = {}, ...columns } = credit;
  const properties: Record<string, string> = { ...payment.properties };
  for (const [key, value] of Object.entries(utm)) {
    properties[`__query.${key}`] = value;
  }
  return {
    id: crypto.randomUUID(),
    name: 'revenue',
    project_id: projectId,
    session_id: sessionId ?? '',
    device_id: '',
    profile_id: '',
    path: '',
    origin: '',
    referrer: '',
    referrer_name: '',
    referrer_type: '',
    country: '',
    region: '',
    city: '',
    longitude: null,
    latitude: null,
    device: '',
    brand: '',
    model: '',
    browser: '',
    browser_version: '',
    os: '',
    os_version: '',
    ...columns,
    properties,
    duration: 0,
    groups: [],
    revenue: payment.amount,
    created_at: chText(payment.at),
    inserted_at: chText(now),
    imported_at: null,
    sdk_name: 'payment-connection',
    sdk_version: '1.0.0',
  } as IClickhouseEvent;
}

export function openPaymentStore(sql: EngineSql, now: () => number) {
  for (const statement of SCHEMA) {
    sql.exec(statement);
  }
  /** Batches run one after another, so none reads another's half-done work. */
  let queue: Promise<unknown> = Promise.resolve();

  function fromRow(row: SqlRow | undefined): Resolved | null {
    return row
      ? {
          credit: JSON.parse(String(row.credit)) as Credit,
          matched: toNumber(row.matched) === 1,
        }
      : null;
  }

  function stored(id: string): Resolved | null {
    const [row] = sql.exec(
      'SELECT credit, matched FROM payments WHERE id = ?',
      id
    );
    return fromRow(row);
  }

  function firstStoredPayment(customer: string): Resolved | null {
    const [row] = sql.exec(
      'SELECT credit, matched FROM payments WHERE customer = ? ORDER BY at LIMIT 1',
      customer
    );
    return fromRow(row);
  }

  /** Identified profiles by lower-case email; one scan per 90 addresses. */
  function profilesByEmail(emails: string[]): Map<string, string> {
    const found = new Map<string, string>();
    for (let at = 0; at < emails.length; at += EMAILS_PER_QUERY) {
      const part = emails.slice(at, at + EMAILS_PER_QUERY);
      const rows = sql.exec(
        `SELECT id, lower(json_extract(body, '$.email')) AS email FROM identities WHERE is_external = 1 AND lower(json_extract(body, '$.email')) IN (${part.map(() => '?').join(', ')}) ORDER BY id`,
        ...part
      );
      for (const row of rows) {
        const email = String(row.email);
        if (!found.has(email)) {
          found.set(email, String(row.id));
        }
      }
    }
    return found;
  }

  function fromProfile(
    profileId: string,
    payment: PaymentRecord,
    hooks: PaymentStoreHooks,
    sessionId?: string
  ): Resolved | null {
    const first = hooks.firstSession(profileId);
    return first && eventTimeMs(first.created_at) <= payment.at + CLOCK_SLACK_MS
      ? {
          credit: { ...creditFromSession(first), profile_id: profileId },
          matched: true,
          sessionId,
        }
      : null;
  }

  function resolve(
    payment: PaymentRecord,
    earlier: Resolved | null,
    emails: Map<string, string>,
    hooks: PaymentStoreHooks
  ): Resolved {
    // An unknown customer stays unknown unless the site now passes a session.
    if (earlier && (earlier.matched || !payment.sessionId)) {
      return { credit: earlier.credit, matched: earlier.matched };
    }
    const session = payment.sessionId
      ? hooks.getSession(payment.sessionId)
      : null;
    if (session) {
      const identified = payment.profileId || session.profile_id;
      return (
        (identified
          ? fromProfile(identified, payment, hooks, session.id)
          : null) ?? {
          credit: creditFromSession(session),
          matched: true,
          sessionId: session.id,
        }
      );
    }
    const emailProfile = payment.email
      ? emails.get(payment.email.toLowerCase())
      : undefined;
    for (const id of [payment.profileId, payment.deviceId, emailProfile]) {
      const resolved = id ? fromProfile(id, payment, hooks) : null;
      if (resolved) {
        return resolved;
      }
    }
    return {
      credit: {
        profile_id: payment.profileId ?? emailProfile ?? '',
        referrer_name: UNKNOWN_PAYMENT_SOURCE,
        referrer_type: 'unknown',
        country: payment.country ?? '',
      },
      matched: false,
    };
  }

  function totals(): Pick<PaymentBatchResult, 'total' | 'matched'> {
    const [row] = sql.exec(
      'SELECT count(*) AS n, coalesce(sum(matched), 0) AS matched FROM payments WHERE amount >= 0'
    );
    return { total: toNumber(row?.n), matched: toNumber(row?.matched) };
  }

  async function recordBatch(
    payments: PaymentRecord[],
    hooks: PaymentStoreHooks
  ): Promise<PaymentBatchResult> {
    if (payments.length > PAYMENTS_PER_BATCH) {
      throw new Error(`At most ${PAYMENTS_PER_BATCH} payments per batch`);
    }
    let duplicates = 0;
    let orphanedRefunds = 0;
    const staged = new Map<
      string,
      { payment: PaymentRecord; resolved: Resolved }
    >();
    /** Each customer's first payment in this batch. */
    const stagedCustomers = new Map<string, Resolved>();
    // Oldest first, so a customer's first payment decides the credit.
    const ordered = [...payments].sort((a, b) => a.at - b.at);
    const emails = profilesByEmail([
      ...new Set(
        ordered
          .filter((payment) => payment.email && !payment.refundOf)
          .map((payment) => String(payment.email).toLowerCase())
      ),
    ]);
    for (const payment of ordered) {
      if (staged.has(payment.id) || stored(payment.id)) {
        duplicates += 1;
        continue;
      }
      let resolved: Resolved | null;
      if (payment.refundOf) {
        resolved =
          staged.get(payment.refundOf)?.resolved ?? stored(payment.refundOf);
      } else {
        resolved = resolve(
          payment,
          firstStoredPayment(payment.customer) ??
            stagedCustomers.get(payment.customer) ??
            null,
          emails,
          hooks
        );
      }
      if (!resolved) {
        orphanedRefunds += 1;
        continue;
      }
      staged.set(payment.id, { payment, resolved });
      if (!stagedCustomers.has(payment.customer)) {
        stagedCustomers.set(payment.customer, resolved);
      }
    }
    if (staged.size > 0) {
      const rows = [...staged.values()];
      await hooks.appendEvents(
        rows.map(({ payment, resolved }) =>
          buildEvent(payment, resolved, hooks.projectId, now())
        )
      );
      // Right after the engine's write with no I/O between them, so the
      // Durable Object stores both or neither.
      for (const { payment, resolved } of rows) {
        sql.exec(
          'INSERT INTO payments (id, customer, at, amount, matched, credit) VALUES (?, ?, ?, ?, ?, ?)',
          payment.id,
          payment.customer,
          payment.at,
          payment.amount,
          resolved.matched ? 1 : 0,
          JSON.stringify(resolved.credit)
        );
      }
    }
    return {
      recorded: staged.size,
      duplicates,
      orphanedRefunds,
      ...totals(),
    };
  }

  function record(
    payments: PaymentRecord[],
    hooks: PaymentStoreHooks
  ): Promise<PaymentBatchResult> {
    const run = queue
      .catch(() => undefined)
      .then(() => recordBatch(payments, hooks));
    queue = run;
    return run;
  }

  return { record };
}

export type PaymentStore = ReturnType<typeof openPaymentStore>;
