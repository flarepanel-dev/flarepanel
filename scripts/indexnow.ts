#!/usr/bin/env bun
/**
 * Tell search engines (Bing, Yandex, Seznam, Naver and others that use
 * IndexNow) which pages changed, right after a deploy.
 *
 *   bun scripts/indexnow.ts <host> <built-html-dir>
 *   bun scripts/indexnow.ts flarepanel.dev apps/landing/out
 *
 * Reads the live sitemap, hashes each page's built HTML and sends only the
 * URLs whose HTML changed since the last run (or every URL on the first run).
 * The hashes are kept in `.indexnow/<host>.json` (git-ignored). The key comes
 * from the `<32 hex>.txt` file in the built folder, which is served at the
 * site root and public by design. Never fails a deploy: problems are printed
 * and the script exits 0.
 */
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const ENDPOINT = 'https://api.indexnow.org/indexnow';

async function main() {
  const [host, outDir] = process.argv.slice(2);
  if (!(host && outDir)) {
    console.error('usage: bun scripts/indexnow.ts <host> <built-html-dir>');
    return;
  }
  // The key file is named after the key and holds it: <key>.txt.
  const keyFile = readdirSync(outDir).find((f) =>
    /^[0-9a-f]{32}\.txt$/.test(f)
  );
  if (!keyFile) {
    console.log(`indexnow: no key file in ${outDir}, nothing sent`);
    return;
  }
  const KEY = keyFile.slice(0, -4);
  const base = `https://${host}`;
  const sitemap = await fetch(`${base}/sitemap.xml`).then((r) =>
    r.ok ? r.text() : ''
  );
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1]?.trim() ?? '')
    .filter((u) => u.startsWith(`${base}/`) || u === base);
  if (urls.length === 0) {
    console.log(`indexnow: no URLs in ${base}/sitemap.xml, nothing sent`);
    return;
  }

  const stateDir = join(import.meta.dir, '..', '.indexnow');
  const statePath = join(stateDir, `${host}.json`);
  const previous: Record<string, string> = existsSync(statePath)
    ? JSON.parse(readFileSync(statePath, 'utf8'))
    : {};
  const next: Record<string, string> = {};
  const changed: string[] = [];

  for (const url of urls) {
    const path = new URL(url).pathname.replace(/\/$/, '');
    const candidates = path
      ? [`${path}.html`, `${path}/index.html`]
      : ['/index.html'];
    const file = candidates
      .map((c) => join(outDir, c))
      .find((f) => existsSync(f));
    // Compare the visible content only: scripts, asset links and build ids
    // change on every build even when the page did not.
    const html = file
      ? readFileSync(file, 'utf8')
          .replace(/<script[\s\S]*?<\/script>/g, '')
          .replace(/<(link|meta)\b[^>]*>/g, '')
          .replace(
            /\s(src|href|srcset|class|id|style|data-[\w-]+)="[^"]*"/g,
            ''
          )
          .replace(/[a-zA-Z0-9_-]{20,}/g, '')
      : url;
    const hash = createHash('sha256').update(html).digest('hex');
    next[url] = hash;
    if (previous[url] !== hash) {
      changed.push(url);
    }
  }

  if (changed.length === 0) {
    console.log(`indexnow: ${urls.length} URLs, none changed`);
    return;
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host,
      key: KEY,
      keyLocation: `${base}/${KEY}.txt`,
      urlList: changed,
    }),
  });
  // 200 and 202 both mean received.
  if (res.status === 200 || res.status === 202) {
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(statePath, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`indexnow: sent ${changed.length} changed URL(s) for ${host}`);
  } else {
    console.log(
      `indexnow: ${res.status} ${await res.text()}; will retry next deploy`
    );
  }
}

main().catch((error) => {
  console.log(`indexnow: skipped (${String(error)})`);
});
