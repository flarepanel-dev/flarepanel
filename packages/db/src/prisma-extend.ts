/**
 * FlarePanel's Prisma client setup, shared by the Bun client
 * (`prisma-client.ts`) and the Workers client (`prisma-client.workerd.ts`):
 * error/warn logging and the computed organization fields. It imports the
 * generated client as a TYPE only, so the Workers bundle never pulls in the
 * Bun query engine.
 */

import {
  getSubscriptionState,
  hasFreeAllowance,
} from '@flarepanel/payments/subscription-state';
import { yearlyPlanCycle } from './billing-cycle';
import type { PrismaClient } from './generated/prisma/client';
import { logger } from './logger';

const PRISMA_ERROR_CODE = /\bP\d{4}\b/;

function prismaErrorCode(message: string): string | undefined {
  return PRISMA_ERROR_CODE.exec(message)?.[0];
}

const subscriptionStateNeeds = {
  subscriptionStatus: true,
  subscriptionCanceledAt: true,
  subscriptionEndsAt: true,
  subscriptionPauseAtPeriodEnd: true,
} as const;

export function extendPrismaClient(client: PrismaClient<'error' | 'warn'>) {
  // $on only exists on the base client — keep it before $extends.
  // Prisma's message can quote the rejected values, so only its target and
  // error code are logged. The query's caller still gets the full error.
  client.$on('error', (event) => {
    logger.error(
      { target: event.target, code: prismaErrorCode(event.message) },
      'prisma error'
    );
  });
  client.$on('warn', (event) => {
    logger.warn(
      { target: event.target, code: prismaErrorCode(event.message) },
      'prisma warning'
    );
  });

  const prisma = client.$extends({
    result: {
      organization: {
        subscriptionState: {
          needs: subscriptionStateNeeds,
          compute(org) {
            return getSubscriptionState(org);
          },
        },
        subscriptionStatus: {
          needs: { subscriptionStatus: true, subscriptionCanceledAt: true },
          compute(org) {
            if (process.env.SELF_HOSTED === 'true') {
              return 'active';
            }

            return org.subscriptionStatus || 'trialing';
          },
        },
        hasSubscription: {
          needs: subscriptionStateNeeds,
          compute(org) {
            const state = getSubscriptionState(org);
            return (
              state === 'active' ||
              state === 'canceling' ||
              state === 'pausing' ||
              state === 'paused' ||
              state === 'past_due' ||
              state === 'unpaid' ||
              state === 'incomplete'
            );
          },
        },
        slug: {
          needs: { id: true },
          compute(org) {
            return org.id;
          },
        },
        subscriptionChartEndDate: {
          needs: {
            ...subscriptionStateNeeds,
            subscriptionPeriodEventsCountExceededAt: true,
          },
          compute(org) {
            if (process.env.SELF_HOSTED === 'true') {
              return null;
            }
            // The Free plan (after a trial or a paid plan) shows everything it
            // collected: the old period end is not where its charts stop.
            if (hasFreeAllowance(getSubscriptionState(org))) {
              return null;
            }

            if (
              org.subscriptionEndsAt &&
              org.subscriptionPeriodEventsCountExceededAt
            ) {
              return org.subscriptionEndsAt >
                org.subscriptionPeriodEventsCountExceededAt
                ? org.subscriptionPeriodEventsCountExceededAt
                : org.subscriptionEndsAt;
            }

            if (org.subscriptionEndsAt) {
              return org.subscriptionEndsAt;
            }

            return new Date(Date.now() + 1000 * 60 * 60 * 24);
          },
        },
        isActive: {
          needs: subscriptionStateNeeds,
          compute(org) {
            const state = getSubscriptionState(org);
            return state === 'active' || state === 'self_hosted';
          },
        },
        isTrial: {
          needs: subscriptionStateNeeds,
          compute(org) {
            return getSubscriptionState(org) === 'trialing';
          },
        },
        isFree: {
          needs: subscriptionStateNeeds,
          compute(org) {
            return hasFreeAllowance(getSubscriptionState(org));
          },
        },
        isCanceled: {
          needs: subscriptionStateNeeds,
          compute(org) {
            return getSubscriptionState(org) === 'canceled';
          },
        },
        isWillBeCanceled: {
          needs: subscriptionStateNeeds,
          compute(org) {
            return getSubscriptionState(org) === 'canceling';
          },
        },
        isExpired: {
          needs: subscriptionStateNeeds,
          compute(org) {
            const state = getSubscriptionState(org);
            return state === 'expired';
          },
        },
        isExceeded: {
          needs: {
            subscriptionPeriodEventsCount: true,
            subscriptionPeriodEventsLimit: true,
          },
          compute(org) {
            if (process.env.SELF_HOSTED === 'true') {
              return false;
            }

            return (
              org.subscriptionPeriodEventsCount >
              org.subscriptionPeriodEventsLimit
            );
          },
        },
        subscriptionCurrentPeriodStart: {
          needs: { subscriptionStartsAt: true, subscriptionInterval: true },
          compute(org) {
            if (process.env.SELF_HOSTED === 'true') {
              return null;
            }

            if (!org.subscriptionStartsAt) {
              return null;
            }

            if (org.subscriptionInterval === 'year') {
              return yearlyPlanCycle(org.subscriptionStartsAt).start;
            }

            return org.subscriptionStartsAt;
          },
        },
        subscriptionCurrentPeriodEnd: {
          needs: {
            subscriptionStartsAt: true,
            subscriptionEndsAt: true,
            subscriptionInterval: true,
          },
          compute(org) {
            if (process.env.SELF_HOSTED === 'true') {
              return null;
            }

            if (!org.subscriptionStartsAt) {
              return null;
            }

            if (org.subscriptionInterval === 'year') {
              return yearlyPlanCycle(org.subscriptionStartsAt).end;
            }

            return org.subscriptionEndsAt;
          },
        },
      },
    },
  });

  return prisma;
}

export type FlarepanelPrismaClient = ReturnType<typeof extendPrismaClient>;
