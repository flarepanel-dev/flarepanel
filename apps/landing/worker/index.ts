// Serves the static site and reports AI crawler visits to FlarePanel.
// Typed without @cloudflare/workers-types so the site's own build can check it.
import {
  type CrawlCaptureEnv,
  reportCrawl,
} from '../../../tooling/workers/crawl-capture';

interface Env extends CrawlCaptureEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const CANONICAL_HOST = 'flarepanel.dev';

/**
 * One address per page: plain HTTP and www answer with a permanent
 * redirect to https://flarepanel.dev, so search engines index one URL.
 */
export function canonicalRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const isLocal =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');
  if (isLocal) {
    return null;
  }
  if (url.protocol === 'https:' && host === CANONICAL_HOST) {
    return null;
  }
  url.protocol = 'https:';
  url.hostname = CANONICAL_HOST;
  url.port = '';
  return new Response(null, {
    status: 301,
    headers: {
      Location: url.toString(),
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void }
  ): Promise<Response> {
    const redirect = canonicalRedirect(request);
    if (redirect) {
      return redirect;
    }
    const response = await env.ASSETS.fetch(request);
    reportCrawl(request, response, env, ctx);
    return response;
  },
};
