'use client';

import { ArrowRight } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { TOOLS_API } from './tool-page';
import { site } from '@/lib/site';

type Purpose = 'training' | 'ai-search' | 'user-fetch' | 'search-engine';
type Verdict = 'allowed' | 'partial' | 'blocked';

interface Crawler {
  token: string;
  owner: string;
  purpose: Purpose;
  verdict: Verdict;
  matched: 'own' | 'wildcard' | 'none';
  disallowed: string[];
}

interface Check {
  domain: string;
  robotsUrl: string;
  robotsStatus: 'found' | 'missing' | 'unreachable';
  httpStatus: number | null;
  sitemaps: string[];
  crawlers: Crawler[];
}

const PURPOSES: { id: Purpose; label: string; note: string }[] = [
  {
    id: 'training',
    label: 'AI training',
    note: 'Collect pages to train models.',
  },
  {
    id: 'ai-search',
    label: 'AI search',
    note: 'Index pages so assistants can find and cite you.',
  },
  {
    id: 'user-fetch',
    label: 'Fetches a person asked for',
    note: 'Read a page right now because someone asked about it.',
  },
  {
    id: 'search-engine',
    label: 'Search engines',
    note: 'Classic search. Blocking these removes you from search results.',
  },
];

const VERDICT: Record<Verdict, { label: string; dot: string; text: string }> = {
  allowed: { label: 'Allowed', dot: 'bg-up', text: 'text-paper' },
  partial: { label: 'Partly blocked', dot: 'bg-spark', text: 'text-paper' },
  blocked: { label: 'Blocked', dot: 'bg-crimson', text: 'text-paper' },
};

function source(crawler: Crawler): string {
  if (crawler.matched === 'own') {
    return 'its own rules';
  }
  if (crawler.matched === 'wildcard') {
    return 'the rules for all bots (*)';
  }
  return 'no rules';
}

