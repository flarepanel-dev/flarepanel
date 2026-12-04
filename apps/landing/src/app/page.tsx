import type { Metadata } from 'next';
import { CompareTable } from '@/components/compare-table';
import { DropIn } from '@/components/drop-in';
import { Faq } from '@/components/faq';
import { Facts, Features } from '@/components/features';
import { ClosingCta, Footer } from '@/components/footer';
import { Hero } from '@/components/hero';
import { HowItWorks } from '@/components/how-it-works';
import { Nav } from '@/components/nav';
import { ProductTour } from '@/components/product/product-tour';
import { RunOptions } from '@/components/run-options';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': '/blog/rss.xml' },
  },
};

// Who we are and what the product is, for search engines and AI answers.
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${site.url}/#organization`,
      name: site.name,
      url: site.url,
      logo: `${site.url}/logo.png`,
      sameAs: [site.github, site.x, site.youtube],
      email: 'hello@flarepanel.dev',
    },
    {
      '@type': 'WebSite',
      '@id': `${site.url}/#website`,
      name: site.name,
      url: site.url,
      publisher: { '@id': `${site.url}/#organization` },
    },
    {
      '@type': 'SoftwareApplication',
      name: site.name,
      url: site.url,
      description: site.description,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'Web analytics',
      operatingSystem: 'Web',
      license: 'https://www.gnu.org/licenses/agpl-3.0.html',
      isAccessibleForFree: true,
      offers: [
        {
          '@type': 'Offer',
          name: 'Free plan',
          description: '3,000 events a month, every feature, no card',
          price: '0',
          priceCurrency: 'USD',
          url: `${site.url}/pricing`,
        },
        {
          '@type': 'Offer',
          name: 'Paid plans',
          description: 'From 5,000 events a month, every feature',
          price: '1',
          priceCurrency: 'USD',
          url: `${site.url}/pricing`,
        },
      ],
      publisher: { '@id': `${site.url}/#organization` },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <Facts />
        <ProductTour />
        <Features />
        <DropIn />
        <CompareTable />
        <HowItWorks />
        <RunOptions />
        <Faq />
        <ClosingCta />
      </main>
      <Footer />
      <script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        type="application/ld+json"
      />
    </>
  );
}
