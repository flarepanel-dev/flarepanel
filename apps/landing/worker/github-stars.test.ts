import { describe, expect, test } from 'bun:test';
import { githubStars, type StarsCache } from './github-stars';

const ORIGIN = 'https://flarepanel.dev';
const HOUR = 60 * 60 * 1000;

function memoryCache(): StarsCache {
  const items = new Map<string, string>();
  return {
    match: async (key) => {
      const body = items.get(key.url);
      return body === undefined ? undefined : new Response(body);
    },
    put: async (key, response) => {
      items.set(key.url, await response.text());
    },
  };
}

function github(answer: () => Response) {
  const state = { calls: 0 };
  const fetcher = (async () => {
    state.calls++;
    return answer();
  }) as unknown as typeof fetch;
  return { state, fetcher };
}

describe('githubStars', () => {
  test('asks GitHub once an hour and serves the new count after that', async () => {
    const cache = memoryCache();
    let stars = 8;
    const { state, fetcher } = github(() =>
      Response.json({ stargazers_count: stars })
    );
    const read = async (now: number) =>
      (await githubStars(ORIGIN, cache, fetcher, now)).json();

    expect(await read(0)).toEqual({ stars: 8 });
    stars = 9;
    expect(await read(HOUR - 1)).toEqual({ stars: 8 });
    expect(state.calls).toBe(1);
    expect(await read(HOUR)).toEqual({ stars: 9 });
    expect(state.calls).toBe(2);
  });

  test('keeps the last count when GitHub refuses, and does not retry at once', async () => {
    const cache = memoryCache();
    await githubStars(
      ORIGIN,
      cache,
      github(() => Response.json({ stargazers_count: 8 })).fetcher,
      0
    );
    const { state, fetcher } = github(() => new Response('', { status: 403 }));
    for (const now of [HOUR, HOUR + 1000]) {
      const res = await githubStars(ORIGIN, cache, fetcher, now);
      expect(await res.json()).toEqual({ stars: 8 });
    }
    // One refresh tried both sources; the second request used the cache.
    expect(state.calls).toBe(2);
  });

  test('uses the mirror when GitHub limits the Worker', async () => {
    const fetcher = (async (url: string) =>
      url.includes('api.github.com')
        ? new Response('', { status: 403 })
        : Response.json({ repo: { stars: 12 } })) as unknown as typeof fetch;
    const res = await githubStars(ORIGIN, memoryCache(), fetcher, 0);
    expect(await res.json()).toEqual({ stars: 12 });
  });

  test('answers 503 when no count is known, so the page keeps its own', async () => {
    const { fetcher } = github(() => new Response('', { status: 403 }));
    const res = await githubStars(ORIGIN, memoryCache(), fetcher, 0);
    expect(res.status).toBe(503);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });
});
