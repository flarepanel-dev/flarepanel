/** Clicks, impressions, CTR (0..1) and average position of some days. */
export interface GscNumbers {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

/**
 * Totals the way Search Console reports them: CTR is clicks over impressions
 * and the position is weighted by impressions. Averaging the days instead
 * lets a day with ten impressions count as much as one with a thousand.
 */
export function gscTotals(rows: readonly GscNumbers[]): GscNumbers {
  let clicks = 0;
  let impressions = 0;
  let weighted = 0;
  for (const row of rows) {
    clicks += row.clicks;
    impressions += row.impressions;
    weighted += row.position * row.impressions;
  }
  return {
    clicks,
    impressions,
    ctr: impressions > 0 ? clicks / impressions : 0,
    position: impressions > 0 ? weighted / impressions : 0,
  };
}

/** The sync statuses after which no new days arrive until someone acts. */
export function isGscSyncFailing(status: string | null | undefined): boolean {
  return status === 'token_expired' || status === 'error';
}
