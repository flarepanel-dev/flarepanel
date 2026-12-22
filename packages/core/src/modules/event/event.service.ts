import { type SqlFragment, sql } from '@flarepanel/db/src/clickhouse/sql';
import type { EventMeta, Prisma } from '@flarepanel/db/src/prisma-client';
import { getCache } from '@flarepanel/redis';
import {
  resolveDateRange,
  withoutReservedPropertyKeys,
} from '@flarepanel/shared';
import { clone, mergeDeepRight, uniq } from 'ramda';
import { cacheablePerDeps } from '../../cacheable-per-deps';
import { chQuery } from '../../ch-query';
import type { ServiceDeps, Services } from '../../services';
import { toRangeBoundaryLiteral } from '../../shared/ch-dates';
import { stripFixedStringPadding } from '../../shared/ch-fixed-string';
import { TABLE_NAMES } from '../../shared/ch-tables';
import { toRowFilters } from '../chart/src/engine/store-rows';
import { getEventFiltersWhereClause } from '../chart/src/filter-where';
import { buildFilterWhere } from '../chart/src/table-filter-where';
import {
  type BotCountRow,
  botAggregatePath,
  emptyBotStats,
  summarizeBotCounts,
} from '../ingest/cloudflare/bot-store';
import type { ListEventsQuery } from '../ingest/cloudflare/engine';
import type { RowFilter } from '../ingest/cloudflare/filter-eval';
import {
  wallClockEndMs,
  wallClockToMs,
} from '../ingest/cloudflare/time-buckets';
import {
  getProfileById,
  getProfilesCached,
  type IServiceProfile,
  type IServiceUpsertProfile,
  upsertProfile,
} from '../profile/profile.service';
import type { IChartEventFilter } from '../report/report.constants';
import type { IClickhouseSession } from '../session/session.service';
import {
  type BotGroup,
  type BotVerifiedFilter,
  botMonthlyCap,
  EVENT_COLUMNS,
  type EventListColumn,
  type IBotStats,
  type QueryEventsEqualityColumn,
} from './event.constants';
import { buildClickhouseEvent } from './src/clickhouse-event';
import { convertClickhouseDateToJs, formatClickhouseDate } from './src/dates';
import type { CompiledFilterClauses } from './src/filter-clauses';
import {
  botEventsCountQuery,
  botEventsQuery,
  type EventFilterJoins,
  type EventListQuery,
  type EventsCountQuery,
  eventByIdQuery,
  eventListQuery,
  eventPropertiesQuery,
  eventPropertyValuesQuery,
  eventsCountQuery,
  NO_FILTER_JOINS,
  queryEventsQuery,
  topEventNamesQuery,
  topOriginsQuery,
  topPagesQuery,
} from './src/sql';

export type { IEventColumn } from './event.constants';
export {
  EVENT_COLUMNS,
  EVENT_LIST_COLUMNS,
  QUERY_EVENTS_EQUALITY_COLUMNS,
} from './event.constants';

const EVENT_METAS_CACHE_SECONDS = 60 * 5;
// Named explicitly so the Redis key stays `cachable:getEventMetas:<projectId>`.
const EVENT_METAS_CACHE_NAME = 'getEventMetas';
const TOP_EVENT_NAMES_CACHE_SECONDS = 60 * 10;
const EVENT_LIST_DEFAULT_LOOKBACK_DAYS = 0.5;
const EVENT_LIST_MAX_LOOKBACK_DAYS_DEFAULT = 365 * 5;
const QUERY_EVENTS_DEFAULT_LIMIT = 20;
const MASK_CHARACTER = '*';
const MASK_VISIBLE_PREFIX = 4;
const MASK_MIN_LENGTH_FOR_PREFIX = 8;
const MASKABLE_CHARACTERS = /(\w)/g;
const EVENTS_ALIAS = 'e';
const PROFILE_FILTER_PREFIX = 'profile.';
const GROUP_FILTER_PREFIX = 'group.';
const LOCALHOST_ORIGIN_MARKER = 'localhost:';

// Always sent as `session_timezone: 'UTC'` to keep these queries' result
// sets consistent.
const CLIX_SESSION_TIMEZONE = { session_timezone: 'UTC' } as const;

const QUERY_EVENTS_FILTER_TARGET = {
  selfTable: 'events',
  profileIdExpr: 'profile_id',
  groupsExpr: 'groups',
} as const;

export type IImportedEvent = Omit<
  IClickhouseEvent,
  'properties' | 'profile' | 'meta' | 'imported_at'
> & {
  properties: Record<string, unknown>;
};

export interface IServicePage {
  path: string;
  count: number;
  project_id: string;
  first_seen: string;
  title: string;
  origin: string;
}

export interface IClickhouseBotEvent {
  id: string;
  name: string;
  type: string;
  project_id: string;
  path: string;
  created_at: string;
  /** ClickHouse: 0 when the hit reported no status. */
  status?: number | null;
  /** ClickHouse: 1 verified, 0 not verified, -1 unknown. */
  verified?: boolean | number | null;
  verified_category?: string | null;
}

export interface IServiceBotEvent {
  id: string;
  name: string;
  type: string;
  projectId: string;
  path: string;
  createdAt: Date;
}

export type IServiceCreateBotEventPayload = Omit<IServiceBotEvent, 'id'>;

export interface IClickhouseEvent {
  id: string;
  name: string;
  device_id: string;
  profile_id: string;
  project_id: string;
  session_id: string;
  path: string;
  origin: string;
  referrer: string;
  referrer_name: string;
  referrer_type: string;
  duration: number;
  properties: Record<string, string | number | boolean | undefined | null>;
  created_at: string;
  country: string;
  city: string;
  region: string;
  longitude: number | null;
  latitude: number | null;
  os: string;
  os_version: string;
  browser: string;
  browser_version: string;
  device: string;
  brand: string;
  model: string;
  imported_at: string | null;
  // Ingestion (ClickHouse-insert) time, the cursor for object-store exports. Optional
  // because most read queries don't select it.
  inserted_at?: string;
  sdk_name: string;
  sdk_version: string;
  revenue?: number;
  groups: string[];

  // Not stored on the event row; populated by readers that join them.
  profile?: IServiceProfile;
  meta?: EventMeta;
}

