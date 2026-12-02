// Serves the static site and reports AI crawler visits to FlarePanel.
// Typed without @cloudflare/workers-types so the site's own build can check it.
import {
  type CrawlCaptureEnv,
  reportCrawl,
} from '../../../tooling/workers/crawl-capture';

// Section folders have no page of their own; send them to the section's
// first page instead of a 404 (search engines try these from breadcrumbs).
const REDIRECTS: Record<string, string> = {
  '/getting-started': '/getting-started/quickstart',
  '/sdks': '/sdks/script-tag',
  '/integrations': '/integrations/wordpress',
  '/tracking': '/tracking/events',
  '/features': '/features/ai-keys',
};

interface Env extends CrawlCaptureEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void }
  ): Promise<Response> {
    const url = new URL(request.url);
    const target = REDIRECTS[url.pathname.replace(/\/+$/, '')];
    if (target) {
      return Response.redirect(new URL(target, url.origin).toString(), 301);
    }
    const response = await env.ASSETS.fetch(request);
    reportCrawl(request, response, env, ctx);
    return response;
  },
};
