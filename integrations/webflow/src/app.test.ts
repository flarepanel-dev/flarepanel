import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import worker, { type Env } from './index.ts';
import { buildSource } from './snippet.ts';

const SITE = '0123456789abcdef01234567';
const KEY = Buffer.from(new Uint8Array(32).fill(7)).toString('base64');
// In-memory KV with the calls the app uses.
const kv = new Map<string, string>();
const SESSIONS = {
  get: async (key: string) => kv.get(key) ?? null,
  put: async (key: string, value: string) => {
    kv.set(key, value);
  },
  delete: async (key: string) => {
    kv.delete(key);
  },
} as unknown as KVNamespace;

const env: Env = {
  APP_URL: 'https://webflow.test',
  COOKIE_KEY: KEY,
  SESSIONS,
  WEBFLOW_API_URL: 'https://wf.mock',
  WEBFLOW_CLIENT_ID: 'wf-client',
  WEBFLOW_CLIENT_SECRET: 'wf-secret',
};

// A tiny in-memory Webflow.
let applied: { id: string; version: string; location: string }[] | null;
let registered: { sourceCode: string; version: string; displayName: string }[];
let calls: string[];
const realFetch = globalThis.fetch;

beforeEach(() => {
  applied = [{ id: 'cms_slider', version: '1.0.0', location: 'header' }];
  registered = [];
  calls = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    calls.push(`${method} ${url.pathname}`);
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      });
    if (url.pathname === '/oauth/access_token') {
      const form = new URLSearchParams(String(init?.body));
      return form.get('code') === 'good' &&
        form.get('client_secret') === 'wf-secret'
        ? json({ access_token: 'tok_123' })
        : json({ error: 'invalid_grant' }, 400);
    }
    const auth = new Headers(init?.headers).get('authorization');
    if (auth !== 'Bearer tok_123') {
      return json({ message: 'Unauthorized' }, 401);
    }
    if (url.pathname === '/v2/sites') {
      return json({
        sites: [
          { id: SITE, displayName: 'My <b>Site</b>', shortName: 'my-site' },
        ],
      });
    }
    if (url.pathname === `/v2/sites/${SITE}`) {
      return json({ id: SITE, displayName: 'My <b>Site</b>' });
    }
    if (url.pathname === `/v2/sites/${SITE}/custom_code`) {
      if (method === 'GET') {
        return applied === null
          ? json({ message: 'Custom code block not found' }, 404)
          : json({ scripts: applied });
      }
      if (method === 'PUT') {
        applied = (
          JSON.parse(String(init?.body)) as { scripts: typeof applied }
        ).scripts;
        return json({ scripts: applied });
      }
      if (method === 'DELETE') {
        applied = [];
        return new Response(null, { status: 204 });
      }
    }
    if (
      url.pathname === `/v2/sites/${SITE}/registered_scripts/inline` &&
      method === 'POST'
    ) {
      const body = JSON.parse(String(init?.body));
      registered.push(body);
      return json({
        id: 'flarepanel',
        version: body.version,
        displayName: body.displayName,
      });
    }
    return json({ message: 'not found' }, 404);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

function call(path: string, init: RequestInit & { cookies?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.cookies) {
    headers.set('cookie', init.cookies);
  }
  return worker.fetch(
    new Request(`https://webflow.test${path}`, { ...init, headers }),
    env
  );
}

function cookieFrom(response: Response, name: string): string {
  for (const value of response.headers.getSetCookie()) {
    if (value.startsWith(`${name}=`) && !value.startsWith(`${name}=;`)) {
      return value.split(';')[0] as string;
    }
  }
  throw new Error(`no ${name} cookie`);
}

async function signIn(): Promise<string> {
  const auth = await call('/auth');
  const location = new URL(auth.headers.get('location') as string);
  if (
    location.searchParams.get('scope') !==
      'sites:read custom_code:read custom_code:write' ||
    location.searchParams.get('redirect_uri') !==
      'https://webflow.test/callback'
  ) {
    throw new Error(`unexpected authorize URL: ${location}`);
  }
  const state = location.searchParams.get('state');
  const callback = await call(`/callback?code=good&state=${state}`, {
    cookies: cookieFrom(auth, 'fp_wf_state'),
  });
  if (
    callback.status !== 302 ||
    callback.headers.get('location') !== '/sites'
  ) {
    throw new Error(`sign-in failed: ${callback.status}`);
  }
  return cookieFrom(callback, 'fp_wf');
}

async function csrfFor(session: string): Promise<string> {
  const page = await (
    await call(`/site?site=${SITE}`, { cookies: session })
  ).text();
  return /name="csrf" value="([^"]+)"/.exec(page)?.[1] as string;
}

