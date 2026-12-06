import type { Metadata } from 'next';
import Link from 'next/link';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { UrlChecker } from '@/components/tools/url-checker';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'URL checker: status, speed, SEO and security headers',
  description:
    'Free URL checker: test any public page for status code, redirects, response time, title and meta tags, social previews and security headers.',
  path: '/tools/url-checker',
});

const FAQ = [
  {
    q: 'What does the URL checker test?',
    a: 'It requests the page once, follows its redirects and reports the status code of every hop, the response time, the title, description and canonical, the Open Graph and X card tags that decide how a shared link looks, and the security headers the server sends, such as HSTS and Content-Security-Policy.',
  },
  {
    q: 'Why does my page redirect more than once?',
    a: 'Common causes are an http to https redirect followed by a www to non-www redirect, or a missing trailing slash. Each hop adds a round trip, so link to the final address and let the server send one permanent redirect at most.',
  },
  {
    q: 'Which security headers should a website send?',
    a: 'At least Strict-Transport-Security, so browsers always use HTTPS, X-Content-Type-Options: nosniff, and a Content-Security-Policy plus X-Frame-Options (or a frame-ancestors rule) against clickjacking. The checker shows which of these four are set.',
  },
  {
    q: 'Do you keep the addresses I check?',
    a: 'No. The address is fetched once to produce the report and is not stored. Only public addresses can be checked; private networks and local addresses are refused.',
  },
];

export default function UrlCheckerPage() {
  return (
    <ToolPage
      lede="Check any public page: does it answer, how fast, where does it redirect, what do search engines and social networks see, and which security headers are set."
      path="/tools/url-checker"
      title="URL checker"
    >
      <UrlChecker />
      <ToolFaq faq={FAQ}>
        For a full grade with fixes, including structured data, AI crawler
        access and llms.txt, use the{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/tools/seo-checker"
        >
          SEO and AI readiness checker
        </Link>
        .
      </ToolFaq>
    </ToolPage>
  );
}
