const TRAILING_SLASHES = /\/+$/;

/**
 * The router also answers `/misc/stats/` for `/misc/stats`, while the edge
 * checks (operator token, per-IP limits) compare exact paths. Every request
 * loses its trailing slash before the first check, so both see one path.
 */
export function withoutTrailingSlash(request: Request): Request {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(TRAILING_SLASHES, '') || '/';
  if (pathname === url.pathname) {
    return request;
  }
  url.pathname = pathname;
  return new Request(url, request);
}
