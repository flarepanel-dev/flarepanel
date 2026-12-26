#!/usr/bin/env node
// Brings this copy of FlarePanel to the newest release and keeps your settings.
//
//   npm run update        then review the changes, commit and push
//
// It replaces the prebuilt files and the database migrations, and merges
// wrangler.jsonc: your name, addresses, database ids, bucket and queue names
// and variables stay. It deploys nothing and changes nothing in your account.
// Needs Node 20 or newer and `tar`, and no packages.

import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RELEASE_URL =
  'https://codeload.github.com/flarepanel-dev/flarepanel/tar.gz/refs/heads/cloudflare-deploy';

/** The folders each Worker's build is made of. Everything in them is replaced. */
const BUILT_FOLDERS = {
  api: ['dist', 'migrations'],
  dashboard: ['server', 'client'],
};

/** JSON with comments and trailing commas, as wrangler reads it. */
export function parseJsonc(text) {
  let clean = '';
  let inString = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (inString) {
      clean += char;
      if (char === '\\') {
        index++;
        clean += text[index] ?? '';
      } else if (char === '"') {
        inString = false;
      }
    } else if (char === '"') {
      inString = true;
      clean += char;
    } else if (char === '/' && text[index + 1] === '/') {
      while (index < text.length && text[index] !== '\n') {
        index++;
      }
      clean += '\n';
    } else if (char === '/' && text[index + 1] === '*') {
      const end = text.indexOf('*/', index + 2);
      index = end < 0 ? text.length : end + 1;
    } else if (
      char === ',' &&
      /^\s*[}\]]/.test(skipComments(text, index + 1))
    ) {
      // A trailing comma.
    } else {
      clean += char;
    }
  }
  return JSON.parse(clean);
}

function skipComments(text, from) {
  return text.slice(from).replace(/^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)+/, '');
}

const union = (next = [], current = []) => [...new Set([...next, ...current])];

/** Your entries as they are, and the release's entries you do not have yet. */
function addMissing(key, current = [], next = []) {
  const known = new Set(current.map((entry) => entry[key]));
  return [...current, ...next.filter((entry) => !known.has(entry[key]))];
}

/**
 * The new release's wrangler.jsonc with your settings in it. What belongs to
 * the code (entry file, dates, Durable Object classes, cron times) comes from
 * the release; everything else stays yours.
 */
export function mergeConfig(current, next) {
  const merged = { ...next, ...current };
  for (const key of [
    'main',
    'compatibility_date',
    'no_bundle',
    'rules',
    'assets',
    'migrations',
    'triggers',
  ]) {
    if (key in next) {
      merged[key] = next[key];
    }
  }
  merged.compatibility_flags = union(
    next.compatibility_flags,
    current.compatibility_flags
  );
  merged.vars = { ...next.vars, ...current.vars };
  if (next.vars?.APP_VERSION) {
    merged.vars.APP_VERSION = next.vars.APP_VERSION;
  }
  if (next.durable_objects) {
    merged.durable_objects = {
      bindings: addMissing(
        'name',
        next.durable_objects.bindings,
        current.durable_objects?.bindings
      ),
    };
  }
  for (const [list, key] of [
    ['d1_databases', 'binding'],
    ['r2_buckets', 'binding'],
    ['ratelimits', 'name'],
  ]) {
    if (next[list]) {
      merged[list] = addMissing(key, current[list], next[list]);
    }
  }
  if (next.queues) {
    // Names are yours to choose, so a renamed queue is found by its binding
    // and its consumer is left alone.
    const producers = addMissing(
      'binding',
      current.queues?.producers,
      next.queues.producers
    );
    const added = new Set(
      producers
        .slice(current.queues?.producers?.length ?? 0)
        .map((producer) => producer.queue)
    );
    merged.queues = {
      ...current.queues,
      producers,
      consumers: current.queues?.consumers
        ? [
            ...current.queues.consumers,
            ...(next.queues.consumers ?? []).filter(({ queue }) =>
              added.has(queue)
            ),
          ]
        : next.queues.consumers,
    };
  }
  return merged;
}

