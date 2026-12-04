// AI crawler access checker: reads a site's robots.txt and says, for each
// known AI crawler, whether it may fetch the home page and whether any part
// of the site is closed to it. Matching follows RFC 9309 (the Robots
// Exclusion Protocol): the crawler uses the groups that name its product
// token, or the `*` groups when none do; the longest matching rule wins and
// Allow wins a tie; `*` matches any characters and `$` anchors the end.

import {
  assertPublicUrl,
  BlockedUrlError,
  safeFetch,
} from '@flarepanel/shared/server';
import type { CoreConfig } from '../../../config';
import type { Logger } from '../../../logger';
import { getClientIpFromHeaders } from '../../../shared/get-client-ip';
import { checkRateLimit } from './rate-limit';

const TIMEOUT_MS = 6000;
/** RFC 9309 asks crawlers to parse at least 500 KiB. */
const MAX_ROBOTS_BYTES = 512 * 1024;
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 10;

export type CrawlerPurpose =
  | 'training'
  | 'ai-search'
  | 'user-fetch'
  | 'search-engine';

export interface KnownCrawler {
  token: string;
  owner: string;
  purpose: CrawlerPurpose;
}

/** Product tokens as their operators document them for robots.txt. */
export const KNOWN_CRAWLERS: KnownCrawler[] = [
  { token: 'GPTBot', owner: 'OpenAI', purpose: 'training' },
  { token: 'OAI-SearchBot', owner: 'OpenAI', purpose: 'ai-search' },
  { token: 'ChatGPT-User', owner: 'OpenAI', purpose: 'user-fetch' },
  { token: 'ClaudeBot', owner: 'Anthropic', purpose: 'training' },
  { token: 'Claude-SearchBot', owner: 'Anthropic', purpose: 'ai-search' },
  { token: 'Claude-User', owner: 'Anthropic', purpose: 'user-fetch' },
  { token: 'PerplexityBot', owner: 'Perplexity', purpose: 'ai-search' },
  { token: 'Perplexity-User', owner: 'Perplexity', purpose: 'user-fetch' },
  { token: 'Google-Extended', owner: 'Google', purpose: 'training' },
  { token: 'Applebot-Extended', owner: 'Apple', purpose: 'training' },
  { token: 'CCBot', owner: 'Common Crawl', purpose: 'training' },
  { token: 'Bytespider', owner: 'ByteDance', purpose: 'training' },
  { token: 'Meta-ExternalAgent', owner: 'Meta', purpose: 'training' },
  { token: 'Amazonbot', owner: 'Amazon', purpose: 'training' },
  { token: 'Googlebot', owner: 'Google', purpose: 'search-engine' },
  { token: 'Bingbot', owner: 'Microsoft', purpose: 'search-engine' },
];

export interface RobotsRule {
  allow: boolean;
  path: string;
}

export interface RobotsGroup {
  /** Lower-cased user-agent values of the group. */
  agents: string[];
  rules: RobotsRule[];
}

export interface ParsedRobots {
  groups: RobotsGroup[];
  sitemaps: string[];
}

/** Splits robots.txt into user-agent groups (RFC 9309 section 2.1). */
export function parseRobots(text: string): ParsedRobots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  // True once the current group has a rule: the next user-agent line then
  // starts a new group instead of adding to this one.
  let currentHasRules = false;

  for (const rawLine of text.split(/\r\n|\r|\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    const colon = line.indexOf(':');
    if (colon <= 0) {
      continue;
    }
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();

    if (key === 'user-agent') {
      if (!current || currentHasRules) {
        current = { agents: [], rules: [] };
        groups.push(current);
        currentHasRules = false;
      }
      if (value) {
        current.agents.push(value.toLowerCase());
      }
    } else if (key === 'allow' || key === 'disallow') {
      if (!current) {
        continue; // rules before any user-agent line belong to no group
      }
      currentHasRules = true;
      // An empty Disallow means "nothing is disallowed": no rule.
      if (value) {
        current.rules.push({ allow: key === 'allow', path: value });
      }
    } else if (key === 'sitemap' && value) {
      sitemaps.push(value);
    }
  }
  return { groups, sitemaps };
}

