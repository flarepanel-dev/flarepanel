// The GitHub star count for the nav's Star button. Visitors' browsers never
// call GitHub: this Worker asks at most once an hour per Cloudflare location
// and keeps the last good count when GitHub cannot be reached.

export const STARS_PATH = '/github-stars.json';

const REPO_API = 'https://api.github.com/repos/flarepanel-dev/flarepanel';
const FRESH_MS = 60 * 60 * 1000;
const KEEP_SECONDS = 7 * 24 * 60 * 60;
/** After a failed refresh, wait this long before asking GitHub again. */
const RETRY_MS = 5 * 60 * 1000;

interface Stored {
  stars: number | null;
  /** When GitHub should be asked again (ms since 1970). */
  refreshAt: number;
}

export interface StarsCache {
  match(key: Request): Promise<Response | undefined>;
  put(key: Request, response: Response): Promise<void>;
}

async function readStars(fetcher: typeof fetch): Promise<number | null> {
  try {
    const res = await fetcher(REPO_API, {
      headers: {
        accept: 'application/vnd.github+json',
        'user-agent': 'flarepanel-landing',
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { stargazers_count?: unknown };
    return typeof data.stargazers_count === 'number'
      ? data.stargazers_count
      : null;
  } catch {
    return null;
  }
}

/** Answers `{ stars }`, or 503 when no count is known yet. */
export async function githubStars(
  origin: string,
  cache: StarsCache,
  fetcher: typeof fetch = fetch,
  now = Date.now()
): Promise<Response> {
  const key = new Request(new URL(STARS_PATH, origin));
  const hit = await cache.match(key);
  let stored = hit ? ((await hit.json()) as Stored) : null;

  if (!stored || now >= stored.refreshAt) {
    const fresh = await readStars(fetcher);
    stored = {
      stars: fresh ?? stored?.stars ?? null,
      refreshAt: now + (fresh === null ? RETRY_MS : FRESH_MS),
    };
    await cache.put(
      key,
      new Response(JSON.stringify(stored), {
        headers: { 'Cache-Control': `public, max-age=${KEEP_SECONDS}` },
      })
    );
  }

  if (stored.stars === null) {
    return new Response(null, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  return new Response(JSON.stringify({ stars: stored.stars }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
