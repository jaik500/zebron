/**
 * Counting the recoveries from a page's missing code (PwaService.recoverFromMissingCode).
 * Kept apart from the service so it can be tested without Angular.
 */

/** Recoveries are counted over this time (the first one's time). */
export const MISSING_CODE_RELOAD_GAP_MS = 60_000;

/** Recoveries per MISSING_CODE_RELOAD_GAP_MS: 1. update and reload, 2. reload without the service worker. */
export const MISSING_CODE_TRIES = 2;

/**
 * The next try, from what this tab stored ("time:count"; older copies of
 * Zebron stored only the time, which counts as one try). Returns the try
 * number (1 for the first) and the value to store. The time of the first try
 * is kept, so repeated failures can't stretch the minute.
 */
export function nextMissingCodeTry(stored: string | null, now: number): { tries: number; stored: string } {
  const [at, count] = (stored ?? '').split(':').map(Number);
  const recent = !!stored && Number.isFinite(at) && now - at >= 0 && now - at < MISSING_CODE_RELOAD_GAP_MS;
  const tries = recent ? (Number.isFinite(count) && count > 0 ? count : 1) + 1 : 1;
  return { tries, stored: `${recent ? at : now}:${tries}` };
}
