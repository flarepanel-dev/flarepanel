// Whether a newer FlarePanel release exists. A self-hosted server asks GitHub
// for the newest release; the request says nothing about the install.

import { getCache } from '@flarepanel/redis';
import { z } from 'zod';
import packageJson from '../../../../../../package.json';
import type { ServiceDeps } from '../../../services';

const LATEST_RELEASE_URL =
  'https://api.github.com/repos/flarepanel-dev/flarepanel/releases/latest';
const CACHE_KEY = 'update-check:v1';
const CACHE_SECONDS = 12 * 60 * 60;
const TIMEOUT_MS = 5000;

const VERSION = /^v?(\d+)\.(\d+)\.(\d+)$/;

export const INSTALLED_VERSION = packageJson.version;

const zRelease = z.object({
  tag_name: z.string().regex(VERSION),
  html_url: z.url().startsWith('https://github.com/flarepanel-dev/'),
});

export interface UpdateNotice {
  version: string;
  url: string;
}

function versionParts(version: string): number[] {
  return version.match(VERSION)?.slice(1).map(Number) ?? [];
}

export function isNewerVersion(candidate: string, installed: string): boolean {
  const next = versionParts(candidate);
  const current = versionParts(installed);
  if (next.length === 0 || current.length === 0) {
    return false;
  }
  for (const [index, part] of next.entries()) {
    const other = current[index] ?? 0;
    if (part !== other) {
      return part > other;
    }
  }
  return false;
}

/** The newest release, or null when GitHub cannot say. Never throws. */
async function fetchLatestRelease(
  deps: Pick<ServiceDeps, 'logger'>
): Promise<UpdateNotice | null> {
  try {
    const response = await fetch(LATEST_RELEASE_URL, {
      headers: {
        accept: 'application/vnd.github+json',
        // GitHub refuses requests without one.
        'user-agent': 'FlarePanel',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const release = zRelease.parse(await response.json());
    return {
      version: release.tag_name.replace(/^v/, ''),
      url: release.html_url,
    };
  } catch (error) {
    deps.logger.warn({ err: error }, 'Update check failed');
    return null;
  }
}

/** The release to upgrade to, or null. */
export async function getUpdateNotice(
  deps: Pick<ServiceDeps, 'config' | 'logger'>,
  installed: string = INSTALLED_VERSION
): Promise<UpdateNotice | null> {
  if (!deps.config.selfHosted || deps.config.updateCheckDisabled) {
    return null;
  }
  // A failed check is kept too: a server without internet access must not
  // wait for the timeout on every page. Wrapped, as a bare null reads as a miss.
  const { release } = await getCache(CACHE_KEY, CACHE_SECONDS, async () => ({
    release: await fetchLatestRelease(deps),
  }));
  return release && isNewerVersion(release.version, installed) ? release : null;
}
