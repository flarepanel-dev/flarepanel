import { randomUUID } from 'node:crypto';
import { toDots } from '@flarepanel/shared';
import { z } from 'zod';
import type { Logger } from '../../../../logger';
// core's own date helper, not @flarepanel/db's — see umami.ts's header.
import { formatClickhouseDate } from '../../../../shared/ch-dates';
import type { IClickhouseEvent } from '../../../event/event.service';
import {
  sanitizeReferrerName,
  sanitizeTrackedProperties,
  sanitizeTrackedUrl,
  toOriginAndPath,
} from '../../../ingest/src/tracked-url';
import type { IClickhouseProfile } from '../../../profile/profile.service';
import type { IOpenPanelImportConfig } from '../../import.constants';
import { BaseImportProvider } from '../base-provider';
import { type FetchJsonOptions, fetchJson, jsonLines } from '../fetch-json';

/** The export API's own maximum. */
const PAGE_SIZE = 1000;
/** Ten million events a day; the page count is the other server's word. */
const MAX_PAGES_PER_DAY = 10_000;
/** Columns the export leaves out unless they are asked for. */
const INCLUDES = [
  'properties',
  'region',
  'longitude',
  'latitude',
  'osVersion',
  'browserVersion',
  'device',
  'brand',
  'model',
  'origin',
  'referrer',
  'referrerName',
  'referrerType',
  'sdkName',
  'sdkVersion',
  'revenue',
  'groups',
  'profile',
].join(',');
/** Every import writes its own session edges, so the source's are left out. */
const SESSION_EDGES = new Set(['session_start', 'session_end']);

const text = z.string().nullish();
const properties = z.record(z.string(), z.unknown()).nullish();

const zOpenPanelProfile = z.object({
  id: z.string(),
  firstName: text,
  lastName: text,
  email: text,
  avatar: text,
  isExternal: z.boolean().nullish(),
  properties,
  groups: z.array(z.string()).nullish(),
  createdAt: text,
});

export const zOpenPanelRawEvent = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  createdAt: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Not a date'),
  deviceId: text,
  profileId: text,
  sessionId: text,
  path: text,
  origin: text,
  referrer: text,
  referrerName: text,
  referrerType: text,
  duration: z.number().nullish(),
  properties,
  country: text,
  city: text,
  region: text,
  longitude: z.number().nullish(),
  latitude: z.number().nullish(),
  os: text,
  osVersion: text,
  browser: text,
  browserVersion: text,
  device: text,
  brand: text,
  model: text,
  sdkName: text,
  sdkVersion: text,
  revenue: z.number().nullish(),
  groups: z.array(z.string()).nullish(),
  profile: zOpenPanelProfile.nullish(),
});
export type OpenPanelRawEvent = z.infer<typeof zOpenPanelRawEvent>;

const zPage = z.object({
  meta: z.object({ pages: z.number() }),
  data: z.array(z.unknown()),
});

const zUuid = z.uuid();

/** An OpenPanel project, read through its export API. */
export class OpenPanelProvider extends BaseImportProvider<OpenPanelRawEvent> {
  provider = 'openpanel';
  version = '1.0.0';

  constructor(
    private readonly projectId: string,
    private readonly config: IOpenPanelImportConfig,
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
  ): AsyncGenerator<OpenPanelRawEvent, void, unknown> {
    const { from, to } = this.config;
    for (const [day] of this.getDateChunks(overrideFrom ?? from, to)) {
      yield* this.day(day);
    }
  }

  /** One day's events as JSON lines. */
  fetchDayExport(day: string): Promise<Response | null> {
    return Promise.resolve(jsonLines(this.day(day)));
  }

  private async *day(
    day: string
  ): AsyncGenerator<OpenPanelRawEvent, void, unknown> {
    // Pages are counted from the newest event. An end in the past keeps
    // today's new events from pushing rows onto the next page.
    const dayEnd = `${day}T23:59:59.999Z`;
    const now = new Date().toISOString();
    const end = now < dayEnd ? now : dayEnd;
    let pages = 1;
    for (let page = 1; page <= pages; page++) {
      const result = await this.page(`${day}T00:00:00.000Z`, end, page);
      pages = Math.min(result.meta.pages, MAX_PAGES_PER_DAY);
      if (result.data.length === 0) {
        return;
      }
      this.logger?.info({ day, page, pages }, 'Read OpenPanel export page');
      for (const raw of result.data) {
        const event = raw as OpenPanelRawEvent;
        // A server that rounds the range to whole days must not hand the
        // same event to two of them.
        if (
          SESSION_EDGES.has(event.name) ||
          !String(event.createdAt).startsWith(day)
        ) {
          continue;
        }
        yield event;
      }
    }
  }

