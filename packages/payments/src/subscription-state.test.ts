import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  FREE_PLAN_EVENTS_PER_MONTH,
  freeAllowanceApplies,
  freePlanUsage,
  getSubscriptionState,
  hasFreeAllowance,
  type SubscriptionState,
  startOfNextUtcMonth,
  startOfUtcMonth,
  subscriptionBlocksDashboard,
} from './subscription-state.js';

const DAY = 1000 * 60 * 60 * 24;
const future = new Date(Date.now() + 30 * DAY);
const past = new Date(Date.now() - DAY);

type Case = {
  name: string;
  status: string | null;
  canceledAt: Date | null;
  endsAt: Date | null;
  pauseAtPeriodEnd?: boolean;
  expected: SubscriptionState;
};

describe('getSubscriptionState', () => {
  const original = process.env.SELF_HOSTED;
  // The function short-circuits when SELF_HOSTED==='true'; force it off so we
  // exercise the real billing logic regardless of the dev's local env.
  beforeEach(() => {
    delete process.env.SELF_HOSTED;
  });
  afterEach(() => {
    if (original === undefined) {
      delete process.env.SELF_HOSTED;
    } else {
      process.env.SELF_HOSTED = original;
    }
  });

  const cases: Case[] = [
    // No paid subscription (trial is our own concept, Polar status null)
    {
      name: 'null status, ends in future',
      status: null,
      canceledAt: null,
      endsAt: future,
      expected: 'trialing',
    },
    {
      name: 'null status, ended',
      status: null,
      canceledAt: null,
      endsAt: past,
      expected: 'free',
    },
    {
      name: 'null status, no end date',
      status: null,
      canceledAt: null,
      endsAt: null,
      expected: 'free',
    },
    {
      name: 'trialing status, ends in future',
      status: 'trialing',
      canceledAt: null,
      endsAt: future,
      expected: 'trialing',
    },
    {
      name: 'trialing status, ended',
      status: 'trialing',
      canceledAt: null,
      endsAt: past,
      expected: 'free',
    },

    // Active paid subscription
    {
      name: 'active, renewing',
      status: 'active',
      canceledAt: null,
      endsAt: future,
      expected: 'active',
    },
    {
      name: 'active, no end date',
      status: 'active',
      canceledAt: null,
      endsAt: null,
      expected: 'active',
    },
    {
      name: 'active but period already passed',
      status: 'active',
      canceledAt: null,
      endsAt: past,
      expected: 'expired',
    },

    // Cancel-at-period-end keeps status active while canceledAt is set
    {
      name: 'active + canceledAt (canceling)',
      status: 'active',
      canceledAt: past,
      endsAt: future,
      expected: 'canceling',
    },
    {
      name: 'canceledAt with the period passed is canceled (missed webhook)',
      status: 'active',
      canceledAt: past,
      endsAt: past,
      expected: 'canceled',
    },

    // Payment-problem states
    {
      name: 'past_due',
      status: 'past_due',
      canceledAt: null,
      endsAt: future,
      expected: 'past_due',
    },
    {
      name: 'unpaid',
      status: 'unpaid',
      canceledAt: null,
      endsAt: future,
      expected: 'unpaid',
    },
    {
      name: 'incomplete',
      status: 'incomplete',
      canceledAt: null,
      endsAt: future,
      expected: 'incomplete',
    },
    {
      name: 'incomplete_expired',
      status: 'incomplete_expired',
      canceledAt: null,
      endsAt: past,
      expected: 'expired',
    },

    // Pause-at-period-end keeps status active while the flag is set
    {
      name: 'active + pause scheduled (pausing)',
      status: 'active',
      canceledAt: null,
      endsAt: future,
      pauseAtPeriodEnd: true,
      expected: 'pausing',
    },
    {
      name: 'cancel wins over scheduled pause',
      status: 'active',
      canceledAt: past,
      endsAt: future,
      pauseAtPeriodEnd: true,
      expected: 'canceling',
    },
    // Stale data: period ended but status wasn't flipped (missed webhook).
    // Must resolve to paused (blocks dashboard), never a lingering pausing.
    {
      name: 'pause scheduled, period already ended',
      status: 'active',
      canceledAt: null,
      endsAt: past,
      pauseAtPeriodEnd: true,
      expected: 'paused',
    },
    {
      name: 'pause scheduled, no end date',
      status: 'active',
      canceledAt: null,
      endsAt: null,
      pauseAtPeriodEnd: true,
      expected: 'paused',
    },
    {
      name: 'paused',
      status: 'paused',
      canceledAt: null,
      endsAt: past,
      expected: 'paused',
    },
    {
      name: 'paused ignores stale pause flag',
      status: 'paused',
      canceledAt: null,
      endsAt: past,
      pauseAtPeriodEnd: true,
      expected: 'paused',
    },

    // Fully canceled / revoked
    {
      name: 'canceled',
      status: 'canceled',
      canceledAt: past,
      endsAt: past,
      expected: 'canceled',
    },

    // Unknown status falls back to expired (fail safe, never silently active)
    {
      name: 'unknown status',
      status: 'something_new',
      canceledAt: null,
      endsAt: future,
      expected: 'expired',
    },
  ];

  for (const c of cases) {
    it(`${c.name} -> ${c.expected}`, () => {
      expect(
        getSubscriptionState({
          subscriptionStatus: c.status,
          subscriptionCanceledAt: c.canceledAt,
          subscriptionEndsAt: c.endsAt,
          subscriptionPauseAtPeriodEnd: c.pauseAtPeriodEnd ?? false,
        })
      ).toBe(c.expected);
    });
  }

  it('SELF_HOSTED=true short-circuits to self_hosted', () => {
    process.env.SELF_HOSTED = 'true';
    expect(
      getSubscriptionState({
        subscriptionStatus: 'canceled',
        subscriptionCanceledAt: past,
        subscriptionEndsAt: past,
        subscriptionPauseAtPeriodEnd: false,
      })
    ).toBe('self_hosted');
  });
});

