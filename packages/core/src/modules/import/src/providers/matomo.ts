import { randomUUID } from 'node:crypto';
import { isSameDomain, parsePath, toDots } from '@flarepanel/shared';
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
import type { IClickhouseProfile } from '../../../profile/profile.service';
import type { IMatomoImportConfig } from '../../import.constants';
import { BaseImportProvider } from '../base-provider';
import { type FetchJsonOptions, fetchJson, jsonLines } from '../fetch-json';

/** Visits per request; each one carries all its actions. */
const VISITS_PER_PAGE = 250;
/** Every time zone is a whole number of quarter hours from UTC. */
const ZONE_STEP_SECONDS = 15 * 60;
const CENTS = 100;

const DEVICE_TYPES: Record<string, string> = {
  desktop: 'desktop',
  smartphone: 'mobile',
  phablet: 'mobile',
  'feature phone': 'mobile',
  tablet: 'tablet',
  tv: 'smarttv',
  console: 'console',
  wearable: 'wearable',
};

/** Matomo's names where FlarePanel's own tracking stores another one. */
const OS_NAMES: Record<string, string> = {
  Mac: 'macOS',
  'GNU/Linux': 'Linux',
};

/** Matomo's word for what it could not tell. */
const UNKNOWN = 'Unknown';
const label = z.union([z.string(), z.number()]).nullish();
const amount = z.coerce.number().nullish().catch(null);
const looseText = z
  .string()
  .nullish()
  .catch(null)
  .transform((value) => (value === UNKNOWN ? '' : value));

const zMatomoAction = z
  .object({
    type: z.string(),
    timestamp: z.coerce.number(),
    url: looseText,
    pageTitle: looseText,
    timeSpent: amount,
    eventCategory: label,
    eventAction: label,
    eventName: label,
    eventValue: label,
    goalName: looseText,
    orderId: label,
    revenue: amount,
    items: amount,
    siteSearchKeyword: label,
    siteSearchCategory: label,
    siteSearchCount: label,
  })
  .catchall(z.unknown());

const zMatomoVisit = z
  .object({
    idVisit: z.coerce.string(),
    // `false` when the Matomo site hides visitor ids.
    visitorId: looseText,
    userId: looseText,
    firstActionTimestamp: z.coerce.number(),
    referrerType: looseText,
    referrerName: looseText,
    referrerKeyword: looseText,
    referrerUrl: looseText,
    campaignSource: looseText,
    campaignMedium: looseText,
    campaignContent: looseText,
    languageCode: looseText,
    deviceType: looseText,
    deviceBrand: looseText,
    deviceModel: looseText,
    operatingSystemName: looseText,
    operatingSystemVersion: looseText,
    browserName: looseText,
    browserVersion: looseText,
    countryCode: looseText,
    regionCode: looseText,
    city: looseText,
    latitude: amount,
    longitude: amount,
    resolution: looseText,
  })
  .catchall(z.unknown());

/** One action together with the visit it belongs to: one FlarePanel event. */
export const zMatomoRawEvent = z.object({
  visit: zMatomoVisit,
  action: zMatomoAction,
  /** Unix seconds, UTC. */
  at: z.number().positive(),
  /** The visit's first imported action, which carries its campaign. */
  first: z.boolean(),
});
export type MatomoRawEvent = z.infer<typeof zMatomoRawEvent>;

const zVisitPage = z.array(
  z
    .object({
      idVisit: z.coerce.string(),
      actionDetails: z.array(z.record(z.string(), z.unknown())).catch([]),
    })
    .catchall(z.unknown())
);
const zMatomoError = z.object({
  result: z.literal('error'),
  message: z.string(),
});

const IMPORTED_ACTIONS = new Set([
  'action',
  'outlink',
  'download',
  'event',
  'search',
  'goal',
  'ecommerceOrder',
]);
const DIMENSION = /^dimension\d+$/;

function dimensions(source: Record<string, unknown>): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    if (DIMENSION.test(key) && value != null && value !== '') {
      found[key] = String(value);
    }
  }
  return found;
}

/** What `match` leaves of a visit is what one event needs, not the icons. */
function slim<T extends Record<string, unknown>>(
  source: T,
  shape: Record<string, unknown>
) {
  return Object.fromEntries(
    Object.entries(source).filter(
      ([key, value]) =>
        value != null && value !== '' && (key in shape || DIMENSION.test(key))
    )
  );
}

/** A Matomo site, read visit by visit through its Live API. */
export class MatomoProvider extends BaseImportProvider<MatomoRawEvent> {
  provider = 'matomo';
  version = '1.0.0';

