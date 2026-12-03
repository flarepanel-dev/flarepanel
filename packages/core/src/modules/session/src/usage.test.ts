// The Free plan's usage counters: a monthly allowance whose flag and alert
// markers belong to one UTC calendar month.
import { describe, expect, it } from 'bun:test';
import type { Organization } from '@flarepanel/db/src/prisma-client';
import { FREE_PLAN_EVENTS_PER_MONTH } from '@flarepanel/payments/subscription-state';
import { nextExceededAt, withFreePlanMonth } from './usage';

const now = new Date('2026-12-03T12:00:00Z');
const lastMonth = new Date('2026-11-20T08:00:00Z');
const thisMonth = new Date('2026-12-02T08:00:00Z');

function org(overrides: Partial<Organization> = {}): Organization {
  return {
    id: 'org-1',
    subscriptionStatus: 'trialing',
    subscriptionProductId: null,
    subscriptionEndsAt: new Date('2026-10-01T00:00:00Z'),
    subscriptionPeriodEventsLimit: 100_000,
    subscriptionPeriodEventsCountExceededAt: null,
    usageWarningSentAt: null,
    usageExceededSentAt: null,
    ...overrides,
  } as Organization;
}

describe('withFreePlanMonth', () => {
  it('uses the free allowance and drops last month’s flag and alerts', () => {
    const { organization, onFreePlan } = withFreePlanMonth(
      org({
        subscriptionPeriodEventsCountExceededAt: lastMonth,
        usageWarningSentAt: lastMonth,
        usageExceededSentAt: lastMonth,
      }),
      false,
      now
    );
    expect(onFreePlan).toBe(true);
    expect(organization.subscriptionPeriodEventsLimit).toBe(
      FREE_PLAN_EVENTS_PER_MONTH
    );
    expect(organization.subscriptionPeriodEventsCountExceededAt).toBeNull();
    expect(organization.usageWarningSentAt).toBeNull();
    expect(organization.usageExceededSentAt).toBeNull();
  });

  it('keeps a flag and alerts from this month', () => {
    const { organization } = withFreePlanMonth(
      org({
        subscriptionPeriodEventsCountExceededAt: thisMonth,
        usageWarningSentAt: thisMonth,
      }),
      false,
      now
    );
    expect(organization.subscriptionPeriodEventsCountExceededAt).toEqual(
      thisMonth
    );
    expect(organization.usageWarningSentAt).toEqual(thisMonth);
  });

  it('leaves a running trial, a paid plan and self-hosting alone', () => {
    const trial = org({ subscriptionEndsAt: new Date('2026-12-20T00:00:00Z') });
    expect(withFreePlanMonth(trial, false, now)).toEqual({
      organization: trial,
      onFreePlan: false,
    });
    const paid = org({
      subscriptionStatus: 'active',
      subscriptionProductId: 'prod_1',
      subscriptionEndsAt: new Date('2026-12-27T00:00:00Z'),
    });
    expect(withFreePlanMonth(paid, false, now).onFreePlan).toBe(false);
    expect(withFreePlanMonth(org(), true, now).onFreePlan).toBe(false);
  });
});

describe('nextExceededAt on the Free plan', () => {
  const free = withFreePlanMonth(org(), false, now).organization;

  it('flags the month at the allowance', () => {
    expect(
      nextExceededAt(free, FREE_PLAN_EVENTS_PER_MONTH, false)
    ).toBeInstanceOf(Date);
  });

  it('clears the flag under the allowance', () => {
    expect(
      nextExceededAt(
        { ...free, subscriptionPeriodEventsCountExceededAt: thisMonth },
        FREE_PLAN_EVENTS_PER_MONTH - 1,
        false
      )
    ).toBeNull();
  });

  it('keeps the first time the month was used up', () => {
    expect(
      nextExceededAt(
        { ...free, subscriptionPeriodEventsCountExceededAt: thisMonth },
        FREE_PLAN_EVENTS_PER_MONTH + 50,
        false
      )
    ).toEqual(thisMonth);
  });
});

describe('an ended paid plan is on the Free plan', () => {
  const canceled = org({
    subscriptionStatus: 'canceled',
    subscriptionProductId: 'prod_1',
    subscriptionEndsAt: new Date('2026-11-15T00:00:00Z'),
    subscriptionPeriodEventsLimit: 250_000,
    subscriptionPeriodEventsCountExceededAt: lastMonth,
    usageExceededSentAt: lastMonth,
  });

  it('counts this month against the free allowance', () => {
    const { organization, onFreePlan } = withFreePlanMonth(
      canceled,
      false,
      now
    );
    expect(onFreePlan).toBe(true);
    expect(organization.subscriptionPeriodEventsLimit).toBe(
      FREE_PLAN_EVENTS_PER_MONTH
    );
    expect(organization.subscriptionPeriodEventsCountExceededAt).toBeNull();
    expect(organization.usageExceededSentAt).toBeNull();
    // The stored Polar fields are not touched.
    expect(organization.subscriptionProductId).toBe('prod_1');
    expect(organization.subscriptionStatus).toBe('canceled');
  });

  it('is used up at the allowance, not past it', () => {
    const month = withFreePlanMonth(canceled, false, now).organization;
    expect(
      nextExceededAt(month, FREE_PLAN_EVENTS_PER_MONTH, false)
    ).toBeInstanceOf(Date);
  });

  it('leaves a canceling plan (paid until its period ends) alone', () => {
    const canceling = org({
      subscriptionStatus: 'active',
      subscriptionProductId: 'prod_1',
      subscriptionCanceledAt: new Date('2026-12-01T00:00:00Z'),
      subscriptionEndsAt: new Date('2026-12-20T00:00:00Z'),
    });
    expect(withFreePlanMonth(canceling, false, now).onFreePlan).toBe(false);
  });

  it('applies to a null status too', () => {
    expect(
      withFreePlanMonth(org({ subscriptionStatus: null }), false, now)
        .onFreePlan
    ).toBe(true);
  });
});