  private async page(start: string, end: string, page: number) {
    const url = new URL(
      `${this.config.apiUrl.replace(/\/+$/, '')}/export/events`
    );
    url.search = new URLSearchParams({
      projectId: this.config.projectId,
      start,
      end,
      page: String(page),
      limit: String(PAGE_SIZE),
      includes: INCLUDES,
    }).toString();
    const parsed = zPage.safeParse(
      await fetchJson(url.toString(), {
        source: 'OpenPanel',
        headers: {
          'openpanel-client-id': this.config.clientId,
          'openpanel-client-secret': this.config.clientSecret,
        },
        ...this.network,
      })
    );
    if (!parsed.success) {
      throw new Error(
        'OpenPanel did not answer with events. Check that the address is its API address.'
      );
    }
    return parsed.data;
  }

  validate(rawEvent: OpenPanelRawEvent): boolean {
    return zOpenPanelRawEvent.safeParse(rawEvent).success;
  }

  transformEvent(rawEvent: OpenPanelRawEvent): IClickhouseEvent {
    const raw = zOpenPanelRawEvent.parse(rawEvent);
    const deviceId = raw.deviceId ?? '';
    return {
      id: zUuid.safeParse(raw.id).success ? raw.id : randomUUID(),
      name: raw.name,
      device_id: deviceId,
      profile_id: raw.profileId || deviceId,
      project_id: this.projectId,
      session_id: raw.sessionId ?? '',
      properties: toDots(
        sanitizeTrackedProperties(raw.name, raw.properties ?? {})
      ),
      created_at: formatClickhouseDate(new Date(raw.createdAt)),
      country: raw.country ?? '',
      city: raw.city ?? '',
      region: raw.region ?? '',
      longitude: raw.longitude ?? null,
      latitude: raw.latitude ?? null,
      os: raw.os ?? '',
      os_version: raw.osVersion ?? '',
      browser: raw.browser ?? '',
      browser_version: raw.browserVersion ?? '',
      device: raw.device ?? '',
      brand: raw.brand ?? '',
      model: raw.model ?? '',
      duration: raw.duration ?? 0,
      path: sanitizeTrackedUrl(raw.path ?? ''),
      origin: raw.origin ?? '',
      referrer: toOriginAndPath(raw.referrer ?? ''),
      referrer_name: sanitizeReferrerName(raw.referrerName ?? ''),
      referrer_type: raw.referrerType ?? '',
      imported_at: new Date().toISOString(),
      sdk_name: raw.sdkName
        ? `${this.provider} (${raw.sdkName})`
        : this.provider,
      sdk_version: raw.sdkVersion || this.version,
      revenue: raw.revenue ?? undefined,
      groups: raw.groups ?? [],
    };
  }

  /** The person behind the event, when the source identified one. */
  transformEventToProfile(
    rawEvent: OpenPanelRawEvent
  ): IClickhouseProfile | null {
    const { profile, deviceId, createdAt } = zOpenPanelRawEvent.parse(rawEvent);
    if (!profile?.id || profile.id === deviceId) {
      return null;
    }
    const seenAt = formatClickhouseDate(new Date(createdAt));
    const firstSeen = Date.parse(profile.createdAt ?? '');
    return {
      id: profile.id,
      project_id: this.projectId,
      first_name: profile.firstName ?? '',
      last_name: profile.lastName ?? '',
      email: profile.email ?? '',
      avatar: profile.avatar ?? '',
      is_external: profile.isExternal ?? true,
      properties: toDots(profile.properties ?? {}),
      created_at: Number.isNaN(firstSeen)
        ? seenAt
        : formatClickhouseDate(new Date(firstSeen)),
      last_seen_at: seenAt,
      groups: profile.groups ?? [],
    };
  }
}
