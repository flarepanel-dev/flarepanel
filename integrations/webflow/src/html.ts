import { DEFAULT_API_URL, DEFAULT_SCRIPT_URL } from './snippet.ts';
import type { Site } from './webflow.ts';

const SIGNUP =
  'https://dashboard.flarepanel.dev/onboarding?utm_source=webflow-app';
const DOCS = 'https://docs.flarepanel.dev/integrations/webflow';

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const STYLE = `
:root{color-scheme:dark;--bg:#0b0b0d;--panel:#141417;--line:#26262b;--text:#ededf0;--muted:#9a9aa3;--accent:#ff6a1a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:560px;margin:0 auto;padding:48px 20px}
header{display:flex;align-items:center;justify-content:space-between;margin-bottom:32px}
header a{color:var(--muted);font-size:13px}
.brand{display:flex;gap:10px;align-items:center;font-weight:600;color:var(--text);text-decoration:none}
h1{font-size:24px;line-height:1.25;margin:0 0 8px}p{margin:0 0 16px;color:var(--muted)}
a{color:var(--text)}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px;margin:20px 0}
.sites{list-style:none;padding:0;margin:20px 0}.sites li a{display:flex;justify-content:space-between;padding:14px 16px;border:1px solid var(--line);border-radius:10px;margin-bottom:8px;text-decoration:none;background:var(--panel)}
.sites small{color:var(--muted)}
label{display:block;margin:0 0 14px;color:var(--muted);font-size:13px}
input[type=text],input[type=url]{display:block;width:100%;margin-top:6px;padding:10px 12px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--text);font:14px ui-monospace,SFMono-Regular,Menlo,monospace}
.check{display:flex;gap:8px;align-items:center;color:var(--text);font-size:14px}
button,.button{display:inline-block;padding:10px 16px;border-radius:8px;border:0;background:var(--accent);color:#140700;font-weight:600;font-size:14px;cursor:pointer;text-decoration:none}
button.secondary{background:transparent;color:var(--text);border:1px solid var(--line)}
details{margin:6px 0 16px}summary{cursor:pointer;color:var(--muted);font-size:13px;margin-bottom:12px}
.status{display:inline-flex;gap:8px;align-items:center;font-size:13px;color:var(--muted)}.dot{width:8px;height:8px;border-radius:50%;background:#55555c}.dot.on{background:#22c55e}
.notice{border-left:3px solid #22c55e;padding:10px 14px;background:var(--panel);border-radius:6px;color:var(--text)}
.error{border-left:3px solid #ef4444;padding:10px 14px;background:var(--panel);border-radius:6px;color:var(--text)}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
`;

export function page(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} · FlarePanel for Webflow</title><style>${STYLE}</style></head><body><main><header><a class="brand" href="/"><img src="https://flarepanel.dev/icon.svg" width="24" height="24" alt="">FlarePanel</a><a href="${DOCS}" target="_blank" rel="noopener">Help</a></header>${body}</main></body></html>`;
}

export function startPage(): string {
  return page(
    'Connect Webflow',
    `<h1>Analytics for your Webflow site</h1>
<p>Cookieless visitors, sources, pages and countries in FlarePanel. Connect Webflow, pick a site and paste your FlarePanel client ID. No code to copy.</p>
<div class="row"><a class="button" href="/auth">Connect Webflow</a><a href="${SIGNUP}" target="_blank" rel="noopener">No FlarePanel account? 30 days free</a></div>
<div class="card"><p style="margin:0">This app asks Webflow to read your sites and manage their custom code. It only adds or removes its own script. Your Webflow access is kept encrypted on our server for one hour and then deleted; signing out deletes it at once.</p></div>`
  );
}

export function sitesPage(sites: Site[]): string {
  const items = sites
    .map((site) => {
      const domain =
        site.customDomains?.[0]?.url ??
        (site.shortName ? `${site.shortName}.webflow.io` : '');
      return `<li><a href="/site?site=${esc(site.id)}"><span>${esc(site.displayName)}</span><small>${esc(domain)}</small></a></li>`;
    })
    .join('');
  return page(
    'Your sites',
    `<h1>Pick a site</h1>${
      items
        ? `<ul class="sites">${items}</ul>`
        : '<p>No sites were shared with FlarePanel. Connect again and choose the sites to allow.</p>'
    }<p><a href="/auth">Connect other sites</a> · <a href="/logout">Sign out</a></p>`
  );
}

export function sitePage(input: {
  csrf: string;
  error?: string;
  installed: boolean;
  notice?: string | null;
  site: Site;
}): string {
  const { site, installed, csrf } = input;
  const notice =
    input.notice === 'installed'
      ? '<p class="notice">FlarePanel is installed. Publish the site in Webflow to start tracking.</p>'
      : input.notice === 'removed'
        ? '<p class="notice">FlarePanel was removed. Publish the site in Webflow to update it.</p>'
        : '';
  const error = input.error ? `<p class="error">${esc(input.error)}</p>` : '';
  const action = (path: string) => `${path}?site=${esc(site.id)}`;
  return page(
    site.displayName,
    `<p><a href="/sites">← Your sites</a></p>
<h1>${esc(site.displayName)}</h1>
<p class="status"><span class="dot${installed ? ' on' : ''}"></span>${installed ? 'FlarePanel is installed' : 'Not installed'}</p>
${notice}${error}
<form class="card" method="post" action="${action('/install')}">
<input type="hidden" name="csrf" value="${esc(csrf)}">
<label>Client ID<input type="text" name="clientId" required pattern="[A-Za-z0-9_-]{1,64}" autocomplete="off" spellcheck="false" placeholder="From FlarePanel: Settings → Clients"></label>
<label class="check"><input type="checkbox" name="outgoing" checked> Count clicks on links to other sites</label>
<label class="check"><input type="checkbox" name="attributes" checked> Count clicks on elements with data-track</label>
<details><summary>Self-hosted FlarePanel</summary>
<label>API URL<input type="url" name="apiUrl" placeholder="${DEFAULT_API_URL}"></label>
<label>Script URL<input type="url" name="scriptUrl" placeholder="${DEFAULT_SCRIPT_URL}"></label>
</details>
<button type="submit">${installed ? 'Update' : 'Install'}</button>
</form>
${
  installed
    ? `<form method="post" action="${action('/remove')}"><input type="hidden" name="csrf" value="${esc(csrf)}"><button class="secondary" type="submit">Remove FlarePanel</button></form>`
    : ''
}
<p style="margin-top:24px">Webflow runs site-wide custom code only on sites with a paid site plan, and only after you publish.</p>`
  );
}
