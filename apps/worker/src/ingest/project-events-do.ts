/**
 * One Durable Object per project: its events in the object's SQLite (via the
 * storage-agnostic engine in @flarepanel/core), an alarm that closes idle
 * sessions, checkpoints, archives to R2 and applies retention, and the
 * project's live dashboard sockets (hibernating).
 *
 * Idle projects cost nothing: no alarm is scheduled once every session has
 * ended and the state is checkpointed.
 */

import { gunzipSync, gzipSync } from 'node:zlib';
import { DurableObject } from 'cloudflare:workers';
import type { DeviceRequest, IClickhouseProfile } from '@flarepanel/core';
import {
  AI_CONTENT_TTL_MS,
  type AiContentArchive,
  type AiQuery,
  type AiStore,
  aiContentKey,
  aiContentPrefix,
  answerAiQuery,
  answerToolQuery,
  archivePrefix,
  BOT_EVENTS_TTL_MS,
  type BotAddOptions,
  type BotEventRow,
  type BotImportBatch,
  type BotStatsQuery,
  type BotStore,
  buildArchiveObjects,
  type ChartScanQuery,
  type CohortQuery,
  type CohortStore,
  type ConversionScanQuery,
  createArchiveColdStore,
  createProjectEventsService,
  createTrialCapCounter,
  type Dimension,
  type EngineSql,
  type ErasePerson,
  type EventCountQuery,
  eraseFromArchive,
  eraseStoredPeople,
  evaluateCohort,
  eventRow,
  type FunnelScanQuery,
  findStoredObjects,
  flushAiContent,
  type GroupQuery,
  type GroupStore,
  type GscQuery,
  type GscStore,
  type ImportQuery,
  type ImportStore,
  type JourneyScanQuery,
  type ListEventsQuery,
  loadAiContent,
  type MetricsQuery,
  openAiStore,
  openBotStore,
  openCohortStore,
  openGroupStore,
  openGscStore,
  openImportStore,
  openPaymentStore,
  openProfileStore,
  openProjectEventsEngine,
  openReplayIndex,
  type PageSeriesQuery,
  type PagesScanQuery,
  type PaymentRecord,
  type PaymentStore,
  type ProfileListQuery,
  type ProfileLookup,
  type ProfileStore,
  type ProjectEventsCap,
  type ProjectEventsEngine,
  type ProjectEventsService,
  type ProjectEventsTrackInput,
  personMatcher,
  profileFromVisitor,
  projectImportsPrefix,
  REPLAY_TTL_MS,
  type RealtimeQuery,
  type ReplayIndex,
  type RetentionScanQuery,
  type RowFilter,
  readFieldValues,
  replayPrefix,
  type SankeyScanQuery,
  type SessionListQuery,
  type SqlRow,
  type SqlValue,
  type ToolQuery,
  toBasinRow,
  toErasedSessions,
  toOwners,
} from '@flarepanel/core/ingest/cloudflare';
import { setSuperJson } from '@flarepanel/shared';
import { isStreamingEnabled } from '../advanced/config';
import type { Env } from '../index';
import { createConsoleLogger } from '../logger';

const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const ARCHIVE_INTERVAL_MS = 10 * 60 * 1000;
const ARCHIVE_BATCH_CHUNKS = 500;
const ARCHIVE_MAX_BATCHES = 4;
const RETENTION_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RETENTION_DAYS = 90;
const LITE_RETENTION_DAYS = 30;
const BROADCAST_MIN_INTERVAL_MS = 1000;
/** An alarm already due this soon is not moved (each move is a write). */
const ALARM_SLACK_MS = 1000;

/**
 * Archive files one deep-history report may read (one R2 read each; R2 gives
 * 10 million reads a month free). Past it the report covers what was read.
 */
const COLD_MAX_OBJECTS = 3000;
/** R2 deletes at most this many keys per call. */
const R2_DELETE_BATCH = 1000;
/** The report builder's pickers read this much recent data. */
const PICKER_SCAN_CHUNKS = 100;
const PICKER_SCAN_EVENTS = 20_000;
const PICKER_MAX_VALUES = 500;
const HIDDEN_PROPERTY_KEYS = new Set(['__duration_from', '__properties_from']);

const KEY_PROJECT_ID = 'project_id';
/** A profile page's calls arrive together; one scan serves them. */
const PROFILE_SUMMARY_TTL_MS = 10_000;
const PROFILE_SUMMARY_CACHE_SIZE = 50;
/** Whether the project has funnel notification rules (set by the Worker). */
const KEY_FUNNEL_RULES = 'funnel_rules';
const KEY_ARCHIVED_THROUGH = 'archived_through';
const KEY_STREAMED_THROUGH = 'streamed_through';
const KEY_STREAMED_AT = 'streamed_at';
/** Advanced analytics: events go to the Basin stream at most this often. */
const STREAM_INTERVAL_MS = 60 * 1000;
const STREAM_BATCH_CHUNKS = 100;
const STREAM_MAX_BATCHES = 10;
/** Rows per `send` call, well under the stream's request size limit. */
const STREAM_SEND_ROWS = 500;
const KEY_ARCHIVED_AT = 'archived_at';
const KEY_RETENTION_AT = 'retention_at';
/** Profiles of sessions stored before every session start wrote one. */
const KEY_VISITOR_PROFILES = 'visitor_profiles_v2';
/** Per S3/GCS export: the last chunk id it has uploaded. */
const KEY_EXPORT_THROUGH = 'export_through:';
/** Per export: when it last asked for events (a removed export stops asking). */
const KEY_EXPORT_SEEN = 'export_seen:';
/** Per export: the run holding it, so two runs never upload the same window. */
const KEY_EXPORT_CLAIM = 'export_claim:';
/** An export silent this long no longer holds back retention. */
const EXPORT_STALE_MS = 7 * DAY_MS;
/** Chunks one export read returns at most (each holds a flush's events). */
const EXPORT_READ_CHUNKS = 200;
/** A trace's prompt and response text goes to R2 once it is quiet this long… */
const AI_FLUSH_QUIET_MS = 5 * 60 * 1000;
/** …or once it has waited this long, for traces that never stop. */
const AI_FLUSH_MAX_AGE_MS = 30 * 60 * 1000;

/**
 * One-time: adds a profile for each visitor whose session start is still
 * in hot storage, open sessions included (the R2 archive is not read).
 */
async function backfillVisitorProfiles(
  engine: ProjectEventsEngine,
  profiles: ProfileStore,
  from: number
) {
  await engine.scanRange(from, Date.now(), (event) => {
    if (event.name !== 'session_start') {
      return;
    }
    const profile = profileFromVisitor(event);
    if (profile) {
      profiles.seen(profile);
    }
  });
}

/** `notifications` sockets get in-app notifications (`publishNotification`). */
type LiveKind = 'events' | 'visitors' | 'notifications';

