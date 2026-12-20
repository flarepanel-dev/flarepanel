import { Database, type SQLQueryBindings } from 'bun:sqlite';
import { describe, expect, it } from 'bun:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { IClickhouseEvent } from '../../event/event.service';
import { openAiStore } from './ai-store';
import { archivePrefix } from './archive';
import { openCohortStore } from './cohort-store';
import type { EngineSql, SqlRow } from './engine';
import {
  type EraseBucket,
  eraseFromArchive,
  eraseStoredPeople,
  filterEvents,
  personMatcher,
} from './erase';
import { openProfileStore } from './profile-store';
import { openReplayIndex } from './replay-store';

const CUTOFF = Date.UTC(2026, 11, 15, 12, 0, 0);
const HOUR = 60 * 60 * 1000;

function memorySql(): EngineSql {
  const db = new Database(':memory:');
  return {
    exec(query, ...bindings) {
      return db
        .query(query)
        .all(...(bindings as SQLQueryBindings[])) as SqlRow[];
    },
    transaction: (fn) => db.transaction(fn)(),
  };
}

/** Inserts a row, filling every column it does not name with a zero value. */
function insert(sql: EngineSql, table: string, row: Record<string, unknown>) {
  const columns = sql.exec(`PRAGMA table_info(${table})`);
  const names = columns.map((column) => String(column.name));
  const values = columns.map((column) => {
    const name = String(column.name);
    if (name in row) {
      return row[name] as string | number;
    }
    return String(column.type).toUpperCase().includes('INT') ||
      String(column.type).toUpperCase().includes('REAL')
      ? 0
      : '';
  });
  sql.exec(
    `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
    ...values
  );
}

function count(sql: EngineSql, query: string): number {
  return Number(sql.exec(query)[0]?.n ?? 0);
}

function clickhouseTime(ms: number): string {
  return new Date(ms).toISOString().replace('T', ' ').replace('Z', '');
}

function event(
  overrides: Partial<IClickhouseEvent> & { at: number }
): IClickhouseEvent {
  const { at, ...rest } = overrides;
  return {
    id: `e-${Math.random().toString(36).slice(2)}`,
    name: 'screen_view',
    device_id: 'd1',
    profile_id: '',
    session_id: '',
    created_at: clickhouseTime(at),
    ...rest,
  } as IClickhouseEvent;
}

describe('personMatcher', () => {
  it('takes their events up to the cut-off and the anonymous events of their sessions', () => {
    const owners = new Map<string, string>();
    const matcher = personMatcher(new Map([['alice', CUTOFF]]), owners);
    const own = event({ profile_id: 'alice', session_id: 's1', at: CUTOFF });
    const later = event({
      profile_id: 'alice',
      session_id: 's1',
      at: CUTOFF + 1,
    });
    const anonymous = event({
      profile_id: 'd1',
      session_id: 's1',
      at: CUTOFF - HOUR,
    });
    const someoneElse = event({
      profile_id: 'bob',
      session_id: 's1',
      at: CUTOFF - HOUR,
    });
    const otherSession = event({
      profile_id: 'd1',
      session_id: 's2',
      at: CUTOFF - HOUR,
    });

    expect(matcher.matches(own)).toBe(true);
    expect(owners.get('s1')).toBe('alice');
    expect(matcher.matches(later)).toBe(false);
    expect(matcher.matches(anonymous)).toBe(true);
    expect(matcher.matches(someoneElse)).toBe(false);
    expect(matcher.matches(otherSession)).toBe(false);
  });

  it('keeps the session-activity marks pointing at the same events', () => {
    const matcher = personMatcher(new Map([['alice', CUTOFF]]), new Map());
    const kept = event({ profile_id: 'bob', at: CUTOFF });
    const chunk = {
      events: [event({ profile_id: 'alice', at: CUTOFF }), kept],
      sessionActivity: [1],
    };
    expect(filterEvents(chunk, matcher)).toEqual({
      events: [kept],
      sessionActivity: [0],
    });
    expect(filterEvents({ events: [kept], sessionActivity: [] }, matcher)).toBe(
      null
    );
  });
});

describe('eraseStoredPeople', () => {
  it('deletes identities, cohort places, AI calls and replay rows of the people only', () => {
    const sql = memorySql();
    openProfileStore(sql);
    openCohortStore(sql, () => CUTOFF);
    openAiStore(sql, () => CUTOFF);
    openReplayIndex(sql);
    for (const id of ['alice', 'bob']) {
      insert(sql, 'identities', {
        id,
        body: '{}',
        last_seen: CUTOFF,
        search: id,
      });
      insert(sql, 'cohort_members', {
        cohort_id: 'c1',
        profile_id: id,
        matched_at: CUTOFF,
      });
    }
    insert(sql, 'ai_events', {
      id: 'a1',
      trace_id: 't1',
      profile_id: 'alice',
      created_at: CUTOFF,
    });
    insert(sql, 'ai_events', {
      id: 'a2',
      trace_id: 't2',
      profile_id: 'd1',
      session_id: 's1',
      created_at: CUTOFF,
    });
    insert(sql, 'ai_events', {
      id: 'a3',
      trace_id: 't3',
      profile_id: 'alice',
      created_at: CUTOFF + 1,
    });
    insert(sql, 'ai_events', {
      id: 'a4',
      trace_id: 't4',
      profile_id: 'bob',
      created_at: CUTOFF,
    });
    insert(sql, 'ai_content', {
      id: 'a1',
      trace_id: 't1',
      created_at: CUTOFF,
      body: 'hi',
    });
    insert(sql, 'replay_sessions', { session_id: 's1', started_at: CUTOFF });
    insert(sql, 'replay_sessions', { session_id: 's9', started_at: CUTOFF });

    const result = eraseStoredPeople(
      sql,
      [{ profileId: 'alice', cutoffMs: CUTOFF, sessionIds: [] }],
      ['s1']
    );

    expect(result).toEqual({ traces: ['t1', 't2'], replays: ['s1'] });
    expect(sql.exec('SELECT id FROM identities').map((row) => row.id)).toEqual([
      'bob',
    ]);
    expect(count(sql, 'SELECT count(*) AS n FROM cohort_members')).toBe(1);
    expect(
      sql.exec('SELECT id FROM ai_events ORDER BY id').map((row) => row.id)
    ).toEqual(['a3', 'a4']);
    expect(count(sql, 'SELECT count(*) AS n FROM ai_content')).toBe(0);
    expect(
      sql
        .exec('SELECT session_id FROM replay_sessions')
        .map((row) => row.session_id)
    ).toEqual(['s9']);
  });
});

function memoryBucket(objects: Map<string, Uint8Array>): EraseBucket {
  return {
    list: ({ prefix }) =>
      Promise.resolve({
        objects: [...objects.keys()]
          .filter((key) => key.startsWith(prefix))
          .map((key) => ({ key })),
        truncated: false,
      }),
    get: (key) => {
      const body = objects.get(key);
      return Promise.resolve(
        body
          ? {
              arrayBuffer: () =>
                Promise.resolve(
                  body.buffer.slice(
                    body.byteOffset,
                    body.byteOffset + body.byteLength
                  ) as ArrayBuffer
                ),
            }
          : null
      );
    },
    put: (key, body) => {
      objects.set(key, body);
      return Promise.resolve();
    },
    delete: (keys) => {
      for (const key of Array.isArray(keys) ? keys : [keys]) {
        objects.delete(key);
      }
      return Promise.resolve();
    },
  };
}

describe('eraseFromArchive', () => {
  it('rewrites archived hours without the people and deletes hours left empty', async () => {
    const gzip = (bytes: Uint8Array) => new Uint8Array(gzipSync(bytes));
    const gunzip = (bytes: Uint8Array) => new Uint8Array(gunzipSync(bytes));
    const prefix = archivePrefix('p1');
    const bob = event({ profile_id: 'bob', at: CUTOFF - HOUR });
    const lines = (events: IClickhouseEvent[]) =>
      gzip(
        new TextEncoder().encode(
          `${events.map((row) => JSON.stringify(row)).join('\n')}\n`
        )
      );
    const objects = new Map([
      [
        `${prefix}date=2026-12-15/hour=11/1-2.ndjson`,
        lines([event({ profile_id: 'alice', at: CUTOFF - HOUR }), bob]),
      ],
      [
        `${prefix}date=2026-12-14/hour=09/1-2.ndjson`,
        lines([event({ profile_id: 'alice', at: CUTOFF - 27 * HOUR })]),
      ],
      [
        `${prefix}date=2026-12-13/hour=09/1-2.ndjson`,
        lines([event({ profile_id: 'bob', at: CUTOFF - 51 * HOUR })]),
      ],
    ]);

    const result = await eraseFromArchive({
      bucket: memoryBucket(objects),
      projectId: 'p1',
      matcher: personMatcher(new Map([['alice', CUTOFF]]), new Map()),
      throughMs: CUTOFF,
      gzip,
      gunzip,
    });

    expect(result).toEqual({ objects: 2, events: 2 });
    expect([...objects.keys()].sort()).toEqual([
      `${prefix}date=2026-12-13/hour=09/1-2.ndjson`,
      `${prefix}date=2026-12-15/hour=11/1-2.ndjson`,
    ]);
    const rewritten = objects.get(
      `${prefix}date=2026-12-15/hour=11/1-2.ndjson`
    );
    expect(
      new TextDecoder().decode(gunzip(rewritten as Uint8Array)).trim()
    ).toBe(JSON.stringify(bob));
  });
});
