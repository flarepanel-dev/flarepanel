// Deleting one person on Workers: which stored events are theirs, and the R2
// archive rewritten without them. The project's Durable Object does the work in
// steps (`eraseProfiles` below); the engine rewrites the chunks and sessions it
// keeps itself. The rows that lead to a person's data go last, so a step that
// fails can be run again from the start and still finds everything.

import type { IClickhouseEvent } from '../../event/event.service';
import { archivePrefix } from './archive';

/** One deletion request as the Durable Object gets it. */
export interface ErasePerson {
  profileId: string;
  /** What arrived after this (ms) belongs to someone who came back. */
  cutoffMs: number;
  /** Sessions an earlier pass found to be theirs. */
  sessionIds: string[];
}

export interface ErasedEvents {
  /** Session id to the person it belonged to. */
  owners: Map<string, string>;
  /** Devices those sessions ran on. */
  devices: Set<string>;
  /** Stored events deleted. */
  events: number;
}

export interface PersonMatcher {
  /** True when the event is one of the people's; learns their sessions. */
  matches(event: IClickhouseEvent): boolean;
}

/** `created_at` is `YYYY-MM-DD HH:MM:SS.mmm` in UTC. */
function eventTimeMs(createdAt: string): number {
  return Date.parse(`${createdAt.replace(' ', 'T')}Z`);
}

/**
 * Their own events up to their cut-off, and the anonymous events (no profile
 * id, or the device id standing in for one) of sessions that are theirs.
 * Someone else logged in on the same session keeps their events, and the
 * session too when it ended as theirs (`sessionOwner`).
 */
export function personMatcher({
  people,
  owners,
  devices = new Set(),
  sessionOwner = () => null,
}: {
  people: readonly ErasePerson[];
  owners: Map<string, string>;
  devices?: Set<string>;
  /** The known person a stored session belongs to, or null. */
  sessionOwner?: (sessionId: string) => string | null;
}): PersonMatcher {
  const cutoffs = cutoffsOf(people);
  /** Sessions with one of the people's events that ended as someone else's. */
  const foreign = new Set<string>();
  const learn = (sessionId: string, profileId: string) => {
    if (!sessionId || owners.has(sessionId) || foreign.has(sessionId)) {
      return;
    }
    const known = sessionOwner(sessionId);
    if (known !== null && known !== profileId) {
      foreign.add(sessionId);
    } else {
      owners.set(sessionId, profileId);
    }
  };
  return {
    matches(event) {
      const at = eventTimeMs(event.created_at);
      const own = event.profile_id ? cutoffs.get(event.profile_id) : undefined;
      if (own !== undefined) {
        if (at > own) {
          return false;
        }
        learn(event.session_id, event.profile_id);
        return true;
      }
      const owner = event.session_id ? owners.get(event.session_id) : undefined;
      const cutoff = owner === undefined ? undefined : cutoffs.get(owner);
      if (cutoff === undefined) {
        return false;
      }
      const isAnonymous =
        !event.profile_id || event.profile_id === event.device_id;
      if (!isAnonymous || at > cutoff) {
        return false;
      }
      if (event.device_id) {
        devices.add(event.device_id);
      }
      return true;
    },
  };
}

export function cutoffsOf(people: readonly ErasePerson[]): Map<string, number> {
  return new Map(people.map((person) => [person.profileId, person.cutoffMs]));
}

/** The parts of an R2 bucket the archive rewrite uses. */
export interface EraseBucket {
  list(options: { prefix: string; cursor?: string; limit?: number }): Promise<{
    objects: { key: string }[];
    truncated: boolean;
    cursor?: string;
  }>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
  put(key: string, body: Uint8Array): Promise<unknown>;
  delete(keys: string | string[]): Promise<unknown>;
}

/** Objects one step reads: a Worker request may do 10,000 R2 operations. */
const ARCHIVE_STEP_OBJECTS = 500;
const DATE_IN_KEY = /date=(\d{4}-\d{2}-\d{2})\//;

/**
 * Rewrites one page of archived hours without the people's events; an hour
 * left empty is deleted. `cursor` is where the next step goes on, absent when
 * the archive is done.
 */
