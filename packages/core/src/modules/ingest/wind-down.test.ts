/**
 * Tests for `isIngestionWoundDown` — the gate that stops ingestion for
 * organizations blocked by the wind-down sequence.
 *
 * Three behaviours matter: it gates on the wind-down STEP rather than the
 * subscription state (so an expired trial keeps ingesting until it has actually
 * been warned), the caller answers 202 rather than a 4xx (the SDKs retry
 * everything except 401 and 2xx), and it fails open. `SELF_HOSTED` is a
 * `selfHosted` argument: core reads no environment.
 */

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  mock,
} from 'bun:test';
import { FREE_PLAN_EVENTS_PER_MONTH } from '@flarepanel/payments/subscription-state';
import type { Logger } from '../../logger';
import type { ServiceDeps } from '../../services';

const getOrganizationByProjectIdCached = mock(
  async (_deps: unknown, _projectId: string): Promise<unknown> => null
);

/** The gate only threads `deps` through to the organization lookup, which is
 *  mocked, so an opaque marker is enough to assert it arrives. */
const deps = { marker: 'service-deps' } as unknown as ServiceDeps;

// Spread a plain-object SNAPSHOT of the real module: a partial factory
// replaces the whole module process-wide, and every other importer of it then
// fails on a missing export. The snapshot (not the live import binding) is
// what makes the afterAll restore real rather than a re-application of this
// mock — see AGENTS.md.
const realOrganizationService = {
  ...(await import('../organization/organization.service')),
};
mock.module('../organization/organization.service', () => ({
  ...realOrganizationService,
  getOrganizationByProjectIdCached,
}));

afterAll(() => {
  mock.module(
    '../organization/organization.service',
    () => realOrganizationService
  );
});

let isIngestionWoundDown: typeof import('./ingest.service').isIngestionWoundDown;

beforeAll(async () => {
  ({ isIngestionWoundDown } = await import('./ingest.service'));
});

function makeLogger() {
  const calls = { info: 0, warn: 0, error: 0 };
  const noop = () => undefined;
  const logger = {
    info: () => {
      calls.info++;
    },
    warn: () => {
      calls.warn++;
    },
    error: () => {
      calls.error++;
    },
    debug: noop,
    trace: noop,
    fatal: noop,
    child: () => logger,
  } as unknown as Logger;
  return { logger, calls };
}

beforeEach(() => {
  getOrganizationByProjectIdCached.mockReset();
});