/** Storage the release needs and your account may not have yet. */
export function newResources(current, merged) {
  const names = (config) => [
    ...(config.d1_databases ?? []).map(
      (entry) => `D1 database ${entry.database_name}`
    ),
    ...(config.r2_buckets ?? []).map(
      (entry) => `R2 bucket ${entry.bucket_name}`
    ),
    ...(config.queues?.producers ?? []).map((entry) => `queue ${entry.queue}`),
  ];
  const known = new Set(names(current));
  return names(merged).filter((name) => !known.has(name));
}

const readConfig = (folder) =>
  parseJsonc(readFileSync(join(folder, 'wrangler.jsonc'), 'utf8'));
const readPackage = (folder) =>
  JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
const writeJson = (path, value) =>
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

/** Which of the two Workers a folder holds. */
export function workerOf(folder) {
  if (existsSync(join(folder, 'wrangler.jsonc'))) {
    const { main = '' } = readConfig(folder);
    if (main.startsWith('dist/')) {
      return 'api';
    }
    if (main.startsWith('server/')) {
      return 'dashboard';
    }
  }
  throw new Error(
    `${folder} is not a copy of FlarePanel's api or dashboard folder: run this where its wrangler.jsonc is`
  );
}

/** Updates `folder` from an unpacked release; returns what it did. */
export function updateFolder(folder, release) {
  const worker = workerOf(folder);
  const source = join(release, worker);
  // Everything is read and merged before the first file changes.
  for (const built of BUILT_FOLDERS[worker]) {
    if (!existsSync(join(source, built))) {
      throw new Error(
        `The download is incomplete: ${worker}/${built} is missing`
      );
    }
  }
  const current = readConfig(folder);
  const merged = mergeConfig(current, readConfig(source));
  const currentPackage = readPackage(folder);
  const nextPackage = readPackage(source);

  for (const built of BUILT_FOLDERS[worker]) {
    rmSync(join(folder, built), { recursive: true, force: true });
    cpSync(join(source, built), join(folder, built), { recursive: true });
  }
  if (existsSync(join(source, 'update.mjs'))) {
    cpSync(join(source, 'update.mjs'), join(folder, 'update.mjs'));
  }
  writeJson(join(folder, 'wrangler.jsonc'), merged);
  writeJson(join(folder, 'package.json'), {
    ...currentPackage,
    version: nextPackage.version,
    scripts: { ...currentPackage.scripts, ...nextPackage.scripts },
    devDependencies: {
      ...currentPackage.devDependencies,
      ...nextPackage.devDependencies,
    },
  });
  return {
    worker,
    from: currentPackage.version,
    to: nextPackage.version,
    created: newResources(current, merged),
  };
}

async function main() {
  const folder = resolve(process.argv[2] ?? '.');
  workerOf(folder);
  const temporary = mkdtempSync(join(tmpdir(), 'flarepanel-update-'));
  try {
    console.log('Downloading the newest release...');
    const response = await fetch(RELEASE_URL);
    if (!response.ok) {
      throw new Error(`GitHub answered ${response.status}. Try again later.`);
    }
    writeFileSync(
      join(temporary, 'release.tar.gz'),
      Buffer.from(await response.arrayBuffer())
    );
    execFileSync('tar', ['-xzf', 'release.tar.gz', '--strip-components', '1'], {
      cwd: temporary,
    });
    const { worker, from, to, created } = updateFolder(folder, temporary);
    console.log(`Updated the ${worker} files: ${from} -> ${to}.`);
    if (created.length > 0) {
      console.log('\nThis release needs, in your Cloudflare account:');
      for (const name of created) {
        console.log(`  - ${name}`);
      }
    }
    console.log(
      '\nLook at the changes, then commit and push them, or run `npm install && npm run deploy`.'
    );
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

const invoked = process.argv[1] && realpathSync(process.argv[1]);
if (invoked === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Not updated: ${error.message}`);
    process.exitCode = 1;
  });
}
