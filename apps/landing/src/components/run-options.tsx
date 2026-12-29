import { ArrowRight, Check } from 'lucide-react';
import { Container, SectionHeading, TextLink } from './ui';
import { site } from '@/lib/site';

const OPTIONS = [
  {
    name: 'FlarePanel Cloud',
    status: 'Free plan',
    live: true,
    body: 'We run it for you. Create an account, add a project, paste the SDK snippet.',
    points: [
      '3,000 events a month free, every feature except history imports',
      'Nothing to install or keep running',
      'Paid plans by volume, from $1 a month',
    ],
    cta: { label: 'Start free', href: site.signUp },
  },
  {
    name: 'Self-hosted',
    status: 'Cloudflare or Docker',
    live: true,
    body: 'Deploy the same code to your own Cloudflare account, or run it with Docker on your own server.',
    points: [
      'Your data never leaves your account',
      'You pay Cloudflare or your server, nothing to us',
      'Same open-source code as the hosted version',
    ],
    cta: {
      label: 'Choose how to self-host',
      href: `${site.docs}/self-hosting`,
    },
  },
] as const;

const ROWS = [
  ['Who runs it', 'We do', 'You do, on Cloudflare or your own server'],
  [
    'Where data lives',
    'Our Cloudflare account',
    'Never leaves your account or server',
  ],
  [
    'How you pay',
    'Free to 3,000 events a month, then from $1',
    'Cloudflare per use, or your server',
  ],
  ['The code', 'Open source', 'The same open-source code'],
] as const;

export function RunOptions() {
  return (
    <section
      aria-labelledby="run-title"
      className="border-rule border-t py-24 sm:py-32"
      id="run"
    >
      <Container>
        <SectionHeading
          id="run-title"
          title="Run it on our Cloudflare, or on yours."
        >
          <p>
            One codebase. Start free on FlarePanel Cloud, or self-host it on
            your own Cloudflare account or with Docker. Your SDK setup stays the
            same either way, so you can move later.
          </p>
        </SectionHeading>
        <div className="mt-14 grid gap-4 md:hidden">
          {OPTIONS.map((option, i) => (
            <div
              className={`rounded-2xl border p-6 ${i === 0 ? 'border-rule-strong bg-panel' : 'border-rule'}`}
              key={option.name}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-[20px] tracking-[-0.015em]">
                  {option.name}
                </h3>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-up/30 bg-up/10 px-2.5 py-0.5 text-[12px] text-paper">
                  <span aria-hidden className="size-1.5 rounded-full bg-up" />
                  {option.status}
                </span>
              </div>
              <p className="mt-2 text-[14.5px] text-muted leading-[1.55]">
                {option.body}
              </p>
              <dl className="mt-5 border-rule border-t">
                {ROWS.map(([label, cloud, own]) => (
                  <div className="border-rule border-b py-3" key={label}>
                    <dt className="text-[13px] text-faint">{label}</dt>
                    <dd className="mt-0.5 text-[14.5px] text-paper">
                      {i === 0 ? cloud : own}
                    </dd>
                  </div>
                ))}
              </dl>
              <a
                className={`mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[9px] px-[18px] font-medium text-[15px] transition-colors ${
                  i === 0
                    ? 'bg-paper text-ink hover:bg-paper-hover'
                    : 'border border-rule-strong text-paper hover:bg-raised'
                }`}
                href={option.cta.href}
                rel={
                  option.cta.href.startsWith('http') ? 'noopener' : undefined
                }
              >
                {option.cta.label}
                <ArrowRight aria-hidden className="size-4" />
              </a>
            </div>
          ))}
        </div>
        <div className="mt-14 hidden overflow-hidden rounded-2xl border border-rule md:block">
          <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="border-rule border-b p-5 sm:p-7" />
            {OPTIONS.map((option, i) => (
              <div
                className={`border-rule border-b border-l p-5 sm:p-7 ${i === 0 ? 'bg-panel' : ''}`}
                key={option.name}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-[19px] tracking-[-0.015em] sm:text-[22px]">
                    {option.name}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] ${
                      option.live
                        ? 'border-up/30 bg-up/10 text-paper'
                        : 'border-chart-spark/30 bg-chart-spark/10 text-soft'
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`size-1.5 rounded-full ${option.live ? 'bg-up' : 'border border-chart-spark'}`}
                    />
                    {option.status}
                  </span>
                </div>
                <p className="mt-2 text-[14px] text-muted leading-[1.55]">
                  {option.body}
                </p>
              </div>
            ))}
            {ROWS.map(([label, cloud, own]) => [
              <div
                className="border-rule border-b p-5 text-[14.5px] text-muted sm:px-7"
                key={`${label}-l`}
              >
                {label}
              </div>,
              <div
                className="flex items-start gap-2.5 border-rule border-b border-l bg-panel p-5 text-[14.5px] text-paper sm:px-7"
                key={`${label}-c`}
              >
                <Check
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-up"
                  strokeWidth={2.25}
                />
                {cloud}
              </div>,
              <div
                className="flex items-start gap-2.5 border-rule border-b border-l p-5 text-[14.5px] text-soft sm:px-7"
                key={`${label}-o`}
              >
                <Check
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-soft"
                  strokeWidth={2.25}
                />
                {own}
              </div>,
            ])}
            <div className="p-5 sm:p-7" />
            <div className="border-rule border-l bg-panel p-5 sm:p-7">
              <a
                className="inline-flex h-11 items-center gap-2 rounded-[9px] bg-paper px-[18px] font-medium text-[15px] text-ink transition-colors hover:bg-paper-hover"
                href={OPTIONS[0].cta.href}
              >
                {OPTIONS[0].cta.label}
                <ArrowRight aria-hidden className="size-4" />
              </a>
            </div>
            <div className="border-rule border-l p-5 sm:p-7">
              <a
                className="inline-flex h-11 items-center gap-2 rounded-[9px] border border-rule-strong px-[18px] font-medium text-[15px] text-paper transition-colors hover:bg-raised"
                href={OPTIONS[1].cta.href}
                rel="noopener"
              >
                {OPTIONS[1].cta.label}
                <ArrowRight aria-hidden className="size-4" />
              </a>
            </div>
          </div>
        </div>
        <p className="mt-6 max-w-[72ch] text-[14.5px] text-muted leading-[1.6]">
          Startup? Cloudflare for Startups gives up to $350k in credits, and
          they cover the Workers, Durable Objects, D1, Queues and R2 that
          self-hosted FlarePanel runs on.{' '}
          <TextLink href="/blog/cloudflare-startup-credits-analytics">
            How the credits apply
          </TextLink>
        </p>
      </Container>
    </section>
  );
}
