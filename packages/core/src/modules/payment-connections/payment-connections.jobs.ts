import { z } from 'zod';
import { defineJob } from '../../jobs/define';
import { zPaymentConnectionInput } from './payment-connections.constants';

/** Away from the top of the hour and from the Cloudflare sync. */
export const PAYMENT_SYNC_CRON = '35 * * * *';
const RETRY_BACKOFF_MS = 5 * 60 * 1000;
const SYNC_ATTEMPTS = 3;
const HOUR_MS = 60 * 60 * 1000;

/** On the `gsc` queue, like the other per-project pulls from third parties. */
export const paymentConnectionsQueueJobs = {
  paymentProjectSync: defineJob({
    payload: zPaymentConnectionInput,
    options: {
      attempts: SYNC_ATTEMPTS,
      backoff: { type: 'exponential', delay: RETRY_BACKOFF_MS },
    },
    handler: async ({ payload, ctx }) => {
      await ctx.services.paymentConnections.runProjectSync(payload);
    },
  }),
};

/** This module's fragment of the `cron` queue's jobs. */
export const paymentConnectionsCronJobs = {
  // Fans out one `paymentProjectSync` per connection, once an hour.
  paymentSync: defineJob({
    payload: z.null(),
    cron: { pattern: PAYMENT_SYNC_CRON },
    handler: async ({ ctx }) => {
      const connections =
        await ctx.services.paymentConnections.listConnectionsForSync();
      const hour = Math.floor(Date.now() / HOUR_MS);
      for (const key of connections) {
        await ctx.queues.gsc.paymentProjectSync.add(key, {
          deduplicationId: `payment-sync:${key.projectId}:${key.provider}:${hour}`,
        });
      }
    },
  }),
};