export async function eraseFromArchive({
  bucket,
  projectId,
  matcher,
  throughMs,
  cursor,
  gzip,
  gunzip,
  limit = ARCHIVE_STEP_OBJECTS,
}: {
  bucket: EraseBucket;
  projectId: string;
  matcher: PersonMatcher;
  /** The latest cut-off: hours after it hold nothing to delete. */
  throughMs: number;
  cursor?: string;
  gzip: (bytes: Uint8Array) => Uint8Array;
  gunzip: (bytes: Uint8Array) => Uint8Array;
  limit?: number;
}): Promise<{ objects: number; events: number; cursor?: string }> {
  const lastDay = new Date(throughMs).toISOString().slice(0, 10);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let objects = 0;
  let events = 0;
  const page = await bucket.list({
    prefix: archivePrefix(projectId),
    cursor,
    limit,
  });
  for (const { key } of page.objects) {
    const day = DATE_IN_KEY.exec(key)?.[1];
    const object = day && day <= lastDay ? await bucket.get(key) : null;
    if (!object) {
      continue;
    }
    const bytes = new Uint8Array(await object.arrayBuffer());
    const isGzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
    const lines = decoder
      .decode(isGzip ? gunzip(bytes) : bytes)
      .split('\n')
      .filter(Boolean)
      .map((line) => ({ line, event: JSON.parse(line) as IClickhouseEvent }));
    // Twice: an anonymous event can come before the one that names its owner.
    for (const { event } of lines) {
      matcher.matches(event);
    }
    const kept = lines.filter(({ event }) => !matcher.matches(event));
    if (kept.length === lines.length) {
      continue;
    }
    events += lines.length - kept.length;
    objects += 1;
    if (kept.length === 0) {
      await bucket.delete(key);
    } else {
      const body = encoder.encode(
        `${kept.map(({ line }) => line).join('\n')}\n`
      );
      await bucket.put(key, isGzip ? gzip(body) : body);
    }
  }
  return {
    objects,
    events,
    cursor: page.truncated ? page.cursor : undefined,
  };
}

/** A chunk without the people's events, or null when it has none of them. */
export function filterEvents<
  T extends { events: IClickhouseEvent[]; sessionActivity: number[] },
>(chunk: T, matcher: PersonMatcher): T | null {
  const activity = new Set(chunk.sessionActivity);
  const events: IClickhouseEvent[] = [];
  const sessionActivity: number[] = [];
  for (const [index, event] of chunk.events.entries()) {
    if (matcher.matches(event)) {
      continue;
    }
    if (activity.has(index)) {
      sessionActivity.push(events.length);
    }
    events.push(event);
  }
  return events.length === chunk.events.length
    ? null
    : { ...chunk, events, sessionActivity };
}

/** The SQL side of the stores the engine does not own. */
interface EraseSql {
  exec(
    query: string,
    ...bindings: (string | number | null | Uint8Array)[]
  ): Record<string, unknown>[];
}

/** AI calls the people made, and anonymous ones inside their sessions. */
const AI_MATCH = `(
  EXISTS (
    SELECT 1 FROM json_each(?) AS person
    WHERE json_extract(person.value, '$[0]') = ai_events.profile_id
      AND ai_events.created_at <= json_extract(person.value, '$[1]')
  ) OR (
    ai_events.profile_id IN ('', ai_events.device_id) AND EXISTS (
      SELECT 1 FROM json_each(?) AS session
      WHERE json_extract(session.value, '$[0]') = ai_events.session_id
        AND ai_events.created_at <= json_extract(session.value, '$[1]')
    )
  )
)`;

function aiBindings(people: readonly ErasePerson[]): [string, string] {
  return [
    JSON.stringify(people.map((person) => [person.profileId, person.cutoffMs])),
    sessionCutoffs(people),
  ];
}

/**
 * Replays of the people's sessions. A session id can come back with the
 * person, so one that began after the cut-off is not theirs to lose.
 */
const REPLAY_MATCH = `EXISTS (
  SELECT 1 FROM json_each(?) AS session
  WHERE json_extract(session.value, '$[0]') = replay_sessions.session_id
    AND replay_sessions.started_at <= json_extract(session.value, '$[1]')
)`;

/** `[[session id, cut-off], ...]` for the SQL above. */
function sessionCutoffs(people: readonly ErasePerson[]): string {
  return JSON.stringify(
    people.flatMap(({ sessionIds, cutoffMs }) =>
      sessionIds.map((id) => [id, cutoffMs])
    )
  );
}

/**
 * What the people have in R2 besides events: AI traces only they are in, and
 * replayed sessions. Read before `eraseStoredPeople` deletes the rows.
 */
export function findStoredObjects(
  sql: EraseSql,
  people: readonly ErasePerson[]
): { traces: string[]; replays: string[] } {
  const bindings = aiBindings(people);
  const traces = sql.exec(
    `SELECT DISTINCT trace_id FROM ai_events WHERE ${AI_MATCH}`,
    ...bindings
  );
  const shared = sql.exec(
    `SELECT DISTINCT trace_id FROM ai_events
     WHERE trace_id IN (SELECT value FROM json_each(?)) AND NOT ${AI_MATCH}`,
    JSON.stringify(traces.map((row) => row.trace_id)),
    ...bindings
  );
  const kept = new Set(shared.map((row) => row.trace_id));
  return {
    traces: traces
      .filter((row) => !kept.has(row.trace_id))
      .map((row) => String(row.trace_id)),
    replays: sql
      .exec(
        `SELECT session_id FROM replay_sessions WHERE ${REPLAY_MATCH}`,
        sessionCutoffs(people)
      )
      .map((row) => String(row.session_id)),
  };
}

