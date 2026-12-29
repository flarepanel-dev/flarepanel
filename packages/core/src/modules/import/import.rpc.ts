// `enforceAccess` only sees a top-level `projectId` / `organizationId`, so
// anything resolved from another id needs its own explicit check in the handler.

import type { Organization } from '@flarepanel/db/src/prisma-client';
import {
  canImportHistory,
  hasPaidAccess,
  subscriptionStateAt,
} from '@flarepanel/payments/subscription-state';
import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../../rpc/base';
import { TRPCBadRequestError, TRPCNotFoundError } from '../../rpc/errors';
import type { ServiceDeps } from '../../services';
import { type IImportConfig, zCreateImport } from './import.constants';
import {
  requireMappedProjectsWriteAccess,
  toPublicImport,
} from './import.service';
import { sealImportConfig } from './src/credentials';
import { importPrefix } from './src/workers-import';

/** Throws a readable error instead of storing a credential as plain text. */
function sealForStorage(
  encryptionKey: string | undefined,
  config: IImportConfig
): IImportConfig {
  try {
    return sealImportConfig(encryptionKey, config);
  } catch {
    throw new TRPCBadRequestError(
      'This server cannot store credentials: ENCRYPTION_KEY must be 64 hexadecimal characters. Create one with "openssl rand -hex 32".'
    );
  }
}

/**
 * Imports need the trial or a paid plan. On the trial one runs at a time: the
 * size limit counts what is stored, which a second running import would not
 * see.
 */
async function requireImportAllowed(
  db: ServiceDeps['db'],
  organization: Organization,
  selfHosted: boolean
) {
  if (selfHosted) {
    return;
  }
  const state = subscriptionStateAt(organization, new Date());
  if (!canImportHistory(state)) {
    throw new TRPCBadRequestError(
      'Importing your history needs a paid plan. The 30-day trial includes it too. Choose a plan to start this import.'
    );
  }
  if (hasPaidAccess(state)) {
    return;
  }
  const running = await db.import.findFirst({
    where: {
      project: { organizationId: organization.id },
      status: { in: ['pending', 'processing'] },
    },
    select: { id: true },
  });
  if (running) {
    throw new TRPCBadRequestError(
      'Another import is still running. Start this one when it is done.'
    );
  }
}

export const importRouter = createTRPCRouter({
  list: protectedProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ input, ctx }) => {
      const userId = ctx.session.userId;
      await ctx.services.auth.requireProjectAccess({
        userId,
        projectId: input.projectId,
        level: 'read',
      });

      const imports = await ctx.db.import.findMany({
        where: { projectId: input.projectId },
        orderBy: { createdAt: 'desc' },
      });
      return imports.map(toPublicImport);
    }),

  create: protectedProcedure
    .input(zCreateImport)
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.session.userId;
      await ctx.services.auth.requireProjectAccess({
        userId,
        projectId: input.projectId,
        level: 'write',
      });
      await requireMappedProjectsWriteAccess(
        ctx.services.auth,
        userId,
        input.config
      );

      const db = ctx.db;
      const organization = await db.organization.findFirst({
        where: { projects: { some: { id: input.projectId } } },
      });

      if (!organization) {
        throw new TRPCNotFoundError(
          'Could not start import, organization not found'
        );
      }

      await requireImportAllowed(db, organization, ctx.config.selfHosted);

      const importRecord = await db.import.create({
        data: {
          projectId: input.projectId,
          config: sealForStorage(ctx.config.encryptionKey, input.config),
          status: 'pending',
        },
      });

      const jobId = await ctx.services.import.enqueue(importRecord.id);

      await db.import.update({
        where: { id: importRecord.id },
        data: { jobId },
      });

      return toPublicImport({ ...importRecord, jobId });
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.session.userId;
      const db = ctx.db;
      const importRecord = await db.import.findUniqueOrThrow({
        where: { id: input.id },
      });

      await ctx.services.auth.requireProjectAccess({
        userId,
        projectId: importRecord.projectId,
        level: 'write',
      });

      if (importRecord.jobId) {
        await ctx.queues.import.import.remove(importRecord.jobId);
      }
      // Workers: drop the import's staging rows and R2 copies too.
      if (ctx.eventStore) {
        await ctx.eventStore
          .importOp(importRecord.projectId, {
            kind: 'cleanup',
            importId: importRecord.id,
          })
          .catch(() => undefined);
        await ctx.eventStore.importFiles
          ?.removePrefix(importPrefix(importRecord.projectId, importRecord.id))
          .catch(() => undefined);
      }

      return toPublicImport(
        await db.import.delete({ where: { id: input.id } })
      );
    }),

  retry: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.session.userId;
      const db = ctx.db;
      const importRecord = await db.import.findUniqueOrThrow({
        where: { id: input.id },
      });

      await ctx.services.auth.requireProjectAccess({
        userId,
        projectId: importRecord.projectId,
        level: 'write',
      });

      await requireMappedProjectsWriteAccess(
        ctx.services.auth,
        userId,
        importRecord.config
      );

      if (importRecord.status !== 'failed') {
        throw new Error('Only failed imports can be retried');
      }

      const organization = await db.organization.findFirst({
        where: { projects: { some: { id: importRecord.projectId } } },
      });
      if (organization) {
        await requireImportAllowed(db, organization, ctx.config.selfHosted);
      }

      // Imports stored before 1.1.0 are encrypted from here on.
      const config = sealForStorage(
        ctx.config.encryptionKey,
        importRecord.config
      );
      const jobId = await ctx.services.import.enqueue(importRecord.id);

      return toPublicImport(
        await db.import.update({
          where: { id: importRecord.id },
          data: { jobId, status: 'pending', errorMessage: null, config },
        })
      );
    }),
});
