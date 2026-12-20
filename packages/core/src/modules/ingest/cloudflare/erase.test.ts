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
  eraseProfiles,
  eraseStoredPeople,
  filterEvents,
  findStoredObjects,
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

const alice = (sessionIds: string[] = []) => [
  { profileId: 'alice', cutoffMs: CUTOFF, sessionIds },
];

describe('personMatcher', () => {
  const row = (profile_id: string, session_id: string, at = CUTOFF) =>
    event({ profile_id, session_id, at });

  it('takes their events up to the cut-off and the anonymous events of their sessions', () => {
    const owners = new Map<string, string>();
    const devices = new Set<string>();
    const matcher = personMatcher({ people: alice(), owners, devices });

    expect(matcher.matches(row('alice', 's1'))).toBe(true);
    expect(owners.get('s1')).toBe('alice');
    expect(matcher.matches(row('alice', 's1', CUTOFF + 1))).toBe(false);
    expect(matcher.matches(row('d1', 's1'))).toBe(true);
    expect([...devices]).toEqual(['d1']);
    expect(matcher.matches(row('d1', 's1', CUTOFF + 1))).toBe(false);
    expect(matcher.matches(row('bob', 's1'))).toBe(false);
    expect(matcher.matches(row('d1', 's2'))).toBe(false);
  });

  it('leaves a session that ended as someone else', () => {
    const owners = new Map<string, string>();
    const matcher = personMatcher({
      people: alice(),
      owners,
      sessionOwner: () => 'bob',
    });

    expect(matcher.matches(row('alice', 's1'))).toBe(true);
    expect(matcher.matches(row('d1', 's1'))).toBe(false);
    expect(owners.size).toBe(0);
  });

  it('keeps the session-activity marks pointing at the same events', () => {
    const matcher = personMatcher({ people: alice(), owners: new Map() });
    const kept = row('bob', '');
    expect(
      filterEvents(
        { events: [row('alice', ''), kept], sessionActivity: [1] },
        matcher
      )
    ).toEqual({ events: [kept], sessionActivity: [0] });
    expect(
      filterEvents({ events: [kept], sessionActivity: [] }, matcher)
    ).toBeNull();
  });
});

describe('stored records', () => {
  function stores() {
    const sql = memorySql();
    openProfileStore(sql);
    openCohortStore(sql, () => CUTOFF);
    openAiStore(sql, () => CUTOFF);
    openReplayIndex(sql);
    return sql;
  }
  const identity = (
    sql: EngineSql,
    id: string,
    createdAt: number,
    isExternal = 1
  ) => {
    insert(sql, 'identities', {
      id,
      body: JSON.stringify({ id, created_at: clickhouseTime(createdAt) }),
      is_external: isExternal,
    });
    insert(sql, 'cohort_members', { cohort_id: 'c1', profile_id: id });
  };
  const column = (sql: EngineSql, table: string, name: string) =>
    sql
      .exec(`SELECT ${name} AS v FROM ${table} ORDER BY 1`)
      .map((row) => row.v);

  it('go for the person and their device, and stay for everyone else', () => {
    const sql = stores();
    identity(sql, 'alice', CUTOFF - HOUR);
    identity(sql, 'd1', CUTOFF - HOUR, 0);
    identity(sql, 'bob', CUTOFF - HOUR);
    const call = (
      id: string,
      trace_id: string,
      profile_id: string,
      session_id = '',
      created_at = CUTOFF
    ) => {
      insert(sql, 'ai_events', {
        id,
        trace_id,
        profile_id,
        session_id,
        created_at,
        device_id: 'd1',
      });
      insert(sql, 'ai_content', { id, trace_id });
    };
    call('own', 't1', 'alice');
    call('anonymous', 't2', 'd1', 's1');
    call('later', 't3', 'alice', '', CUTOFF + 1);
    call('bob', 't4', 'bob', 's1');
    call('shared-own', 't5', 'alice');
    call('shared-bob', 't5', 'bob');
    insert(sql, 'replay_sessions', { session_id: 's1' });
    insert(sql, 'replay_sessions', { session_id: 's9' });

    const people = alice(['s1', 's2']);
    const objects = findStoredObjects(sql, people);
    expect(objects.traces.sort()).toEqual(['t1', 't2']);
    expect(objects.replays).toEqual(['s1']);
    // Looking deletes nothing, so a failed R2 delete can be tried again.
    expect(findStoredObjects(sql, people).replays).toEqual(['s1']);

    eraseStoredPeople(sql, people, ['d1']);

    expect(column(sql, 'identities', 'id')).toEqual(['bob']);
    expect(column(sql, 'cohort_members', 'profile_id')).toEqual(['bob']);
    expect(column(sql, 'ai_events', 'id')).toEqual([
      'bob',
      'later',
      'shared-bob',
    ]);
    expect(column(sql, 'ai_content', 'trace_id')).toEqual([
      't3',
      't4',
      't5',
      't5',
    ]);
    expect(column(sql, 'replay_sessions', 'session_id')).toEqual(['s9']);
  });

  it('keep the new profile of someone who came back', () => {
    const sql = stores();
    identity(sql, 'alice', CUTOFF + HOUR);
    insert(sql, 'replay_sessions', {
      session_id: 's1',
      started_at: CUTOFF + HOUR,
    });

    eraseStoredPeople(sql, alice(['s1']), []);

    expect(column(sql, 'identities', 'id')).toEqual(['alice']);
    expect(column(sql, 'cohort_members', 'profile_id')).toEqual(['alice']);
    expect(column(sql, 'replay_sessions', 'session_id')).toEqual(['s1']);
  });
});