  constructor(
    private readonly projectId: string,
    private readonly config: IMatomoImportConfig,
    private readonly logger?: Logger,
    private readonly network: Pick<FetchJsonOptions, 'fetchPage' | 'sleep'> = {}
  ) {
    super();
  }

  getTotalEventsCount(): Promise<number> {
    return Promise.resolve(-1);
  }

  async *parseSource(
    overrideFrom?: string
  ): AsyncGenerator<MatomoRawEvent, void, unknown> {
    const { from, to } = this.config;
    for (const [day] of this.getDateChunks(overrideFrom ?? from, to)) {
      yield* this.day(day);
    }
  }

  /** One day's actions as JSON lines. */
  fetchDayExport(day: string): Promise<Response | null> {
    return Promise.resolve(jsonLines(this.day(day)));
  }

  private async *day(
    day: string
  ): AsyncGenerator<MatomoRawEvent, void, unknown> {
    // A visit that is still open moves between pages, so ids are remembered.
    const seen = new Set<string>();
    for (let offset = 0; ; offset += VISITS_PER_PAGE) {
      const visits = await this.page(day, offset);
      this.logger?.info({ day, offset, visits: visits.length }, 'Read visits');
      // Matomo can leave visits out of a page, so a short one is not the end.
      const before = seen.size;
      for (const { actionDetails, ...visit } of visits) {
        if (!seen.has(visit.idVisit)) {
          seen.add(visit.idVisit);
          yield* visitEvents(visit, actionDetails);
        }
      }
      // Empty, or a server that answers every page with the same visits.
      if (seen.size === before) {
        return;
      }
    }
  }

  private async page(day: string, offset: number) {
    const base = this.config.apiUrl
      .replace(/\/index\.php.*$/, '')
      .replace(/\/+$/, '');
    const answer = await fetchJson(`${base}/index.php`, {
      source: 'Matomo',
      // The token goes in the body: an address ends up in server logs.
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        module: 'API',
        method: 'Live.getLastVisitsDetails',
        format: 'JSON',
        idSite: this.config.siteId,
        period: 'day',
        date: day,
        filter_limit: String(VISITS_PER_PAGE),
        filter_offset: String(offset),
        filter_sort_order: 'asc',
        token_auth: this.config.token,
      }).toString(),
      ...this.network,
    });
    const failure = zMatomoError.safeParse(answer);
    if (failure.success) {
      throw new Error(`Matomo: ${failure.data.message}`);
    }
    const visits = zVisitPage.safeParse(answer);
    if (!visits.success) {
      throw new Error(
        'Matomo did not answer with visits. Check the address and the site ID.'
      );
    }
    return visits.data;
  }

  validate(rawEvent: MatomoRawEvent): boolean {
    return zMatomoRawEvent.safeParse(rawEvent).success;
  }

  transformEvent(rawEvent: MatomoRawEvent): IClickhouseEvent {
    const { visit, action, at, first } = zMatomoRawEvent.parse(rawEvent);
    const deviceId = visit.visitorId || `matomo-visit-${visit.idVisit}`;
    const { name, properties, revenue } = describeAction(action);

    // An outgoing link or a download is an address the visitor left for.
    const isPage = action.type !== 'outlink' && action.type !== 'download';
    const page =
      isPage && action.url ? parsePath(sanitizeTrackedUrl(action.url)) : null;
    const query = {
      ...(first ? campaignQuery(visit) : {}),
      ...(page?.query ?? {}),
    };
    const referrerUrl = visit.referrerUrl ?? '';
    const referrer =
      referrerUrl && !isSameDomain(referrerUrl, action.url ?? '')
        ? parseReferrer(toOriginAndPath(referrerUrl))
        : null;
    const campaign = getReferrerWithQuery(campaignQuery(visit));
    const country = visit.countryCode?.toUpperCase() ?? '';

    return {
      id: randomUUID(),
      name,
      device_id: deviceId,
      profile_id: visit.userId || deviceId,
      project_id: this.projectId,
      session_id: `matomo-${this.config.siteId}-${visit.idVisit}`,
      properties: toDots(
        sanitizeTrackedProperties(name, {
          ...dimensions(visit),
          ...dimensions(action),
          ...properties,
          ...(action.pageTitle && isPage ? { __title: action.pageTitle } : {}),
          ...(visit.languageCode ? { __language: visit.languageCode } : {}),
          ...(visit.resolution ? { __screen: visit.resolution } : {}),
          ...(Object.keys(query).length > 0 ? { __query: query } : {}),
        })
      ),
      created_at: formatClickhouseDate(new Date(at * 1000)),
      country: country.length === 2 && country !== 'XX' ? country : '',
      city: visit.city ?? '',
      region: visit.regionCode ?? '',
      longitude: visit.longitude ?? null,
      latitude: visit.latitude ?? null,
      os:
        OS_NAMES[visit.operatingSystemName ?? ''] ??
        visit.operatingSystemName ??
        '',
      os_version: visit.operatingSystemVersion ?? '',
      browser: visit.browserName ?? '',
      browser_version: visit.browserVersion ?? '',
      device: DEVICE_TYPES[visit.deviceType?.toLowerCase() ?? ''] ?? '',
      brand: visit.deviceBrand ?? '',
      model: visit.deviceModel ?? '',
      duration: Math.max(0, action.timeSpent ?? 0) * 1000,
      path: page?.path ?? '',
      origin: page?.origin ?? '',
      referrer: referrer?.url ?? '',
      referrer_name: campaign?.name || referrer?.name || '',
      referrer_type: referrer?.type || campaign?.type || '',
      imported_at: new Date().toISOString(),
      sdk_name: this.provider,
      sdk_version: this.version,
      revenue,
      groups: [],
    };
  }

  /** Matomo knows a person only by the user ID the site gave it. */
  transformEventToProfile(rawEvent: MatomoRawEvent): IClickhouseProfile | null {
    const { visit, at } = zMatomoRawEvent.parse(rawEvent);
    if (!visit.userId) {
      return null;
    }
    const seenAt = formatClickhouseDate(new Date(at * 1000));
    return {
      id: visit.userId,
      project_id: this.projectId,
      first_name: '',
      last_name: '',
      email: '',
      avatar: '',
      is_external: true,
      properties: {},
      created_at: seenAt,
      last_seen_at: seenAt,
      groups: [],
    };
  }
}