export interface IServiceEvent {
  id: string;
  name: string;
  deviceId: string;
  profileId: string;
  projectId: string;
  sessionId: string;
  properties: Record<string, unknown> & {
    hash?: string;
    query?: Record<string, unknown>;
  };
  createdAt: Date;
  country?: string | undefined;
  city?: string | undefined;
  region?: string | undefined;
  longitude?: number | undefined | null;
  latitude?: number | undefined | null;
  os?: string | undefined;
  osVersion?: string | undefined;
  browser?: string | undefined;
  browserVersion?: string | undefined;
  device?: string | undefined;
  brand?: string | undefined;
  model?: string | undefined;
  duration?: number;
  path: string;
  origin: string;
  referrer: string | undefined;
  referrerName: string | undefined;
  referrerType: string | undefined;
  importedAt: Date | undefined;
  profile: IServiceProfile | undefined;
  meta: EventMeta | undefined;
  sdkName: string | undefined;
  sdkVersion: string | undefined;
  revenue?: number;
  groups: string[];
}

export type IServiceCreateEventPayload = Omit<
  IServiceEvent,
  'id' | 'importedAt' | 'profile' | 'meta'
>;
/**
 * A create payload whose id was already minted upstream (the ingest producer).
 * Reusing it means a redelivered Kafka message lands as an identical-id row.
 */
export type IServiceCreateEventPayloadWithId = IServiceCreateEventPayload & {
  id?: string;
};
export type IServiceImportedEventPayload = Omit<
  IServiceEvent,
  'profile' | 'meta'
>;

export interface IServiceEventMinimal {
  id: string;
  name: string;
  projectId: string;
  sessionId: string;
  createdAt: Date;
  country?: string | undefined;
  longitude?: number | undefined | null;
  latitude?: number | undefined | null;
  os?: string | undefined;
  browser?: string | undefined;
  device?: string | undefined;
  brand?: string | undefined;
  duration?: number;
  path: string;
  origin: string;
  referrer: string | undefined;
  meta: EventMeta | undefined;
  minimal: boolean;
}

type SelectHelper<T> = {
  [K in keyof T]?: boolean;
};

export type EventListSelect = SelectHelper<IServiceEvent>;

interface GetEventsOptions {
  profile?: boolean;
  meta?: boolean | Prisma.EventMetaSelect;
}

export function transformSessionToEvent(
  session: IClickhouseSession
): IServiceEvent {
  return {
    id: '', // Not used
    name: 'screen_view',
    sessionId: session.id,
    profileId: session.profile_id,
    path: session.exit_path,
    origin: session.exit_origin,
    createdAt: convertClickhouseDateToJs(session.ended_at),
    referrer: session.referrer,
    referrerName: session.referrer_name,
    referrerType: session.referrer_type,
    os: session.os,
    osVersion: session.os_version,
    browser: session.browser,
    browserVersion: session.browser_version,
    device: session.device,
    brand: session.brand,
    model: session.model,
    country: session.country,
    region: session.region,
    city: session.city,
    longitude: session.longitude,
    latitude: session.latitude,
    projectId: session.project_id,
    deviceId: session.device_id,
    duration: 0,
    revenue: session.revenue,
    properties: {
      is_bounce: session.is_bounce,
      __query: {
        utm_medium: session.utm_medium,
        utm_source: session.utm_source,
        utm_campaign: session.utm_campaign,
        utm_content: session.utm_content,
        utm_term: session.utm_term,
      },
    },
    profile: undefined,
    meta: undefined,
    importedAt: undefined,
    sdkName: undefined,
    sdkVersion: undefined,
    groups: [],
  };
}

export function transformEvent(event: IClickhouseEvent): IServiceEvent {
  return {
    id: event.id,
    name: event.name,
    deviceId: event.device_id,
    profileId: event.profile_id,
    projectId: event.project_id,
    sessionId: event.session_id,
    properties: withoutReservedPropertyKeys(event.properties),
    createdAt: convertClickhouseDateToJs(event.created_at),
    country: stripFixedStringPadding(event.country),
    city: event.city,
    region: event.region,
    longitude: event.longitude,
    latitude: event.latitude,
    os: event.os,
    osVersion: event.os_version,
    browser: event.browser,
    browserVersion: event.browser_version,
    device: event.device,
    brand: event.brand,
    model: event.model,
    path: event.path,
    origin: event.origin,
    referrer: event.referrer,
    referrerName: event.referrer_name,
    referrerType: event.referrer_type,
    meta: event.meta,
    importedAt: event.imported_at ? new Date(event.imported_at) : undefined,
    sdkName: event.sdk_name,
    sdkVersion: event.sdk_version,
    profile: event.profile,
    revenue: event.revenue,
    groups: event.groups ?? [],
  };
}

function maskString(str: string, mask = MASK_CHARACTER) {
  const allMasked = str.replace(MASKABLE_CHARACTERS, mask);
  if (str.length < MASK_MIN_LENGTH_FOR_PREFIX) {
    return allMasked;
  }

  return `${str.slice(0, MASK_VISIBLE_PREFIX)}${allMasked.slice(MASK_VISIBLE_PREFIX)}`;
}

export function transformMinimalEvent(
  event: IServiceEvent
): IServiceEventMinimal {
  return {
    id: event.id,
    name: event.name,
    projectId: event.projectId,
    sessionId: event.sessionId,
    createdAt: event.createdAt,
    country: event.country,
    longitude: event.longitude,
    latitude: event.latitude,
    os: event.os,
    browser: event.browser,
    device: event.device,
    brand: event.brand,
    duration: event.duration,
    path: maskString(event.path),
    origin: event.origin,
    referrer: event.referrer,
    meta: event.meta,
    minimal: true,
  };
}

export async function getEventMetas(deps: ServiceDeps, projectId: string) {
  return deps.db.eventMeta.findMany({
    where: {
      projectId,
    },
  });
}

export const getEventMetasCached = cacheablePerDeps(
  EVENT_METAS_CACHE_NAME,
  getEventMetas,
  EVENT_METAS_CACHE_SECONDS
);

function emptyProfile(profileId: string, projectId: string): IServiceProfile {
  return {
    id: profileId,
    email: '',
    avatar: '',
    firstName: '',
    lastName: '',
    createdAt: new Date(),
    lastSeenAt: new Date(),
    projectId,
    isExternal: false,
    properties: {},
    groups: [],
  };
}

