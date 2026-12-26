import fs from 'node:fs';
import * as fsPromises from 'node:fs/promises';
import path, { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import * as tar from 'tar';

// GeoLite2-City → geo lookups; GeoLite2-ASN → datacenter/hosting detection.
const dbs = ['GeoLite2-City', 'GeoLite2-ASN'];

const editionUrl = (db: string): string => {
  if (process.env.MAXMIND_LICENSE_KEY) {
    return [
      'https://download.maxmind.com/app/geoip_download',
      `?edition_id=${db}&license_key=${process.env.MAXMIND_LICENSE_KEY}&suffix=tar.gz`,
    ].join('');
  }
  return `https://raw.githubusercontent.com/GitSquared/node-geolite2-redist/master/redist/${db}.tar.gz`;
};

async function downloadDb(db: string, dest: string): Promise<void> {
  const response = await fetch(editionUrl(db));
  if (!(response.ok && response.body)) {
    throw new Error(`Download failed for ${db}: HTTP ${response.status}`);
  }
  // The archive holds `<edition>_<date>/<edition>.mmdb` next to its licence
  // files; `strip` drops the dated folder.
  await tar.extract({
    input: response.body.pipeThrough(new DecompressionStream('gzip')),
    fs: fsPromises,
    cwd: dest,
    strip: 1,
    strict: true,
    filter: (entryPath) => entryPath.endsWith('.mmdb'),
  });
  const file = path.join(dest, `${db}.mmdb`);
  if (!fs.existsSync(file)) {
    throw new Error(`${db}.mmdb was not in the downloaded archive`);
  }
  console.log('Saved geo database:', file);
}

async function main(): Promise<void> {
  const dest = path.resolve(__dirname, '../');

  if (!fs.existsSync(dest)) {
    console.log('Geo database not found');
    process.exit(1);
  }

  try {
    // The two databases are independent; download them in parallel.
    await Promise.all(dbs.map((db) => downloadDb(db, dest)));
  } catch (error) {
    console.error('Error downloading geo database:', error);
    process.exit(1);
  }
}

main();
