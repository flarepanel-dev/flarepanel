// The inline script registered on the Webflow site. Webflow wraps it in a
// <script> tag itself, so this is plain JavaScript (max 10,000 characters).

export const DEFAULT_API_URL = 'https://api.flarepanel.dev';
export const DEFAULT_SCRIPT_URL = 'https://flarepanel.dev/op1.js';

export interface SnippetOptions {
  apiUrl?: string;
  clientId: string;
  scriptUrl?: string;
  trackAttributes: boolean;
  trackOutgoingLinks: boolean;
}

const CLIENT_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function isValidClientId(value: string): boolean {
  return CLIENT_ID.test(value);
}

/** A clean http(s) URL without a trailing slash, or null. */
export function cleanUrl(value: string | undefined | null): string | null {
  if (!value?.trim()) {
    return null;
  }
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null;
    }
    return url.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

const QUEUE =
  'window.op=window.op||function(){var n=[];return new Proxy(function(){arguments.length&&n.push([].slice.call(arguments))},{get:function(t,r){return"q"===r?n:"call"===r||"apply"===r||"bind"===r?t[r]:function(){n.push([r].concat([].slice.call(arguments)))}},has:function(t,r){return"q"===r}})}();';

/** JSON that cannot close the surrounding <script> tag. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function buildSource(options: SnippetOptions): string {
  if (!isValidClientId(options.clientId)) {
    throw new Error('Invalid client ID');
  }
  const init: Record<string, unknown> = {
    clientId: options.clientId,
    trackScreenViews: true,
    trackOutgoingLinks: options.trackOutgoingLinks,
    trackAttributes: options.trackAttributes,
  };
  const apiUrl = cleanUrl(options.apiUrl) ?? DEFAULT_API_URL;
  if (apiUrl !== DEFAULT_API_URL) {
    init.apiUrl = apiUrl;
  }
  const scriptUrl = cleanUrl(options.scriptUrl) ?? DEFAULT_SCRIPT_URL;
  return `${QUEUE}window.op("init",${scriptJson(init)});(function(){var s=document.createElement("script");s.src=${scriptJson(scriptUrl)};s.async=true;document.head.appendChild(s)})();`;
}
