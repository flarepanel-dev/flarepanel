import { afterEach, describe, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  mergeConfig,
  newResources,
  parseJsonc,
  updateFolder,
} from './update.mjs';

const release = {
  name: 'flarepanel-api',
  main: 'dist/index.js',
  compatibility_date: '2027-01-01',
  compatibility_flags: ['nodejs_compat'],
  d1_databases: [
    {
      binding: 'DB',
      database_name: 'flarepanel',
      migrations_dir: 'migrations',
    },
  ],
  r2_buckets: [{ binding: 'EVENTS_ARCHIVE', bucket_name: 'flarepanel-events' }],
  durable_objects: {
    bindings: [
      { name: 'A', class_name: 'A' },
      { name: 'B', class_name: 'B' },
    ],
  },
  migrations: [{ tag: 'v1' }, { tag: 'v2' }],
  queues: {
    producers: [{ binding: 'JOBS', queue: 'flarepanel-jobs' }],
    consumers: [
      { queue: 'flarepanel-jobs', max_retries: 5 },
      { queue: 'flarepanel-jobs-dlq' },
    ],
  },
  triggers: { crons: ['* * * * *'] },
  vars: { SELF_HOSTED: 'true', ALLOW_REGISTRATION: 'false', NEW_SETTING: 'x' },
};

const mine = {
  ...release,
  name: 'stats-api',
  compatibility_date: '2026-11-25',
  compatibility_flags: ['nodejs_compat', 'my_flag'],
  routes: [{ pattern: 'api.example.com', custom_domain: true }],
  d1_databases: [
    {
      binding: 'DB',
      database_name: 'stats',
      database_id: 'my-id',
      migrations_dir: 'migrations',
    },
  ],
  r2_buckets: [{ binding: 'EVENTS_ARCHIVE', bucket_name: 'my-events' }],
  durable_objects: { bindings: [{ name: 'A', class_name: 'A' }] },
  migrations: [{ tag: 'v1' }],
  queues: {
    producers: [{ binding: 'JOBS', queue: 'my-jobs' }],
    consumers: [{ queue: 'my-jobs', max_retries: 9 }, { queue: 'my-dlq' }],
  },
  vars: { SELF_HOSTED: 'true', ALLOW_REGISTRATION: 'true', MINE: '1' },
};

describe('mergeConfig', () => {
  const merged = mergeConfig(mine, release);

  test('keeps what is yours', () => {
    expect(merged).toMatchObject({
      name: 'stats-api',
      routes: mine.routes,
      d1_databases: mine.d1_databases,
      r2_buckets: mine.r2_buckets,
      queues: mine.queues,
      vars: { ALLOW_REGISTRATION: 'true', MINE: '1', NEW_SETTING: 'x' },
    });
    expect(merged.compatibility_flags).toEqual(['nodejs_compat', 'my_flag']);
    expect(newResources(mine, merged)).toEqual([]);
  });

  test('takes what belongs to the code', () => {
    expect(merged.compatibility_date).toBe('2027-01-01');
    expect(merged.migrations).toEqual(release.migrations);
    expect(merged.durable_objects).toEqual(release.durable_objects);
  });

  test('adds and names storage a release brings', () => {
    const bigger = {
      ...release,
      r2_buckets: [
        ...release.r2_buckets,
        { binding: 'REPLAYS', bucket_name: 'flarepanel-replays' },
      ],
      queues: {
        producers: [
          ...release.queues.producers,
          { binding: 'MAIL', queue: 'flarepanel-mail' },
        ],
        consumers: [...release.queues.consumers, { queue: 'flarepanel-mail' }],
      },
    };
    const next = mergeConfig(mine, bigger);
    expect(newResources(mine, next)).toEqual([
      'R2 bucket flarepanel-replays',
      'queue flarepanel-mail',
    ]);
    expect(
      next.queues.consumers.map((consumer: { queue: string }) => consumer.queue)
    ).toEqual(['my-jobs', 'my-dlq', 'flarepanel-mail']);
  });
});

test('reads a config with comments, trailing commas and URLs', () => {
  expect(
    parseJsonc(`{
      // a note
      "url": "https://x.io//a", /* more */
      "quote": "say \\"hi\\" // not a comment, }",
      "list": [1, 2, /* last */ ],
    }`)
  ).toEqual({
    url: 'https://x.io//a',
    quote: 'say "hi" // not a comment, }',
    list: [1, 2],
  });
});

describe('updateFolder', () => {
  const folders: string[] = [];
  const temporary = (files: Record<string, unknown>) => {
    const folder = mkdtempSync(join(tmpdir(), 'update-test-'));
    folders.push(folder);
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(folder, path)), { recursive: true });
      writeFileSync(
        join(folder, path),
        typeof content === 'string' ? content : JSON.stringify(content)
      );
    }
    return folder;
  };
  afterEach(() => {
    for (const folder of folders.splice(0)) {
      rmSync(folder, { recursive: true, force: true });
    }
  });
  const copy = () =>
    temporary({
      'wrangler.jsonc': mine,
      'package.json': { version: '1.0.0', scripts: { mine: 'x' } },
      'dist/index.js': 'old',
      'dist/gone.wasm': 'old',
      'notes.md': 'mine',
    });

  test('replaces the build and leaves other files', () => {
    const folder = copy();
    const source = temporary({
      'api/wrangler.jsonc': release,
      'api/package.json': { version: '1.1.0', scripts: { deploy: 'y' } },
      'api/dist/index.js': 'new',
      'api/migrations/0001.sql': 'select 1',
    });
    expect(updateFolder(folder, source)).toEqual({
      worker: 'api',
      from: '1.0.0',
      to: '1.1.0',
      created: [],
    });
    expect(readFileSync(join(folder, 'dist/index.js'), 'utf8')).toBe('new');
    expect(existsSync(join(folder, 'dist/gone.wasm'))).toBe(false);
    expect(readFileSync(join(folder, 'notes.md'), 'utf8')).toBe('mine');
    expect(
      JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
    ).toMatchObject({ version: '1.1.0', scripts: { mine: 'x', deploy: 'y' } });
  });

  test('changes nothing when the download is incomplete', () => {
    const folder = copy();
    const source = temporary({
      'api/wrangler.jsonc': release,
      'api/package.json': { version: '1.1.0' },
      'api/dist/index.js': 'new',
    });
    expect(() => updateFolder(folder, source)).toThrow('incomplete');
    expect(readFileSync(join(folder, 'dist/index.js'), 'utf8')).toBe('old');
  });

  test('refuses a folder that is not a copy of FlarePanel', () => {
    expect(() => updateFolder(temporary({ 'a.txt': '' }), '')).toThrow(
      'not a copy'
    );
  });
});