async function attachProfiles(
  deps: ServiceDeps,
  events: IClickhouseEvent[],
  projectId: string
) {
  const ids = events
    .filter((e) => e.device_id !== e.profile_id)
    .map((e) => e.profile_id);
  const profiles = await getProfilesCached(deps, ids, projectId);

  const map = new Map<string, IServiceProfile>();
  for (const profile of profiles) {
    map.set(profile.id, profile);
  }

  for (const event of events) {
    event.profile =
      map.get(event.profile_id) ?? emptyProfile(event.profile_id, projectId);
  }
}

async function attachMetas(
  deps: ServiceDeps,
  events: IClickhouseEvent[],
  projectId: string
) {
  const metas = await getEventMetasCached(deps, projectId);
  const map = new Map<string, EventMeta>();
  for (const meta of metas) {
    map.set(meta.name, meta);
  }
  for (const event of events) {
    event.meta = map.get(event.name);
  }
}

/** Store list pages a tool read may take (each holds up to 1,000 events). */
const STORED_EVENTS_MAX_CALLS = 50;
/** Without a start date, a filtered Workers count covers the hot window. */
const STORED_COUNT_DEFAULT_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A UTC `yyyy-MM-dd HH:mm:ss` boundary as a Date. */
function utcBoundary(literal: string): Date {
  return new Date(`${literal.replace(' ', 'T')}Z`);
}

/**
 * Newest-first events from the project's Durable Object: `skip` of them
 * passed over, then up to `limit` returned.
 */
async function readStoredEvents(
  store: NonNullable<ServiceDeps['eventStore']>,
  projectId: string,
  query: Omit<ListEventsQuery, 'cursor' | 'take'>,
  limit: number,
  skip = 0
): Promise<IClickhouseEvent[]> {
  const events: IClickhouseEvent[] = [];
  let toSkip = skip;
  let cursor: string | null = null;
  for (let call = 0; call < STORED_EVENTS_MAX_CALLS; call++) {
    const page = await store.listEvents(projectId, {
      ...query,
      cursor,
      take: Math.min(1000, toSkip + limit - events.length),
    });
    const dropped = Math.min(toSkip, page.events.length);
    toSkip -= dropped;
    events.push(...page.events.slice(dropped));
    cursor = page.cursor;
    if (events.length >= limit || cursor === null) {
      break;
    }
  }
  return events.slice(0, limit);
}

/** The event list filters of `GetEventListOptions` as the store reads them. */
function storedListFilters(
  options: Pick<GetEventListOptions, 'filters' | 'cohortId'>
): RowFilter[] {
  const filters = toRowFilters(options.filters);
  if (options.cohortId) {
    filters.push({
      name: 'profile_id',
      operator: 'inCohort',
      value: [options.cohortId],
    });
  }
  return filters;
}

export async function getEvents(
  deps: ServiceDeps,
  query: SqlFragment,
  options: GetEventsOptions = {}
): Promise<IServiceEvent[]> {
  const events = await chQuery<IClickhouseEvent>(deps, query);
  const projectId = events[0]?.project_id;
  if (options.profile && projectId) {
    await attachProfiles(deps, events, projectId);
  }
  if (options.meta && projectId) {
    await attachMetas(deps, events, projectId);
  }
  return events.map(transformEvent);
}

/**
 * Persist an event to ClickHouse (via the buffer) and upsert the profile on session
 * boundaries. Does NOT touch the session-row buffer: callers producing events other
 * than session_start / session_end must call `sessionBuffer.ingest()` first.
 */
export async function createEvent(
  deps: ServiceDeps,
  payload: IServiceCreateEventPayloadWithId
) {
  if (!payload.profileId && payload.deviceId) {
    payload.profileId = payload.deviceId;
  }

  const event = buildClickhouseEvent(payload);

  deps.buffers.event.add(event);

  const promises: Promise<unknown>[] = [];

  if (payload.profileId) {
    const profile: IServiceUpsertProfile = {
      id: String(payload.profileId),
      isExternal: payload.profileId !== payload.deviceId,
      projectId: payload.projectId,
      properties: {
        path: payload.path,
        country: payload.country,
        city: payload.city,
        region: payload.region,
        longitude: payload.longitude,
        latitude: payload.latitude,
        os: payload.os,
        os_version: payload.osVersion,
        browser: payload.browser,
        browser_version: payload.browserVersion,
        device: payload.device,
        brand: payload.brand,
        model: payload.model,
        referrer: payload.referrer,
        referrer_name: payload.referrerName,
        referrer_type: payload.referrerType,
      },
    };

    // Only upsert the profile on session boundaries (session_start covers fresh
    // activity; session_end is synthesized by the worker). `isFromEvent=true` makes
    // profile-buffer skip the add when the profile is in the 1h Redis cache, so
    // profile.last_seen_at is only as fine as that TTL. Accepted: anonymous profile
    // data is stable across a session, and recency queries should use event timestamps.
    if (payload.name === 'session_start' || payload.name === 'session_end') {
      promises.push(upsertProfile(deps, profile, true));
    }
  }

  await Promise.all(promises);

  return {
    document: event,
  };
}

export interface GetEventListOptions {
  projectId: string;
  profileId?: string;
  sessionId?: string;
  groupId?: string;
  cohortId?: string;
  take: number;
  cursor?: number | Date;
  events?: string[] | null;
  filters?: IChartEventFilter[];
  startDate?: Date;
  endDate?: Date;
  select?: EventListSelect;
  /** `event.conversions`' extra `name IN (..)` narrowing. */
  conversionNames?: string[];
  dateIntervalInDays?: number;
}

/** Default projection, merged under whatever the caller asks for. */
const DEFAULT_EVENT_LIST_SELECT: EventListSelect = {
  id: true,
  name: true,
  deviceId: true,
  profileId: true,
  sessionId: true,
  projectId: true,
  createdAt: true,
  path: true,
  duration: true,
  city: true,
  country: true,
  os: true,
  browser: true,
};

