/**
 * Canonical subscription state for an organization. This is the single place
 * the raw Polar status + cancellation/period fields are interpreted; every
 * boolean flag and UI surface derives from it.
 *
 * Pure, dependency-free domain logic so both the database layer (Prisma
 * computed fields) and the browser dashboard can consume it without coupling
 * to either side.
 */
export type SubscriptionState =
  | 'self_hosted' // SELF_HOSTED=true — billing not applicable
  | 'trialing' // in the trial window, no paid subscription yet
  | 'free' // trial window passed, no paid subscription: the monthly free allowance
  | 'active' // paid, renewing
  | 'canceling' // active but scheduled to cancel at period end
  | 'canceled' // fully canceled / revoked: the plan ended, the Free allowance applies
  | 'pausing' // active but scheduled to pause at period end
  | 'paused' // paused — billing stopped, data still collected
  | 'past_due' // payment failed, in dunning (still has access)
  | 'unpaid' // payment failed terminally
  | 'incomplete' // initial checkout not completed
  | 'expired'; // period ended without renewal (catch-all)

/**
 * Billable events a workspace on the Free plan may record per calendar month
 * (UTC). Over it, collection pauses until the 1st of the next month.
 */
export const FREE_PLAN_EVENTS_PER_MONTH = 3000;

/**
 * Events a workspace on the free trial may hold after an import, over all its
 * projects. Paid plans have no limit; the Free plan cannot import.
 */
export const TRIAL_IMPORT_EVENTS_LIMIT = 100_000;

/** Start of the UTC calendar month that contains `date`. */
export function startOfUtcMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

/** Start of the next UTC calendar month after `date`: when Free usage resets. */
export function startOfNextUtcMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}

/**
 * States in which the Free plan's monthly allowance applies: the trial has
 * ended without a plan, or a paid plan has fully ended. Ending a plan is never
 * worse than never paying: the workspace keeps its dashboard and collects up
 * to the allowance, and its stored Polar fields stay as they are so it can
 * resubscribe. A pause is different (its own prompt, collection goes on), and
 * past_due keeps the plan's access while payment is retried.
 */
const FREE_ALLOWANCE_STATES: ReadonlySet<SubscriptionState> = new Set([
  'free',
  'canceled',
  'expired',
  'unpaid',
]);

export function hasFreeAllowance(state: SubscriptionState): boolean {
  return FREE_ALLOWANCE_STATES.has(state);
}

const PAID_STATES: ReadonlySet<SubscriptionState> = new Set([
  'self_hosted',
  'active',
  'canceling',
  'pausing',
  'past_due',
]);

/** Paid for (or self-hosted): imports have no size limit. */
export function hasPaidAccess(state: SubscriptionState): boolean {
  return PAID_STATES.has(state);
}

/** Imports are part of the trial and of paid plans, not of the Free plan. */
export function canImportHistory(state: SubscriptionState): boolean {
  return state === 'trialing' || hasPaidAccess(state);
}

/** The raw columns that decide whether the free allowance applies. */
export interface FreeAllowanceInput {
  subscriptionStatus: string | null;
  subscriptionProductId?: string | null;
  subscriptionEndsAt: Date | string | null;
  subscriptionCanceledAt?: Date | string | null;
  subscriptionPauseAtPeriodEnd?: boolean | null;
}

/**
 * The one decision "the free allowance applies" on the server: an ended trial
 * (also with a null status), and a paid plan that has fully ended. It reads no
 * environment, so server callers rule out self-hosting themselves (core gets
 * it as `config.selfHosted`).
 */
export function freeAllowanceApplies(
  org: FreeAllowanceInput,
  now: Date = new Date()
): boolean {
  const state = subscriptionStateAt(
    {
      subscriptionStatus: org.subscriptionStatus,
      subscriptionEndsAt: org.subscriptionEndsAt
        ? new Date(org.subscriptionEndsAt)
        : null,
      subscriptionCanceledAt: org.subscriptionCanceledAt
        ? new Date(org.subscriptionCanceledAt)
        : null,
      subscriptionPauseAtPeriodEnd: Boolean(org.subscriptionPauseAtPeriodEnd),
    },
    now
  );
  if (state === 'free') {
    // A Polar trial with a product is a plan starting, not the Free plan.
    return !org.subscriptionProductId;
  }
  return hasFreeAllowance(state);
}

