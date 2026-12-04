import { describe, expect, it } from 'bun:test';
import { testCoreConfig } from '../../../../test/config-fixture';
import {
  evaluateCrawlers,
  isAllowed,
  normalizeDomain,
  parseRobots,
  rulePathMatches,
  rulesFor,
  runAiCrawlerCheck,
} from './ai-crawler-access';

const verdictOf = (text: string, token: string) =>
  evaluateCrawlers(parseRobots(text)).find((c) => c.token === token)?.verdict;

describe('parseRobots', () => {
  it('groups consecutive user-agent lines and starts a new group after rules', () => {
    const robots = parseRobots(`# comment
User-agent: GPTBot
User-agent: ClaudeBot
Disallow: /

User-agent: *
Allow: /
Sitemap: https://example.com/sitemap.xml`);
    expect(robots.groups).toEqual([
      { agents: ['gptbot', 'claudebot'], rules: [{ allow: false, path: '/' }] },
      { agents: ['*'], rules: [{ allow: true, path: '/' }] },
    ]);
    expect(robots.sitemaps).toEqual(['https://example.com/sitemap.xml']);
  });

  it('ignores an empty Disallow, comments, CRLF and rules before any group', () => {
    const robots = parseRobots(
      'Disallow: /orphan\r\nUser-agent: *  # all\r\nDisallow:\r\n'
    );
    expect(robots.groups).toEqual([{ agents: ['*'], rules: [] }]);
  });
});

describe('rulesFor', () => {
  it("uses the crawler's own groups (merged) over the * group", () => {
    const robots = parseRobots(`User-agent: *
Disallow: /

User-agent: gptbot
Disallow: /private

User-agent: GPTBot/1.1
Disallow: /drafts`);
    const { rules, matched } = rulesFor(robots, 'GPTBot');
    expect(matched).toBe('own');
    expect(rules.map((r) => r.path)).toEqual(['/private', '/drafts']);
  });

  it('falls back to * and then to no rules', () => {
    expect(
      rulesFor(parseRobots('User-agent: *\nDisallow: /x'), 'CCBot').matched
    ).toBe('wildcard');
    expect(rulesFor(parseRobots(''), 'CCBot').matched).toBe('none');
  });

  it('does not match a token that only shares a prefix', () => {
    const robots = parseRobots('User-agent: Claude\nDisallow: /');
    expect(rulesFor(robots, 'ClaudeBot').matched).toBe('none');
  });
});

describe('rule matching', () => {
  it('supports * wildcards and the $ end anchor', () => {
    expect(rulePathMatches('/*.pdf$', '/files/a.pdf')).toBe(true);
    expect(rulePathMatches('/*.pdf$', '/files/a.pdf?x=1')).toBe(false);
    expect(rulePathMatches('/private*', '/private/a')).toBe(true);
    expect(rulePathMatches('/a.b', '/axb')).toBe(false);
  });

  it('lets the longest match win and Allow win a tie', () => {
    const rules = [
      { allow: false, path: '/' },
      { allow: true, path: '/blog' },
    ];
    expect(isAllowed(rules, '/blog/post')).toBe(true);
    expect(isAllowed(rules, '/shop')).toBe(false);
    expect(
      isAllowed(
        [
          { allow: false, path: '/x' },
          { allow: true, path: '/x' },
        ],
        '/x'
      )
    ).toBe(true);
  });
});

describe('evaluateCrawlers', () => {
  const text = `User-agent: GPTBot
Disallow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: *
Disallow: /admin`;

  it('reports blocked, allowed and partial', () => {
    expect(verdictOf(text, 'GPTBot')).toBe('blocked');
    expect(verdictOf(text, 'OAI-SearchBot')).toBe('allowed');
    expect(verdictOf(text, 'ClaudeBot')).toBe('partial');
  });

  it('treats no robots.txt as everything allowed', () => {
    expect(verdictOf('', 'GPTBot')).toBe('allowed');
  });
});

describe('normalizeDomain', () => {
  it('accepts bare domains and URLs', () => {
    expect(normalizeDomain('Example.com')).toBe('example.com');
    expect(normalizeDomain('https://www.example.com/page?x=1')).toBe(
      'www.example.com'
    );
  });

  it('rejects IPs, ports, localhost, other schemes and junk', () => {
    for (const bad of [
      '',
      '127.0.0.1',
      'http://10.0.0.1/',
      'localhost',
      'example.com:8080',
      'ftp://example.com',
      'user:pass@example.com',
      'not a domain',
    ]) {
      expect(normalizeDomain(bad)).toBeNull();
    }
  });
});

describe('runAiCrawlerCheck guards', () => {
  const config = testCoreConfig();

  it('rejects a missing or invalid domain without fetching', async () => {
    expect((await runAiCrawlerCheck(config, undefined, {})).status).toBe(400);
    expect((await runAiCrawlerCheck(config, '192.168.1.1', {})).status).toBe(
      400
    );
  });

  it('rejects a name that resolves to a private address', async () => {
    const outcome = await runAiCrawlerCheck(
      config,
      'localhost.localdomain',
      {}
    );
    expect(outcome.status).toBe(400);
  });

  it('enforces the per-caller rate limit', async () => {
    const headers = { 'x-forwarded-for': '203.0.113.77' };
    let last: Awaited<ReturnType<typeof runAiCrawlerCheck>> | undefined;
    for (let i = 0; i < 11; i++) {
      last = await runAiCrawlerCheck(config, 'localhost.localdomain', headers);
    }
    expect(last?.status).toBe(429);
  });
});