/** True when a user-agent line names this product token. */
function agentMatches(agentLine: string, token: string): boolean {
  const lower = token.toLowerCase();
  if (agentLine === lower) {
    return true;
  }
  // Some files write the token with a version, e.g. "GPTBot/1.1".
  return agentLine.startsWith(`${lower}/`) || agentLine.startsWith(`${lower} `);
}

/** The rules that apply to a crawler: its own groups, else the `*` groups. */
export function rulesFor(
  robots: ParsedRobots,
  token: string
): { rules: RobotsRule[]; matched: 'own' | 'wildcard' | 'none' } {
  const own = robots.groups.filter((group) =>
    group.agents.some((agent) => agentMatches(agent, token))
  );
  if (own.length) {
    return { rules: own.flatMap((group) => group.rules), matched: 'own' };
  }
  const wildcard = robots.groups.filter((group) => group.agents.includes('*'));
  if (wildcard.length) {
    return {
      rules: wildcard.flatMap((group) => group.rules),
      matched: 'wildcard',
    };
  }
  return { rules: [], matched: 'none' };
}

function escapeRegex(text: string): string {
  return text.replace(/[.+?^{}()|[\]\\]/g, '\\$&');
}

/** Whether a rule path (with `*` and `$`) matches the start of `path`. */
export function rulePathMatches(rulePath: string, path: string): boolean {
  const anchored = rulePath.endsWith('$');
  const body = anchored ? rulePath.slice(0, -1) : rulePath;
  const pattern = body.split('*').map(escapeRegex).join('.*');
  return new RegExp(`^${pattern}${anchored ? '$' : ''}`).test(path);
}

/** RFC 9309 section 2.2.2: the longest match wins; Allow wins a tie. */
export function isAllowed(rules: RobotsRule[], path: string): boolean {
  let best: RobotsRule | null = null;
  for (const rule of rules) {
    if (!rulePathMatches(rule.path, path)) {
      continue;
    }
    if (
      !best ||
      rule.path.length > best.path.length ||
      (rule.path.length === best.path.length && rule.allow && !best.allow)
    ) {
      best = rule;
    }
  }
  return best ? best.allow : true;
}

export type CrawlerVerdict = 'allowed' | 'partial' | 'blocked';

export interface CrawlerAccess extends KnownCrawler {
  verdict: CrawlerVerdict;
  /** Which group decided: one naming the crawler, the `*` group, or none. */
  matched: 'own' | 'wildcard' | 'none';
  /** Disallow paths that apply to it (first 10). */
  disallowed: string[];
}

export function evaluateCrawlers(
  robots: ParsedRobots,
  crawlers: KnownCrawler[] = KNOWN_CRAWLERS
): CrawlerAccess[] {
  return crawlers.map((crawler) => {
    const { rules, matched } = rulesFor(robots, crawler.token);
    const disallowed = rules
      .filter((rule) => !rule.allow)
      .map((rule) => rule.path);
    const homeAllowed = isAllowed(rules, '/');
    let verdict: CrawlerVerdict = 'allowed';
    if (!homeAllowed) {
      verdict = 'blocked';
    } else if (disallowed.length) {
      verdict = 'partial';
    }
    return {
      ...crawler,
      verdict,
      matched,
      disallowed: disallowed.slice(0, 10),
    };
  });
}

export interface AiCrawlerCheckResult {
  domain: string;
  robotsUrl: string;
  /**
   * found: a robots.txt was read. missing: the server answered 4xx, which
   * RFC 9309 treats as "no restrictions". unreachable: 5xx or no answer,
   * which crawlers treat as "do not crawl" for a while.
   */
  robotsStatus: 'found' | 'missing' | 'unreachable';
  httpStatus: number | null;
  sitemaps: string[];
  crawlers: CrawlerAccess[];
  checkedAt: string;
}