describe('Webflow app', () => {
  test('start page, then redirect to sign-in for protected pages', async () => {
    expect((await call('/')).status).toBe(200);
    const sites = await call('/sites');
    expect(sites.headers.get('location')).toBe('/');
  });

  test('callback rejects a wrong state', async () => {
    const auth = await call('/auth');
    const response = await call('/callback?code=good&state=wrong', {
      cookies: cookieFrom(auth, 'fp_wf_state'),
    });
    expect(response.status).toBe(400);
  });

  test('the token never appears in pages or cookies in plain text', async () => {
    const session = await signIn();
    expect(session).not.toContain('tok_123');
    const page = await (await call('/sites', { cookies: session })).text();
    expect(page).not.toContain('tok_123');
    expect(page).toContain('My &#60;b&#62;Site&#60;/b&#62;');
  });

  test('install registers the script and keeps other scripts', async () => {
    const session = await signIn();
    const csrf = await csrfFor(session);
    const form = new URLSearchParams({
      csrf,
      clientId: 'abc-123',
      outgoing: 'on',
    });
    const response = await call(`/install?site=${SITE}`, {
      method: 'POST',
      body: form,
      cookies: session,
    });
    expect(response.status).toBe(302);
    expect(registered).toHaveLength(1);
    expect(registered[0]?.displayName).toBe('FlarePanel');
    expect(registered[0]?.sourceCode).toBe(
      buildSource({
        clientId: 'abc-123',
        trackOutgoingLinks: true,
        trackAttributes: false,
      })
    );
    expect(applied.map((s) => s.id)).toEqual(['cms_slider', 'flarepanel']);
    expect(applied[1]?.location).toBe('header');

    // Installing again replaces ours instead of adding a second copy.
    await call(`/install?site=${SITE}`, {
      method: 'POST',
      body: form,
      cookies: session,
    });
    expect(applied.map((s) => s.id)).toEqual(['cms_slider', 'flarepanel']);

    const page = await (
      await call(`/site?site=${SITE}&done=installed`, { cookies: session })
    ).text();
    expect(page).toContain('FlarePanel is installed');
  });

  test('remove keeps other scripts, and deletes when nothing is left', async () => {
    const session = await signIn();
    const csrf = await csrfFor(session);
    await call(`/install?site=${SITE}`, {
      method: 'POST',
      body: new URLSearchParams({ csrf, clientId: 'abc' }),
      cookies: session,
    });
    await call(`/remove?site=${SITE}`, {
      method: 'POST',
      body: new URLSearchParams({ csrf }),
      cookies: session,
    });
    expect(applied.map((s) => s.id)).toEqual(['cms_slider']);

    applied = [{ id: 'flarepanel', version: '1.0.1', location: 'header' }];
    await call(`/remove?site=${SITE}`, {
      method: 'POST',
      body: new URLSearchParams({ csrf }),
      cookies: session,
    });
    expect(calls).toContain(`DELETE /v2/sites/${SITE}/custom_code`);
    expect(applied).toEqual([]);
  });

  test('a site with no custom code yet (Webflow 404) can be installed', async () => {
    applied = null;
    const session = await signIn();
    const page = await (
      await call(`/site?site=${SITE}`, { cookies: session })
    ).text();
    expect(page).toContain('Not installed');
    const csrf = /name="csrf" value="([^"]+)"/.exec(page)?.[1] as string;
    const response = await call(`/install?site=${SITE}`, {
      method: 'POST',
      body: new URLSearchParams({ csrf, clientId: 'abc' }),
      cookies: session,
    });
    expect(response.status).toBe(302);
    expect(applied?.map((s) => s.id)).toEqual(['flarepanel']);
  });

  test('rejects a missing CSRF token and bad input', async () => {
    const session = await signIn();
    const noCsrf = await call(`/install?site=${SITE}`, {
      method: 'POST',
      body: new URLSearchParams({ clientId: 'abc' }),
      cookies: session,
    });
    expect(noCsrf.status).toBe(403);
    const csrf = await csrfFor(session);
    const bad = await call(`/install?site=${SITE}`, {
      method: 'POST',
      body: new URLSearchParams({ csrf, clientId: '"><script>' }),
      cookies: session,
    });
    expect(bad.status).toBe(400);
    const badUrl = await call(`/install?site=${SITE}`, {
      method: 'POST',
      body: new URLSearchParams({
        csrf,
        clientId: 'abc',
        apiUrl: 'javascript:alert(1)',
      }),
      cookies: session,
    });
    expect(badUrl.status).toBe(400);
    expect(registered).toHaveLength(0);
    expect(
      (await call('/site?site=../../x', { cookies: session })).status
    ).toBe(404);
  });

  test('the token is stored server-side, encrypted, and deleted on sign-out', async () => {
    const session = await signIn();
    const id = session.split('=')[1] as string;
    expect(id).toMatch(/^[A-Za-z0-9_-]{32}$/);
    const stored = kv.get(`session:${id}`);
    expect(stored).toBeDefined();
    expect(stored).not.toContain('tok_123');
    await call('/logout', { cookies: session });
    expect(kv.has(`session:${id}`)).toBe(false);
    expect(
      (await call('/sites', { cookies: session })).headers.get('location')
    ).toBe('/');
  });

  test('an install started from the Webflow Marketplace (no state) signs in', async () => {
    const response = await call('/callback?code=good');
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/sites');
  });

  test('a state that does not match the cookie is refused', async () => {
    const auth = await call('/auth');
    const response = await call('/callback?code=good&state=forged', {
      cookies: cookieFrom(auth, 'fp_wf_state'),
    });
    expect(response.status).toBe(400);
    const noCookie = await call('/callback?code=good&state=forged');
    expect(noCookie.status).toBe(400);
  });

  test('a declined Webflow authorization is explained and changes nothing', async () => {
    const response = await call('/callback?error=access_denied&state=x');
    expect(response.status).toBe(400);
    const body = await response.text();
    expect(body).toContain('You declined access in Webflow');
    expect(calls).not.toContain('POST /oauth/access_token');
  });

  test('a tampered session cookie is treated as signed out', async () => {
    const session = await signIn();
    const tampered = `${session.slice(0, -4)}AAAA`;
    expect(
      (await call('/sites', { cookies: tampered })).headers.get('location')
    ).toBe('/');
  });
});

describe('buildSource', () => {
  test('self-hosted URLs are included and safe', () => {
    const source = buildSource({
      clientId: 'x',
      apiUrl: 'https://stats.example.com/api/',
      scriptUrl: 'https://stats.example.com/op1.js?</script>',
      trackOutgoingLinks: false,
      trackAttributes: true,
    });
    expect(source).toContain('"apiUrl":"https://stats.example.com/api"');
    expect(source).not.toContain('</script>');
    expect(source.length).toBeLessThan(10_000);
  });
});
