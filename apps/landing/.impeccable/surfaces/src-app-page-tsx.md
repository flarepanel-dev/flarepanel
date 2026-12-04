---
version: 2
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

## Scope

flarepanel.dev marketing landing page (`apps/landing`). Mode: Persuade. Audience: developers and startup teams choosing web + product analytics, and the technical lead who has to justify the choice to a team. Primary action: **Start free** (hosted sign-up, Free plan 3,000 events a month, no card). Secondary: **Live demo** (our own read-only dashboard). GitHub lives in the nav. Proof: the product itself (labelled sample data), the public live dashboard, sourced comparison facts, open-source code, docs. No customers, logos, testimonials, usage numbers, star counts or certifications exist; none are shown.

Scene: an engineer evaluating tools at their desk late in the day, next to a dark IDE and the dark FlarePanel dashboard; then the same page forwarded to a lead who scans it for "what is it, what does it cost, can we trust it".

## Direction contract (v2, 4 Dec 2026: enterprise upgrade inside the Photon world)

THESIS: The product is the proof, presented with the composure of an enterprise tool. The page opens on the dashboard itself under a category headline, then answers the evaluator's questions in order: what it is, what it does that others don't, how fast to install, how it compares, how it runs, what it costs, who to contact.

OWN-WORLD: unchanged Photon (DESIGN.md): ink ground, tonal panels, 1px rules, Ember data/interaction, Spark live, Flare only in the light; Geist 700 at -0.045em; Geist Mono only for data and code; paper primary buttons; one stage drop under the hero frame.

STORY: Hero (category claim, Start free + Live demo, plan microline) → hero dashboard → honest facts strip → product tour → three feature bands with real UI fragments (AI crawlers, MCP, privacy) → install in minutes (script tag first) → comparison table (sourced facts) → how it runs on Cloudflare → hosted vs self-hosted with the Free plan → FAQ → closing CTA (Start free + contact) → trust footer.

FIRST VIEWPORT: Nav (logo, Product / Features / Pricing / Compare / Docs / Blog; GitHub icon, Sign in, paper "Start free"). Left: headline. Right: lede, CTAs, microline. The dashboard frame bleeds off the fold.

REMOVED: the live widgets section (small public numbers and referrer names undercut credibility); the live dashboard stays one click away from the hero.

FINISH: unreviewed and undocumented is unfinished.

## Unresolved

- A /security page on flarepanel.dev (docs has a vulnerability-reporting page only).
- Social proof: add real quotes or logos only when users give permission.