const SELECT_TO_COLUMN: readonly [keyof EventListSelect, EventListColumn][] = [
  ['id', 'id'],
  ['name', 'name'],
  ['deviceId', 'device_id'],
  ['profileId', 'profile_id'],
  ['sessionId', 'session_id'],
  ['properties', 'properties'],
  ['country', 'country'],
  ['city', 'city'],
  ['region', 'region'],
  ['longitude', 'longitude'],
  ['latitude', 'latitude'],
  ['os', 'os'],
  ['osVersion', 'os_version'],
  ['browser', 'browser'],
  ['browserVersion', 'browser_version'],
  ['device', 'device'],
  ['brand', 'brand'],
  ['model', 'model'],
  ['path', 'path'],
  ['origin', 'origin'],
  ['referrer', 'referrer'],
  ['referrerName', 'referrer_name'],
  ['referrerType', 'referrer_type'],
  ['importedAt', 'imported_at'],
  ['sdkName', 'sdk_name'],
  ['sdkVersion', 'sdk_version'],
  ['revenue', 'revenue'],
  ['groups', 'groups'],
];

function eventListColumns(select: EventListSelect): EventListColumn[] {
  const columns: EventListColumn[] = ['created_at', 'project_id'];
  for (const [key, column] of SELECT_TO_COLUMN) {
    if (select[key]) {
      columns.push(column);
    }
  }
  return columns;
}

/** Which joins the compiled `profile.*` / `group.*` filters will read from. */
function eventFilterJoins(filters: IChartEventFilter[]): EventFilterJoins {
  const profileColumns = uniq(
    filters
      .filter((f) => f.name.startsWith(PROFILE_FILTER_PREFIX))
      .map((f) => f.name.replace(PROFILE_FILTER_PREFIX, '').split('.')[0])
      .filter((column): column is string => column !== undefined)
  );
  const groups = filters.some((f) => f.name.startsWith(GROUP_FILTER_PREFIX));
  return { profileColumns, groups };
}

async function compileEventFilters(
  filters: IChartEventFilter[] | undefined,
  projectId: string
): Promise<{ filterClauses: CompiledFilterClauses; joins: EventFilterJoins }> {
  if (!filters) {
    return { filterClauses: {}, joins: NO_FILTER_JOINS };
  }
  return {
    filterClauses: getEventFiltersWhereClause(filters, projectId, EVENTS_ALIAS),
    joins: eventFilterJoins(filters),
  };
}

/**
 * The lookback window applies for a Date cursor and when there is no cursor
 * and no date bound at all. A numeric cursor of 0 is the first page, not "no
 * cursor", and either date bound alone is enough to skip the window (#477).
 */
function hasEventListLookback(options: GetEventListOptions): boolean {
  const { cursor, startDate, endDate } = options;
  return (
    cursor instanceof Date || (cursor === undefined && !startDate && !endDate)
  );
}

export async function getEventList(
  deps: ServiceDeps,
  options: GetEventListOptions
): Promise<IServiceEvent[]> {
  const {
    cursor,
    take,
    projectId,
    profileId,
    sessionId,
    groupId,
    cohortId,
    events,
    filters,
    startDate,
    endDate,
    conversionNames,
    select: incomingSelect,
    dateIntervalInDays = EVENT_LIST_DEFAULT_LOOKBACK_DAYS,
  } = options;

  // Workers: the project's Durable Object, newest first; a page number skips
  // that many pages, a Date cursor ends the window there.
  if (deps.eventStore) {
    const until =
      cursor instanceof Date && (!endDate || cursor < endDate)
        ? cursor
        : endDate;
    const stored = await readStoredEvents(
      deps.eventStore,
      projectId,
      {
        profileId,
        sessionId,
        groupId,
        names: events?.length ? events : conversionNames,
        filters: storedListFilters({ filters, cohortId }),
        startDate,
        endDate: until,
      },
      take,
      typeof cursor === 'number' ? Math.max(0, cursor * take) : 0
    );
    const wants = mergeDeepRight(
      DEFAULT_EVENT_LIST_SELECT,
      incomingSelect ?? {}
    ) as EventListSelect;
    if (wants.profile ?? true) {
      await attachProfiles(deps, stored, projectId);
    }
    if (wants.meta ?? true) {
      await attachMetas(deps, stored, projectId);
    }
    return stored.map(transformEvent);
  }

  // Deployment-tunable ceiling for the empty-result lookback
  // (EVENT_LIST_MAX_LOOKBACK_DAYS).
  const maxLookbackDays =
    deps.config.query.eventListMaxLookbackDays ??
    EVENT_LIST_MAX_LOOKBACK_DAYS_DEFAULT;
  const lookbackDays = Math.min(dateIntervalInDays, maxLookbackDays);
  const hasLookback = hasEventListLookback(options);

  const select = mergeDeepRight(
    DEFAULT_EVENT_LIST_SELECT,
    incomingSelect ?? {}
  ) as EventListSelect;

  const { filterClauses, joins } = await compileEventFilters(
    filters,
    projectId
  );

  const query: EventListQuery = {
    projectId,
    columns: eventListColumns(select),
    take,
    offset: typeof cursor === 'number' ? Math.max(0, cursor * take) : undefined,
    cursor: cursor instanceof Date ? cursor : undefined,
    lookbackDays: hasLookback ? lookbackDays : undefined,
    profileId,
    sessionId,
    groupId,
    cohortId,
    startDate,
    endDate,
    events: events ?? undefined,
    filterClauses,
    joins,
    conversionNames,
  };

  const data = await getEvents(deps, eventListQuery(query), {
    profile: select.profile ?? true,
    meta: select.meta ?? true,
  });

  if (data.length === 0 && hasLookback && lookbackDays < maxLookbackDays) {
    return getEventList(deps, {
      ...options,
      dateIntervalInDays: dateIntervalInDays * 2,
    });
  }

  return data;
}

export async function getEventsCount(
  deps: ServiceDeps,
  {
    projectId,
    profileId,
    groupId,
    cohortId,
    events,
    filters,
    startDate,
    endDate,
  }: Omit<GetEventListOptions, 'cursor' | 'take'>
): Promise<number> {
  if (deps.eventStore) {
    const rowFilters = storedListFilters({ filters, cohortId });
    if (profileId) {
      rowFilters.push({
        name: 'profile_id',
        operator: 'is',
        value: [profileId],
      });
    }
    const to = endDate ?? new Date();
    const { rows } = await deps.eventStore.eventCounts(projectId, {
      from:
        startDate?.getTime() ??
        to.getTime() - STORED_COUNT_DEFAULT_DAYS * DAY_MS,
      to: to.getTime(),
      by: 'name',
      names: events?.length ? events : undefined,
      filters: rowFilters,
      groupId,
      limit: Number.MAX_SAFE_INTEGER,
    });
    return rows.reduce((sum, row) => sum + row.count, 0);
  }
  const { filterClauses, joins } = await compileEventFilters(
    filters,
    projectId
  );
  const query: EventsCountQuery = {
    projectId,
    profileId,
    groupId,
    cohortId,
    startDate,
    endDate,
    events: events ?? undefined,
    filterClauses,
    joins,
  };
  const res = await chQuery<{ count: number }>(deps, eventsCountQuery(query));
  return res[0]?.count ?? 0;
}