/**
 * Deletes the people's identities (and those of `devices` nobody else uses),
 * cohort places, AI calls and replay marks. A profile created after the
 * cut-off is someone who came back: it stays, with its cohort places.
 */
export function eraseStoredPeople(
  sql: EraseSql,
  people: readonly ErasePerson[],
  devices: readonly string[]
): void {
  const { traces } = findStoredObjects(sql, people);
  for (const { profileId, cutoffMs } of people) {
    sql.exec(
      `DELETE FROM identities
       WHERE id = ? AND coalesce(json_extract(body, '$.created_at'), '') <= ?`,
      profileId,
      new Date(cutoffMs).toISOString().replace('T', ' ').replace('Z', '')
    );
  }
  const deviceIds = JSON.stringify(devices);
  sql.exec(
    'DELETE FROM identities WHERE is_external = 0 AND id IN (SELECT value FROM json_each(?))',
    deviceIds
  );
  sql.exec(
    `DELETE FROM cohort_members
     WHERE (profile_id IN (SELECT value FROM json_each(?)) OR profile_id IN (SELECT value FROM json_each(?)))
       AND profile_id NOT IN (SELECT id FROM identities)`,
    JSON.stringify(people.map((person) => person.profileId)),
    deviceIds
  );
  sql.exec(`DELETE FROM ai_events WHERE ${AI_MATCH}`, ...aiBindings(people));
  const emptied = JSON.stringify(traces);
  for (const table of ['ai_content', 'ai_pending']) {
    sql.exec(
      `DELETE FROM ${table} WHERE trace_id IN (SELECT value FROM json_each(?))`,
      emptied
    );
  }
  sql.exec(
    `DELETE FROM replay_sessions WHERE ${REPLAY_MATCH}`,
    sessionCutoffs(people)
  );
}

// ---------------------------------------------------------------------------
// The steps, each one request to the Durable Object with limits of its own.

/** Session ids by person, as RPC can carry them. */
export type ErasedSessions = Record<string, string[]>;

export function toErasedSessions(
  owners: ReadonlyMap<string, string>
): ErasedSessions {
  const sessions: ErasedSessions = {};
  for (const [sessionId, profileId] of owners) {
    const ids = sessions[profileId] ?? [];
    ids.push(sessionId);
    sessions[profileId] = ids;
  }
  return sessions;
}

export function toOwners(people: readonly ErasePerson[]): Map<string, string> {
  return new Map(
    people.flatMap(({ profileId, sessionIds }) =>
      sessionIds.map((id) => [id, profileId] as const)
    )
  );
}

export interface EraseSteps {
  /** Rewrites the chunks the project's object keeps. */
  eraseEvents(
    projectId: string,
    people: ErasePerson[]
  ): Promise<{ sessions: ErasedSessions; devices: string[]; events: number }>;
  /** Rewrites a page of the R2 archive. */
  eraseArchivedEvents(
    projectId: string,
    people: ErasePerson[],
    cursor?: string
  ): Promise<{ sessions: ErasedSessions; objects: number; cursor?: string }>;
  /** Deletes replays, AI content and, last, the rows that led to them. */
  eraseRecords(
    projectId: string,
    people: ErasePerson[],
    devices: string[]
  ): Promise<void>;
}

export async function eraseProfiles(
  steps: EraseSteps,
  projectId: string,
  people: ErasePerson[]
): Promise<{
  sessions: ErasedSessions;
  events: number;
  archivedObjects: number;
}> {
  const { sessions, devices, events } = await steps.eraseEvents(
    projectId,
    people
  );
  const withSessions = (found: ErasedSessions) =>
    people.map((person) => ({
      ...person,
      sessionIds: found[person.profileId] ?? [],
    }));
  let known = withSessions(sessions);
  let archivedObjects = 0;
  let cursor: string | undefined;
  do {
    const step = await steps.eraseArchivedEvents(projectId, known, cursor);
    known = withSessions(step.sessions);
    archivedObjects += step.objects;
    cursor = step.cursor;
  } while (cursor);
  await steps.eraseRecords(projectId, known, devices);
  return {
    sessions: toErasedSessions(toOwners(known)),
    events,
    archivedObjects,
  };
}