export function AiCrawlerChecker() {
  const [domain, setDomain] = useState('');
  const [result, setResult] = useState<Check | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function check(event?: FormEvent) {
    event?.preventDefault();
    if (!domain.trim()) {
      setError('Enter a domain, such as example.com');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `${TOOLS_API}/tools/ai-crawler-check?domain=${encodeURIComponent(domain.trim())}`
      );
      const body = (await response.json()) as Check & { error?: string };
      if (!response.ok) {
        setResult(null);
        setError(
          response.status === 429
            ? 'Too many checks. Try again in a minute.'
            : (body.error ?? 'That did not work. Check the domain.')
        );
        return;
      }
      setResult(body);
    } catch {
      setError('Could not reach the checker. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const counts = result
    ? {
        blocked: result.crawlers.filter((c) => c.verdict === 'blocked').length,
        partial: result.crawlers.filter((c) => c.verdict === 'partial').length,
        allowed: result.crawlers.filter((c) => c.verdict === 'allowed').length,
      }
    : null;

  return (
    <div className="max-w-[880px]">
      <form className="flex flex-wrap gap-2" onSubmit={check}>
        <label className="sr-only" htmlFor="domain">
          Domain
        </label>
        <input
          autoCapitalize="off"
          autoComplete="off"
          className="h-12 min-w-[240px] flex-1 rounded-[10px] border border-rule-strong bg-panel px-4 font-mono text-[15px] text-paper placeholder:text-faint focus-visible:outline-2 focus-visible:outline-flare"
          id="domain"
          inputMode="url"
          onChange={(e) => setDomain(e.target.value)}
          placeholder="example.com"
          spellCheck={false}
          value={domain}
        />
        <button
          className="h-12 rounded-[10px] bg-paper px-5 font-medium text-[15px] text-ink transition-colors hover:bg-paper-hover disabled:opacity-60"
          disabled={loading}
          type="submit"
        >
          {loading ? 'Checking…' : 'Check robots.txt'}
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {error ? (
          <p className="rounded-xl border border-crimson/40 bg-crimson/10 px-4 py-3 text-[15px] text-soft">
            {error}
          </p>
        ) : null}

        {result ? (
          <div className="grid gap-6">
            <div className="rounded-2xl border border-rule bg-panel px-5 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <a
                  className="font-mono text-[14.5px] text-paper underline decoration-rule-strong underline-offset-2 hover:text-ember"
                  href={result.robotsUrl}
                  rel="noopener noreferrer nofollow"
                  target="_blank"
                >
                  {result.robotsUrl.replace(/^https:\/\//, '')}
                </a>
                {counts && result.crawlers.length ? (
                  <span className="font-mono text-[13px] text-muted tabular-nums">
                    {counts.blocked} blocked · {counts.partial} partly ·{' '}
                    {counts.allowed} allowed
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-[14.5px] text-muted leading-[1.6]">
                {result.robotsStatus === 'found'
                  ? 'Read just now. Verdicts are for the home page; “partly blocked” means some paths are closed to that bot.'
                  : result.robotsStatus === 'missing'
                    ? `No robots.txt (HTTP ${result.httpStatus}). Crawlers treat a missing file as “everything allowed”.`
                    : 'The robots.txt could not be read (server error or no answer). Crawlers usually hold off until it can be read, so no verdicts are shown.'}
              </p>
            </div>

            {PURPOSES.map((purpose) => {
              const rows = result.crawlers.filter(
                (c) => c.purpose === purpose.id
              );
              if (!rows.length) {
                return null;
              }
              return (
                <section
                  aria-label={purpose.label}
                  className="overflow-hidden rounded-2xl border border-rule bg-panel"
                  key={purpose.id}
                >
                  <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-rule border-b px-5 py-3">
                    <h2 className="font-semibold text-[16px] text-paper">
                      {purpose.label}
                    </h2>
                    <p className="text-[13.5px] text-faint">{purpose.note}</p>
                  </header>
                  <ul>
                    {rows.map((crawler) => {
                      const v = VERDICT[crawler.verdict];
                      return (
                        <li
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-rule border-t px-5 py-3 first:border-t-0 sm:grid-cols-[200px_minmax(0,1fr)_150px]"
                          key={crawler.token}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-[14.5px] text-paper">
                              {crawler.token}
                            </div>
                            <div className="text-[13px] text-faint">
                              {crawler.owner}
                            </div>
                          </div>
                          <div className="col-span-2 row-start-2 min-w-0 text-[13.5px] text-muted sm:col-span-1 sm:row-start-auto">
                            Decided by {source(crawler)}
                            {crawler.disallowed.length &&
                            crawler.verdict !== 'blocked' ? (
                              <span className="block truncate font-mono text-[12.5px] text-faint">
                                Disallow: {crawler.disallowed.join('  ')}
                              </span>
                            ) : null}
                          </div>
                          <div
                            className={`col-start-2 row-start-1 flex items-center justify-end gap-2 text-[14px] sm:col-start-3 ${v.text}`}
                          >
                            <span
                              aria-hidden
                              className={`size-2 rounded-full ${v.dot}`}
                            />
                            {v.label}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}

            <a
              className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-chart-ember/40 bg-panel p-6 transition-colors hover:border-chart-ember"
              href={site.signUp}
            >
              <div className="max-w-[60ch]">
                <div className="font-semibold text-[18px] text-paper">
                  robots.txt is a request. See who actually comes.
                </div>
                <p className="mt-1.5 text-[15px] text-muted leading-[1.6]">
                  Connect Cloudflare (no code) or report requests from your
                  server, and FlarePanel shows which AI crawlers fetch which
                  pages, and which hits Cloudflare verified as the real bot. Bot
                  hits do not count towards your events.
                </p>
              </div>
              <span className="flex items-center gap-2 font-medium text-[15px] text-paper">
                Start free
                <ArrowRight
                  aria-hidden
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </span>
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}