export interface FreePlanUsage {
  /** Events counted this month, at most the allowance. */
  used: number;
  limit: number;
  /** Collection is stopped until `resetsAt`. */
  paused: boolean;
  /** The 1st of next month (UTC), when the allowance starts again. */
  resetsAt: Date;
}

/**
 * The Free plan's month as the dashboard shows it. A flag from an earlier
 * month no longer pauses anything (collection resumes on the 1st), even
 * before the counters are next refreshed.
 */
export function freePlanUsage(
  org: {
    subscriptionPeriodEventsCount: number;
    subscriptionPeriodEventsCountExceededAt: Date | string | null;
  },
  now: Date = new Date()
): FreePlanUsage {
  const limit = FREE_PLAN_EVENTS_PER_MONTH;
  const exceededAt = org.subscriptionPeriodEventsCountExceededAt
    ? new Date(org.subscriptionPeriodEventsCountExceededAt)
    : null;
  const flagThisMonth =
    exceededAt !== null && exceededAt >= startOfUtcMonth(now);
  const paused = flagThisMonth && org.subscriptionPeriodEventsCount >= limit;
  return {
    used: Math.min(org.subscriptionPeriodEventsCount, limit),
    limit,
    paused,
    resetsAt: startOfNextUtcMonth(now),
  };
}

export interface SubscriptionStateInput {
  subscriptionStatus: string | null;
  subscriptionCanceledAt: Date | null;
  subscriptionEndsAt: Date | null;
  subscriptionPauseAtPeriodEnd: boolean;
}

export function getSubscriptionState(
  org: SubscriptionStateInput
): SubscriptionState {
  if (process.env.SELF_HOSTED === 'true') {
    return 'self_hosted';
  }
  return subscriptionStateAt(org, new Date());
}

/** The hosted state at `now`, from the raw columns; reads no environment. */
export function subscriptionStateAt(
  org: SubscriptionStateInput,
  now: Date
): SubscriptionState {
  const {
    subscriptionStatus,
    subscriptionCanceledAt,
    subscriptionEndsAt,
    subscriptionPauseAtPeriodEnd,
  } = org;
  const endsInFuture = Boolean(subscriptionEndsAt && subscriptionEndsAt > now);

  switch (subscriptionStatus) {
    case null:
    case 'trialing':
      // Hosted workspaces drop to the Free plan when the trial ends; they are
      // never blocked for not paying (see FREE_PLAN_EVENTS_PER_MONTH).
      return endsInFuture ? 'trialing' : 'free';
    case 'active':
      // Cancel-at-period-end keeps the Polar status as `active` while
      // `canceledAt` is set; the subscription stays usable until it expires.
      // Cancellation wins over a scheduled pause — Polar clears the pause flag
      // on cancel, but a stale combination must not hide that it's ending.
      // Past the period end the status is stale (missed webhook): the paid
      // period is over, so it is `canceled`, not still `canceling`.
      if (subscriptionCanceledAt) {
        return endsInFuture ? 'canceling' : 'canceled';
      }
      // Pause-at-period-end works the same way: status stays `active` with the
      // flag set until the period ends, then Polar flips it to `paused`. If the
      // period already ended and our status is stale (missed webhook), fail
      // safe to `paused` — `pausing` would keep dashboard access open past the
      // paid period.
      if (subscriptionPauseAtPeriodEnd) {
        return endsInFuture ? 'pausing' : 'paused';
      }
      return subscriptionEndsAt && subscriptionEndsAt <= now
        ? 'expired'
        : 'active';
    case 'paused':
      return 'paused';
    case 'past_due':
      return 'past_due';
    case 'unpaid':
      return 'unpaid';
    case 'incomplete':
      return 'incomplete';
    case 'incomplete_expired':
      return 'expired';
    case 'canceled':
      return 'canceled';
    default:
      return 'expired';
  }
}

/**
 * Whether a given state should block access to the dashboard (and force the
 * billing prompt). Only a pause does, with its own prompt: billing has
 * stopped, data is still collected and one click resumes the subscription.
 * An ended trial or plan is on the Free plan instead (`hasFreeAllowance`).
 */
export function subscriptionBlocksDashboard(state: SubscriptionState): boolean {
  return state === 'paused';
}
