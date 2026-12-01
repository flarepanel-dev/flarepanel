// Builds the FlarePanel tracking snippet that the plugin puts in the site's
// custom code. Kept free of Framer imports so it can be unit tested.

export const DEFAULT_API_URL = 'https://api.flarepanel.dev';
export const DEFAULT_SCRIPT_URL = 'https://flarepanel.dev/op1.js';
export const MARKER = '<!-- FlarePanel Analytics -->';

export interface Settings {
  apiUrl: string;
  clientId: string;
  scriptUrl: string;
  trackAttributes: boolean;
  trackOutgoingLinks: boolean;
}

export const defaultSettings: Settings = {
  clientId: '',
  apiUrl: DEFAULT_API_URL,
  scriptUrl: DEFAULT_SCRIPT_URL,
  trackOutgoingLinks: true,
  trackAttributes: true,
};

const CLIENT_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function isValidClientId(value: string): boolean {
  return CLIENT_ID.test(value.trim());
}

/** Returns a clean https URL without a trailing slash, or null. */
export function cleanUrl(value: string): string | null {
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

/** JSON that is safe inside an inline <script> (no "</script>" breakout). */
function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

export function buildSnippet(settings: Settings): string {
  const clientId = settings.clientId.trim();
  if (!isValidClientId(clientId)) {
    throw new Error('A valid client ID is needed.');
  }
  const options: Record<string, unknown> = {
    clientId,
    trackScreenViews: true,
    trackOutgoingLinks: settings.trackOutgoingLinks,
    trackAttributes: settings.trackAttributes,
  };
  const apiUrl = cleanUrl(settings.apiUrl) ?? DEFAULT_API_URL;
  if (apiUrl !== DEFAULT_API_URL) {
    options.apiUrl = apiUrl;
  }
  const scriptUrl = cleanUrl(settings.scriptUrl) ?? DEFAULT_SCRIPT_URL;
  return [
    MARKER,
    `<script>${QUEUE}window.op("init",${scriptJson(options)});</script>`,
    `<script src="${escapeAttribute(scriptUrl)}" defer async></script>`,
  ].join('\n');
}

/** Reads the client ID back out of an installed snippet. */
export function installedClientId(
  html: string | null | undefined
): string | null {
  if (!html?.includes(MARKER)) {
    return null;
  }
  return /"clientId":"([A-Za-z0-9_-]+)"/.exec(html)?.[1] ?? null;
}