const HTTP_STATUS_MIN = 100;
const HTTP_STATUS_MAX = 599;
const VERIFIED_UNKNOWN = -1;

/** What a bot hit may also carry: its response status and the edge's verdict. */
export interface BotHitDetails {
  status?: number;
  verified?: boolean;
  verifiedCategory?: string;
}

/** The status as ClickHouse stores it: 0 when absent or not an HTTP status. */
function storedBotStatus(status: number | undefined): number {
  return status !== undefined &&
    Number.isInteger(status) &&
    status >= HTTP_STATUS_MIN &&
    status <= HTTP_STATUS_MAX
    ? status
    : 0;
}

function storedBotVerified(verified: boolean | undefined): number {
  if (verified === undefined) {
    return VERIFIED_UNKNOWN;
  }
  return verified ? 1 : 0;
}

export async function createBotEvent(
  deps: ServiceDeps,
  {
    name,
    type,
    projectId,
    createdAt,
    path,
    status,
    verified,
    verifiedCategory,
  }: IServiceCreateBotEventPayload & BotHitDetails
) {
  return deps.buffers.bot.add({
    id: crypto.randomUUID(),
    name,
    type,
    project_id: projectId,
    path,
    created_at: formatClickhouseDate(createdAt),
    status: storedBotStatus(status),
    verified: storedBotVerified(verified),
    verified_category: verifiedCategory ?? '',
  });
}

/** A ClickHouse bot row as the dashboard reads it: "not reported" becomes null. */
function readBotEventRow(row: IClickhouseBotEvent) {
  const verified = Number(row.verified ?? VERIFIED_UNKNOWN);
  return {
    ...row,
    status: Number(row.status ?? 0) > 0 ? Number(row.status) : null,
    verified: verified === VERIFIED_UNKNOWN ? null : verified === 1,
    verified_category: row.verified_category || null,
    createdAt: convertClickhouseDateToJs(row.created_at),
  };
}

export async function getConversionEventNames(
  deps: ServiceDeps,
  projectId: string
) {
  return deps.db.eventMeta.findMany({
    where: {
      projectId,
      conversion: true,
    },
  });
}

export async function getTopPages(
  deps: ServiceDeps,
  {
    projectId,
    cursor,
    take,
    search,
  }: {
    projectId: string;
    cursor?: number;
    take: number;
    search?: string;
  }
): Promise<IServicePage[]> {
  return chQuery<IServicePage>(
    deps,
    topPagesQuery({
      projectId,
      take,
      offset: Math.max(0, (cursor ?? 0) * take),
      search,
    })
  );
}

export async function getEventById(
  deps: ServiceDeps,
  {
    projectId,
    id,
    createdAt,
  }: {
    projectId: string;
    id: string;
    createdAt?: Date;
  }
): Promise<IServiceEvent | null> {
  const [rows, metas] = await Promise.all([
    deps.eventStore
      ? deps.eventStore
          .findEvent(projectId, id, createdAt)
          .then((json) => (json ? [JSON.parse(json) as IClickhouseEvent] : []))
      : chQuery<IClickhouseEvent>(
          deps,
          eventByIdQuery({ projectId, id, createdAt }),
          CLIX_SESSION_TIMEZONE
        ),
    getEventMetasCached(deps, projectId),
  ]);
  const row = rows[0];
  if (!row) {
    return null;
  }
  const event = transformEvent(row);

  if (event.profileId) {
    const profile = await getProfileById(deps, event.profileId, projectId);
    if (profile) {
      event.profile = profile;
    }
  }

  event.meta = metas.find((meta) => meta.name === event.name);

  return event;
}

/** Same cap as the ClickHouse top-event-names query. */
const TOP_EVENT_NAMES_WORKERS_LIMIT = 50;

export async function getTopEventNames(
  deps: ServiceDeps,
  projectId: string
): Promise<string[]> {
  if (deps.eventStore) {
    return (await deps.eventStore.eventNames(projectId))
      .slice(0, TOP_EVENT_NAMES_WORKERS_LIMIT)
      .map((row) => row.name);
  }
  return getCache(
    `mcp:event-names:${projectId}`,
    TOP_EVENT_NAMES_CACHE_SECONDS,
    async () => {
      const rows = await chQuery<{ name: string; count: number }>(
        deps,
        topEventNamesQuery(projectId),
        CLIX_SESSION_TIMEZONE
      );
      return rows.map((r) => r.name);
    }
  );
}

export const listEventNamesCore = (
  deps: ServiceDeps,
  projectId: string
): Promise<string[]> => getTopEventNames(deps, projectId);

export async function listEventPropertiesCore(
  deps: ServiceDeps,
  input: {
    projectId: string;
    eventName?: string;
  }
): Promise<{
  columns: readonly string[];
  properties: Array<{ property_key: string; event_name: string }>;
}> {
  if (deps.eventStore) {
    const keys = await deps.eventStore.propertyKeys(
      input.projectId,
      input.eventName
    );
    return {
      columns: EVENT_COLUMNS,
      properties: keys.map((key) => ({
        property_key: key,
        event_name: input.eventName ?? '',
      })),
    };
  }
  const rows = await chQuery<{ property_key: string; event_name: string }>(
    deps,
    eventPropertiesQuery(input),
    CLIX_SESSION_TIMEZONE
  );
  return { columns: EVENT_COLUMNS, properties: rows };
}