export type AiCrawlerCheckOutcome =
  | { status: 200; result: AiCrawlerCheckResult }
  | { status: 400 | 429 | 500; error: string };

/** "Example.com", "https://example.com/page" → "example.com". */
export function normalizeDomain(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 300) {
    return null;
  }
  try {
    const url = new URL(
      /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null;
    }
    if (url.port || url.username || url.password) {
      return null;
    }
    const host = url.hostname.toLowerCase();
    // A public site name: letters, digits, hyphens and at least one dot.
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) {
      return null;
    }
    // A bare IP address is not a domain.
    if (/^\d+(\.\d+){3}$/.test(host)) {
      return null;
    }
    return host;
  } catch {
    return null;
  }
}

export async function runAiCrawlerCheck(
  config: CoreConfig,
  domainParam: string | undefined,
  headers: Record<string, string | string[] | undefined> | Headers,
  logger?: Pick<Logger, 'error'>
): Promise<AiCrawlerCheckOutcome> {
  if (!domainParam) {
    return { status: 400, error: 'Enter a domain, such as example.com' };
  }
  const domain = normalizeDomain(domainParam);
  if (!domain) {
    return { status: 400, error: 'Enter a public domain, such as example.com' };
  }

  const { ip } = getClientIpFromHeaders(config.ipHeaders, headers);
  if (ip && !checkRateLimit(`ai-crawlers:${ip}`, WINDOW_MS, MAX_PER_WINDOW)) {
    return {
      status: 429,
      error: 'Too many checks. Please try again in a minute.',
    };
  }

  const robotsUrl = new URL(`https://${domain}/robots.txt`);
  try {
    await assertPublicUrl(robotsUrl);
  } catch (error) {
    if (error instanceof BlockedUrlError) {
      return {
        status: 400,
        error: 'Enter a public domain, such as example.com',
      };
    }
    logger?.error({ err: error, domain }, 'ai crawler check: lookup failed');
    return { status: 400, error: 'That domain could not be found.' };
  }

  const base = {
    domain,
    robotsUrl: robotsUrl.toString(),
    checkedAt: new Date().toISOString(),
  };

  let status: number;
  let text: string;
  try {
    const response = await safeFetch(robotsUrl, {
      timeoutMs: TIMEOUT_MS,
      maxBytes: MAX_ROBOTS_BYTES,
      maxRedirects: 5,
      headers: {
        'User-Agent':
          'FlarePanel-AICrawlerChecker/1.0 (+https://flarepanel.dev/tools)',
        Accept: 'text/plain,*/*;q=0.5',
      },
    });
    status = response.status;
    text = response.body.toString('utf8');
  } catch (error) {
    if (!(error instanceof BlockedUrlError)) {
      logger?.error({ err: error, domain }, 'ai crawler check: fetch failed');
    }
    return {
      status: 200,
      result: {
        ...base,
        robotsStatus: 'unreachable',
        httpStatus: null,
        sitemaps: [],
        crawlers: [],
      },
    };
  }

  if (status >= 200 && status < 300) {
    const robots = parseRobots(text);
    return {
      status: 200,
      result: {
        ...base,
        robotsStatus: 'found',
        httpStatus: status,
        sitemaps: robots.sitemaps.slice(0, 10),
        crawlers: evaluateCrawlers(robots),
      },
    };
  }

  const missing = status >= 400 && status < 500;
  return {
    status: 200,
    result: {
      ...base,
      robotsStatus: missing ? 'missing' : 'unreachable',
      httpStatus: status,
      sitemaps: [],
      // No file: nothing is closed. Server error: crawlers hold off, so no
      // per-crawler answer is given.
      crawlers: missing ? evaluateCrawlers({ groups: [], sitemaps: [] }) : [],
    },
  };
}
