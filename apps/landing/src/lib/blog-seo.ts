// Search-facing title, description and keywords for each blog post. The
// on-page title and lede stay in the post; these are tuned for search result
// length (title ≤ 60, description ≤ 160 characters) and topic keywords.

export interface PostSeo {
  /** Up to 60 characters, shown in search results and browser tabs. */
  title: string;
  /** Up to 160 characters. */
  description: string;
  keywords: string[];
}

export const BLOG_SEO: Record<string, PostSeo> = {
  'seo-ai-readiness-checklist': {
    title: 'SEO and AI readiness checklist: 40 checks to run',
    description:
      'What search engines and AI assistants need from a page, as about 40 checks with the fix for each, plus a free checker that grades any page in seconds.',
    keywords: [
      'SEO checklist',
      'AI SEO checklist',
      'AI readiness',
      'GEO checklist',
      'llms.txt',
      'free SEO checker',
      'SEO audit tool',
      'AI search optimization',
    ],
  },
  'analytics-without-clickhouse': {
    title: 'Product analytics without ClickHouse on Cloudflare',
    description:
      'How FlarePanel stores each project in a Durable Object instead of ClickHouse, what it costs at 1M and 10M events a month, and where the design has limits.',
    keywords: [
      'analytics without ClickHouse',
      'Durable Objects analytics',
      'Cloudflare analytics cost',
      'self-hosted product analytics',
    ],
  },
  'track-ai-referral-traffic': {
    title: 'How to track traffic from ChatGPT, Perplexity and Claude',
    description:
      'See visitors from ChatGPT, Perplexity, Claude and Gemini in one AI channel, why some AI traffic shows as direct, and how it differs from AI crawlers.',
    keywords: [
      'AI referral traffic',
      'track ChatGPT traffic',
      'ChatGPT referral traffic',
      'Perplexity referral traffic',
      'AI traffic analytics',
      'utm_source=chatgpt.com',
      'LLM traffic tracking',
    ],
  },
  'cloudflare-web-analytics-alternative': {
    title: 'Cloudflare Web Analytics alternative with events and funnels',
    description:
      'Cloudflare Web Analytics has no custom events, UTM campaigns or funnels. What it does well, where it stops, and FlarePanel on the same Cloudflare network.',
    keywords: [
      'Cloudflare Web Analytics alternative',
      'Cloudflare analytics',
      'Cloudflare Web Analytics custom events',
      'Cloudflare Web Analytics UTM',
      'analytics on Cloudflare Workers',
      'privacy-friendly analytics',
    ],
  },
  'open-source-session-replay': {
    title: 'Open-source session replay with privacy masking',
    description:
      'How session replay works, what it must never record, and how FlarePanel records with rrweb, masks text and inputs by default and stores replays in R2.',
    keywords: [
      'open-source session replay',
      'session replay',
      'self-hosted session replay',
      'rrweb',
      'privacy session recording',
      'Hotjar alternative open source',
      'OpenReplay alternative',
    ],
  },
  'block-or-allow-ai-crawlers': {
    title: 'robots.txt for AI bots: GPTBot, ClaudeBot, Google-Extended',
    description:
      'Block AI training but stay in ChatGPT and Claude answers. Which AI bots to allow or block, a robots.txt to copy, and how to check they listen.',
    keywords: [
      'block AI crawlers',
      'robots.txt AI',
      'block GPTBot',
      'ClaudeBot robots.txt',
      'Google-Extended',
      'OAI-SearchBot',
      'AI crawler monitoring',
      'Cloudflare AI Crawl Control',
    ],
  },
  'analytics-wordpress-framer-webflow': {
    title: 'Cookieless analytics for WordPress, Framer and Webflow',
    description:
      'Add cookieless analytics to WordPress, Framer or Webflow without code. Track AI crawlers on WordPress and WooCommerce revenue with FlarePanel.',
    keywords: [
      'WordPress analytics plugin',
      'Framer analytics',
      'Webflow analytics',
      'cookieless analytics',
      'privacy-friendly analytics',
      'AI crawler tracking WordPress',
      'WooCommerce analytics',
      'Google Analytics alternative',
    ],
  },
  'openpanel-alternative-cloudflare': {
    title: 'OpenPanel alternative that runs on Cloudflare',
    description:
      'FlarePanel is an open-source OpenPanel fork rebuilt on Cloudflare Workers, D1 and Durable Objects. Funnels, retention, replay, no servers to run.',
    keywords: [
      'OpenPanel alternative',
      'OpenPanel Cloudflare',
      'self-hosted analytics Cloudflare',
      'Cloudflare Workers analytics',
      'open-source product analytics',
      'Mixpanel alternative',
    ],
  },
  'analytics-mcp-server': {
    title: 'Analytics MCP server: ask Claude about your traffic',
    description:
      'Connect Claude, Cursor or VS Code to your analytics with the FlarePanel MCP server: traffic, funnels, retention and AI crawlers in two minutes.',
    keywords: [
      'analytics MCP server',
      'MCP analytics',
      'Claude analytics',
      'Cursor MCP',
      'AI analytics assistant',
      'model context protocol',
    ],
  },
  'introducing-flarepanel': {
    title: 'FlarePanel: open-source analytics on Cloudflare',
    description:
      'FlarePanel is open-source web and product analytics built on Cloudflare Workers, Durable Objects, D1 and R2. What it is and how to start.',
    keywords: [
      'open-source analytics',
      'Cloudflare analytics',
      'product analytics',
      'web analytics',
      'privacy-friendly analytics',
      'self-hosted analytics',
    ],
  },
  'how-flarepanel-runs-on-cloudflare': {
    title: 'How FlarePanel runs on Cloudflare Workers',
    description:
      'Follow one analytics event through a Cloudflare Worker, a Durable Object, R2, D1 and Queues, and what that design means for running it.',
    keywords: [
      'Cloudflare Workers architecture',
      'Durable Objects analytics',
      'Cloudflare D1',
      'Cloudflare R2',
      'serverless analytics',
    ],
  },
  'cookieless-visitor-counting': {
    title: 'How to count website visitors without cookies',
    description:
      'FlarePanel counts unique visitors from a daily salted hash, with no tracking cookies. What the code does, what it stores and where it falls short.',
    keywords: [
      'cookieless analytics',
      'count visitors without cookies',
      'GDPR analytics',
      'cookie banner free analytics',
      'privacy analytics',
    ],
  },
  'moving-from-openpanel': {
    title: 'Moving from OpenPanel to FlarePanel',
    description:
      'FlarePanel speaks the OpenPanel protocol, so switching is a new client ID and API URL. How to move the SDK, script tag and server tracking.',
    keywords: [
      'OpenPanel migration',
      'OpenPanel alternative',
      'switch from OpenPanel',
      'OpenPanel SDK',
    ],
  },
  'track-ai-crawlers': {
    title: 'AI crawler monitoring: see GPTBot and ClaudeBot visits',
    description:
      'AI crawlers never run JavaScript, so normal analytics miss them. Monitor which AI bots read your site, from your server, a Worker or your Cloudflare zone.',
    keywords: [
      'AI crawler monitoring',
      'AI web crawler monitor',
      'track AI crawlers',
      'GPTBot',
      'ClaudeBot',
      'PerplexityBot',
      'AI bot analytics',
      'Cloudflare AI crawlers',
      'LLM crawler traffic',
    ],
  },
  'ai-answer-visibility': {
    title: 'Is your brand in ChatGPT’s answers? Measure it',
    description:
      'Check every day whether ChatGPT and Claude name your brand, where they rank you and whether they cite your site. AI answer visibility in FlarePanel.',
    keywords: [
      'AI visibility',
      'AI answer visibility',
      'ChatGPT brand mentions',
      'generative engine optimization',
      'GEO',
      'AEO',
      'LLM visibility tracking',
    ],
  },
  'ai-analytics-own-key': {
    title: 'AI analytics on your own OpenAI or Anthropic key',
    description:
      'Every AI feature in FlarePanel runs on your own OpenAI or Anthropic API key. What that means for cost, privacy and how the key is stored.',
    keywords: [
      'bring your own key',
      'BYOK AI analytics',
      'AI analytics',
      'OpenAI API key',
      'Anthropic API key',
    ],
  },
  'self-host-analytics-docker': {
    title: 'Self-host analytics with Docker: FlarePanel guide',
    description:
      'Run FlarePanel on any Linux server with Docker: install, upgrades, backups and retention, and how to choose between Docker and Cloudflare.',
    keywords: [
      'self-hosted analytics',
      'self-host analytics Docker',
      'open-source analytics Docker',
      'Google Analytics alternative self-hosted',
      'ClickHouse analytics',
    ],
  },
  'ai-crawler-user-agents': {
    title: 'AI crawler user agents list: GPTBot, ClaudeBot and more',
    description:
      'Every AI crawler user agent that matters for robots.txt: GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended and more, by operator and purpose.',
    keywords: [
      'AI crawler user agents',
      'GPTBot user agent',
      'ClaudeBot user agent',
      'PerplexityBot user agent',
      'AI bot list',
      'OAI-SearchBot',
      'Google-Extended',
      'robots.txt AI bots',
    ],
  },
  'self-hosted-analytics-cloudflare-workers': {
    title: 'Self-hosted analytics on Cloudflare Workers, compared',
    description:
      'The open-source analytics tools you can run on your own Cloudflare account: FlarePanel, Counterscale and Agent Analytics. Storage, features and Workers plan.',
    keywords: [
      'self-hosted analytics Cloudflare Workers',
      'Cloudflare Workers analytics',
      'analytics on Cloudflare D1',
      'Counterscale alternative',
      'open-source analytics Cloudflare',
      'serverless analytics',
    ],
  },
  'cloudflare-web-analytics-alternatives': {
    title: 'Cloudflare Web Analytics alternatives: events and funnels',
    description:
      'Five Cloudflare Web Analytics alternatives, compared on custom events, UTM campaigns, funnels, session replay, free plans and cookies.',
    keywords: [
      'Cloudflare Web Analytics alternatives',
      'Cloudflare analytics alternative',
      'Cloudflare Web Analytics custom events',
      'Plausible vs Cloudflare Web Analytics',
      'Umami vs Cloudflare Web Analytics',
      'privacy-friendly analytics',
    ],
  },
  'cloudflare-startup-credits-analytics': {
    title: 'Product analytics on Cloudflare for Startups credits',
    description:
      'Cloudflare for Startups credits (up to $350k) cover Workers, Durable Objects, D1, Queues and R2: run open-source product analytics on them. Tiers and costs.',
    keywords: [
      'Cloudflare for Startups',
      'Cloudflare startup credits',
      'Cloudflare startup program analytics',
      'self-hosted analytics Cloudflare credits',
      'product analytics for startups',
      'free analytics for startups',
    ],
  },
};
