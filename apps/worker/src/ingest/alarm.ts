/** An alarm already due this soon is not moved (each move is a write). */
const ALARM_SLACK_MS = 1000;
/** An alarm this overdue will not come: the platform stops retrying one. */
const ALARM_LOST_AFTER_MS = 5 * 60 * 1000;

/**
 * Whether the alarm at `alarmAt` covers work due at `at`. An alarm that failed
 * too often is dropped but can still be reported with its old time; trusting
 * it would leave the project without checkpoints, archive and retention.
 */
export function isAlarmSetFor(
  alarmAt: number | null,
  at: number,
  now: number
): boolean {
  return (
    alarmAt !== null &&
    alarmAt <= at + ALARM_SLACK_MS &&
    now - alarmAt < ALARM_LOST_AFTER_MS
  );
}