interface State {
  engine: ProjectEventsEngine;
  profiles: ProfileStore;
  groups: GroupStore;
  cohorts: CohortStore;
  ai: AiStore;
  gsc: GscStore;
  imports: ImportStore;
  replays: ReplayIndex;
  bots: BotStore;
  payments: PaymentStore;
  sql: EngineSql;
  service: ProjectEventsService;
}

function toBinding(value: SqlValue): SqlValue {
  if (value instanceof Uint8Array) {
    return value.buffer.slice(
      value.byteOffset,
      value.byteOffset + value.byteLength
    ) as ArrayBuffer;
  }
  if (typeof value === 'bigint') {
    return Number(value);
  }
  return value;
}

// node:zlib (nodejs_compat) rather than CompressionStream: a stream pump never
// completes inside blockConcurrencyWhile, where the engine restores chunks.
const gzip = (bytes: Uint8Array) =>
  Promise.resolve(new Uint8Array(gzipSync(bytes)));
const gunzip = (bytes: Uint8Array) =>
  Promise.resolve(new Uint8Array(gunzipSync(bytes)));

export class ProjectEventsDurableObject extends DurableObject<Env> {
  private readonly logger = createConsoleLogger('info', {
    component: 'project-events',
  });
  private state: Promise<State>;
  private projectId: string | null = null;
  /** Funnel rules exist: ended sessions are queued for them. */
  private funnelRules = false;
  private alarmAt: number | null = null;
  private unarchived = false;
  /** Advanced analytics: stored chunks not sent to the Basin stream yet. */
  private unstreamed = false;
  private pendingEvents = 0;
  /** A free trial's exact stop; counts stored billable events once per wake-up. */
  private readonly trialCap = createTrialCapCounter(async () => {
    const { engine } = await this.state;
    return engine.countBillableEvents(0, Date.now());
  });
  private readonly groupSummaries = new Map<
    string,
    { at: number; json: string }
  >();
  private readonly profileSummaries = new Map<
    string,
    {
      at: number;
      value: Awaited<ReturnType<ProjectEventsEngine['profileSummary']>> & {
        firstSeen: string | null;
        lastSeen: string | null;
      };
    }
  >();
  private lastBroadcastAt = 0;
  private broadcastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.state = this.open();
    ctx.blockConcurrencyWhile(async () => {
      await this.state;
    });
  }

  private async open(): Promise<State> {
    const storage = this.ctx.storage;
    const sql: EngineSql = {
      exec: (query, ...bindings) =>
        storage.sql
          .exec(query, ...bindings.map(toBinding))
          .toArray() as SqlRow[],
      transaction: (fn) => storage.transactionSync(fn),
    };
    const bucket = this.env.EVENTS_ARCHIVE;
    const engine = await openProjectEventsEngine({
      // Reports reaching past the hot window read the R2 archive.
      cold: bucket
        ? createArchiveColdStore({
            bucket,
            projectId: () => this.projectId,
            before: () => Date.now() - this.retentionDays() * DAY_MS,
            gunzip: (bytes) => new Uint8Array(gunzipSync(bytes)),
            maxObjects: COLD_MAX_OBJECTS,
          })
        : undefined,
      sql,
      clock: {
        now: () => Date.now(),
        setTimeout: (callback, ms) => setTimeout(callback, ms),
        clearTimeout: (handle) =>
          clearTimeout(handle as ReturnType<typeof setTimeout>),
      },
      codec: { compress: gzip, decompress: gunzip },
      options: { sessionTimeoutMs: SESSION_TIMEOUT_MS },
    });
    const profiles = openProfileStore(sql);
    const groups = openGroupStore(sql, () => Date.now());
    const cohorts = openCohortStore(sql, () => Date.now());
    const ai = openAiStore(sql, () => Date.now());
    const gsc = openGscStore(sql);
    const replays = openReplayIndex(sql);
    const bots = openBotStore(sql);
    const imports = openImportStore(sql);
    const payments = openPaymentStore(sql, () => Date.now());
    const service = createProjectEventsService({
      engine,
      logger: this.logger,
      sessionTimeoutMs: SESSION_TIMEOUT_MS,
      onStored: () => this.afterStore(),
      onSessionEnded: (session) => {
        this.queueSessionFunnels([session.id]).catch((error) =>
          this.logger.error({ err: error }, 'Could not queue funnel rules')
        );
      },
      // Every visitor gets a profile, anonymous ones too, as on OpenPanel.
      onSessionStarted: (event) => {
        const profile = profileFromVisitor(event);
        if (profile) {
          profiles.seen(profile);
        }
      },
      onAiEvent: (row) => {
        ai.add(row);
      },
    });
    if (!(await storage.get<boolean>(KEY_VISITOR_PROFILES))) {
      await backfillVisitorProfiles(
        engine,
        profiles,
        Date.now() - this.retentionDays() * DAY_MS
      );
      await storage.put(KEY_VISITOR_PROFILES, true);
    }
    this.funnelRules = (await storage.get<boolean>(KEY_FUNNEL_RULES)) ?? false;

    this.projectId = (await storage.get<string>(KEY_PROJECT_ID)) ?? null;
    this.alarmAt = await storage.getAlarm();
    const archivedThrough =
      (await storage.get<number>(KEY_ARCHIVED_THROUGH)) ?? 0;
    this.unarchived = (await engine.readChunks(archivedThrough, 1)).length > 0;
    if (isStreamingEnabled(this.env)) {
      const streamedThrough =
        (await storage.get<number>(KEY_STREAMED_THROUGH)) ?? 0;
      this.unstreamed =
        (await engine.readChunks(streamedThrough, 1)).length > 0;
    }
    return {
      engine,
      service,
      profiles,
      groups,
      cohorts,
      ai,
      gsc,
      imports,
      replays,
      bots,
      payments,
      sql,
    };
  }

  private async rememberProject(projectId: string) {
    if (this.projectId === projectId) {
      return;
    }
    this.projectId = projectId;
    await this.ctx.storage.put(KEY_PROJECT_ID, projectId);
  }

  // -------------------------------------------------------------------------
  // RPC (called by the Worker with the project's id as the object name)

  async track(
    input: ProjectEventsTrackInput & {
      funnelRules?: boolean;
      /** Set for a workspace on a free trial: stop exactly at its allowance. */
      cap?: ProjectEventsCap | null;
    }
  ) {
    const { service } = await this.state;
    await this.rememberProject(input.draft.event.projectId);
    const { cap } = input;
    if (cap && !(await this.trialCap.admit(cap))) {
      return {
        deviceId: '',
        sessionId: '',
        firstEvent: false,
        duplicate: false,
        eventJson: null,
        blocked: true,
        capReached: false,
      };
    }
    if (
      input.funnelRules !== undefined &&
      input.funnelRules !== this.funnelRules
    ) {
      this.funnelRules = input.funnelRules;
      await this.ctx.storage.put(KEY_FUNNEL_RULES, input.funnelRules);
    }
    let tracked: Awaited<ReturnType<typeof service.track>>;
    try {
      tracked = await service.track(input);
    } catch (error) {
      if (cap) {
        this.trialCap.settle(cap, false);
      }
      throw error;
    }
    const { event, ...result } = tracked;
    if (!result.duplicate) {
      this.pendingEvents += 1;
      this.scheduleBroadcast();
    }
    let capReached = false;
    if (cap) {
      capReached = this.trialCap.settle(cap, Boolean(event));
    } else if (event) {
      // Stored uncounted (not on a trial): recount if a cap ever applies.
      this.trialCap.reset();
    }
    // As JSON text: the payload's open-ended properties are not RPC-typed.
    return {
      ...result,
      eventJson: event ? JSON.stringify(event) : null,
      blocked: false,
      /** This event used the last of the trial's allowance. */
      capReached,
    };
  }

  async resolveDevice(device: DeviceRequest) {
    const { service } = await this.state;
    return service.resolveDevice(device);
  }

  async getExistingSessions(projectId: string, deviceIds: string[]) {
    const { service } = await this.state;
    return service.getExistingSessions(projectId, deviceIds);
  }

  async listEvents(query: ListEventsQuery) {
    const { engine } = await this.state;
    return engine.listEvents(query);
  }

  async projectCard() {
    const { engine } = await this.state;
    return engine.projectCard();
  }

  async dailyStats(from: Date, to: Date) {
    const { engine } = await this.state;
    return engine.dailyStats(from, to);
  }

  async upsertProfile(profile: IClickhouseProfile, isFromEvent: boolean) {
    const { profiles } = await this.state;
    await this.rememberProject(profile.project_id);
    profiles.upsert(profile, { onlyIfNew: isFromEvent });
  }

  async getProfile(profileId: string) {
    const { profiles } = await this.state;
    return profiles.get(profileId);
  }

  async listProfiles(query: ProfileListQuery) {
    const { profiles } = await this.state;
    return profiles.list(query);
  }

  async topDimension(
    dim: Dimension,
    from: Date,
    to: Date,
    limit?: number,
    filters?: RowFilter[]
  ) {
    const { engine } = await this.state;
    return engine.topDimension(dim, from, to, limit, filters);
  }

  async dimensionDays(dim: Dimension, fromDay: string, toDay: string) {
    const { engine } = await this.state;
    return engine.dimensionDays(dim, fromDay, toDay);
  }

  // -------------------------------------------------------------------------
  // Point-in-time recovery (operators only, through /__ops): the object's
  // SQLite can go back to any moment in the last 30 days. A restore returns an
  // undo bookmark, then restarts the object so the restore takes effect.

  async recoveryStatus() {
    const { engine } = await this.state;
    const day = 24 * 60 * 60 * 1000;
    return {
      bookmark: await this.ctx.storage.getCurrentBookmark(),
      eventsLast30Days: engine
        .dailyStats(new Date(Date.now() - 30 * day), new Date())
        .reduce((sum, row) => sum + row.events, 0),
    };
  }

  async restoreTo(target: { at?: number; bookmark?: string }) {
    const bookmark =
      target.bookmark ??
      (await this.ctx.storage.getBookmarkForTime(target.at ?? Date.now()));
    const undoBookmark =
      await this.ctx.storage.onNextSessionRestoreBookmark(bookmark);
    // After this call returns: restarting the object applies the restore.
    setTimeout(() => this.ctx.abort('point-in-time restore'), 0);
    return { restoredTo: bookmark, undoBookmark };
  }

  /** Billable events (no session bookkeeping) in from..to, exactly. */
  async countEvents(from: Date, to: Date) {
    const { engine } = await this.state;
    return engine.countBillableEvents(from.getTime(), to.getTime());
  }

  /**
   * Deletes everything this project stored: its R2 archive, alarm, sockets
   * and SQLite. The object then starts over empty if it is ever called again.
   */
  async purge(projectId: string) {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(1000, 'project deleted');
      } catch {
        // Already closed.
      }
    }
    const bucket = this.env.EVENTS_ARCHIVE;
    let deleted = 0;
    // Archived events, each AI trace's text, the session replays and the
    // staged files of its imports.
    for (const prefix of bucket
      ? [
          archivePrefix(projectId),
          aiContentPrefix(projectId),
          replayPrefix(projectId),
          projectImportsPrefix(projectId),
        ]
      : []) {
      let cursor: string | undefined;
      do {
        const page = await bucket?.list({ prefix, cursor, limit: 1000 });
        const keys = page?.objects.map((object) => object.key) ?? [];
        if (keys.length > 0) {
          await bucket?.delete(keys);
          deleted += keys.length;
        }
        cursor = page?.truncated ? page.cursor : undefined;
      } while (cursor);
    }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.alarmAt = null;
    this.projectId = null;
    this.unarchived = false;
    this.unstreamed = false;
    this.pendingEvents = 0;
    this.trialCap.reset();
    this.state = this.open();
    await this.state;
    return { archivedObjectsDeleted: deleted };
  }

  /**
   * The three steps that delete a person (`eraseProfiles` in core runs them in
   * order). First their events in the chunks. Day totals stay as counts.
   */
  async eraseEvents(projectId: string, people: ErasePerson[]) {
    const { engine } = await this.state;
    await this.rememberProject(projectId);
    const { owners, devices, events } = await engine.eraseEvents(people);
    return {
      sessions: toErasedSessions(owners),
      devices: [...devices],
      events,
    };
  }

  /** Then a page of the R2 archive; `cursor` is where the next call goes on. */
  async eraseArchivedEvents(
    projectId: string,
    people: ErasePerson[],
    cursor?: string
  ) {
    const { engine } = await this.state;
    const owners = toOwners(people);
    const bucket = this.env.EVENTS_ARCHIVE;
    const step = bucket
      ? await eraseFromArchive({
          bucket,
          projectId,
          matcher: personMatcher({
            people,
            owners,
            sessionOwner: engine.sessionOwner,
          }),
          throughMs: Math.max(...people.map((person) => person.cutoffMs)),
          cursor,
          gzip: (bytes) => new Uint8Array(gzipSync(bytes)),
          gunzip: (bytes) => new Uint8Array(gunzipSync(bytes)),
        })
      : { objects: 0, cursor: undefined };
    return {
      sessions: toErasedSessions(owners),
      objects: step.objects,
      cursor: step.cursor,
    };
  }

  /** Last the replays and AI content in R2, then the rows that led to them. */
  async eraseRecords(
    projectId: string,
    people: ErasePerson[],
    devices: string[]
  ) {
    const { engine, sql } = await this.state;
    const bucket = this.env.EVENTS_ARCHIVE;
    if (bucket) {
      const { traces, replays } = findStoredObjects(sql, people);
      const keys = traces.map((trace) => aiContentKey(projectId, trace));
      for (const sessionId of replays) {
        let cursor: string | undefined;
        do {
          const page = await bucket.list({
            prefix: replayPrefix(projectId, sessionId),
            cursor,
          });
          keys.push(...page.objects.map((object) => object.key));
          cursor = page.truncated ? page.cursor : undefined;
        } while (cursor);
      }
      for (let start = 0; start < keys.length; start += R2_DELETE_BATCH) {
        await bucket.delete(keys.slice(start, start + R2_DELETE_BATCH));
      }
    }
    this.ctx.storage.transactionSync(() => {
      const orphans = engine.forgetPeople(people, devices);
      eraseStoredPeople(sql, people, orphans);
    });
  }

  async overview(from: Date, to: Date) {
    const { engine } = await this.state;
    return {
      visitors: engine.rangeVisitors(from, to),
      days: engine.dailyStats(from, to),
    };
  }

  async metrics(query: MetricsQuery) {
    const { engine } = await this.state;
    return engine.metrics(query);
  }

  /** `profile.*` fields for report filters and breakdowns, cached per call. */
  private profileLookup(profiles: ProfileStore, groups?: GroupStore) {
    const cache = new Map<string, Record<string, unknown> | null>();
    const lookup: ProfileLookup = (profileId: string) => {
      if (!cache.has(profileId)) {
        const profile = profiles.get(profileId);
        cache.set(
          profileId,
          profile ? (profile as unknown as Record<string, unknown>) : null
        );
      }
      return cache.get(profileId);
    };
    if (groups) {
      const groupCache = new Map<string, ReturnType<GroupStore['get']>>();
      lookup.group = (groupId: string) => {
        if (!groupCache.has(groupId)) {
          groupCache.set(groupId, groups.get(groupId));
        }
        return groupCache.get(groupId) ?? null;
      };
    }
    return lookup;
  }

  async chartRows(query: ChartScanQuery) {
    const { engine, profiles, groups } = await this.state;
    return engine.chartRows(query, this.profileLookup(profiles, groups));
  }

  async conversionRows(query: ConversionScanQuery) {
    const { engine, profiles, groups } = await this.state;
    return engine.conversionRows(query, this.profileLookup(profiles, groups));
  }

  async pageRows(query: PagesScanQuery) {
    const { engine } = await this.state;
    return engine.pageRows(query);
  }

  async pageSeries(query: PageSeriesQuery) {
    const { engine } = await this.state;
    return engine.pageSeries(query);
  }

  async eventCounts(query: EventCountQuery) {
    const { engine, profiles, groups } = await this.state;
    return engine.eventCounts(query, this.profileLookup(profiles, groups));
  }

  /** One profile's page; its four calls share one scan for a few seconds. */
  async profileSummary(profileId: string) {
    const cached = this.profileSummaries.get(profileId);
    if (cached && cached.at > Date.now() - PROFILE_SUMMARY_TTL_MS) {
      return cached.value;
    }
    const { engine, profiles } = await this.state;
    const summary = await engine.profileSummary(
      profileId,
      Date.now() - this.retentionDays() * DAY_MS
    );
    const profile = profiles.get(profileId);
    const value = {
      ...summary,
      firstSeen: profile?.created_at ?? null,
      lastSeen: profile?.last_seen_at ?? null,
    };
    this.profileSummaries.set(profileId, { at: Date.now(), value });
    if (this.profileSummaries.size > PROFILE_SUMMARY_CACHE_SIZE) {
      const oldest = this.profileSummaries.keys().next().value;
      if (oldest !== undefined) {
        this.profileSummaries.delete(oldest);
      }
    }
    return value;
  }

  /** Cohort compute, members and member activity; JSON text. */
  async cohorts(query: CohortQuery): Promise<string> {
    const { engine, profiles, groups, cohorts } = await this.state;
    const hotFrom = Date.now() - this.retentionDays() * DAY_MS;
    switch (query.kind) {
      case 'compute': {
        const result = await evaluateCohort(query.definition, {
          now: Date.now(),
          scan: (from, to, visit) => engine.scanRange(from, to, visit),
          profiles: () => profiles.all(),
          lookupProfile: this.profileLookup(profiles, groups),
        });
        if (query.cohortId) {
          cohorts.replace(query.cohortId, result.ids);
        }
        return JSON.stringify({
          ids: result.ids.slice(0, query.sample ?? 0),
          count: result.ids.length,
          complete: result.complete,
        });
      }
      case 'members':
        return JSON.stringify(
          cohorts.members(query.cohortId, query.limit, query.offset)
        );
      case 'count':
        return JSON.stringify(cohorts.count(query.cohortId));
      case 'remove':
        cohorts.remove(query.cohortId);
        return 'null';
      case 'activity': {
        const members = cohorts.ids(query.cohortId);
        const names = new Map<string, number>();
        const paths = new Map<string, number>();
        await engine.scanRange(
          Math.max(query.from, hotFrom),
          query.to,
          (event) => {
            if (!members.has(event.profile_id)) {
              return;
            }
            if (event.name === 'screen_view') {
              if (event.path) {
                paths.set(event.path, (paths.get(event.path) ?? 0) + 1);
              }
            } else if (
              event.name !== 'session_start' &&
              event.name !== 'session_end'
            ) {
              names.set(event.name, (names.get(event.name) ?? 0) + 1);
            }
          }
        );
        const top = (counts: Map<string, number>) =>
          [...counts.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .slice(0, query.limit);
        return JSON.stringify({
          events: top(names).map(([name, count]) => ({ name, count })),
          routes: top(paths).map(([path, count]) => ({ path, count })),
        });
      }
      default: {
        const members = cohorts.ids(query.cohortId);
        const today = Math.floor(Date.now() / DAY_MS) * DAY_MS;
        const from = today - query.days * DAY_MS;
        const counts = new Map<string, number>();
        for (let day = from; day <= today; day += DAY_MS) {
          counts.set(new Date(day).toISOString().slice(0, 10), 0);
        }
        await engine.scanRange(Math.max(from, hotFrom), Date.now(), (event) => {
          if (!members.has(event.profile_id)) {
            return;
          }
          const day = event.created_at.slice(0, 10);
          if (counts.has(day)) {
            counts.set(day, (counts.get(day) ?? 0) + 1);
          }
        });
        return JSON.stringify(
          [...counts.entries()].map(([date, count]) => ({ date, count }))
        );
      }
    }
  }

  // -------------------------------------------------------------------------
  // S3/GCS exports: each export integration drains the stored chunks in order
  // behind its own cursor; retention keeps chunks until every live export has
  // passed them.

  /** Claims one export for a run; false while another run holds it. */
  async exportClaim(integrationId: string, token: string, ttlMs: number) {
    const key = `${KEY_EXPORT_CLAIM}${integrationId}`;
    const held = await this.ctx.storage.get<{ token: string; until: number }>(
      key
    );
    if (held && held.until > Date.now() && held.token !== token) {
      return false;
    }
    await this.ctx.storage.put(key, { token, until: Date.now() + ttlMs });
    return true;
  }

  async exportRelease(integrationId: string, token: string) {
    const key = `${KEY_EXPORT_CLAIM}${integrationId}`;
    const held = await this.ctx.storage.get<{ token: string }>(key);
    if (held?.token === token) {
      await this.ctx.storage.delete(key);
    }
  }

  /**
   * The next events after this export's cursor, in insertion order, as JSON
   * text, with the chunk id to acknowledge once they are uploaded. A new
   * export starts from now: connecting one does not send the whole history.
   */
  async exportRead(integrationId: string, maxEvents: number) {
    const { engine } = await this.state;
    const storage = this.ctx.storage;
    await storage.put(`${KEY_EXPORT_SEEN}${integrationId}`, Date.now());
    await engine.flush();
    const cursorKey = `${KEY_EXPORT_THROUGH}${integrationId}`;
    const after = await storage.get<number>(cursorKey);
    if (after === undefined) {
      await storage.put(cursorKey, engine.lastChunkId());
      return { eventsJson: '[]', through: engine.lastChunkId() };
    }
    const events: unknown[] = [];
    let through = after;
    for (const chunk of await engine.readChunks(after, EXPORT_READ_CHUNKS)) {
      if (
        events.length > 0 &&
        events.length + chunk.events.length > maxEvents
      ) {
        break;
      }
      events.push(...chunk.events);
      through = chunk.id;
    }
    return { eventsJson: JSON.stringify(events), through };
  }

  /** Moves this export's cursor forward (never back). */
  async exportAck(integrationId: string, through: number) {
    const cursorKey = `${KEY_EXPORT_THROUGH}${integrationId}`;
    const current = (await this.ctx.storage.get<number>(cursorKey)) ?? 0;
    if (through > current) {
      await this.ctx.storage.put(cursorKey, through);
    }
  }

  /** The lowest cursor of the exports still running, or null with none. */
  private async exportsThrough(): Promise<number | null> {
    const storage = this.ctx.storage;
    const seen = await storage.list<number>({ prefix: KEY_EXPORT_SEEN });
    let lowest: number | null = null;
    for (const [key, at] of seen) {
      const integrationId = key.slice(KEY_EXPORT_SEEN.length);
      if (Date.now() - at > EXPORT_STALE_MS) {
        continue;
      }
      const through =
        (await storage.get<number>(`${KEY_EXPORT_THROUGH}${integrationId}`)) ??
        0;
      lowest = lowest === null ? through : Math.min(lowest, through);
    }
    return lowest;
  }

  /**
   * One import step (stage a slice, build sessions, commit, log sessions,
   * state, clean up); JSON text with the import's state.
   */
  async importOp(query: ImportQuery): Promise<string> {
    const { engine, imports, profiles } = await this.state;
    const hooks = {
      appendEvents: (events: Parameters<typeof engine.importEvents>[0]) =>
        engine.importEvents(events),
      logSessions: (
        sessions: Parameters<typeof engine.logImportedSessions>[0]
      ) => engine.logImportedSessions(sessions),
    };
    switch (query.kind) {
      case 'stage': {
        const current = imports.state(query.importId);
        // Profiles first: an upsert merges, so a retried slice is harmless.
        if (query.profilesJson && current.source === query.from) {
          for (const profile of JSON.parse(
            query.profilesJson
          ) as IClickhouseProfile[]) {
            profiles.upsert(profile);
          }
        }
        return JSON.stringify(
          imports.stage(
            query.importId,
            JSON.parse(query.eventsJson),
            query.from,
            query.to,
            query.done
          )
        );
      }
      case 'sessions':
        return JSON.stringify(
          imports.buildSessions(
            query.importId,
            query.maxRows,
            new Date().toISOString()
          )
        );
      case 'commit': {
        const state = await imports.commit(
          query.importId,
          query.maxRows,
          hooks
        );
        // New chunks: the alarm archives them (old ones then leave hot storage).
        this.afterStore();
        return JSON.stringify(state);
      }
      case 'logSessions':
        return JSON.stringify(
          imports.logSessions(query.importId, query.maxRows, hooks)
        );
      case 'cleanup':
        imports.cleanup(query.importId);
        return 'null';
      default:
        return JSON.stringify(imports.state(query.importId));
    }
  }

  /** Search Console writes and SEO page reads; JSON text. */
  async gsc(query: GscQuery): Promise<string> {
    const { gsc } = await this.state;
    return JSON.stringify(gsc.answer(query));
  }

  /** Assistant, MCP and REST reads; JSON text in the ClickHouse row shapes. */
  async tools(query: ToolQuery): Promise<string> {
    const { engine, profiles } = await this.state;
    return JSON.stringify(
      await answerToolQuery(query, {
        now: Date.now(),
        hotFrom: Date.now() - this.retentionDays() * DAY_MS,
        scan: (from, to, visit) => engine.scanRange(from, to, visit),
        profiles: () => profiles.all(),
        sessions: (from, to, visit) => engine.visitSessions(from, to, visit),
      })
    );
  }

  /** AI page reads; JSON text in the ClickHouse row shapes. */
  async ai(query: AiQuery): Promise<string> {
    const { ai, sql } = await this.state;
    const projectId = this.projectId ?? '';
    const archive = this.aiArchive();
    return JSON.stringify(
      await answerAiQuery(query, {
        sql,
        projectId,
        now: Date.now(),
        loadContent: (rows) =>
          loadAiContent({ store: ai, archive, projectId, rows }),
      })
    );
  }

  /** The R2 files holding each flushed trace's text, or null without R2. */
  private aiArchive(): AiContentArchive | null {
    const bucket = this.env.EVENTS_ARCHIVE;
    if (!bucket) {
      return null;
    }
    return {
      get: async (key) => {
        const object = await bucket.get(key);
        if (!object) {
          return null;
        }
        const bytes = new Uint8Array(await object.arrayBuffer());
        return new TextDecoder().decode(await gunzip(bytes));
      },
      put: async (key, body) => {
        await bucket.put(key, await gzip(new TextEncoder().encode(body)), {
          httpMetadata: {
            contentType: 'application/json',
            contentEncoding: 'gzip',
          },
        });
      },
    };
  }

  /** Group reads and writes; JSON text (group properties are open-ended). */
  async groups(query: GroupQuery): Promise<string> {
    const { engine, groups } = await this.state;
    switch (query.kind) {
      case 'get':
        return JSON.stringify(groups.get(query.id));
      case 'upsert':
        this.groupSummaries.clear();
        return JSON.stringify(groups.upsert(query.group));
      case 'remove':
        return JSON.stringify(groups.remove(query.id));
      case 'list':
        return JSON.stringify(groups.list(query.query));
      case 'count':
        return JSON.stringify(groups.count(query.query));
      case 'types':
        return JSON.stringify(groups.types());
      case 'propertyKeys':
        return JSON.stringify(groups.propertyKeys());
      case 'propertyValues':
        return JSON.stringify(groups.propertyValues(query.field));
      case 'byIds':
        return JSON.stringify(groups.byIds(query.ids));
      case 'members':
        return JSON.stringify(groups.members(query.query));
      case 'stats':
        return JSON.stringify(groups.stats(query.ids));
      case 'memberGrowth':
        return JSON.stringify(groups.memberGrowth(query.id, query.days));
      default: {
        const cached = this.groupSummaries.get(query.id);
        if (cached && cached.at > Date.now() - PROFILE_SUMMARY_TTL_MS) {
          return cached.json;
        }
        const json = JSON.stringify(
          await engine.groupSummary(
            query.id,
            Date.now() - this.retentionDays() * DAY_MS
          )
        );
        this.groupSummaries.set(query.id, { at: Date.now(), json });
        if (this.groupSummaries.size > PROFILE_SUMMARY_CACHE_SIZE) {
          const oldest = this.groupSummaries.keys().next().value;
          if (oldest !== undefined) {
            this.groupSummaries.delete(oldest);
          }
        }
        return json;
      }
    }
  }

  /** As JSON text: the event's open-ended properties are not RPC-typed. */
  async findEvent(id: string, around?: number) {
    const { engine } = await this.state;
    const event = await engine.findEvent(
      id,
      around,
      Date.now() - this.retentionDays() * DAY_MS
    );
    return event ? JSON.stringify(event) : null;
  }

  async dimensionSeries(
    dim: Dimension,
    buckets: { start: number; end: number }[],
    filters?: RowFilter[]
  ) {
    const { engine } = await this.state;
    return engine.dimensionSeries(dim, buckets, filters);
  }

  async journeyRows(query: JourneyScanQuery) {
    const { engine } = await this.state;
    return engine.journeyRows(query);
  }

  async profilePropertyValues(property: string) {
    const { profiles } = await this.state;
    return profiles.propertyValues(property);
  }

  async profilePropertyKeys(anonymous = false) {
    const { profiles } = await this.state;
    return profiles.propertyKeys(anonymous);
  }

  async sankeyRows(query: SankeyScanQuery) {
    const { engine } = await this.state;
    return engine.sankeyRows(query);
  }

  async funnelRows(query: FunnelScanQuery) {
    const { engine, profiles, groups } = await this.state;
    return engine.funnelRows(query, this.profileLookup(profiles, groups));
  }

  async retentionRows(query: RetentionScanQuery) {
    const { engine } = await this.state;
    return engine.retentionRows(query);
  }

  /** Property keys seen on recent events (of one event name, or all). */
  async propertyKeys(eventName?: string) {
    const { engine } = await this.state;
    const keys = new Set<string>();
    let seen = 0;
    await engine.recentEvents(PICKER_SCAN_CHUNKS, (event) => {
      if (eventName && eventName !== '*' && event.name !== eventName) {
        return;
      }
      for (const [key, value] of Object.entries(event.properties)) {
        // Same exclusions as ClickHouse's event_property_values_mv.
        const isHidden = HIDDEN_PROPERTY_KEYS.has(key);
        if (
          !isHidden &&
          value !== '' &&
          value !== null &&
          value !== undefined
        ) {
          keys.add(key);
        }
      }
      seen += 1;
      return seen < PICKER_SCAN_EVENTS;
    });
    return [...keys].sort();
  }

  /** Distinct values of one field on recent events, most common first. */
  async propertyValues(eventName: string, property: string) {
    const { engine } = await this.state;
    const counts = new Map<string, number>();
    let seen = 0;
    await engine.recentEvents(PICKER_SCAN_CHUNKS, (event) => {
      if (eventName && eventName !== '*' && event.name !== eventName) {
        return;
      }
      // Every index of an array property (`cores.*.usage`) counts.
      for (const raw of readFieldValues(eventRow(event), property)) {
        const value = raw === null || raw === undefined ? '' : String(raw);
        if (value) {
          counts.set(value, (counts.get(value) ?? 0) + 1);
        }
      }
      seen += 1;
      return seen < PICKER_SCAN_EVENTS;
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, PICKER_MAX_VALUES)
      .map(([value]) => value);
  }

  /** Realtime page reads; JSON text, as the answers are open-ended rows. */
  async realtime(query: RealtimeQuery) {
    const { engine } = await this.state;
    return JSON.stringify(await engine.realtime(query));
  }

  async liveData() {
    const { engine } = await this.state;
    return engine.liveData();
  }

  async listSessions(query: SessionListQuery) {
    const { engine, replays } = await this.state;
    const sessions = engine.listSessions(query);
    const recorded = replays.recorded(sessions.map((session) => session.id));
    return sessions.map((session) => ({
      ...session,
      has_replay: recorded.has(session.id),
    }));
  }

  async countSessions(query: SessionListQuery) {
    const { engine } = await this.state;
    return engine.countSessions(query);
  }

  async getSession(sessionId: string) {
    const { engine, replays } = await this.state;
    const session = engine.getSession(sessionId);
    return session
      ? { ...session, has_replay: replays.recorded([sessionId]).has(sessionId) }
      : null;
  }

  /** One detected bot hit (kept out of analytics), for the bot list. */
  async addBotEvent(row: BotEventRow, options?: BotAddOptions) {
    const { bots } = await this.state;
    return bots.add(row, options);
  }

  /** The bot list, newest first, with the total kept. */
  async botEvents(page: { limit: number; offset: number }) {
    const { bots } = await this.state;
    return {
      rows: bots.page(this.projectId ?? '', page.limit, page.offset),
      count: bots.count(),
    };
  }

  /** Bot hit totals for the bots page (every hit, listed or not). */
  async botStats(query: BotStatsQuery) {
    const { bots } = await this.state;
    return bots.stats(query);
  }

  /** One sync's hourly bot estimates from a connected Cloudflare zone. */
  async importBotHours(batch: BotImportBatch) {
    const { bots } = await this.state;
    return bots.importHours(batch);
  }

  /** Payments of a connected provider, as revenue events; each one once. */
  async recordPayments(projectId: string, batch: PaymentRecord[]) {
    const { engine, payments } = await this.state;
    await this.rememberProject(projectId);
    const result = await payments.record(batch, {
      projectId,
      getSession: (id) => engine.getSession(id),
      firstSession: (id) => engine.firstSession(id),
      appendEvents: (events) => engine.importEvents(events),
    });
    if (result.recorded > 0) {
      // New chunks: the alarm archives them.
      this.afterStore();
    }
    return result;
  }

  /** Whether a session is unknown, already recorded, or new to replay. */
  async replayState(sessionId: string) {
    const { engine, replays } = await this.state;
    if (!engine.getSession(sessionId)) {
      return 'unknown' as const;
    }
    return replays.recorded([sessionId]).has(sessionId)
      ? ('recorded' as const)
      : ('new' as const);
  }

  /**
   * Marks a session as recorded, the first time the Worker stores one of its
   * replay chunks. Chunks for a session this project never saw are refused.
   */
  async markReplay(sessionId: string, startedAtMs: number) {
    const { engine, replays } = await this.state;
    if (!engine.getSession(sessionId)) {
      return false;
    }
    replays.mark(sessionId, startedAtMs);
    return true;
  }

  async eventNames() {
    const { engine } = await this.state;
    return engine.eventNames();
  }

  async activeVisitors(windowMs?: number) {
    const { engine } = await this.state;
    return engine.activeVisitors(windowMs);
  }

  // -------------------------------------------------------------------------
  // Alarm: session sweep, checkpoint, archive, retention

  private afterStore() {
    this.unarchived = true;
    this.unstreamed = isStreamingEnabled(this.env);
    this.scheduleAlarm().catch((error) =>
      this.logger.error({ err: error }, 'Could not schedule the alarm')
    );
  }

  private async desiredAlarmAt(): Promise<number | null> {
    const { engine } = await this.state;
    let next = engine.nextAlarmAt() ?? Number.POSITIVE_INFINITY;
    if (this.unarchived && this.env.EVENTS_ARCHIVE) {
      const archivedAt =
        (await this.ctx.storage.get<number>(KEY_ARCHIVED_AT)) ?? 0;
      next = Math.min(next, archivedAt + ARCHIVE_INTERVAL_MS);
    }
    if (this.env.EVENTS_ARCHIVE) {
      const { ai } = await this.state;
      const aiDue = ai.nextDueAt(AI_FLUSH_QUIET_MS, AI_FLUSH_MAX_AGE_MS);
      if (aiDue !== null) {
        next = Math.min(next, aiDue);
      }
    }
    if (this.unstreamed) {
      const streamedAt =
        (await this.ctx.storage.get<number>(KEY_STREAMED_AT)) ?? 0;
      next = Math.min(next, streamedAt + STREAM_INTERVAL_MS);
    }
    return Number.isFinite(next) ? next : null;
  }

  private async scheduleAlarm() {
    const desired = await this.desiredAlarmAt();
    if (desired === null) {
      return;
    }
    const at = Math.max(desired, Date.now());
    if (this.alarmAt !== null && this.alarmAt <= at + ALARM_SLACK_MS) {
      return;
    }
    this.alarmAt = at;
    await this.ctx.storage.setAlarm(at);
  }

  async alarm() {
    this.alarmAt = null;
    const { engine, ai, replays, bots } = await this.state;
    const result = await engine.tick();
    await this.queueSessionFunnels(
      result.endedSessions.map((session) => session.id)
    ).catch((error) =>
      this.logger.error({ err: error }, 'Could not queue funnel rules')
    );
    await this.archive(engine);
    await this.flushAi(ai).catch((error) =>
      this.logger.error({ err: error }, 'Could not save AI text to R2')
    );
    await this.stream(engine).catch((error) =>
      this.logger.error({ err: error }, 'Could not send events to Basin')
    );
    await this.applyRetention(engine, ai, replays, bots);
    if (result.endedSessions.length > 0) {
      this.scheduleBroadcast();
    }
    await this.scheduleAlarm();
  }

  /**
   * Advanced analytics: sends stored chunks to the Basin Pipelines stream,
   * oldest first, behind a cursor (at least once). Turning it on backfills
   * everything the object still keeps.
   */
  private async stream(engine: ProjectEventsEngine) {
    const stream = this.env.EVENTS_STREAM;
    if (!(stream && this.unstreamed && isStreamingEnabled(this.env))) {
      return;
    }
    const storage = this.ctx.storage;
    const streamedAt = (await storage.get<number>(KEY_STREAMED_AT)) ?? 0;
    if (Date.now() - streamedAt < STREAM_INTERVAL_MS) {
      return;
    }
    await engine.flush();
    let through = (await storage.get<number>(KEY_STREAMED_THROUGH)) ?? 0;
    for (let batch = 0; batch < STREAM_MAX_BATCHES; batch++) {
      const chunks = await engine.readChunks(through, STREAM_BATCH_CHUNKS);
      const last = chunks.at(-1);
      if (!last) {
        break;
      }
      const rows = chunks.flatMap((chunk) => chunk.events.map(toBasinRow));
      for (let index = 0; index < rows.length; index += STREAM_SEND_ROWS) {
        await stream.send(rows.slice(index, index + STREAM_SEND_ROWS));
      }
      through = last.id;
      await storage.put(KEY_STREAMED_THROUGH, through);
      if (chunks.length < STREAM_BATCH_CHUNKS) {
        break;
      }
    }
    await storage.put(KEY_STREAMED_AT, Date.now());
    this.unstreamed = (await engine.readChunks(through, 1)).length > 0;
  }

  /**
   * Funnel notification rules need a session's events once it ends; only
   * projects that have such rules pay for the queue message.
   */
  private async queueSessionFunnels(sessionIds: string[]) {
    const projectId = this.projectId;
    if (!(this.funnelRules && projectId) || sessionIds.length === 0) {
      return;
    }
    await this.env.JOBS.sendBatch(
      sessionIds.map((sessionId) => ({
        body: {
          v: 1,
          queue: 'notification',
          job: 'checkSessionFunnel',
          jobId: crypto.randomUUID(),
          data: { payload: { projectId, sessionId }, meta: {} },
          attempts: 3,
        },
      }))
    );
  }

  /** In-app notifications for the project's open dashboards. */
  async publishNotification(notification: unknown) {
    const message = setSuperJson(notification);
    for (const ws of this.liveSockets('notifications')) {
      safeSend(ws, message);
    }
  }

  private async archive(engine: ProjectEventsEngine) {
    const bucket = this.env.EVENTS_ARCHIVE;
    const projectId = this.projectId;
    if (!(bucket && projectId && this.unarchived)) {
      return;
    }
    const storage = this.ctx.storage;
    const archivedAt = (await storage.get<number>(KEY_ARCHIVED_AT)) ?? 0;
    if (Date.now() - archivedAt < ARCHIVE_INTERVAL_MS) {
      return;
    }
    await engine.flush();
    let through = (await storage.get<number>(KEY_ARCHIVED_THROUGH)) ?? 0;
    for (let batch = 0; batch < ARCHIVE_MAX_BATCHES; batch++) {
      const chunks = await engine.readChunks(through, ARCHIVE_BATCH_CHUNKS);
      const last = chunks.at(-1);
      if (!last) {
        break;
      }
      for (const object of buildArchiveObjects(projectId, chunks)) {
        await bucket.put(
          `${object.key}.gz`,
          await gzip(new TextEncoder().encode(object.body)),
          {
            httpMetadata: {
              contentType: 'application/x-ndjson',
              contentEncoding: 'gzip',
            },
            customMetadata: { events: String(object.events) },
          }
        );
      }
      through = last.id;
      await storage.put(KEY_ARCHIVED_THROUGH, through);
      if (chunks.length < ARCHIVE_BATCH_CHUNKS) {
        break;
      }
    }
    await storage.put(KEY_ARCHIVED_AT, Date.now());
    this.unarchived = (await engine.readChunks(through, 1)).length > 0;
  }

  /** Days of raw events the object keeps (older ones live in the archive). */
  private retentionDays(): number {
    const configured = Number(this.env.FLAREPANEL_EVENT_RETENTION_DAYS);
    if (Number.isFinite(configured) && configured > 0) {
      return configured;
    }
    return this.env.EVENTS_ARCHIVE
      ? DEFAULT_RETENTION_DAYS
      : LITE_RETENTION_DAYS;
  }

  /** Each quiet trace's prompt and response text to its R2 file. */
  private async flushAi(ai: AiStore) {
    const archive = this.aiArchive();
    const projectId = this.projectId;
    if (!(archive && projectId)) {
      return;
    }
    const now = Date.now();
    await flushAiContent({
      store: ai,
      archive,
      projectId,
      quietBefore: now - AI_FLUSH_QUIET_MS,
      oldestBefore: now - AI_FLUSH_MAX_AGE_MS,
    });
  }

  private async applyRetention(
    engine: ProjectEventsEngine,
    ai: AiStore,
    replays: ReplayIndex,
    bots: BotStore
  ) {
    const storage = this.ctx.storage;
    const lastRun = (await storage.get<number>(KEY_RETENTION_AT)) ?? 0;
    if (Date.now() - lastRun < RETENTION_INTERVAL_MS) {
      return;
    }
    const hasArchive = Boolean(this.env.EVENTS_ARCHIVE);
    const days = this.retentionDays();
    const archivedThrough = hasArchive
      ? ((await storage.get<number>(KEY_ARCHIVED_THROUGH)) ?? 0)
      : Number.MAX_SAFE_INTEGER;
    // Nothing is pruned before it reached the Basin stream either.
    const streamedThrough = isStreamingEnabled(this.env)
      ? ((await storage.get<number>(KEY_STREAMED_THROUGH)) ?? 0)
      : Number.MAX_SAFE_INTEGER;
    // …nor before every running S3/GCS export has uploaded it.
    const exportedThrough =
      (await this.exportsThrough()) ?? Number.MAX_SAFE_INTEGER;
    engine.pruneChunks({
      beforeMs: Date.now() - days * DAY_MS,
      maxId: Math.min(archivedThrough, streamedThrough, exportedThrough),
    });
    engine.pruneSessionLog(Date.now() - days * DAY_MS);
    ai.expireContent(Date.now() - AI_CONTENT_TTL_MS);
    replays.expire(Date.now() - REPLAY_TTL_MS);
    bots.expire(Date.now() - BOT_EVENTS_TTL_MS);
    await storage.put(KEY_RETENTION_AT, Date.now());
  }

  // -------------------------------------------------------------------------
  // Live sockets: `/live/events/:projectId` and `/live/visitors/:projectId`,
  // forwarded here by the Worker after its session and access checks.

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Expected a WebSocket upgrade', { status: 426 });
    }
    const path = new URL(request.url).pathname;
    let kind: LiveKind = 'events';
    if (path.includes('/live/visitors/')) {
      kind = 'visitors';
    } else if (path.includes('/live/notifications/')) {
      kind = 'notifications';
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server, [kind]);
    server.serializeAttachment({ checkedAt: Date.now() } satisfies LiveAccess);
    if (kind === 'visitors') {
      const { engine } = await this.state;
      server.send(String(engine.activeVisitors()));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage() {
    // The dashboard only listens.
  }

  webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code === 1005 ? 1000 : code, 'closed');
    } catch {
      // Already closed.
    }
  }

  /**
   * Open sockets of one kind whose access was checked recently. The Worker
   * checks session and project access only at connect, so an older socket is
   * closed instead of sent to: the dashboard reconnects, and the reconnect is
   * checked again. A removed member or a revoked share stops receiving within
   * LIVE_ACCESS_TTL_MS, as the Bun routes re-check visitors every minute.
   */
  private liveSockets(kind: LiveKind): WebSocket[] {
    const now = Date.now();
    const fresh: WebSocket[] = [];
    for (const ws of this.ctx.getWebSockets(kind)) {
      const access = ws.deserializeAttachment() as LiveAccess | null;
      if (access && now - access.checkedAt < LIVE_ACCESS_TTL_MS) {
        fresh.push(ws);
        continue;
      }
      try {
        ws.close(LIVE_RECHECK_CLOSE_CODE, 'access re-check');
      } catch {
        // Already closed.
      }
    }
    return fresh;
  }

  private scheduleBroadcast() {
    if (this.broadcastTimer !== null) {
      return;
    }
    const wait = Math.max(
      0,
      this.lastBroadcastAt + BROADCAST_MIN_INTERVAL_MS - Date.now()
    );
    this.broadcastTimer = setTimeout(() => {
      this.broadcastTimer = null;
      this.broadcast().catch((error) =>
        this.logger.warn({ err: error }, 'Live broadcast failed')
      );
    }, wait);
  }

  private async broadcast() {
    this.lastBroadcastAt = Date.now();
    const count = this.pendingEvents;
    this.pendingEvents = 0;
    const eventSockets = this.liveSockets('events');
    if (count > 0 && eventSockets.length > 0) {
      // superjson's wire shape, as the Bun routes send it.
      const message = JSON.stringify({ json: { count } });
      for (const ws of eventSockets) {
        safeSend(ws, message);
      }
    }
    const visitorSockets = this.liveSockets('visitors');
    if (visitorSockets.length > 0) {
      const { engine } = await this.state;
      const message = String(engine.activeVisitors());
      for (const ws of visitorSockets) {
        safeSend(ws, message);
      }
    }
  }
}

/** How long a live socket's connect-time access check is trusted. */
export const LIVE_ACCESS_TTL_MS = 60_000;
/** Application close code (4000-4999): reconnect to be checked again. */
const LIVE_RECHECK_CLOSE_CODE = 4001;

interface LiveAccess {
  checkedAt: number;
}

function safeSend(ws: WebSocket, message: string) {
  try {
    ws.send(message);
  } catch {
    // A socket closing under us; its close handler cleans up.
  }
}