export async function getEventPropertyValuesCore(
  deps: ServiceDeps,
  input: {
    projectId: string;
    eventName: string;
    propertyKey: string;
  }
): Promise<{ event: string; property: string; values: string[] }> {
  if (deps.eventStore) {
    // Top-level columns (`country`, `path`, …) are read from the event row;
    // anything else is a custom property. Prefixing every key made the
    // columns `list_event_properties` advertises always come back empty.
    const isColumn = (EVENT_COLUMNS as readonly string[]).includes(
      input.propertyKey
    );
    const key =
      isColumn || input.propertyKey.startsWith('properties.')
        ? input.propertyKey
        : `properties.${input.propertyKey}`;
    return {
      event: input.eventName,
      property: input.propertyKey,
      values: await deps.eventStore.propertyValues(
        input.projectId,
        input.eventName,
        key
      ),
    };
  }
  const rows = await chQuery<{ value: string }>(
    deps,
    eventPropertyValuesQuery(input),
    CLIX_SESSION_TIMEZONE
  );

  return {
    event: input.eventName,
    property: input.propertyKey,
    values: rows.map((r) => r.value),
  };
}

export interface QueryEventsInput {
  projectId: string;
  startDate?: string;
  endDate?: string;
  eventNames?: string[];
  path?: string;
  country?: string;
  city?: string;
  device?: string;
  browser?: string;
  os?: string;
  referrer?: string;
  referrerName?: string;
  referrerType?: string;
  sessionId?: string;
  profileId?: string;
  profileIds?: string[];
  properties?: Record<string, string>;
  filters?: IChartEventFilter[];
  limit?: number;
}

const QUERY_EVENTS_INPUT_TO_COLUMN: readonly [
  keyof QueryEventsInput,
  QueryEventsEqualityColumn,
][] = [
  ['path', 'path'],
  ['referrer', 'referrer'],
  ['referrerName', 'referrer_name'],
  ['referrerType', 'referrer_type'],
  ['device', 'device'],
  ['country', 'country'],
  ['city', 'city'],
  ['os', 'os'],
  ['browser', 'browser'],
];

function queryEventsEquals(
  input: QueryEventsInput
): Partial<Record<QueryEventsEqualityColumn, string>> {
  const equals: Partial<Record<QueryEventsEqualityColumn, string>> = {};
  for (const [key, column] of QUERY_EVENTS_INPUT_TO_COLUMN) {
    const value = input[key];
    if (typeof value === 'string' && value) {
      equals[column] = value;
    }
  }
  return equals;
}

// Skip the default 30-day date filter when sessionId is set — a session id
// is unique and narrow enough to query directly. Without this, an older
// session's events would be silently excluded. A caller that still passes
// dates alongside a sessionId is honoured.
function queryEventsDateRange(
  input: QueryEventsInput
): { start: string; end: string } | undefined {
  const wantsRange = !input.sessionId || input.startDate || input.endDate;
  if (!wantsRange) {
    return undefined;
  }
  const { startDate, endDate } = resolveDateRange(
    input.startDate,
    input.endDate
  );
  return {
    start: toRangeBoundaryLiteral(startDate, 'start'),
    end: toRangeBoundaryLiteral(endDate, 'end'),
  };
}

export async function queryEventsCore(
  deps: ServiceDeps,
  input: QueryEventsInput
): Promise<IClickhouseEvent[]> {
  if (deps.eventStore) {
    const filters = toRowFilters(input.filters);
    if (input.profileIds?.length) {
      filters.push({
        name: 'profile_id',
        operator: 'is',
        value: input.profileIds,
      });
    }
    for (const [column, value] of Object.entries(queryEventsEquals(input))) {
      filters.push({ name: column, operator: 'is', value: [value] });
    }
    for (const [key, value] of Object.entries(input.properties ?? {})) {
      filters.push({
        name: `properties.${key}`,
        operator: 'is',
        value: [value],
      });
    }
    const range = queryEventsDateRange(input);
    return readStoredEvents(
      deps.eventStore,
      input.projectId,
      {
        profileId: input.profileId,
        sessionId: input.sessionId,
        names: input.eventNames,
        filters,
        startDate: range ? utcBoundary(range.start) : undefined,
        endDate: range ? utcBoundary(range.end) : undefined,
      },
      input.limit ?? QUERY_EVENTS_DEFAULT_LIMIT
    );
  }
  let filterClauses: CompiledFilterClauses = {};
  if (input.filters?.length) {
    filterClauses = buildFilterWhere(
      input.filters,
      input.projectId,
      QUERY_EVENTS_FILTER_TARGET
    );
  }
  return chQuery<IClickhouseEvent>(
    deps,
    queryEventsQuery({
      projectId: input.projectId,
      sessionId: input.sessionId,
      profileId: input.profileId,
      profileIds: input.profileIds,
      eventNames: input.eventNames,
      equals: queryEventsEquals(input),
      properties: input.properties,
      dateRange: queryEventsDateRange(input),
      filterClauses,
      limit: input.limit ?? QUERY_EVENTS_DEFAULT_LIMIT,
    }),
    CLIX_SESSION_TIMEZONE
  );
}

export interface UpdateEventMetaInput {
  projectId: string;
  name: string;
  icon?: string;
  color?: string;
  conversion?: boolean;
}

export async function updateEventMeta(
  deps: ServiceDeps,
  { projectId, name, icon, color, conversion }: UpdateEventMetaInput
) {
  await getEventMetasCached.clear(deps, projectId);
  return deps.db.eventMeta.upsert({
    where: {
      name_projectId: {
        name,
        projectId,
      },
    },
    create: { projectId, name, icon, color, conversion },
    update: { icon, color, conversion },
  });
}

/** The session half arrives through the composition root's thunk:
 *  `session.service` → `session-end` → this module is a static import chain,
 *  so an import back would be a cycle evaluated in the wrong order. */
export async function getEventDetails(
  deps: ServiceDeps,
  services: () => Services,
  input: {
    projectId: string;
    id: string;
    createdAt?: Date;
  }
) {
  const event = await getEventById(deps, input);
  if (!event) {
    return null;
  }
  const session = event.sessionId
    ? await services()
        .session.getById(event.sessionId, input.projectId)
        .catch(() => undefined)
    : undefined;
  return { event, session };
}

export interface EventListPageInput {
  projectId: string;
  profileId?: string | null;
  sessionId?: string | null;
  groupId?: string | null;
  cohortId?: string | null;
  cursor?: string | null;
  filters?: IChartEventFilter[];
  startDate?: Date | null;
  endDate?: Date | null;
  events?: string[] | null;
  columnVisibility?: Record<string, boolean> | null;
}

const EVENT_LIST_PAGE_TAKE = 50;

function pageSelect(
  columnVisibility: Record<string, boolean> | null | undefined
): EventListSelect {
  return {
    ...columnVisibility,
    city: columnVisibility?.country ?? true,
    path: columnVisibility?.name ?? true,
    duration: columnVisibility?.name ?? true,
    projectId: false,
    revenue: true,
  };
}

