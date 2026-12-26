// Prints one version's section of CHANGELOG.md, for the GitHub release.
//
//   bun scripts/changelog-section.ts 1.2.3
//
// Fails when the section is missing or the tag and package.json disagree, so a
// release never goes out without notes or under the wrong number.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const HEADING = /^## /m;

export function changelogSection(changelog: string, version: string): string {
  const sections = changelog.split(HEADING).slice(1);
  const section = sections.find((text) =>
    new RegExp(`^\\[?${version.replaceAll('.', '\\.')}\\]?(\\s|$)`).test(text)
  );
  const body = section?.slice(section.indexOf('\n') + 1).trim();
  if (!body) {
    throw new Error(`CHANGELOG.md has no notes for ${version}`);
  }
  return body;
}

if (import.meta.main) {
  const version = (process.argv[2] ?? '').replace(/^v/, '');
  const { version: packaged } = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8')
  );
  if (version !== packaged) {
    throw new Error(`The tag says ${version}, package.json says ${packaged}`);
  }
  process.stdout.write(
    `${changelogSection(readFileSync(join(root, 'CHANGELOG.md'), 'utf8'), version)}\n`
  );
}
