import type { Metadata } from 'next';
import Link from 'next/link';
import { AiCrawlerChecker } from '@/components/tools/ai-crawler-checker';
import { ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'AI crawler checker: is GPTBot or ClaudeBot blocked?',
  description:
    'Free robots.txt check: see whether GPTBot, ClaudeBot, PerplexityBot, Google-Extended and other AI crawlers may visit any site. No sign-up.',
  path: '/tools/ai-crawler-checker',
  keywords: [
    'AI crawler checker',
    'robots.txt checker',
    'is GPTBot blocked',
    'ClaudeBot robots.txt',
    'check AI bots robots.txt',
    'Google-Extended',
    'PerplexityBot',
  ],
});

const FAQ = [
  {
    q: 'How do I check if my site blocks GPTBot or ClaudeBot?',
    a: 'Enter your domain above. The checker reads your robots.txt and applies the same matching rules the crawlers use (RFC 9309): a bot follows the groups that name it, or the rules for all bots when none do, and the longest matching rule wins.',
  },
  {
    q: 'What does “partly blocked” mean?',
    a: 'The bot may fetch your home page, but at least one path is disallowed for it, for example /admin or /drafts. The paths are listed next to the bot.',
  },
  {
    q: 'What if my site has no robots.txt?',
    a: 'If the server answers with a 4xx status, crawlers treat that as “everything allowed”. If it answers with a server error or not at all, well-behaved crawlers wait and try again before crawling.',
  },
  {
    q: 'Does blocking a crawler in robots.txt stop it?',
    a: 'Only if it chooses to follow robots.txt; the file is a request, not a lock. To see which bots really visit, track them at the edge or on your server. On Cloudflare you can also enforce a block with AI Crawl Control.',
  },
  {
    q: 'Do you keep the domains I check?',
    a: 'No. The domain is used once to fetch its robots.txt and is not stored.',
  },
];

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
};

export default function AiCrawlerCheckerPage() {
  return (
    <ToolPage
      lede="See which AI crawlers your robots.txt lets in: training bots like GPTBot and ClaudeBot, AI search bots like OAI-SearchBot and PerplexityBot, and the fetches people trigger from ChatGPT and Claude. Free, no sign-up, and we don't keep what you check."
      path="/tools/ai-crawler-checker"
      title="AI crawler checker"
    >
      <AiCrawlerChecker />

      <section className="mt-20 max-w-[72ch]">
        <h2 className="font-semibold text-[26px] text-paper tracking-[-0.02em]">
          Questions
        </h2>
        <dl className="mt-6 grid gap-6">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <dt className="font-medium text-[17px] text-paper">{q}</dt>
              <dd className="mt-2 text-[16px] text-muted leading-[1.65]">
                {a}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-[16px] text-muted leading-[1.65]">
          Deciding what to allow? Read{' '}
          <Link
            className="text-ember underline underline-offset-2"
            href="/blog/block-or-allow-ai-crawlers"
          >
            which AI bots to block or allow
          </Link>{' '}
          and{' '}
          <Link
            className="text-ember underline underline-offset-2"
            href="/blog/track-ai-crawlers"
          >
            how to see which AI crawlers visit your site
          </Link>
          .
        </p>
      </section>
      <script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        type="application/ld+json"
      />
    </ToolPage>
  );
}
