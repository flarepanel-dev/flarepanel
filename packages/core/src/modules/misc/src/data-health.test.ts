// The tracking rescue email must not fire for a workspace that stopped
// collecting on purpose: a trial or Free plan that used its allowance.
import { describe, expect, it, mock } from 'bun:test';
import { testCoreConfig } from '../../../../test/config-fixture';
import type { Logger } from '../../../logger';
import {
  type DataHealthDeps,
  type DataHealthProject,
  runDataHealthCron,
} from './data-health';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date();
const thisMonth = new Date(
  Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 5)
);
const lastMonth = new Date(
  Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)
);

function project(
  organization: Partial<DataHealthProject['organization']>
): DataHealthProject {
  return {
    id: 'p1',
    name: 'acme-web',
    createdAt: new Date(Date.now() - 60 * DAY),
    organizationId: 'org-1',
    noDataNotifiedAt: null,
    dataStoppedNotifiedAt: null,
    organization: {
      id: 'org-1',
      subscriptionState: 'free',
      onboarding: 'completed',
      subscriptionPeriodEventsCountExceededAt: null,
      ...organization,
    },
  };
}

async function run(row: DataHealthProject) {
  const sendEmail = mock(async () => ({}));
  const logger = {
    info: () => undefined,
    error: () => undefined,
  } as unknown as Logger;
  const deps: DataHealthDeps = {
    db: {
      member: {
        findMany: async () => [
          {
            role: 'org:admin',
            projectScope: 'all',
            projects: [],
            user: { email: 'admin@example.com', firstName: null },
          },
        ],
      },
      project: { findMany: async () => [row], updateMany: async () => ({}) },
    } as unknown as DataHealthDeps['db'],
    logger,
    config: testCoreConfig({ selfHosted: false }),
    getLastEventPerProject: async () =>
      new Map([['p1', new Date(Date.now() - 10 * DAY)]]),
    sendEmail,
  };
  await runDataHealthCron(deps);
  return sendEmail.mock.calls.length;
}

describe('runDataHealthCron and the Free plan', () => {
  it('warns a Free workspace whose tracking stalled', async () => {
    expect(await run(project({}))).toBe(1);
  });

  it('stays quiet while the Free plan is paused at this month’s limit', async () => {
    expect(
      await run(project({ subscriptionPeriodEventsCountExceededAt: thisMonth }))
    ).toBe(0);
  });

  it('warns again when a flag from last month no longer pauses it', async () => {
    expect(
      await run(project({ subscriptionPeriodEventsCountExceededAt: lastMonth }))
    ).toBe(1);
  });
});
