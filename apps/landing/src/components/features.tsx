import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Cloud,
  Code2,
  Cookie,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Container, SectionHeading } from './ui';
import { site } from '@/lib/site';

/* ------------------------------------------------------------------ */
/* Facts strip: what is true of the product, said once, under the hero. */
/* ------------------------------------------------------------------ */

const FACTS = [
  {
    icon: Code2,
    title: 'Open source',
    body: 'AGPL-3.0 platform, MIT SDKs. Read every line.',
  },
  {
    icon: Cloud,
    title: 'On Cloudflare’s network',
    body: 'Events land at the location closest to each visitor.',
  },
  {
    icon: Cookie,
    title: 'No tracking cookies',
    body: 'Visitor ids are hashed and change every day.',
  },
  {
    icon: Layers,
    title: 'Hosted or self-hosted',
    body: 'The same code on our Cloudflare, yours, or Docker.',
  },
] as const;

export function Facts() {
  return (
    <section aria-label="Key facts" className="relative">
      <Container>
        <ul className="mt-6 grid border-rule border-t sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map(({ icon: Icon, title, body }, i) => (
            <li
              className={`flex gap-3.5 py-6 sm:px-6 lg:py-7 ${
                i > 0 ? 'border-rule max-sm:border-t' : ''
              } ${i % 2 === 1 ? 'sm:border-l' : ''} ${
                i >= 2 ? 'sm:max-lg:border-t lg:border-l' : ''
              } ${i === 0 ? 'sm:pl-0' : ''}`}
              key={title}
            >
              <Icon
                aria-hidden
                className="mt-0.5 size-[18px] shrink-0 text-soft"
                strokeWidth={1.6}
              />
              <div>
                <div className="font-medium text-[15px] text-paper">
                  {title}
                </div>
                <div className="mt-0.5 text-[14px] text-muted leading-[1.5]">
                  {body}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Feature bands: one claim, three points, one real piece of the UI.   */
/* ------------------------------------------------------------------ */

function SampleTag() {
  return (
    <span className="rounded bg-raised px-1.5 py-0.5 font-mono text-[9.5px] text-muted uppercase tracking-[0.08em]">
      Sample data
    </span>
  );
}

/** A dashboard panel in the app's own world: card, line, 10px labels. */
function AppPanel({
  title,
  meta,
  children,
}: {
  title: string;
  meta: string;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[18px] border border-rule bg-app-bg p-3 sm:p-4"
    >
      <div className="flex items-center justify-between gap-3 px-1 pb-3">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span className="truncate font-semibold text-[14px] text-app-text tracking-[-0.01em]">
            {title}
          </span>
          <span className="hidden font-mono text-[11px] text-app-muted sm:inline">
            {meta}
          </span>
        </div>
        <SampleTag />
      </div>
      <div className="rounded-xl border border-app-line bg-app-card">
        {children}
      </div>
    </div>
  );
}

const BOT_GROUPS = [
  { name: 'AI answers', hits: 1284, color: '#ff6a4d' },
  { name: 'AI search indexing', hits: 2911, color: '#4cb0e5' },
  { name: 'AI training', hits: 6420, color: '#a064db' },
  { name: 'Search engines', hits: 3876, color: '#08b6af' },
] as const;

const BOTS = [
  ['ChatGPT-User', 'AI answers', 812, true],
  ['GPTBot', 'AI training', 3104, true],
  ['ClaudeBot', 'AI training', 1987, true],
  ['PerplexityBot', 'AI search indexing', 1240, true],
  ['OAI-SearchBot', 'AI search indexing', 1022, true],
  ['Googlebot', 'Search engines', 3876, true],
] as const;

function CrawlerPanel() {
  const max = Math.max(...BOT_GROUPS.map((g) => g.hits));
  const total = BOT_GROUPS.reduce((n, g) => n + g.hits, 0);
  return (
    <AppPanel meta="Last 30 days" title="Bots & AI crawlers">
      <div className="grid gap-2.5 border-app-line border-b p-4">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[10px] text-app-muted uppercase tracking-[0.5px]">
            Bot hits
          </span>
          <span className="tabular font-mono font-semibold text-[19px] text-app-text">
            {total.toLocaleString('en-US')}
          </span>
        </div>
        {BOT_GROUPS.map((g) => (
          <div
            className="grid grid-cols-[128px_minmax(0,1fr)_44px] items-center gap-3 text-[12px]"
            key={g.name}
          >
            <span className="truncate text-app-nav">{g.name}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-app-field">
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${(g.hits / max) * 100}%`,
                  backgroundColor: g.color,
                }}
              />
            </span>
            <span className="tabular text-right font-mono text-[11.5px] text-app-muted">
              {g.hits.toLocaleString('en-US')}
            </span>
          </div>
        ))}
      </div>
      <table className="w-full text-[12px]">
        <thead>
          <tr className="text-left font-mono text-[10px] text-app-muted uppercase tracking-[0.5px]">
            <th className="px-4 py-2.5 font-normal">Bot</th>
            <th className="hidden px-2 py-2.5 font-normal sm:table-cell">
              Group
            </th>
            <th className="px-4 py-2.5 text-right font-normal">Hits</th>
          </tr>
        </thead>
        <tbody>
          {BOTS.map(([name, group, hits, verified]) => (
            <tr className="border-app-line border-t" key={name}>
              <td className="px-4 py-2">
                <span className="flex items-center gap-1.5 font-medium text-app-text">
                  {name}
                  {verified ? (
                    <BadgeCheck className="size-3.5 text-chart-teal" />
                  ) : null}
                </span>
              </td>
              <td className="hidden px-2 py-2 text-app-muted sm:table-cell">
                {group}
              </td>
              <td className="tabular px-4 py-2 text-right font-mono text-app-nav">
                {hits.toLocaleString('en-US')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </AppPanel>
  );
}

const MCP_ROWS = [
  ['/pricing', 1180, -24],
  ['/blog/self-hosting', 842, -17],
  ['/docs/quickstart', 655, -9],
] as const;

function McpPanel() {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[18px] border border-rule bg-panel"
    >
      <div className="flex items-center justify-between border-rule border-b px-4 py-3">
        <span className="font-mono text-[11.5px] text-faint">Terminal</span>
        <SampleTag />
      </div>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[11.5px] text-soft leading-[1.9] sm:text-[12.5px]">
        <code>
          <span className="text-faint">$ </span>claude mcp add --transport http
          flarepanel \{'\n'}
          {'    '}https://api.flarepanel.dev/mcp \{'\n'}
          {'    '}--header{' '}
          <span className="text-muted">
            &quot;Authorization: Bearer $FLAREPANEL_TOKEN&quot;
          </span>
          {'\n'}
          <span className="text-up">✓</span>{' '}
          <span className="text-faint">Added HTTP MCP server flarepanel</span>
        </code>
      </pre>
      <div className="grid gap-3 border-rule border-t bg-ink/60 p-4">
        <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-raised px-3.5 py-2.5 text-[13px] text-paper">
          Which pages lost the most traffic this week?
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-faint">
          <span className="rounded-md border border-rule px-2 py-0.5">
            flarepanel · get_top_pages
          </span>
          <span className="rounded-md border border-rule px-2 py-0.5">
            range: 7d vs previous
          </span>
        </div>
        <div className="rounded-xl border border-rule bg-panel">
          {MCP_ROWS.map(([path, views, delta], i) => (
            <div
              className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 px-3.5 py-2 text-[12.5px] ${i ? 'border-rule border-t' : ''}`}
              key={path}
            >
              <span className="truncate font-mono text-soft">{path}</span>
              <span className="tabular font-mono text-muted">
                {views.toLocaleString('en-US')}
              </span>
              <span className="tabular font-mono text-crimson">
                ↓ {Math.abs(delta)}%
              </span>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-muted leading-[1.55]">
          <span className="text-paper">/pricing</span> fell the most, down 24%
          week on week, mostly from Google. The other two dropped with it.
        </p>
      </div>
    </div>
  );
}

const STORED = [
  ['Cookies set by the script', 'None'],
  ['Visitor id', 'hash(ip, user agent, daily salt)'],
  ['IP address', 'Used for the location, never stored'],
  ['Data location (hosted)', 'Cloudflare'],
  ['Data location (self-hosted)', 'Your own Cloudflare account'],
] as const;

function PrivacyPanel() {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[18px] border border-rule bg-panel"
    >
      <div className="flex items-center justify-between border-rule border-b px-4 py-3">
        <span className="font-medium text-[13px] text-soft">
          What one pageview keeps
        </span>
      </div>
      <dl className="text-[13px]">
        {STORED.map(([label, value], i) => (
          <div
            className={`grid gap-1 px-4 py-3 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-4 ${i ? 'border-rule border-t' : ''}`}
            key={label}
          >
            <dt className="text-muted">{label}</dt>
            <dd
              className={
                value.startsWith('hash(')
                  ? 'font-mono text-[12.5px] text-paper'
                  : 'text-paper'
              }
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const BANDS: Array<{
  id: string;
  icon: typeof Bot;
  title: string;
  body: string;
  points: string[];
  link: { label: string; href: string };
  /** A second, quieter link, such as a free tool. */
  extra?: { label: string; href: string };
  visual: ReactNode;
}> = [
  {
    id: 'crawlers',
    icon: Bot,
    title: 'See which AI reads your site.',
    body: 'Crawlers never run JavaScript, so script-based analytics cannot see them. FlarePanel reads them at the edge and sorts every hit by why it came.',
    points: [
      'GPTBot, ClaudeBot, PerplexityBot and hundreds more, by name',
      'AI answers, AI search and AI training kept apart',
      'Verified against the crawler’s published IP ranges',
    ],
    link: {
      label: 'AI crawler tracking',
      href: `${site.docs}/tracking/ai-crawlers`,
    },
    extra: {
      label: 'Check your robots.txt for free',
      href: '/tools/ai-crawler-checker',
    },
    visual: <CrawlerPanel />,
  },
  {
    id: 'mcp',
    icon: Sparkles,
    title: 'Ask your analytics from Claude or Cursor.',
    body: 'A built-in MCP server lets your AI tools query your own data, and the dashboard’s chat answers in plain words on your own OpenAI or Anthropic key.',
    points: [
      'Works with Claude, Cursor, VS Code, Windsurf and Raycast',
      'Read-only tokens, scoped to one project',
      'Bring your own model key: no AI markup on your bill',
    ],
    link: { label: 'Connect an AI tool', href: `${site.docs}/features/mcp` },
    visual: <McpPanel />,
  },
  {
    id: 'privacy',
    icon: Cookie,
    title: 'Private by how it is built.',
    body: 'No tracking cookies and no stored IP addresses. Hosted data stays on Cloudflare; self-hosted data never leaves your own account.',
    points: [
      'A visitor cannot be followed from one day to the next',
      'DPA and the full subprocessor list are public',
      'Export through the API at any time, delete with the project',
    ],
    link: { label: 'Privacy policy', href: '/privacy' },
    visual: <PrivacyPanel />,
  },
];

export function Features() {
  return (
    <section
      aria-labelledby="features-title"
      className="border-rule border-t py-24 sm:py-32"
      id="features"
    >
      <Container>
        <SectionHeading
          id="features-title"
          title="For a web read by people and machines."
        >
          <p>
            Beyond pageviews and funnels: the AI crawlers that read your pages,
            the AI tools your team already works in, and data you can show to
            any privacy review.
          </p>
        </SectionHeading>
        <div className="mt-16 grid gap-20 sm:mt-20 lg:gap-28">
          {BANDS.map((band, i) => (
            <article
              aria-labelledby={`band-${band.id}`}
              className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20"
              key={band.id}
            >
              <div className={i % 2 === 1 ? 'lg:order-2' : ''}>
                <band.icon
                  aria-hidden
                  className="size-5 text-soft"
                  strokeWidth={1.6}
                />
                <h3
                  className="display mt-5 max-w-[18ch] text-[30px] sm:text-[38px]"
                  id={`band-${band.id}`}
                >
                  {band.title}
                </h3>
                <p className="mt-4 max-w-[52ch] text-[16px] text-muted leading-[1.6]">
                  {band.body}
                </p>
                <ul className="mt-7 border-rule border-t">
                  {band.points.map((point) => (
                    <li
                      className="flex gap-3 border-rule border-b py-3 text-[15px] text-soft"
                      key={point}
                    >
                      <span
                        aria-hidden
                        className="mt-[11px] h-px w-3 shrink-0 bg-rule-strong"
                      />
                      {point}
                    </li>
                  ))}
                </ul>
                <a
                  className="group mt-6 inline-flex items-center gap-2 text-[15px] text-paper underline decoration-rule-strong underline-offset-[0.3em] transition-colors hover:decoration-ember"
                  href={band.link.href}
                  rel={
                    band.link.href.startsWith('http') ? 'noopener' : undefined
                  }
                >
                  {band.link.label}
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform duration-200 ease-out-expo group-hover:translate-x-0.5"
                  />
                </a>
                {band.extra ? (
                  <a
                    className="mt-6 ml-6 inline-flex items-center text-[15px] text-muted underline decoration-rule underline-offset-[0.3em] transition-colors hover:text-paper hover:decoration-rule-strong"
                    href={band.extra.href}
                  >
                    {band.extra.label}
                  </a>
                ) : null}
              </div>
              <div className={`min-w-0 ${i % 2 === 1 ? 'lg:order-1' : ''}`}>
                {band.visual}
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