// Hacky join to get profile for entire session
// TODO: Replace this with a join on the session table
function shareSessionProfiles(items: IServiceEvent[]) {
  const map = new Map<string, IServiceProfile>(); // sessionId -> profile
  for (const item of items) {
    if (item.sessionId && item.profile?.isExternal === true) {
      map.set(item.sessionId, item.profile);
    }
  }

  for (const item of items) {
    const profile = map.get(item.sessionId);
    if (profile && (item.profile?.isExternal === false || !item.profile)) {
      item.profile = clone(profile);
      if (item?.profile?.firstName) {
        item.profile.firstName = `* ${item.profile.firstName}`;
      }
    }
  }
}

function toEventListPage(items: IServiceEvent[]) {
  shareSessionProfiles(items);
  const lastItem = items.at(-1);
  return {
    data: items,
    meta: {
      next:
        items.length > 0 && lastItem ? lastItem.createdAt.toISOString() : null,
    },
  };
}

/** Store calls one list request may make while pages come back empty. */
const EVENT_LIST_MAX_CALLS = 20;

/**
 * The event list from the Workers event store, with event filters and
 * groups (cohort filters are not applied there). The store reads a bounded
 * number of chunks per call, so a selective filter gives short pages: keep
 * reading (up to a bound) until the page is full or the events run out.
 */
async function getStoredEventListPage(
  deps: ServiceDeps,
  store: NonNullable<ServiceDeps['eventStore']>,
  input: Omit<EventListPageInput, 'columnVisibility'>
) {
  let cursor = input.cursor ?? null;
  const events: Awaited<ReturnType<typeof store.listEvents>>['events'] = [];
  for (let call = 0; call < EVENT_LIST_MAX_CALLS; call++) {
    const page = await store.listEvents(input.projectId, {
      profileId: input.profileId ?? undefined,
      sessionId: input.sessionId ?? undefined,
      names: input.events ?? undefined,
      filters: toRowFilters(input.filters),
      groupId: input.groupId ?? undefined,
      startDate: input.startDate ?? undefined,
      endDate: input.endDate ?? undefined,
      cursor,
      take: EVENT_LIST_PAGE_TAKE - events.length,
    });
    events.push(...page.events);
    cursor = page.cursor;
    if (events.length >= EVENT_LIST_PAGE_TAKE || cursor === null) {
      break;
    }
  }
  const items = events.map(transformEvent);
  // The ClickHouse list joins each event's profile; here they come from the
  // project's profile store, so identified people show by name.
  const ids = [...new Set(items.map((item) => item.profileId).filter(Boolean))];
  if (ids.length > 0) {
    const profiles = new Map(
      (await getProfilesCached(deps, ids, input.projectId)).map((profile) => [
        profile.id,
        profile,
      ])
    );
    for (const item of items) {
      const profile = profiles.get(item.profileId);
      if (profile) {
        item.profile = profile;
      }
    }
  }
  shareSessionProfiles(items);
  return { data: items, meta: { next: cursor } };
}

export async function getEventListPage(
  deps: ServiceDeps,
  { columnVisibility, ...input }: EventListPageInput
) {
  if (deps.eventStore) {
    return getStoredEventListPage(deps, deps.eventStore, input);
  }
  const items = await getEventList(deps, {
    projectId: input.projectId,
    filters: input.filters,
    profileId: input.profileId ?? undefined,
    sessionId: input.sessionId ?? undefined,
    groupId: input.groupId ?? undefined,
    cohortId: input.cohortId ?? undefined,
    startDate: input.startDate ?? undefined,
    endDate: input.endDate ?? undefined,
    events: input.events ?? undefined,
    take: EVENT_LIST_PAGE_TAKE,
    cursor: input.cursor ? new Date(input.cursor) : undefined,
    select: pageSelect(columnVisibility),
  });
  return toEventListPage(items);
}

export type ConversionListPageInput = Pick<
  EventListPageInput,
  | 'projectId'
  | 'cursor'
  | 'startDate'
  | 'endDate'
  | 'events'
  | 'columnVisibility'
>;

export async function getConversionListPage(
  deps: ServiceDeps,
  { columnVisibility, ...input }: ConversionListPageInput
) {
  const conversions = await getConversionEventNames(deps, input.projectId);
  const filteredConversions = conversions.filter((event) => {
    if (input.events && input.events.length > 0) {
      return input.events.includes(event.name);
    }
    return true;
  });

  if (filteredConversions.length === 0) {
    return { data: [], meta: { next: null } };
  }

  if (deps.eventStore) {
    return getStoredEventListPage(deps, deps.eventStore, {
      projectId: input.projectId,
      startDate: input.startDate,
      endDate: input.endDate,
      events: filteredConversions.map((event) => event.name),
      cursor: input.cursor,
    });
  }
  const items = await getEventList(deps, {
    projectId: input.projectId,
    startDate: input.startDate ?? undefined,
    endDate: input.endDate ?? undefined,
    events: input.events ?? undefined,
    take: EVENT_LIST_PAGE_TAKE,
    cursor: input.cursor ? new Date(input.cursor) : undefined,
    select: pageSelect(columnVisibility),
    conversionNames: filteredConversions.map((event) => event.name),
  });
  return toEventListPage(items);
}

export async function getBotEventsPage(
  deps: ServiceDeps,
  {
    projectId,
    cursor,
    limit,
  }: {
    projectId: string;
    cursor?: number;
    limit: number;
  }
) {
  if (deps.eventStore?.botEvents) {
    const page = await deps.eventStore.botEvents(projectId, {
      limit,
      offset: (cursor ?? 0) * limit,
    });
    return {
      data: page.rows.map((item) => ({
        ...item,
        createdAt: convertClickhouseDateToJs(item.created_at),
      })),
      count: page.count,
    };
  }
  const [events, counts] = await Promise.all([
    chQuery<IClickhouseBotEvent>(
      deps,
      botEventsQuery({ projectId, limit, offset: (cursor ?? 0) * limit })
    ),
    chQuery<{ count: number }>(deps, botEventsCountQuery(projectId)),
  ]);

  return {
    data: events.map(readBotEventRow),
    count: counts[0]?.count ?? 0,
  };
}

