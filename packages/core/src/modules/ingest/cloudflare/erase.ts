// Deleting one person on Workers: which stored events are theirs, and the R2
// archive rewritten without them. The Durable Object drives both (see
// `erasePeople` in the engine for the chunks and sessions it keeps itself).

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

export interface ErasedPeople {
  /** Session id to the person it belonged to. */
  owners: Map<string, string>;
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
 * Someone else logged in on the same session keeps their events.
 */
export function personMatcher(
  cutoffs: ReadonlyMap<string, number>,
  owners: Map<string, string>
): PersonMatcher {
  return {
    matches(event) {
      const at = eventTimeMs(event.created_at);
      const own = event.profile_id ? cutoffs.get(event.profile_id) : undefined;
      if (own !== undefined) {
        if (at > own) {
          return false;
        }
        if (event.session_id) {
          owners.set(event.session_id, event.profile_id);
        }
        return true;
      }
      const owner = event.session_id ? owners.get(event.session_id) : undefined;
      const cutoff = owner === undefined ? undefined : cutoffs.get(owner);
      if (cutoff === undefined) {
        return false;
      }
      const isAnonymous =
        !event.profile_id || event.profile_id === event.device_id;
      return isAnonymous && at <= cutoff;
    },
  };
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

const LIST_PAGE = 1000;
const DATE_IN_KEY = /date=(\d{4}-\d{2}-\d{2})\//;

/**
 * Rewrites the archived hours up to the latest cut-off without the people's
 * events; an hour left empty is deleted. Returns how many objects changed.
 */
export async function eraseFromArchive({
  bucket,
  projectId,
  matcher,
  throughMs,
  gzip,
  gunzip,
}: {
  bucket: EraseBucket;
  projectId: string;
  matcher: PersonMatcher;
  throughMs: number;
  gzip: (bytes: Uint8Array) => Uint8Array;
  gunzip: (bytes: Uint8Array) => Uint8Array;
}): Promise<{ objects: number; events: number }> {
  const lastDay = new Date(throughMs).toISOString().slice(0, 10);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let objects = 0;
  let events = 0;
  let cursor: string | undefined;
  do {
    const page = await bucket.list({
      prefix: archivePrefix(projectId),
      cursor,
      limit: LIST_PAGE,
    });
    for (const { key } of page.objects) {
      const day = DATE_IN_KEY.exec(key)?.[1];
      if (!day || day > lastDay) {
        continue;
      }
      const object = await bucket.get(key);
      if (!object) {
        continue;
      }
      const bytes = new Uint8Array(await object.arrayBuffer());
      const isGzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
      const lines = decoder
        .decode(isGzip ? gunzip(bytes) : bytes)
        .split('\n')
        .filter(Boolean);
      const kept = lines.filter(
        (line) => !matcher.matches(JSON.parse(line) as IClickhouseEvent)
      );
      if (kept.length === lines.length) {
        continue;
      }
      events += lines.length - kept.length;
      objects += 1;
      if (kept.length === 0) {
        await bucket.delete(key);
      } else {
        const body = encoder.encode(`${kept.join('\n')}\n`);
        await bucket.put(key, isGzip ? gzip(body) : body);
      }
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return { objects, events };
}

/** A chunk without the people's events, or null when it has none of them. */
export function filterEvents<T extends { events: IClickhouseEvent[]; sessionActivity: number[] }>(
  chunk: T,
  matcher: PersonMatcher
): T | null {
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

/**
 * Deletes the people's identities, cohort places, AI calls (and the content
 * of traces left with no call) and replay index rows. Answers the AI traces
 * and replayed sessions whose R2 objects go too.
 */
export function eraseStoredPeople(
  sql: EraseSql,
  people: readonly ErasePerson[],
  sessionIds: readonly string[]
): { traces: string[]; replays: string[] } {
  const ids = JSON.stringify(people.map((person) => person.profileId));
  const cutoffs = JSON.stringify(
    people.map((person) => [person.profileId, person.cutoffMs])
  );
  const sessions = JSON.stringify(sessionIds);
  sql.exec(
    'DELETE FROM identities WHERE id IN (SELECT value FROM json_each(?))',
    ids
  );
  sql.exec(
    'DELETE FROM cohort_members WHERE profile_id IN (SELECT value FROM json_each(?))',
    ids
  );
  const aiMatch = `(EXISTS (SELECT 1 FROM json_each(?) AS p WHERE json_extract(p.value, '$[0]') = ai_events.profile_id AND ai_events.created_at <= json_extract(p.value, '$[1]')) OR ai_events.session_id IN (SELECT value FROM json_each(?)))`;
  const traces = sql
    .exec(
      `SELECT DISTINCT trace_id FROM ai_events WHERE ${aiMatch}`,
      cutoffs,
      sessions
    )
    .map((row) => String(row.trace_id));
  sql.exec(`DELETE FROM ai_events WHERE ${aiMatch}`, cutoffs, sessions);
  const emptied = traces.filter(
    (trace) =>
      sql.exec('SELECT 1 FROM ai_events WHERE trace_id = ? LIMIT 1', trace)
        .length === 0
  );
  for (const trace of emptied) {
    sql.exec('DELETE FROM ai_content WHERE trace_id = ?', trace);
    sql.exec('DELETE FROM ai_pending WHERE trace_id = ?', trace);
  }
  const replays = sql
    .exec(
      'SELECT session_id FROM replay_sessions WHERE session_id IN (SELECT value FROM json_each(?))',
      sessions
    )
    .map((row) => String(row.session_id));
  sql.exec(
    'DELETE FROM replay_sessions WHERE session_id IN (SELECT value FROM json_each(?))',
    sessions
  );
  return { traces: emptied, replays };
}
