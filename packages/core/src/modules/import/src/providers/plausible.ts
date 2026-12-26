import { randomUUID } from 'node:crypto';
import { toDots } from '@flarepanel/shared';
import { isWorkersRuntime, safeFetch } from '@flarepanel/shared/server';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import type { Logger } from '../../../../logger';
// core's own date helper, not @flarepanel/db's — see umami.ts's header.
import { formatClickhouseDate } from '../../../../shared/ch-dates';
import {
  getReferrerWithQuery,
  parseReferrer,
} from '../../../../shared/parse-referrer';
import type { IClickhouseEvent } from '../../../event/event.service';
import {
  sanitizeTrackedProperties,
  sanitizeTrackedUrl,
  toOriginAndPath,
} from '../../../ingest/src/tracked-url';
import type { IPlausibleImportConfig } from '../../import.constants';
import { BaseImportProvider } from '../base-provider';
import { readZip } from '../web-unzip';

// Plausible exports a ZIP of daily totals ("120 visits on 3 May, 40 from
// Germany"), never the visits themselves. This importer writes visits that
// add up to those totals: the number of visitors, visits, page views and
// bounces of each day, and each day's split by page, source, country, device,
// browser and system. Which country went with which page is not in the export,
// so a report that combines two of them is an estimate. The docs say so.

/** Unpacked in memory, where a Worker has 128 MB. */
const MAX_ARCHIVE_BYTES = isWorkersRuntime()
  ? 10 * 1024 * 1024
  : 200 * 1024 * 1024;
/** All tables together. Parsed rows take several times their size in memory. */
const MAX_UNPACKED_BYTES = isWorkersRuntime()
  ? 15 * 1024 * 1024
  : 200 * 1024 * 1024;
/**
 * The totals are numbers in a file anybody can write, and each one becomes
 * that many events. Far above a real site's day, far below an endless import.
 */
const MAX_DAY_EVENTS = 2_000_000;
const DOWNLOAD_TIMEOUT_MS = 5 * 60_000;
const SECONDS_PER_DAY = 24 * 60 * 60;
const LONGEST_VISIT_SECONDS = 4 * 60 * 60;

const TABLES = [
  'visitors',
  'pages',
  'sources',
  'locations',
  'devices',
  'browsers',
  'operating_systems',
  'custom_events',
] as const;
type Table = (typeof TABLES)[number];
type Row = Record<string, string>;

/** `imported_custom_events_20240101_20240630.csv`, in any folder. */
const TABLE_FILE = new RegExp(
  `(?:^|/)imported_(${TABLES.join('|')})(?:_\\d{8}_\\d{8})?\\.csv$`
);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** One day of the export: every table's rows for it. */
export type PlausibleDay = { date: string } & Partial<Record<Table, Row[]>>;

const DEVICES: Record<string, string> = {
  desktop: 'desktop',
  laptop: 'desktop',
  'ultra-wide': 'desktop',
  mobile: 'mobile',
  tablet: 'tablet',
};
const OS_NAMES: Record<string, string> = {
  Mac: 'macOS',
  'GNU/Linux': 'Linux',
};
const NO_VALUE = new Set(['(not set)', 'Direct / None', '(none)']);

export const zPlausibleRawEvent = z.object({
  date: z.string().regex(DAY),
  /** Seconds into the day. */
  second: z.number().min(0),
  visit: z.number(),
  visitor: z.number(),
  name: z.string().min(1),
  path: z.string(),
  hostname: z.string(),
  href: z.string().optional(),
  first: z.boolean(),
  source: z.record(z.string(), z.string()).optional(),
  location: z.record(z.string(), z.string()).optional(),
  device: z.record(z.string(), z.string()).optional(),
  browser: z.record(z.string(), z.string()).optional(),
  system: z.record(z.string(), z.string()).optional(),
});
export type PlausibleRawEvent = z.infer<typeof zPlausibleRawEvent>;

