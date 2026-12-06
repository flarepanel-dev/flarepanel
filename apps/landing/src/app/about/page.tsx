import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { Nav } from '@/components/nav';
import { Container } from '@/components/ui';
import { breadcrumbs, ORGANIZATION_ID, pageMetadata } from '@/lib/seo';
import { site } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'About FlarePanel: open-source analytics on Cloudflare',
  description:
    'Who makes FlarePanel, where it comes from, how it is built on Cloudflare, how we handle data, and how to reach us or follow the project.',
  path: '/about',
});

const linkClass = 'text-ember underline underline-offset-2';

export default function AboutPage() {
  return (
    <>
      <Nav />
      <main className="border-rule border-t" id="main">
        <Container className="py-16 sm:py-20">
          <article className="max-w-[72ch]">
            <h1 className="display text-[44px] sm:text-[60px]">
              About FlarePanel
            </h1>
            <p className="mt-5 text-[18px] text-soft leading-[1.6]">
              FlarePanel is open-source web and product analytics that runs
              entirely on Cloudflare. It is built and run by a small independent
              team, the FlarePanel team, and the code is public under the AGPL.
            </p>

            <div className="legal-body blog-body mt-10">
              <h2>What we make</h2>
              <p>
                One script tag gives you realtime visitors, sources, pages,
                funnels, retention, session replay, revenue and AI crawler
                tracking, with no cookies. An AI chat answers questions about
                your data on your own OpenAI or Anthropic key, and a built-in
                MCP server lets tools like Claude and Cursor query it. You can
                use the hosted service at{' '}
                <a className={linkClass} href={site.signUp}>
                  dashboard.flarepanel.dev
                </a>{' '}
                or deploy the same code to your own Cloudflare account.
              </p>

              <h2>Where it comes from</h2>
              <p>
                FlarePanel is an independent fork of{' '}
                <a className={linkClass} href={site.openpanel}>
                  OpenPanel
                </a>
                , taken in November 2026. We rebuilt the backend on Cloudflare
                Workers, Durable Objects, D1, R2 and Queues, and kept
                OpenPanel’s tracking protocol, so its SDKs work with FlarePanel.
                FlarePanel is not affiliated with, sponsored or endorsed by
                OpenPanel or Cloudflare. The full story is in{' '}
                <Link className={linkClass} href="/blog/introducing-flarepanel">
                  Introducing FlarePanel
                </Link>{' '}
                and{' '}
                <Link
                  className={linkClass}
                  href="/blog/how-flarepanel-runs-on-cloudflare"
                >
                  How FlarePanel runs on Cloudflare
                </Link>
                .
              </p>

              <h2>How we handle data</h2>
              <p>
                The FlarePanel script sets no cookies, each project’s events
                live in their own Durable Object, and we do not sell personal
                data or share it for advertising. The details are in the{' '}
                <Link className={linkClass} href="/privacy">
                  privacy policy
                </Link>
                , the{' '}
                <Link className={linkClass} href="/dpa">
                  data processing agreement
                </Link>{' '}
                and the list of{' '}
                <Link className={linkClass} href="/subprocessors">
                  subprocessors
                </Link>
                .
              </p>

              <h2>Free tools</h2>
              <p>
                We publish the checks we use ourselves as{' '}
                <Link className={linkClass} href="/tools">
                  free website tools
                </Link>
                : an SEO and AI readiness checker, an AI crawler checker, a URL
                checker and an IP lookup.
              </p>

              <h2>Contact</h2>
              <ul>
                <li>
                  Email:{' '}
                  <a className={linkClass} href={site.contact}>
                    hello@flarepanel.dev
                  </a>
                </li>
                <li>
                  Code and issues:{' '}
                  <a className={linkClass} href={site.github}>
                    flarepanel-dev/flarepanel on GitHub
                  </a>
                </li>
                <li>
                  News:{' '}
                  <a className={linkClass} href={site.x}>
                    @FlarePanel on X
                  </a>{' '}
                  and the{' '}
                  <a className={linkClass} href={site.youtube}>
                    FlarePanel YouTube channel
                  </a>
                </li>
                <li>
                  Service status:{' '}
                  <a className={linkClass} href={site.status}>
                    status.flarepanel.dev
                  </a>
                </li>
              </ul>
            </div>
          </article>
        </Container>
      </main>
      <Footer />
      <JsonLd data={breadcrumbs([['About', '/about']])} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          url: `${site.url}/about`,
          name: 'About FlarePanel',
          about: { '@id': ORGANIZATION_ID },
          mainEntity: { '@id': ORGANIZATION_ID },
        }}
      />
    </>
  );
}