export interface BotStatsInput {
  projectId: string;
  /**
   * Wall-clock bounds in `timezone` (`yyyy-MM-dd HH:mm:ss`, as the chart
   * ranges give them); a bare `yyyy-MM-dd` end covers that whole day.
   */
  startDate: string;
  endDate: string;
  timezone: string;
  group?: BotGroup;
  verified?: BotVerifiedFilter;
  limit?: number;
}

/** The server keeps at most this many days of bot hits in a stats window. */
const BOT_STATS_SERVER_MAX_DAYS = 90;

/**
 * Bot totals from ClickHouse, for a server install: one row per hour, bot,
 * path and verification, with the hits per response status class.
 */
async function getBotStatsFromClickhouse(
  deps: ServiceDeps,
  input: BotStatsInput
): Promise<IBotStats> {
  const toMs = wallClockEndMs(input.endDate, input.timezone);
  const fromMs = Math.max(
    wallClockToMs(input.startDate, input.timezone),
    toMs - BOT_STATS_SERVER_MAX_DAYS * 24 * 60 * 60 * 1000
  );
  const month = new Date().toISOString().slice(0, 7);
  const noUsage = { month, hits: 0, cap: null, capped: false };
  if (!(Number.isFinite(fromMs) && Number.isFinite(toMs)) || fromMs > toMs) {
    return emptyBotStats(noUsage);
  }
  const [rows, monthRows] = await Promise.all([
    chQuery<{
      hour: string;
      name: string;
      type: string;
      path: string;
      verified: number;
      hits: string;
      s2: string;
      s3: string;
      s4: string;
      s5: string;
      last_at: string;
    }>(
      deps,
      sql`
        SELECT
          toUnixTimestamp(toStartOfHour(created_at)) AS hour,
          name,
          type,
          path,
          verified = 1 AS verified,
          count() AS hits,
          countIf(status >= 200 AND status < 300) AS s2,
          countIf(status >= 300 AND status < 400) AS s3,
          countIf(status >= 400 AND status < 500) AS s4,
          countIf(status >= 500 AND status < 600) AS s5,
          toUnixTimestamp64Milli(max(created_at)) AS last_at
        FROM ${sql.id(TABLE_NAMES.events_bots)}
        WHERE project_id = ${sql.string(input.projectId)}
          AND created_at >= fromUnixTimestamp64Milli(toInt64(${sql.uint64(Math.floor(fromMs))}))
          AND created_at <= fromUnixTimestamp64Milli(toInt64(${sql.uint64(Math.floor(toMs))}))
        GROUP BY hour, name, type, path, verified
      `
    ),
    chQuery<{ hits: string }>(
      deps,
      sql`
        SELECT count() AS hits
        FROM ${sql.id(TABLE_NAMES.events_bots)}
        WHERE project_id = ${sql.string(input.projectId)}
          AND toStartOfMonth(created_at) = toStartOfMonth(now())
      `
    ),
  ]);
  const HOUR_MS = 60 * 60 * 1000;
  const counts: BotCountRow[] = rows.map((row) => ({
    // The middle of the hour, as the Durable Object store buckets it.
    at: Number(row.hour) * 1000 + HOUR_MS / 2,
    source: 'snippet',
    name: row.name,
    category: row.type,
    // The table keeps the full URL; totals count per pathname, as on Cloudflare.
    path: botAggregatePath(row.path),
    verified: Number(row.verified) === 1,
    hits: Number(row.hits),
    status: {
      '2xx': Number(row.s2),
      '3xx': Number(row.s3),
      '4xx': Number(row.s4),
      '5xx': Number(row.s5),
    },
    lastSeen: Number(row.last_at),
  }));
  return summarizeBotCounts(
    counts,
    {
      fromMs,
      toMs,
      timezone: input.timezone,
      group: input.group,
      verified: input.verified,
      limit: input.limit,
    },
    { ...noUsage, hits: Number(monthRows[0]?.hits ?? 0) }
  );
}

/**
 * Bot and AI crawler totals for a window of the project's local days: from
 * the Durable Object store on Cloudflare, from ClickHouse on a server.
 */
export async function getBotStats(
  deps: ServiceDeps,
  input: BotStatsInput
): Promise<IBotStats> {
  if (!deps.eventStore?.botStats) {
    return await getBotStatsFromClickhouse(deps, input);
  }
  return await deps.eventStore.botStats(input.projectId, {
    fromMs: wallClockToMs(input.startDate, input.timezone),
    toMs: wallClockEndMs(input.endDate, input.timezone),
    timezone: input.timezone,
    group: input.group,
    verified: input.verified,
    limit: input.limit,
    monthlyCap: botMonthlyCap(deps.config.selfHosted),
  });
}

const ORIGINS_STORE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const ORIGINS_STORE_PAGES = 10_000;
const ORIGINS_STORE_LIMIT = 50;

/** Origins by page views over 30 days, from the project's page rollups. */
async function topOriginsFromEventStore(
  store: NonNullable<ServiceDeps['eventStore']>,
  projectId: string
): Promise<{ origin: string; count: number }[]> {
  const now = Date.now();
  const pages = await store.topDimension(
    projectId,
    'path',
    new Date(now - ORIGINS_STORE_WINDOW_MS),
    new Date(now),
    ORIGINS_STORE_PAGES
  );
  const counts = new Map<string, number>();
  for (const page of pages) {
    if (page.prefix) {
      counts.set(page.prefix, (counts.get(page.prefix) ?? 0) + page.pageviews);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, ORIGINS_STORE_LIMIT)
    .map(([origin, count]) => ({ origin, count }));
}

export async function getTopOrigins(deps: ServiceDeps, projectId: string) {
  const res = deps.eventStore
    ? await topOriginsFromEventStore(deps.eventStore, projectId)
    : await chQuery<{ origin: string; count: number }>(
        deps,
        topOriginsQuery(projectId)
      );
  return res.filter(
    (item) => item.origin && !item.origin.includes(LOCALHOST_ORIGIN_MARKER)
  );
}

export function createEventService(
  deps: ServiceDeps,
  _services: () => Services
) {
  return {
    getById: (input: {
      projectId: string;
      id: string;
      createdAt?: Date;
    }): Promise<IServiceEvent | null> => getEventById(deps, input),
    create: (
      payload: IServiceCreateEventPayloadWithId
    ): Promise<{ document: IClickhouseEvent }> => createEvent(deps, payload),
  };
}