/**
 * A visit's actions with their UTC times. Matomo gives the visit in UTC but
 * its actions in the site's time zone; the first action marks the start of
 * the visit, so the difference between the two is the zone.
 */
function* visitEvents(
  visit: { idVisit: string } & Record<string, unknown>,
  actions: Record<string, unknown>[]
): Generator<MatomoRawEvent> {
  const times = actions
    .map((action) => Number(action.timestamp))
    .filter((time) => time > 0);
  const startedAt = Number(visit.firstActionTimestamp);
  if (times.length === 0 || !(startedAt > 0)) {
    return;
  }
  const zone =
    Math.round((Math.min(...times) - startedAt) / ZONE_STEP_SECONDS) *
    ZONE_STEP_SECONDS;
  const slimVisit = slim(visit, zMatomoVisit.shape) as MatomoRawEvent['visit'];
  let first = true;
  for (const action of actions) {
    if (!IMPORTED_ACTIONS.has(String(action.type))) {
      continue;
    }
    yield {
      visit: slimVisit,
      action: slim(action, zMatomoAction.shape) as MatomoRawEvent['action'],
      at: Number(action.timestamp) - zone,
      first,
    };
    first = false;
  }
}

/** Matomo removes campaign tags from the page address and keeps their values. */
function campaignQuery(visit: MatomoRawEvent['visit']): Record<string, string> {
  if (visit.referrerType !== 'campaign') {
    return {};
  }
  const query: Record<string, string> = {};
  const tags = {
    utm_campaign: visit.referrerName,
    utm_term: visit.referrerKeyword,
    utm_source: visit.campaignSource,
    utm_medium: visit.campaignMedium,
    utm_content: visit.campaignContent,
  };
  for (const [tag, value] of Object.entries(tags)) {
    if (value) {
      query[tag] = value;
    }
  }
  return query;
}

function describeAction(action: MatomoRawEvent['action']): {
  name: string;
  properties: Record<string, unknown>;
  revenue?: number;
} {
  switch (action.type) {
    case 'outlink':
      return { name: 'link_out', properties: { href: action.url ?? '' } };
    case 'download':
      return {
        name: 'file_download',
        properties: { href: toOriginAndPath(action.url ?? '') },
      };
    case 'search':
      return {
        name: 'site_search',
        properties: {
          keyword: action.siteSearchKeyword,
          category: action.siteSearchCategory,
          results: action.siteSearchCount,
        },
      };
    case 'event':
      return {
        name: String(action.eventAction || action.eventCategory || 'event'),
        properties: {
          category: action.eventCategory,
          name: action.eventName,
          value: action.eventValue,
        },
      };
    case 'goal':
      return {
        name: action.goalName || 'goal',
        // Not revenue: an order counted as a goal would be added twice.
        properties: { goal: true, value: action.revenue || undefined },
      };
    case 'ecommerceOrder':
      return {
        name: 'revenue',
        properties: { orderId: action.orderId, items: action.items },
        revenue: Math.max(0, Math.round((action.revenue ?? 0) * CENTS)),
      };
    default:
      return { name: 'screen_view', properties: {} };
  }
}
