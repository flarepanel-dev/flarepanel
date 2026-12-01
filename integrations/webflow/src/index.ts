import { page, sitePage, sitesPage, startPage } from './html.ts';
import {
  cookie,
  randomToken,
  readCookie,
  type Session,
  seal,
  unseal,
} from './session.ts';
import { buildSource, cleanUrl, isValidClientId } from './snippet.ts';
import { isOurs, nextVersion, Webflow, WebflowError } from './webflow.ts';

export interface Env {
  APP_URL: string;
  COOKIE_KEY: string;
  WEBFLOW_API_URL?: string;
  WEBFLOW_AUTH_URL?: string;
  WEBFLOW_CLIENT_ID: string;
  WEBFLOW_CLIENT_SECRET: string;
}

const SESSION = 'fp_wf';
const STATE = 'fp_wf_state';
const SESSION_SECONDS = 3600;
const SCOPES = 'sites:read custom_code:read custom_code:write';

const SECURITY_HEADERS = {
  'content-security-policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src https://flarepanel.dev data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
};

function html(
  body: string,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      ...SECURITY_HEADERS,
      ...headers,
    },
  });
}

function redirect(
  location: string,
  headers: Record<string, string> = {}
): Response {
  return new Response(null, {
    status: 302,
    headers: { location, 'cache-control': 'no-store', ...headers },
  });
}

async function session(request: Request, env: Env): Promise<Session | null> {
  return unseal(readCookie(request, SESSION), env.COOKIE_KEY);
}

function errorPage(error: unknown): Response {
  if (error instanceof WebflowError && error.status === 401) {
    return redirect('/auth');
  }
  const message =
    error instanceof WebflowError
      ? `Webflow said: ${error.message} (${error.status})`
      : 'Something went wrong. Please try again.';
  return html(
    page(
      'Something went wrong',
      `<p class="error">${escapeHtml(message)}</p><p><a href="/sites">Back to your sites</a></p>`
    ),
    502
  );
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const api = env.WEBFLOW_API_URL ?? 'https://api.webflow.com';

  if (url.pathname === '/' && request.method === 'GET') {
    return (await session(request, env))
      ? redirect('/sites')
      : html(startPage());
  }

  if (url.pathname === '/auth' && request.method === 'GET') {
    const state = randomToken();
    const authorize = new URL(
      env.WEBFLOW_AUTH_URL ?? 'https://webflow.com/oauth/authorize'
    );
    authorize.searchParams.set('response_type', 'code');
    authorize.searchParams.set('client_id', env.WEBFLOW_CLIENT_ID);
    authorize.searchParams.set('redirect_uri', `${env.APP_URL}/callback`);
    authorize.searchParams.set('scope', SCOPES);
    authorize.searchParams.set('state', state);
    return redirect(authorize.toString(), {
      'set-cookie': cookie(STATE, state, 600),
    });
  }

  if (url.pathname === '/callback' && request.method === 'GET') {
    const state = readCookie(request, STATE);
    const code = url.searchParams.get('code');
    if (!(state && code) || url.searchParams.get('state') !== state) {
      return html(
        page(
          'Sign-in expired',
          '<p>The Webflow sign-in did not finish. <a href="/auth">Try again</a>.</p>'
        ),
        400
      );
    }
    const response = await fetch(`${api}/oauth/access_token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.WEBFLOW_CLIENT_ID,
        client_secret: env.WEBFLOW_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: `${env.APP_URL}/callback`,
      }),
    });
    const token = response.ok
      ? ((await response.json()) as { access_token?: string }).access_token
      : undefined;
    if (!token) {
      return html(
        page(
          'Sign-in failed',
          '<p>Webflow did not accept the sign-in. <a href="/auth">Try again</a>.</p>'
        ),
        400
      );
    }
    const sealed = await seal(
      { token, csrf: randomToken(), exp: Date.now() + SESSION_SECONDS * 1000 },
      env.COOKIE_KEY
    );
    const headers = new Headers({
      location: '/sites',
      'cache-control': 'no-store',
    });
    headers.append('set-cookie', cookie(SESSION, sealed, SESSION_SECONDS));
    headers.append('set-cookie', cookie(STATE, '', 0));
    return new Response(null, { status: 302, headers });
  }

  if (url.pathname === '/logout') {
    return redirect('/', { 'set-cookie': cookie(SESSION, '', 0) });
  }

  const current = await session(request, env);
  if (!current) {
    return request.method === 'GET'
      ? redirect('/')
      : html(
          page(
            'Signed out',
            '<p><a href="/auth">Connect Webflow again</a>.</p>'
          ),
          401
        );
  }
  const webflow = new Webflow(current.token, api);

  if (url.pathname === '/sites' && request.method === 'GET') {
    return html(sitesPage(await webflow.sites()));
  }

  const siteId = url.searchParams.get('site') ?? '';
  if (!/^[a-f0-9]{24}$/i.test(siteId)) {
    return html(
      page('Not found', '<p><a href="/sites">Back to your sites</a></p>'),
      404
    );
  }

  if (url.pathname === '/site' && request.method === 'GET') {
    const [site, scripts] = await Promise.all([
      webflow.site(siteId),
      webflow.appliedScripts(siteId),
    ]);
    return html(
      sitePage({
        site,
        installed: scripts.some(isOurs),
        csrf: current.csrf,
        notice: url.searchParams.get('done'),
      })
    );
  }

  if (
    (url.pathname === '/install' || url.pathname === '/remove') &&
    request.method === 'POST'
  ) {
    const form = await request.formData();
    if (form.get('csrf') !== current.csrf) {
      return html(
        page(
          'Expired form',
          `<p>Please <a href="/site?site=${siteId}">reload the page</a> and try again.</p>`
        ),
        403
      );
    }
    if (url.pathname === '/remove') {
      await webflow.apply(siteId, null);
      return redirect(`/site?site=${siteId}&done=removed`);
    }
    const clientId = String(form.get('clientId') ?? '').trim();
    const apiUrl = String(form.get('apiUrl') ?? '').trim();
    const scriptUrl = String(form.get('scriptUrl') ?? '').trim();
    if (
      !isValidClientId(clientId) ||
      (apiUrl && !cleanUrl(apiUrl)) ||
      (scriptUrl && !cleanUrl(scriptUrl))
    ) {
      const site = await webflow.site(siteId);
      return html(
        sitePage({
          site,
          installed: false,
          csrf: current.csrf,
          error: 'Check the client ID and the URLs, then try again.',
        }),
        400
      );
    }
    const source = buildSource({
      clientId,
      apiUrl,
      scriptUrl,
      trackOutgoingLinks: form.get('outgoing') === 'on',
      trackAttributes: form.get('attributes') === 'on',
    });
    const registered = await webflow.register(siteId, source, nextVersion());
    await webflow.apply(siteId, {
      id: registered.id,
      version: registered.version,
      location: 'header',
    });
    return redirect(`/site?site=${siteId}&done=installed`);
  }

  return html(
    page('Not found', '<p><a href="/sites">Back to your sites</a></p>'),
    404
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await handle(request, env);
    } catch (error) {
      return errorPage(error);
    }
  },
};