describe('isIngestionWoundDown', () => {
  for (const windDownStep of ['blocked', 'final_warning']) {
    it(`blocks ingestion at step ${windDownStep}`, async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        id: 'org-1',
        windDownStep,
      });
      const { logger } = makeLogger();

      expect(
        await isIngestionWoundDown(deps, {
          projectId: 'proj-1',
          selfHosted: false,
          logger,
        })
      ).toBe(true);
      expect(getOrganizationByProjectIdCached).toHaveBeenCalledWith(
        deps,
        'proj-1'
      );
    });
  }

  for (const windDownStep of ['expired_notice', 'stopping_soon']) {
    it(`still accepts ingestion at step ${windDownStep}`, async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        id: 'org-1',
        windDownStep,
      });
      const { logger } = makeLogger();

      expect(
        await isIngestionWoundDown(deps, {
          projectId: 'proj-1',
          selfHosted: false,
          logger,
        })
      ).toBe(false);
      expect(getOrganizationByProjectIdCached).toHaveBeenCalled();
    });
  }

  it('accepts ingestion from an expired trial, now on the Free plan', async () => {
    // The reason the gate reads windDownStep and not subscriptionState: an
    // ended trial is on the Free plan, which keeps collecting.
    getOrganizationByProjectIdCached.mockResolvedValue({
      id: 'org-1',
      subscriptionState: 'free',
      windDownStep: null,
    });
    const { logger } = makeLogger();

    expect(
      await isIngestionWoundDown(deps, {
        projectId: 'proj-1',
        selfHosted: false,
        logger,
      })
    ).toBe(false);
  });

  it('fails open when the organization lookup throws', async () => {
    getOrganizationByProjectIdCached.mockRejectedValue(new Error('redis down'));
    const { logger, calls } = makeLogger();

    expect(
      await isIngestionWoundDown(deps, {
        projectId: 'proj-1',
        selfHosted: false,
        logger,
      })
    ).toBe(false);
    expect(calls.error).toBe(1);
  });

  it('does nothing when self hosted', async () => {
    const { logger } = makeLogger();

    expect(
      await isIngestionWoundDown(deps, {
        projectId: 'proj-1',
        selfHosted: true,
        logger,
      })
    ).toBe(false);
    expect(getOrganizationByProjectIdCached).not.toHaveBeenCalled();
  });

  it('does nothing without a resolved client project', async () => {
    const { logger } = makeLogger();

    expect(
      await isIngestionWoundDown(deps, {
        projectId: null,
        selfHosted: false,
        logger,
      })
    ).toBe(false);
    expect(getOrganizationByProjectIdCached).not.toHaveBeenCalled();
  });

  describe('free trial over its allowance', () => {
    const trial = {
      id: 'org-1',
      windDownStep: null,
      subscriptionStatus: 'trialing',
      subscriptionProductId: null,
      subscriptionPeriodEventsLimit: 1_000_000,
      subscriptionPeriodEventsCount: 1_000_001,
      subscriptionPeriodEventsCountExceededAt: new Date('2026-11-27'),
    };
    const check = async () =>
      isIngestionWoundDown(deps, {
        projectId: 'proj-1',
        selfHosted: false,
        logger: makeLogger().logger,
      });

    it('stops collecting for a trial over its limit', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue(trial);
      expect(await check()).toBe(true);
    });

    it('stops a trial at exactly its limit', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...trial,
        subscriptionPeriodEventsCount: 1_000_000,
      });
      expect(await check()).toBe(true);
    });

    it('stops a workspace that started without a trial (limit 0)', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...trial,
        subscriptionPeriodEventsLimit: 0,
        subscriptionPeriodEventsCount: 3,
      });
      expect(await check()).toBe(true);
    });

    it('keeps collecting for a trial under its limit', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...trial,
        subscriptionPeriodEventsCount: 999_999,
        subscriptionPeriodEventsCountExceededAt: null,
      });
      expect(await check()).toBe(false);
    });

    it('keeps collecting for a paid plan over its limit (only charts pause)', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...trial,
        subscriptionStatus: 'active',
        subscriptionProductId: 'prod_1',
      });
      expect(await check()).toBe(false);
    });

    it('never blocks when self-hosted', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue(trial);
      expect(
        await isIngestionWoundDown(deps, {
          projectId: 'proj-1',
          selfHosted: true,
          logger: makeLogger().logger,
        })
      ).toBe(false);
    });
  });

  describe('Free plan over its monthly allowance', () => {
    const now = new Date();
    const thisMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 30)
    );
    const lastMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 20)
    );
    const free = {
      id: 'org-1',
      windDownStep: null,
      subscriptionStatus: 'trialing',
      subscriptionProductId: null,
      // The trial ended long ago: the workspace is on the Free plan.
      subscriptionEndsAt: new Date(Date.UTC(2025, 0, 1)),
      // A stale trial limit must not matter: Free uses its own allowance.
      subscriptionPeriodEventsLimit: 100_000,
      subscriptionPeriodEventsCount: FREE_PLAN_EVENTS_PER_MONTH,
      subscriptionPeriodEventsCountExceededAt: thisMonth,
    };
    const check = async () =>
      isIngestionWoundDown(deps, {
        projectId: 'proj-1',
        selfHosted: false,
        logger: makeLogger().logger,
      });

    it('stops collecting once this month has used the allowance', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue(free);
      expect(await check()).toBe(true);
    });

    it('keeps collecting under the allowance', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...free,
        subscriptionPeriodEventsCount: FREE_PLAN_EVENTS_PER_MONTH - 1,
      });
      expect(await check()).toBe(false);
    });

    it('resumes on the 1st: a flag from last month no longer blocks', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...free,
        subscriptionPeriodEventsCount: 9000,
        subscriptionPeriodEventsCountExceededAt: lastMonth,
      });
      expect(await check()).toBe(false);
    });

    it('applies to a workspace with a null status too (legacy rows)', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...free,
        subscriptionStatus: null,
      });
      expect(await check()).toBe(true);
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...free,
        subscriptionStatus: null,
        subscriptionPeriodEventsCount: FREE_PLAN_EVENTS_PER_MONTH - 1,
      });
      expect(await check()).toBe(false);
    });

    it('keeps collecting without a flag', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue({
        ...free,
        subscriptionPeriodEventsCountExceededAt: null,
      });
      expect(await check()).toBe(false);
    });
  });

  describe('paid plan that ended: on the Free plan', () => {
    const DAY = 24 * 60 * 60 * 1000;
    const now = new Date();
    const thisMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 30)
    );
    const lastMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 20)
    );
    const org = (over: Record<string, unknown>) => ({
      id: 'org-1',
      windDownStep: null,
      subscriptionProductId: 'prod_1',
      // The ended plan's stored limit is kept as Polar set it.
      subscriptionPeriodEventsLimit: 5000,
      subscriptionPeriodEventsCount: 10,
      subscriptionPeriodEventsCountExceededAt: null,
      subscriptionCanceledAt: null,
      subscriptionPauseAtPeriodEnd: false,
      ...over,
    });
    const check = async () =>
      isIngestionWoundDown(deps, {
        projectId: 'proj-1',
        selfHosted: false,
        logger: makeLogger().logger,
      });
    const ended = [
      {
        subscriptionStatus: 'canceled',
        subscriptionEndsAt: new Date(Date.now() - 60 * DAY),
      },
      // Ended early (revoked or refunded): the period end is still ahead.
      {
        subscriptionStatus: 'canceled',
        subscriptionEndsAt: new Date(Date.now() + 20 * DAY),
        subscriptionCanceledAt: new Date(Date.now() - 8 * DAY),
      },
      {
        subscriptionStatus: 'unpaid',
        subscriptionEndsAt: new Date(Date.now() - 60 * DAY),
      },
      {
        subscriptionStatus: 'incomplete_expired',
        subscriptionEndsAt: new Date(Date.now() - 60 * DAY),
      },
      // A missed webhook: the paid period is long over.
      {
        subscriptionStatus: 'active',
        subscriptionEndsAt: new Date(Date.now() - 60 * DAY),
      },
    ];

    it('keeps collecting under the monthly allowance, however long ago it ended', async () => {
      for (const over of ended) {
        getOrganizationByProjectIdCached.mockResolvedValue(org(over));
        expect(await check()).toBe(false);
      }
    });

    it('stops at the monthly allowance, not at the old plan limit', async () => {
      for (const over of ended) {
        getOrganizationByProjectIdCached.mockResolvedValue(
          org({
            ...over,
            subscriptionPeriodEventsCount: FREE_PLAN_EVENTS_PER_MONTH,
            subscriptionPeriodEventsCountExceededAt: thisMonth,
          })
        );
        expect(await check()).toBe(true);
      }
    });

    it('resumes on the 1st', async () => {
      getOrganizationByProjectIdCached.mockResolvedValue(
        org({
          ...ended[0],
          subscriptionPeriodEventsCount: 9000,
          subscriptionPeriodEventsCountExceededAt: lastMonth,
        })
      );
      expect(await check()).toBe(false);
    });

    it('keeps collecting while canceling, active, past due or paused', async () => {
      for (const over of [
        {
          subscriptionStatus: 'active',
          subscriptionCanceledAt: new Date(),
          subscriptionEndsAt: new Date(Date.now() + 20 * DAY),
        },
        {
          subscriptionStatus: 'active',
          subscriptionEndsAt: new Date(Date.now() + 20 * DAY),
        },
        {
          subscriptionStatus: 'past_due',
          subscriptionEndsAt: new Date(Date.now() - 3 * DAY),
        },
        {
          subscriptionStatus: 'paused',
          subscriptionEndsAt: new Date(Date.now() - 30 * DAY),
        },
      ]) {
        // Over the Free allowance, but a plan keeps collecting past it.
        getOrganizationByProjectIdCached.mockResolvedValue(
          org({
            ...over,
            subscriptionPeriodEventsCount: 6000,
            subscriptionPeriodEventsCountExceededAt: thisMonth,
          })
        );
        expect(await check()).toBe(false);
      }
    });
  });
});