function memoryBucket(objects: Map<string, Uint8Array>): EraseBucket {
  return {
    list: ({ prefix, cursor = '', limit = 1000 }) => {
      const keys = [...objects.keys()]
        .filter((key) => key.startsWith(prefix) && key > cursor)
        .sort();
      const page = keys.slice(0, limit);
      return Promise.resolve({
        objects: page.map((key) => ({ key })),
        truncated: keys.length > limit,
        cursor: page.at(-1),
      });
    },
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
  it('rewrites archived hours page by page and deletes hours left empty', async () => {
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
        lines([
          // Comes before the event that tells whose session it is.
          event({ profile_id: 'd1', session_id: 's1', at: CUTOFF - HOUR }),
          event({ profile_id: 'alice', session_id: 's1', at: CUTOFF - HOUR }),
          bob,
        ]),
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

    const total = { objects: 0, events: 0, steps: 0 };
    let cursor: string | undefined;
    do {
      const step = await eraseFromArchive({
        bucket: memoryBucket(objects),
        projectId: 'p1',
        matcher: personMatcher({ people: alice(), owners: new Map() }),
        throughMs: CUTOFF,
        cursor,
        gzip,
        gunzip,
        limit: 1,
      });
      total.objects += step.objects;
      total.events += step.events;
      total.steps += 1;
      cursor = step.cursor;
    } while (cursor);

    expect(total).toEqual({ objects: 2, events: 3, steps: 3 });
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

describe('eraseProfiles', () => {
  it('runs the steps in order and hands the sessions found on to the next', async () => {
    const seen: unknown[] = [];
    const result = await eraseProfiles(
      {
        eraseEvents: () =>
          Promise.resolve({
            sessions: { alice: ['s1'] },
            devices: ['d1'],
            events: 3,
          }),
        eraseArchivedEvents: (_projectId, people, cursor) => {
          seen.push([people[0]?.sessionIds, cursor]);
          return Promise.resolve({
            sessions: { alice: ['s1', 's2'] },
            objects: 1,
            cursor: cursor ? undefined : 'next',
          });
        },
        eraseRecords: (_projectId, people, devices) => {
          seen.push([people[0]?.sessionIds, devices]);
          return Promise.resolve();
        },
      },
      'p1',
      alice()
    );

    expect(seen).toEqual([
      [['s1'], undefined],
      [['s1', 's2'], 'next'],
      [['s1', 's2'], ['d1']],
    ]);
    expect(result).toEqual({
      sessions: { alice: ['s1', 's2'] },
      events: 3,
      archivedObjects: 2,
    });
  });
});
