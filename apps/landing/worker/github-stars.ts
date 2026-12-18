// The GitHub star count for the nav's Star button. Visitors' browsers never
// call GitHub: this Worker asks at most once an hour per Cloudflare location
// and keeps the last good count when GitHub cannot be reached.

export const STARS_PATH = '/github-stars.json';

interface Source {
  url: string;
  pick(data: unknown): unknown;
}

/**
 * GitHub limits anonymous requests per address, and Workers share addresses,
 * so a public mirror of the same number is the second choice.
 */
const SOURCES: Source[] = [
  {
    url: 'https://api.github.com/repos/flarepanel-dev/flarepanel',
    pick: (data) => (data as { stargazers_count?: unknown }).stargazers_count,
  },
  {
    url: 'https://ungh.cc/repos/flarepanel-dev/flarepanel',
    pick: (data) => (data as { repo?: { stars?: unknown } }).repo?.stars,
  },
];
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

async function readSource(
  { url, pick }: Source,
  fetcher: typeof fetch
): Promise<number | null> {
  const { host } = new URL(url);
  try {
    const res = await fetcher(url, {
      headers: {
        accept: 'application/json',
        'user-agent': 'flarepanel-landing',
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      console.warn(`stars: ${host} answered ${res.status}`);
      return null;
    }
    const stars = pick(await res.json());
    return typeof stars === 'number' ? stars : null;
  } catch (error) {
    console.warn(`stars: ${host}: ${String(error)}`);
    return null;
  }
}

async function readStars(fetcher: typeof fetch): Promise<number | null> {
  for (const source of SOURCES) {
    const stars = await readSource(source, fetcher);
    if (stars !== null) {
      return stars;
    }
  }
  return null;
}

/** Answers `{ stars }`, or 503 when no count is known yet. */
export async function githubStars(
  origin: string,
  cache: StarsCache,
  fetcher: typeof fetch = fetch,
  now = Date.now()
): Promise<Response> {
  // Not the public address: this entry also holds the refresh time.
  const key = new Request(new URL(`${STARS_PATH}?stored`, origin));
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
