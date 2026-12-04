# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

The marketing site (`apps/landing`) uses the same stack as OpenPanel's
marketing app: Next.js 16 (App Router), React 19,
Tailwind CSS v4, Geist, Framer Motion and lucide icons, deployed to Cloudflare
Workers with `@opennextjs/cloudflare`. Docs (Fumadocs, like OpenPanel) can be
added to the same app later. The product itself is the dashboard
(`apps/start`, TanStack Start on Workers) and the API (`apps/worker`).

## Users

Primary: developers and startup teams (engineers, technical founders)
choosing web and product analytics. They care that it runs on Cloudflare, is
open source, works with OpenPanel SDKs they may already use, and stays cheap.

Secondary: people who want to self-host on their own Cloudflare account, and
less technical teammates (marketers, founders) who read the dashboards.

## Product Purpose

FlarePanel is open-source web and product analytics (traffic, events,
funnels, retention, profiles, an AI assistant) that runs entirely on
Cloudflare's own services: Workers, D1, Durable Objects, R2 and Queues. No
servers or databases to run. Success: a team signs up or deploys, adds the
SDK, and sees its analytics without managing infrastructure.

## Positioning

The only OpenPanel-compatible analytics that is Cloudflare-native end to end:
events are received at the edge closest to the visitor, data stays on
Cloudflare, cost is pay-per-use instead of always-on ClickHouse servers, and
the same open-source code runs hosted or on your own Cloudflare account.

## Operating Context

- Hosted dashboard: https://dashboard.flarepanel.dev (sign-up works).
- API: https://api.flarepanel.dev.
- Source: https://github.com/flarepanel-dev/flarepanel (AGPL-3.0; SDKs MIT).
- Tracking uses OpenPanel's protocol, so OpenPanel SDKs work with a
  FlarePanel URL; FlarePanel's own SDK packages and the `op1.js` script are
  served from flarepanel.dev / npm once published.

## Capabilities and Constraints

- Availability today: **live**. Sign-ups are open on the hosted Cloud;
  tracking, dashboards, session replay, funnels, retention, profiles, the AI
  chat (own OpenAI/Anthropic key), the MCP server and AI crawler tracking all
  work. Self-hosting works on your own Cloudflare account (Workers Paid) or
  with Docker.
- Pricing (hosted): a permanent **Free plan of 3,000 events a month**, every
  feature, no card; paid plans by event volume from $1 a month (5,000
  events), every feature on every plan; a 30-day trial on sign-up, after
  which the workspace moves to Free unless a plan is chosen. Paid through
  Polar. Self-hosting is free (you pay Cloudflare or your server).
- Data region choice is not offered yet on the hosted Cloud ("No EU-only
  option yet"); self-hosted data stays in your own account.
- Fork of OpenPanel: credit it, never imply endorsement or affiliation, and
  never use OpenPanel's name or logo as FlarePanel branding. Not affiliated
  with Cloudflare either.

## Brand Commitments

- Name: FlarePanel (one word, capital F and P); domain flarepanel.dev.
- Brand kit v2 "Photon" in `brand/` (guide: `brand/README.md`, values:
  `brand/tokens.json`, files built by `brand/scripts/build.ts`): a solid
  panel whose cells rise in a lit staircase while the top step breaks away
  as the flare. Cool ink neutrals; three warm lights with one job each:
  Ember `#FF6A4D` data, links and focus; Spark `#FFB547` live; Flare
  `#FF3D6E` only inside the logo and data-bar gradient. No warm fills on buttons or backgrounds; down/negative is its own
  crimson. Geist across the website and the dashboard. Chosen on 2026-11-26
  after four rounds of logo directions.
- A dark-background marketing site that matches the dark dashboard and looks
  clearly different from openpanel.dev.

## Evidence on Hand

- Real: the product itself, the open-source repository, the brand kit, the
  architecture (https://docs.flarepanel.dev/self-hosting/architecture).
- Real and citable: the pricing page, the comparison facts in
  `apps/landing/src/lib/compare.ts` (sourced, dated), the docs.
- Absent and must not be fabricated: customers, logos, testimonials, usage
  numbers, GitHub star counts, benchmarks, press, compliance certifications.

## Product Principles

1. Cloudflare-native end to end: no always-on servers.
2. Open source and compatible: the same code hosted or self-hosted, OpenPanel
   SDKs keep working.
3. Pay for what you use, and keep costs predictable.
4. Your data, your region.
5. Honest about what is ready and what is coming.
