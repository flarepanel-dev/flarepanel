// What a workspace's usage counter counts: the Polar billing period on a
// plan, every event since creation on a trial, and the current UTC month on
// the Free plan.
import { describe, expect, it, mock } from 'bun:test';
import { getOrganizationBillingEventsCount } from './organization.service';

function deps() {
  const countEvents = mock(
    async (_projectId: string, _from: Date, _to: Date) => 7
  );
  return {
    countEvents,
    deps: { eventStore: { countEvents } } as never,
  };
}

const created = new Date('2026-11-27T10:00:00Z');

describe('getOrganizationBillingEventsCount', () => {
  it('counts a trial from creation until now', async () => {
    const { deps: d, countEvents } = deps();
    const count = await getOrganizationBillingEventsCount(d, {
      subscriptionStatus: 'trialing',
      subscriptionCurrentPeriodStart: null,
      subscriptionCurrentPeriodEnd: null,
      createdAt: created,
      subscriptionEndsAt: new Date(Date.now() + 86_400_000),
      projects: [{ id: 'p1' }, { id: 'p2' }],
    } as never);
    expect(count).toBe(14);
    const [, from, to] = countEvents.mock.calls[0] ?? [];
    expect(from).toEqual(created);
    expect((to as Date).getTime()).toBeGreaterThan(Date.now() - 5000);
  });

  it('counts the Free plan over the current UTC month', async () => {
    const { deps: d, countEvents } = deps();
    await getOrganizationBillingEventsCount(d, {
      subscriptionStatus: 'trialing',
      subscriptionCurrentPeriodStart: null,
      subscriptionCurrentPeriodEnd: null,
      createdAt: created,
      // A workspace without a trial: it ended at creation.
      subscriptionEndsAt: created,
      projects: [{ id: 'p1' }],
    } as never);
    const [, from, to] = countEvents.mock.calls[0] ?? [];
    const now = new Date();
    expect(from).toEqual(
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    );
    expect((to as Date).getTime()).toBeGreaterThan(Date.now() - 5000);
  });

  it('counts an ended paid plan over the current UTC month (Free plan)', async () => {
    const { deps: d, countEvents } = deps();
    await getOrganizationBillingEventsCount(d, {
      subscriptionStatus: 'canceled',
      subscriptionProductId: 'prod_1',
      subscriptionCurrentPeriodStart: new Date('2026-09-01T00:00:00Z'),
      subscriptionCurrentPeriodEnd: new Date('2026-10-01T00:00:00Z'),
      createdAt: created,
      subscriptionEndsAt: new Date('2026-10-01T00:00:00Z'),
      projects: [{ id: 'p1' }],
    } as never);
    const [, from] = countEvents.mock.calls[0] ?? [];
    const now = new Date();
    expect(from).toEqual(
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    );
  });

  it('counts a plan over its billing period', async () => {
    const { deps: d, countEvents } = deps();
    // Around today: a period that is over counts as the Free plan.
    const start = new Date(Date.now() - 15 * 86_400_000);
    const end = new Date(Date.now() + 15 * 86_400_000);
    await getOrganizationBillingEventsCount(d, {
      subscriptionStatus: 'active',
      subscriptionCurrentPeriodStart: start,
      subscriptionCurrentPeriodEnd: end,
      createdAt: created,
      subscriptionEndsAt: end,
      projects: [{ id: 'p1' }],
    } as never);
    expect(countEvents.mock.calls[0]).toEqual(['p1', start, end]);
  });
});
