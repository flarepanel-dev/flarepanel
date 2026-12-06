// Per-page metadata. Next.js replaces (does not merge) a parent's
// openGraph and twitter objects, so a page that sets only a title and
// description inherits the home page's og:url, og:title and card. Every
// page builds its metadata here instead, so og:url always equals the
// canonical and the share card matches the page.

import type { Metadata } from 'next';
import { site } from './site';

export interface PageSeo {
  /** Full title as shown in results; keep it 30 to 60 characters. */
  title: string;
  /** Keep it 110 to 155 characters so results do not cut it off. */
  description: string;
  /** Path from the site root, such as "/tools". */
  path: string;
  keywords?: string[];
  /** Shorter title for share cards; defaults to `title`. */
  shareTitle?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  /** Extra <link rel="alternate"> types, such as the RSS feed. */
  alternateTypes?: Record<string, string>;
}

export function pageMetadata(page: PageSeo): Metadata {
  const url = page.path === '/' ? `${site.url}/` : `${site.url}${page.path}`;
  const shareTitle = page.shareTitle ?? page.title;
  return {
    title: { absolute: page.title },
    description: page.description,
    keywords: page.keywords,
    alternates: {
      canonical: page.path,
      types: page.alternateTypes,
    },
    openGraph: {
      type: page.type ?? 'website',
      url,
      siteName: site.name,
      locale: 'en_US',
      title: shareTitle,
      description: page.description,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: shareTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@FlarePanel',
      title: shareTitle,
      description: page.description,
      images: ['/og.png'],
    },
    robots: page.noindex ? { index: false } : undefined,
  };
}

/** schema.org BreadcrumbList from [name, path] pairs, home first. */
export function breadcrumbs(items: [name: string, path: string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'] as const, ...items].map(
      ([name, path], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        item: path === '/' ? `${site.url}/` : `${site.url}${path}`,
      })
    ),
  };
}

export const ORGANIZATION_ID = `${site.url}/#organization`;
export const WEBSITE_ID = `${site.url}/#website`;

/** Who runs the site; in the layout so every page can point at it by @id. */
export const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: site.name,
      url: site.url,
      logo: `${site.url}/logo.png`,
      sameAs: [site.github, site.x, site.youtube],
      email: 'hello@flarepanel.dev',
    },
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      name: site.name,
      url: site.url,
      publisher: { '@id': ORGANIZATION_ID },
    },
  ],
};
