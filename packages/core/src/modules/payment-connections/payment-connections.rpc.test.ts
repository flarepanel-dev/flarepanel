// Only the "is anyone logged in" boundary is exercised here, with no database.

import { expect, test } from 'bun:test';
import { stubHttpCtx } from '../../../test/rpc-fixtures';
import { makeTrpcContext } from '../../rpc/base';
import { paymentConnectionsRouter } from './payment-connections.rpc';

const KEY = { projectId: 'p1', provider: 'polar' as const };

test('every procedure rejects an unauthenticated caller', async () => {
  const { ctx } = stubHttpCtx({}, { session: null, user: null, userId: null });
  const caller = paymentConnectionsRouter.createCaller(
    await makeTrpcContext(ctx, new Headers(), {
      cookieOptions: {
        domain: '.flarepanel.dev',
        secure: true,
        sameSite: 'lax',
        httpOnly: true,
        path: '/',
      },
    })
  );
  const calls = [
    () => caller.getSetup({ projectId: 'p1' }),
    () => caller.connect({ ...KEY, token: 'x'.repeat(24) }),
    () => caller.syncNow(KEY),
    () => caller.disconnect(KEY),
  ];
  for (const call of calls) {
    await expect(call()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  }
});
