import type { Metadata } from 'next';
import Link from 'next/link';
import { SeoChecker } from '@/components/tools/seo-checker';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Free SEO and AI readiness checker for any page',
  description:
    'Check any page for about 40 SEO and AI search issues: titles, canonicals, structured data, llms.txt, AI crawler access, speed and security. Free.',
  path: '/tools/seo-checker',
  keywords: [
    'SEO checker',
    'free SEO audit',
    'AI SEO checker',
    'AI readiness checker',
    'GEO checker',
    'llms.txt checker',
    'website SEO test',
    'structured data checker',
  ],
});

const FAQ = [
  {
    q: 'What does the SEO and AI readiness checker test?',
    a: 'About 40 things on one page, in eight groups: search basics (status, title, description, canonical, noindex, H1, language, viewport), crawling (robots.txt, Googlebot access, sitemap), AI readiness (AI search crawlers, llms.txt, snippet rules, semantic HTML, heading order), social previews, structured data, speed, security headers and content.',
  },
  {
    q: 'What is AI readiness?',
    a: 'Whether assistants such as ChatGPT, Claude and Perplexity can find, read and quote the page. That depends on robots.txt letting their search crawlers in, on clean HTML they can split into sections, on structured data that says what the page is, and on an llms.txt file that points them to your best pages.',
  },
  {
    q: 'How is the score calculated?',
    a: 'Each graded check counts as 1 when it passes, 0.5 for a warning and 0 when it fails, and the score is the average out of 100. Notes, such as whether AI training crawlers are blocked, are shown but not scored, because that is a choice rather than an error.',
  },
  {
    q: 'Does it check my whole site?',
    a: 'No, one page at a time, plus the site files that apply to every page: robots.txt, llms.txt, the sitemap and the plain-HTTP redirect. Check your home page first, then the pages you most want to rank or be cited.',
  },
  {
    q: 'Is JavaScript run?',
    a: 'No. The checker reads the HTML the server sends, which is what most AI crawlers see too, since they do not run JavaScript. If your content only appears after scripts run, crawlers may see an empty page.',
  },
  {
    q: 'Do you keep the pages I check?',
    a: 'No. The address is fetched once to build the report and is not stored. Only public addresses can be checked, and each visitor can run six checks a minute.',
  },
];

export default function SeoCheckerPage() {
  return (
    <ToolPage
      lede="Grade any page the way search engines and AI assistants read it: about 40 checks covering titles, canonicals, structured data, AI crawler access, llms.txt, speed and security, each with the fix. Free, no sign-up, and we don't keep what you check."
      path="/tools/seo-checker"
      title="SEO and AI readiness checker"
    >
      <SeoChecker />
      <ToolFaq faq={FAQ}>
        Want to go deeper? Read{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/blog/seo-ai-readiness-checklist"
        >
          the SEO and AI readiness checklist behind these checks
        </Link>
        , or check one bot at a time with the{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/tools/ai-crawler-checker"
        >
          AI crawler checker
        </Link>
        .
      </ToolFaq>
    </ToolPage>
  );
}
