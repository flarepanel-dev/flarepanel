/**
 * What a shared overview shows to people without an account.
 *
 * A public share is an open web page, so referrers and campaign values must
 * not reveal other people's private addresses: visitors arrive from intranet
 * dashboards (`192.168.0.10:3000`), self-hosted panels on their own servers,
 * and links that carry one person's campaign tag. Those values are folded
 * into one "Other" row. A value stays visible when it is a named source
 * (Google, GitHub) or when enough separate sessions share it that it says
 * nothing about one person.
 */

/** Columns whose values come from other people's sites and links. */
const REDACTED_COLUMNS = new Set([
  'referrer',
  'referrer_name',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
]);

/** Fewer sessions than this from one value, and it is folded into "Other". */
export const MIN_PUBLIC_SESSIONS = 3;

export const OTHER_WEBSITES = 'Other websites';
export const OTHER_VALUES = 'Other';

const PRIVATE_SUFFIXES = [
  '.local',
  '.lan',
  '.internal',
  '.intranet',
  '.home',
  '.home.arpa',
  '.localdomain',
  '.corp',
  '.test',
  '.localhost',
];

function hostOf(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const url = new URL(
      trimmed.includes('://') ? trimmed : `http://${trimmed}`
    );
    return url.host.toLowerCase();
  } catch {
    return null;
  }
}

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/**
 * True for an address that points at a private machine rather than a public
 * website: an IP address, an explicit port, `localhost` or an intranet name.
 */
export function isPrivateAddress(value: string): boolean {
  const host = hostOf(value);
  if (!host) {
    return false;
  }
  if (host.startsWith('[')) {
    return true; // IPv6 literal
  }
  const [hostname = '', port] = host.split(':');
  if (port) {
    return true;
  }
  if (hostname === 'localhost' || IPV4.test(hostname)) {
    return true;
  }
  return PRIVATE_SUFFIXES.some((suffix) => hostname.endsWith(suffix));
}

/** A named source such as "Google" or "GitHub", rather than a bare host. */
function isNamedSource(column: string, name: string): boolean {
  return (
    column === 'referrer_name' && !name.includes('.') && !name.includes(':')
  );
}

function keepsPublicValue(
  column: string,
  name: string | null | undefined,
  sessions: number
): boolean {
  if (!name) {
    return true; // "Direct / Not set"
  }
  if (isPrivateAddress(name)) {
    return false;
  }
  if (isNamedSource(column, name)) {
    return true;
  }
  return sessions >= MIN_PUBLIC_SESSIONS;
}

function otherLabel(column: string): string {
  return column.startsWith('utm_') ? OTHER_VALUES : OTHER_WEBSITES;
}

export function redactsColumn(column: string): boolean {
  return REDACTED_COLUMNS.has(column);
}

interface TopRow {
  name: string;
  prefix?: string;
  sessions: number;
  pageviews: number;
  revenue?: number;
}

/** Top-list rows for a public share, with private values folded into "Other". */
export function redactTopRows<T extends TopRow>(
  column: string,
  rows: T[]
): T[] {
  if (!redactsColumn(column)) {
    return rows;
  }
  const kept: T[] = [];
  let other: TopRow | null = null;
  for (const row of rows) {
    if (keepsPublicValue(column, row.name, row.sessions)) {
      kept.push(row);
      continue;
    }
    other ??= { name: otherLabel(column), sessions: 0, pageviews: 0 };
    other.sessions += row.sessions;
    other.pageviews += row.pageviews;
    if (row.revenue !== undefined) {
      other.revenue = (other.revenue ?? 0) + row.revenue;
    }
  }
  if (other) {
    kept.push(other as T);
  }
  return kept;
}

interface SeriesPoint {
  date: string;
  sessions: number;
  pageviews: number;
  revenue?: number;
}

interface SeriesRow {
  name: string;
  prefix?: string;
  data: SeriesPoint[];
  total: { sessions: number; pageviews: number; revenue?: number };
}

/** The per-day series behind the top lists, folded the same way. */
export function redactSeriesRows<T extends SeriesRow>(
  column: string,
  items: T[]
): T[] {
  if (!redactsColumn(column)) {
    return items;
  }
  const kept: T[] = [];
  const otherByDate = new Map<string, SeriesPoint>();
  const otherTotal = { sessions: 0, pageviews: 0 } as SeriesRow['total'];
  let folded = false;
  for (const item of items) {
    if (keepsPublicValue(column, item.name, item.total.sessions)) {
      kept.push(item);
      continue;
    }
    folded = true;
    otherTotal.sessions += item.total.sessions;
    otherTotal.pageviews += item.total.pageviews;
    if (item.total.revenue !== undefined) {
      otherTotal.revenue = (otherTotal.revenue ?? 0) + item.total.revenue;
    }
    for (const point of item.data) {
      const sum = otherByDate.get(point.date) ?? {
        date: point.date,
        sessions: 0,
        pageviews: 0,
      };
      sum.sessions += point.sessions;
      sum.pageviews += point.pageviews;
      if (point.revenue !== undefined) {
        sum.revenue = (sum.revenue ?? 0) + point.revenue;
      }
      otherByDate.set(point.date, sum);
    }
  }
  if (folded) {
    kept.push({
      name: otherLabel(column),
      data: [...otherByDate.values()].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
      total: otherTotal,
    } as T);
  }
  return kept;
}

/** Referrer spike markers: only named or well-used, public referrers. */
export function keepsPublicSpike(spike: {
  referrer_name: string;
  sessions: number;
}): boolean {
  return keepsPublicValue('referrer_name', spike.referrer_name, spike.sessions);
}
