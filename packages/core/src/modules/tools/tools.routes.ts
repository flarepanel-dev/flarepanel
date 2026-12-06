// The routes stay unauthenticated and hidden from the OpenAPI document,
// deliberately.

import { z } from 'zod';
import { defineRoutes } from '../../http/define';
import { runAiCrawlerCheck } from './src/ai-crawler-access';
import { runIpLookup } from './src/ip-lookup';
import { runPageSpeed } from './src/pagespeed';
import { runSeoAudit } from './src/seo-audit';
import { runSiteCheck } from './src/site-checker';

const TAGS = ['Tools'];

export const toolsRoutes = defineRoutes((app) =>
  app
    .get(
      '/tools/site-checker',
      async ({ query, ctx, status }) => {
        const outcome = await runSiteCheck(
          ctx.config,
          query.url,
          ctx.headers,
          ctx.logger
        );
        if (outcome.status !== 200) {
          return status(outcome.status, { error: outcome.error });
        }
        return outcome.result;
      },
      {
        query: z.object({ url: z.string().optional() }),
        detail: { tags: TAGS, hide: true },
      }
    )
    .get(
      '/tools/ai-crawler-check',
      async ({ query, ctx, status }) => {
        const outcome = await runAiCrawlerCheck(
          ctx.config,
          query.domain,
          ctx.headers,
          ctx.logger
        );
        if (outcome.status !== 200) {
          return status(outcome.status, { error: outcome.error });
        }
        return outcome.result;
      },
      {
        query: z.object({ domain: z.string().optional() }),
        detail: { tags: TAGS, hide: true },
      }
    )
    .get(
      '/tools/seo-audit',
      async ({ query, ctx, status }) => {
        const outcome = await runSeoAudit(
          ctx.config,
          query.url,
          ctx.headers,
          ctx.logger
        );
        if (outcome.status !== 200) {
          return status(outcome.status, { error: outcome.error });
        }
        return outcome.result;
      },
      {
        query: z.object({ url: z.string().optional() }),
        detail: { tags: TAGS, hide: true },
      }
    )
    .get(
      '/tools/pagespeed',
      async ({ query, ctx, status }) => {
        const outcome = await runPageSpeed(
          ctx.config,
          query.url,
          ctx.headers,
          ctx.logger
        );
        if (outcome.status !== 200) {
          return status(outcome.status, { error: outcome.error });
        }
        return outcome.result;
      },
      {
        query: z.object({ url: z.string().optional() }),
        detail: { tags: TAGS, hide: true },
      }
    )
    .get(
      '/tools/ip-lookup',
      async ({ query, ctx, status, request }) => {
        const outcome = await runIpLookup(
          ctx.config,
          query.ip,
          ctx.headers,
          ctx.logger,
          (request as Request & { cf?: unknown }).cf
        );
        if (outcome.status !== 200) {
          return status(outcome.status, { error: outcome.error });
        }
        return outcome.result;
      },
      {
        query: z.object({ ip: z.string().optional() }),
        detail: { tags: TAGS, hide: true },
      }
    )
);
