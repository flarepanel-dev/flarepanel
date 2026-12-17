// The token travels from the dashboard to the API once, on connect; reads
// return its last 4 characters only.

import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../../rpc/base';
import {
  zPaymentConnectInput,
  zPaymentConnectionInput,
} from './payment-connections.constants';
import { PaymentConnectError } from './payment-connections.service';

function userFacing<T>(run: () => Promise<T>): Promise<T> {
  return run().catch((error: unknown) => {
    if (error instanceof PaymentConnectError) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: error.message });
    }
    throw error;
  });
}

export const paymentConnectionsRouter = createTRPCRouter({
  getSetup: protectedProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ input: { projectId }, ctx }) => {
      await ctx.services.auth.requireProjectAccess({
        userId: ctx.session.userId,
        projectId,
        level: 'read',
      });
      return ctx.services.paymentConnections.getSetup(projectId);
    }),

  connect: protectedProcedure
    .input(zPaymentConnectInput)
    .mutation(async ({ input, ctx }) => {
      await ctx.services.auth.requireProjectAccess({
        userId: ctx.session.userId,
        projectId: input.projectId,
        level: 'write',
      });
      return userFacing(() =>
        ctx.services.paymentConnections.connect({
          ...input,
          userId: ctx.session.userId,
        })
      );
    }),

  syncNow: protectedProcedure
    .input(zPaymentConnectionInput)
    .mutation(async ({ input, ctx }) => {
      await ctx.services.auth.requireProjectAccess({
        userId: ctx.session.userId,
        projectId: input.projectId,
        level: 'write',
      });
      await userFacing(() => ctx.services.paymentConnections.syncNow(input));
      return { ok: true };
    }),

  disconnect: protectedProcedure
    .input(zPaymentConnectionInput)
    .mutation(async ({ input, ctx }) => {
      await ctx.services.auth.requireProjectAccess({
        userId: ctx.session.userId,
        projectId: input.projectId,
        level: 'write',
      });
      await ctx.services.paymentConnections.disconnect(input);
      return { ok: true };
    }),
});
