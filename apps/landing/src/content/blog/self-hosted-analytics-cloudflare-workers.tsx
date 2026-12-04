import { A, Callout } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'self-hosted-analytics-cloudflare-workers',
  title:
    'Self-hosted analytics on Cloudflare Workers: the open-source options compared',
  description:
    'Which open-source analytics tools run on your own Cloudflare account, what each stores data in, what it tracks and what it costs: FlarePanel, Counterscale, Agent Analytics, and where Cloudflare Web Analytics fits.',
  date: '2026-12-04',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'What analytics can I self-host on Cloudflare Workers?',
      a: 'Open-source options that run entirely on your own Cloudflare account include FlarePanel (AGPL-3.0; full product analytics on Workers, D1, Durable Objects and R2), Counterscale (MIT; pageview analytics on Workers Analytics Engine) and Agent Analytics (MIT; events in D1, read from a CLI or HTTP). Cloudflare Web Analytics is free but is a Cloudflare service, not something you host.',
    },
    {
      q: 'Can I self-host analytics on the Cloudflare Workers Free plan?',
      a: 'Counterscale says it runs on a free or paid account. FlarePanel self-hosting is tested on Workers Paid ($5 a month) today, because its queries and background jobs need more than the Free plan’s 10 ms of CPU per request.',
    },
    {
      q: 'Do I need ClickHouse or Postgres to self-host analytics on Cloudflare?',
      a: 'No. These tools use Cloudflare’s own storage: Workers Analytics Engine (Counterscale), D1 (Agent Analytics), or Durable Objects, D1 and R2 (FlarePanel). There is no database server to run.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> three open-source tools run entirely on
        your own Cloudflare account: FlarePanel for full product analytics
        (events, funnels, retention, replay), Counterscale for simple pageview
        stats, and Agent Analytics for events you query from a CLI. Pick by how
        much you need to track; all three avoid running a database server.
      </Callout>

      <p>
        Most self-hosted analytics assumes a server with a database: Plausible
        runs on Postgres and ClickHouse, Umami on its own database, PostHog on a
        whole stack of services. Cloudflare Workers flips that: no machine to
        patch, storage that is part of the platform, and a bill that follows
        traffic. This page compares the tools built for it. Facts come from each
        project’s own README, checked on 4 December 2026.
      </p>

      <h2>The options side by side</h2>
      <table>
        <thead>
          <tr>
            <th />
            <th>FlarePanel</th>
            <th>Counterscale</th>
            <th>Agent Analytics</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Licence</td>
            <td>AGPL-3.0 (SDKs MIT)</td>
            <td>MIT</td>
            <td>MIT</td>
          </tr>
          <tr>
            <td>Stores data in</td>
            <td>Durable Objects, D1, R2</td>
            <td>Workers Analytics Engine, R2 for long-term</td>
            <td>D1 (or SQLite off Cloudflare)</td>
          </tr>
          <tr>
            <td>Tracks</td>
            <td>
              Pageviews, custom events, funnels, retention, profiles, session
              replay, revenue, AI crawlers
            </td>
            <td>Pageviews, referrers, UTM sources</td>
            <td>Pageviews and custom events, errors, vitals</td>
          </tr>
          <tr>
            <td>How you read it</td>
            <td>Dashboard, AI chat, MCP server, API</td>
            <td>Dashboard</td>
            <td>CLI and HTTP</td>
          </tr>
          <tr>
            <td>Workers plan</td>
            <td>Paid ($5 a month) today</td>
            <td>Free or Paid</td>
            <td>Not stated</td>
          </tr>
          <tr>
            <td>Hosted option</td>
            <td>Yes, free up to 3,000 events a month</td>
            <td>No</td>
            <td>Yes</td>
          </tr>
        </tbody>
      </table>
      <p>
        Sources:{' '}
        <A href="https://github.com/benvinegar/counterscale">
          Counterscale README
        </A>
        ,{' '}
        <A href="https://github.com/Agent-Analytics/agent-analytics">
          Agent Analytics README
        </A>
        , <A href="https://docs.flarepanel.dev/self-hosting">FlarePanel docs</A>
        .
      </p>

      <h2>Counterscale: the smallest setup</h2>
      <p>
        Counterscale counts pageviews with Workers Analytics Engine and is easy
        to deploy and keep. Analytics Engine keeps 90 days, so Counterscale
        shows the last 90 days and can store older data as Apache Arrow files in
        R2. Pick it when you want a privacy-friendly view of traffic and sources
        and nothing else. Our{' '}
        <A href="/compare/counterscale">Counterscale comparison</A> goes into
        more detail.
      </p>

      <h2>Agent Analytics: events for scripts and agents</h2>
      <p>
        Agent Analytics stores events in your own D1 database and is read from a
        CLI or over HTTP rather than a dashboard. It also runs off Cloudflare
        with SQLite. Pick it when the reader is a script or an AI agent, not a
        person.
      </p>

      <h2>FlarePanel: product analytics without servers</h2>
      <p>
        FlarePanel is an open-source fork of OpenPanel rebuilt for Cloudflare.
        Each project’s events live in its own Durable Object, accounts and
        settings in D1, and the raw event archive and session replays in R2, so
        there is no ClickHouse or Postgres to run. You get funnels, retention,
        user profiles, session replay, revenue, AI crawler tracking, an AI
        assistant on your own key and an MCP server.{' '}
        <A href="/blog/how-flarepanel-runs-on-cloudflare">
          How it runs on Cloudflare
        </A>{' '}
        explains the design, and{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/costs">
          the cost page
        </A>{' '}
        works through what it costs at 1M and 10M events.
      </p>
      <p>
        The honest limits: self-hosting is tested on Workers Paid, and one
        project is one Durable Object, so a single very large project meets that
        object’s write limit before a ClickHouse cluster would.
      </p>

      <h2>Where Cloudflare Web Analytics fits</h2>
      <p>
        Cloudflare Web Analytics is free and cookieless, but it is a Cloudflare
        service rather than code you host, and it has no custom events, UTM
        reports or funnels. Many sites keep it for Core Web Vitals and add one
        of the tools above.{' '}
        <A href="/blog/cloudflare-web-analytics-alternative">
          What to add to Cloudflare Web Analytics
        </A>{' '}
        covers that setup.
      </p>

      <h2>Try it</h2>
      <p>
        Deploy FlarePanel to your own account with the{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/deploy">
          Deploy to Cloudflare buttons
        </A>
        , or start on the hosted{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">Free plan</A>{' '}
        (3,000 events a month, no card) and move later: the SDK setup is the
        same either way.
      </p>
    </>
  );
}