const count = (row: Row | undefined, column: string) => {
  const value = Number(row?.[column]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
};
const value = (row: Record<string, string> | undefined, column: string) => {
  const found = row?.[column] ?? '';
  return NO_VALUE.has(found) ? '' : found;
};

/** Reads the archive into days, oldest first. */
export async function readPlausibleArchive(
  archive: Uint8Array,
  maxUnpackedBytes = MAX_UNPACKED_BYTES
): Promise<PlausibleDay[]> {
  const days = new Map<string, PlausibleDay>();
  let bytesLeft = maxUnpackedBytes;
  let found = false;
  for (const entry of readZip(archive)) {
    const table = entry.name.match(TABLE_FILE)?.[1] as Table | undefined;
    if (!table) {
      continue;
    }
    found = true;
    const content = await entry.read(bytesLeft);
    bytesLeft -= content.length;
    const rows = parse(Buffer.from(content), {
      columns: true,
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
    }) as Row[];
    for (const { date, ...row } of rows) {
      if (!(date && DAY.test(date))) {
        continue;
      }
      let day = days.get(date);
      if (!day) {
        day = { date };
        days.set(date, day);
      }
      const list = day[table] ?? [];
      list.push(row);
      day[table] = list;
    }
  }
  if (!found) {
    throw new Error(
      'This ZIP is not a Plausible export: it has no imported_*.csv files'
    );
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function commonDivisor(a: number, b: number): number {
  return b === 0 ? a : commonDivisor(b, a % b);
}

/**
 * Hands each of `size` positions one row, as many times as the row counts,
 * and in a shuffled but repeatable order: a retried step must build the same
 * visits, and the biggest country must not always meet the biggest page.
 */
function dealer(rows: Row[] | undefined, column: string, size: number) {
  const ends: number[] = [];
  let total = 0;
  for (const row of rows ?? []) {
    total += count(row, column);
    ends.push(total);
  }
  return (salt: number) => {
    let step = Math.max(1, Math.floor(size * (0.38 + salt / 20)));
    while (commonDivisor(step, size) !== 1) {
      step++;
    }
    return (position: number): Row | undefined => {
      const slot = (position * step + salt) % size;
      let low = 0;
      let high = ends.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if ((ends[middle] ?? 0) > slot) {
          high = middle;
        } else {
          low = middle + 1;
        }
      }
      // Past the end: the table counted fewer than the day did.
      return rows?.[low];
    };
  };
}

/** The visits of one day, as events that add up to its totals. */
export function* expandPlausibleDay(
  day: PlausibleDay
): Generator<PlausibleRawEvent> {
  const totals = day.visitors?.[0];
  const visits = count(totals, 'visits');
  if (visits === 0) {
    return;
  }
  const events = (day.custom_events ?? []).reduce(
    (sum, row) => sum + count(row, 'events'),
    0
  );
  if (visits + count(totals, 'pageviews') + events > MAX_DAY_EVENTS) {
    throw new Error(
      `${day.date} has more than ${MAX_DAY_EVENTS} visits, page views and events, which is more than an import can hold`
    );
  }
  const visitors = Math.min(visits, count(totals, 'visitors') || visits);
  const views = count(totals, 'pageviews');
  const bounces = Math.min(visits, views, count(totals, 'bounces'));
  const longer = visits - bounces;
  const viewsEach = longer > 0 ? Math.floor((views - bounces) / longer) : 0;
  const viewsLeft = longer > 0 ? (views - bounces) % longer : 0;
  const visitSeconds =
    longer > 0
      ? Math.min(
          LONGEST_VISIT_SECONDS,
          count(totals, 'visit_duration') / longer
        )
      : 0;

  const pageOf = dealer(day.pages, 'pageviews', Math.max(1, views))(1);
  const sourceOf = dealer(day.sources, 'visits', visits)(2);
  const locationOf = dealer(day.locations, 'visits', visits)(3);
  const deviceOf = dealer(day.devices, 'visits', visits)(4);
  const browserOf = dealer(day.browsers, 'visits', visits)(5);
  const systemOf = dealer(day.operating_systems, 'visits', visits)(6);
  const startOf = (visit: number) =>
    (visit / visits) * (SECONDS_PER_DAY - visitSeconds - 1);
  const shared = (visit: number) => ({
    date: day.date,
    visit,
    visitor: visit % visitors,
    source: sourceOf(visit),
    location: locationOf(visit),
    device: deviceOf(visit),
    browser: browserOf(visit),
    system: systemOf(visit),
  });

  let view = 0;
  // Bounced visits are spread between the others, not all at midnight.
  let bounced = 0;
  let stayed = 0;
  for (let visit = 0; visit < visits; visit++) {
    const isBounce = Math.floor(((visit + 1) * bounces) / visits) > bounced;
    let visitViews = 1;
    if (isBounce) {
      bounced++;
    } else {
      visitViews = viewsEach + (stayed < viewsLeft ? 1 : 0);
      stayed++;
    }
    const pause = visitViews > 1 ? visitSeconds / (visitViews - 1) : 0;
    for (let index = 0; index < visitViews; index++) {
      const page = pageOf(view++);
      yield {
        ...shared(visit),
        second: startOf(visit) + index * pause,
        name: 'screen_view',
        path: page?.page ?? '',
        hostname: page?.hostname ?? '',
        first: index === 0,
      };
    }
  }

  let turn = 0;
  for (const row of day.custom_events ?? []) {
    const times = count(row, 'events');
    if (!row.name || row.name === 'pageview' || row.name === 'engagement') {
      continue;
    }
    for (let index = 0; index < times; index++) {
      const visit = turn++ % visits;
      yield {
        ...shared(visit),
        second: startOf(visit) + 1,
        name: row.name,
        path: row.path ?? '',
        hostname: day.pages?.[0]?.hostname ?? '',
        href: row.link_url || undefined,
        first: false,
      };
    }
  }
}

const EVENT_NAMES: Record<string, string> = {
  'Outbound Link: Click': 'link_out',
  'File Download': 'file_download',
};

const UTM_COLUMNS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
];

/** A Plausible site export: daily totals, written back as visits. */
export class PlausibleProvider extends BaseImportProvider<PlausibleRawEvent> {
  provider = 'plausible';
  version = '1.0.0';

  constructor(
    private readonly projectId: string,
    private readonly config: IPlausibleImportConfig,
    private readonly logger?: Logger
  ) {
    super();
  }

  readonly maxArchiveBytes = MAX_ARCHIVE_BYTES;

  getTotalEventsCount(): Promise<number> {
    return Promise.resolve(-1);
  }

  async *parseSource(): AsyncGenerator<PlausibleRawEvent, void, unknown> {
    const { status, body } = await safeFetch(this.config.fileUrl, {
      timeoutMs: DOWNLOAD_TIMEOUT_MS,
      maxBytes: MAX_ARCHIVE_BYTES,
    });
    if (status < 200 || status >= 300) {
      throw new Error(`Failed to fetch remote file: it answered ${status}`);
    }
    const days = await readPlausibleArchive(new Uint8Array(body));
    this.logger?.info({ days: days.length }, 'Read Plausible export');
    for (const day of days) {
      yield* expandPlausibleDay(day);
    }
  }

  /** Cloudflare Workers: the archive's days, kept in R2 between steps. */
  readDays(archive: Uint8Array): Promise<PlausibleDay[]> {
    return readPlausibleArchive(archive);
  }

  /** Cloudflare Workers: one day's events, a step's worth at a time. */
  dayEvents(day: PlausibleDay): Generator<PlausibleRawEvent> {
    return expandPlausibleDay(day);
  }

  validate(rawEvent: PlausibleRawEvent): boolean {
    return zPlausibleRawEvent.safeParse(rawEvent).success;
  }

  transformEvent(rawEvent: PlausibleRawEvent): IClickhouseEvent {
    const raw = zPlausibleRawEvent.parse(rawEvent);
    const name = EVENT_NAMES[raw.name] ?? raw.name;
    const deviceId = `plausible-${raw.date}-${raw.visitor}`;
    const country = value(raw.location, 'country');
    const region = value(raw.location, 'region');

    const query: Record<string, string> = {};
    for (const column of UTM_COLUMNS) {
      const tag = value(raw.source, column);
      if (tag) {
        query[column] = tag;
      }
    }
    const sourceName = value(raw.source, 'source');
    const referrerText = toOriginAndPath(value(raw.source, 'referrer'));
    const referrer = parseReferrer(
      referrerText && !referrerText.includes('://')
        ? `https://${referrerText}`
        : referrerText
    );
    const known = sourceName
      ? getReferrerWithQuery({ utm_source: sourceName })
      : null;

    return {
      id: randomUUID(),
      name,
      device_id: deviceId,
      profile_id: deviceId,
      project_id: this.projectId,
      session_id: `plausible-${raw.date}-visit-${raw.visit}`,
      properties: toDots(
        sanitizeTrackedProperties(name, {
          ...(raw.href ? { href: raw.href } : {}),
          ...(raw.first && Object.keys(query).length > 0
            ? { __query: query }
            : {}),
        })
      ),
      created_at: formatClickhouseDate(
        new Date(
          Date.parse(`${raw.date}T00:00:00Z`) + Math.floor(raw.second) * 1000
        )
      ),
      country,
      city: '',
      // `US-CA` names the country again.
      region: region.startsWith(`${country}-`)
        ? region.slice(country.length + 1)
        : region,
      longitude: null,
      latitude: null,
      os:
        OS_NAMES[value(raw.system, 'operating_system')] ??
        value(raw.system, 'operating_system'),
      os_version: value(raw.system, 'operating_system_version'),
      browser: value(raw.browser, 'browser'),
      browser_version: value(raw.browser, 'browser_version'),
      device: DEVICES[value(raw.device, 'device').toLowerCase()] ?? '',
      brand: '',
      model: '',
      duration: 0,
      path: sanitizeTrackedUrl(raw.path),
      origin: raw.hostname ? `https://${raw.hostname}` : '',
      referrer: referrer.url,
      referrer_name: known?.name || referrer.name || sourceName,
      referrer_type: known?.type || referrer.type,
      imported_at: new Date().toISOString(),
      sdk_name: this.provider,
      sdk_version: this.version,
      groups: [],
    };
  }
}