describe('subscriptionBlocksDashboard', () => {
  // Only a pause blocks, with its own prompt; an ended trial or plan is on
  // the Free plan instead.
  const blocking: SubscriptionState[] = ['paused'];
  const allowed: SubscriptionState[] = [
    'self_hosted',
    'trialing',
    'free',
    'active',
    'canceling',
    'canceled',
    'expired',
    'unpaid',
    'pausing',
    'past_due',
    'incomplete',
  ];

  for (const state of blocking) {
    it(`blocks ${state}`, () => {
      expect(subscriptionBlocksDashboard(state)).toBe(true);
    });
  }
  for (const state of allowed) {
    it(`allows ${state}`, () => {
      expect(subscriptionBlocksDashboard(state)).toBe(false);
    });
  }
});

describe('Free plan helpers', () => {
  const original = process.env.SELF_HOSTED;
  beforeEach(() => {
    delete process.env.SELF_HOSTED;
  });
  afterEach(() => {
    if (original === undefined) {
      delete process.env.SELF_HOSTED;
    } else {
      process.env.SELF_HOSTED = original;
    }
  });

  it('allows 3,000 events a month', () => {
    expect(FREE_PLAN_EVENTS_PER_MONTH).toBe(3000);
  });

  it('finds the UTC month boundaries', () => {
    const at = new Date('2026-12-31T23:30:00Z');
    expect(startOfUtcMonth(at).toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(startOfNextUtcMonth(at).toISOString()).toBe(
      '2027-01-01T00:00:00.000Z'
    );
  });

  it('puts an ended trial without a plan on Free', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    const ended = new Date('2026-12-01T00:00:00Z');
    const later = new Date('2027-01-01T00:00:00Z');
    expect(
      freeAllowanceApplies(
        { subscriptionStatus: 'trialing', subscriptionEndsAt: ended },
        now
      )
    ).toBe(true);
    expect(
      freeAllowanceApplies(
        { subscriptionStatus: null, subscriptionEndsAt: null },
        now
      )
    ).toBe(true);
    expect(
      freeAllowanceApplies(
        { subscriptionStatus: 'trialing', subscriptionEndsAt: later },
        now
      )
    ).toBe(false);
    expect(
      freeAllowanceApplies(
        {
          subscriptionStatus: 'trialing',
          subscriptionProductId: 'prod_1',
          subscriptionEndsAt: ended,
        },
        now
      )
    ).toBe(false);
    expect(
      freeAllowanceApplies(
        { subscriptionStatus: 'active', subscriptionEndsAt: later },
        now
      )
    ).toBe(false);
  });

  it('puts a fully ended paid plan on Free, keeping its Polar fields', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    const ended = new Date('2026-12-01T00:00:00Z');
    const later = new Date('2027-01-01T00:00:00Z');
    const plan = { subscriptionProductId: 'prod_1' };
    for (const org of [
      { ...plan, subscriptionStatus: 'canceled', subscriptionEndsAt: later },
      { ...plan, subscriptionStatus: 'unpaid', subscriptionEndsAt: later },
      {
        ...plan,
        subscriptionStatus: 'incomplete_expired',
        subscriptionEndsAt: ended,
      },
      // A missed webhook: the paid period is over.
      { ...plan, subscriptionStatus: 'active', subscriptionEndsAt: ended },
      {
        ...plan,
        subscriptionStatus: 'active',
        subscriptionCanceledAt: ended,
        subscriptionEndsAt: ended,
      },
    ]) {
      expect(freeAllowanceApplies(org, now)).toBe(true);
    }
    for (const org of [
      // Canceling: paid until the period ends.
      {
        ...plan,
        subscriptionStatus: 'active',
        subscriptionCanceledAt: ended,
        subscriptionEndsAt: later,
      },
      { ...plan, subscriptionStatus: 'past_due', subscriptionEndsAt: ended },
      { ...plan, subscriptionStatus: 'paused', subscriptionEndsAt: ended },
      {
        ...plan,
        subscriptionStatus: 'active',
        subscriptionPauseAtPeriodEnd: true,
        subscriptionEndsAt: ended,
      },
      { ...plan, subscriptionStatus: 'incomplete', subscriptionEndsAt: later },
    ]) {
      expect(freeAllowanceApplies(org, now)).toBe(false);
    }
  });

  it('names the states the free allowance applies to', () => {
    expect(
      (['free', 'canceled', 'expired', 'unpaid'] as SubscriptionState[]).every(
        hasFreeAllowance
      )
    ).toBe(true);
    expect(
      (
        [
          'trialing',
          'active',
          'canceling',
          'pausing',
          'paused',
          'past_due',
          'incomplete',
          'self_hosted',
        ] as SubscriptionState[]
      ).some(hasFreeAllowance)
    ).toBe(false);
  });

  it('reads no environment: self-hosting is ruled out by the caller', () => {
    process.env.SELF_HOSTED = 'true';
    expect(
      freeAllowanceApplies({
        subscriptionStatus: null,
        subscriptionEndsAt: null,
      })
    ).toBe(true);
  });
});

describe('freePlanUsage', () => {
  const now = new Date('2026-12-03T12:00:00Z');

  it('reports this month and the reset date', () => {
    expect(
      freePlanUsage(
        {
          subscriptionPeriodEventsCount: 1200,
          subscriptionPeriodEventsCountExceededAt: null,
        },
        now
      )
    ).toEqual({
      used: 1200,
      limit: FREE_PLAN_EVENTS_PER_MONTH,
      paused: false,
      resetsAt: new Date('2027-01-01T00:00:00Z'),
    });
  });

  it('is paused only by a flag from this month', () => {
    const over = { subscriptionPeriodEventsCount: 3400 };
    const thisMonth = freePlanUsage(
      {
        ...over,
        subscriptionPeriodEventsCountExceededAt: '2026-12-02T10:00:00Z',
      },
      now
    );
    expect(thisMonth.paused).toBe(true);
    expect(thisMonth.used).toBe(FREE_PLAN_EVENTS_PER_MONTH);
    expect(
      freePlanUsage(
        {
          ...over,
          subscriptionPeriodEventsCountExceededAt: new Date(
            '2026-11-28T10:00:00Z'
          ),
        },
        now
      ).paused
    ).toBe(false);
  });
});
