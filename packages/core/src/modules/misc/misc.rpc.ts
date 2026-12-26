import { createTRPCRouter, protectedProcedure } from '../../rpc/base';
import { STORED_ADMIN_ROLES } from '../organization/organization.constants';
import { getUpdateNotice } from './src/update-check';

export const miscRouter = createTRPCRouter({
  /**
   * The release this server can be upgraded to. Only for people who run an
   * organization: which version a server is behind on is not for every member.
   */
  update: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.config.selfHosted) {
      return null;
    }
    const admin = await ctx.db.member.findFirst({
      where: {
        userId: ctx.session.userId,
        role: { in: STORED_ADMIN_ROLES },
      },
      select: { id: true },
    });
    return admin ? getUpdateNotice(ctx) : null;
  }),
});
