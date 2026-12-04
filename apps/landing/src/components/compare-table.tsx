import { ArrowRight, Check, Minus } from 'lucide-react';
import { Container, SectionHeading, TextLink } from './ui';
import {
  COMPARE_ROWS,
  COMPARISONS,
  type Fact,
  FLAREPANEL,
  type RowKey,
} from '@/lib/compare';

// The homepage shows the rows an evaluator asks first; every competitor
// value comes from lib/compare.ts, where each fact carries its source.
const ROWS: RowKey[] = [
  'free',
  'price',
  'cookies',
  'license',
  'selfHost',
  'replay',
  'ai',
  'mcp',
];
const RIVALS = ['posthog', 'plausible', 'google-analytics'] as const;

function Cell({ fact, ours }: { fact: Fact | undefined; ours?: boolean }) {
  if (!fact) {
    return <span className="text-faint">Not confirmed</span>;
  }
  if (fact.value === true) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Check
          aria-hidden
          className={`size-4 ${ours ? 'text-up' : 'text-soft'}`}
          strokeWidth={2.25}
        />
        <span className="sr-only">Yes</span>
      </span>
    );
  }
  if (fact.value === false) {
    return (
      <span className="inline-flex items-center gap-1.5 text-faint">
        <Minus aria-hidden className="size-4" />
        <span className="sr-only">No</span>
      </span>
    );
  }
  return <span>{fact.value}</span>;
}

export function CompareTable() {
  const rivals = RIVALS.map((slug) =>
    COMPARISONS.find((c) => c.slug === slug)
  ).filter((c) => c !== undefined);
  const checked = rivals[0]?.checked;
  const labels = Object.fromEntries(COMPARE_ROWS.map((r) => [r.key, r.label]));

  return (
    <section
      aria-labelledby="compare-title"
      className="border-rule border-t py-24 sm:py-32"
      id="compare"
    >
      <Container>
        <SectionHeading id="compare-title" title="How it compares.">
          <p>
            Facts from each company’s own pages, with sources on every{' '}
            <TextLink href="/compare">comparison page</TextLink>. Prices change:
            check before you decide.
          </p>
        </SectionHeading>
        <div className="relative -mx-5 mt-14 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[760px] border-collapse text-left text-[14.5px]">
            <caption className="sr-only">
              FlarePanel compared with PostHog, Plausible and Google Analytics
            </caption>
            <thead>
              <tr className="border-rule border-b">
                <th className="w-[24%] py-4 pr-4 font-normal" scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                <th
                  className="w-[22%] rounded-t-xl border-rule border-x border-t bg-panel px-5 py-4 font-semibold text-[15px] text-paper"
                  scope="col"
                >
                  FlarePanel
                </th>
                {rivals.map((rival) => (
                  <th
                    className="w-[18%] px-5 py-4 font-medium text-[15px] text-soft"
                    key={rival.slug}
                    scope="col"
                  >
                    <a
                      className="group inline-flex items-center gap-1.5 transition-colors hover:text-paper"
                      href={`/compare/${rival.slug}`}
                    >
                      {rival.name}
                      <ArrowRight
                        aria-hidden
                        className="size-3.5 text-faint transition-transform duration-200 ease-out-expo group-hover:translate-x-0.5 group-hover:text-ember"
                      />
                    </a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((key, i) => (
                <tr className="border-rule border-b" key={key}>
                  <th
                    className="py-3.5 pr-4 font-normal text-muted"
                    scope="row"
                  >
                    {labels[key]}
                  </th>
                  <td
                    className={`border-rule border-x bg-panel px-5 py-3.5 text-paper ${
                      i === ROWS.length - 1 ? 'border-b' : ''
                    }`}
                  >
                    <Cell fact={FLAREPANEL[key]} ours />
                  </td>
                  {rivals.map((rival) => (
                    <td className="px-5 py-3.5 text-soft" key={rival.slug}>
                      <Cell fact={rival.facts[key]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[13.5px] text-faint">
          <span>Competitor facts checked on {checked}.</span>
          <a
            className="group inline-flex items-center gap-2 text-[15px] text-paper underline decoration-rule-strong underline-offset-[0.3em] transition-colors hover:decoration-ember"
            href="/compare"
          >
            All comparisons
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-200 ease-out-expo group-hover:translate-x-0.5"
            />
          </a>
        </div>
      </Container>
    </section>
  );
}
