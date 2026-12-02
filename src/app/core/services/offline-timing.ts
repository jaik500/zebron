/**
 * Timing for writes and reads that must not hang with no connection (no
 * Firebase imports, so it can be unit tested). Used by
 * pending-writes.service.ts; see that file for how it fits together.
 */

/** How long a screen waits for the server before treating a write as queued. */
export const WRITE_WAIT_MS = 4000;

/** Shorter wait when the device reports no connection (only catches quick refusals). */
export const OFFLINE_WRITE_WAIT_MS = 300;

export type WriteOutcome = 'sent' | 'queued';

/** True when the browser reports no network. "Online" may still be very weak. */
export function isDeviceOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/**
 * Waits for a Firestore write for a short while.
 *
 * - The server answered in time: 'sent' (or the write's error is thrown, as before).
 * - Still waiting (offline or a weak signal): 'queued'. The write goes on in
 *   the background; if the server later refuses it, onLateError is called.
 */
export async function settleWrite(
  write: Promise<unknown>,
  onLateError: (error: unknown) => void,
  waitMs = isDeviceOffline() ? OFFLINE_WRITE_WAIT_MS : WRITE_WAIT_MS,
): Promise<WriteOutcome> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<WriteOutcome>((resolve) => {
    timer = setTimeout(() => resolve('queued'), waitMs);
  });
  try {
    const outcome = await Promise.race([write.then(() => 'sent' as const), timeout]);
    if (outcome === 'queued') write.catch(onLateError);
    return outcome;
  } finally {
    clearTimeout(timer);
  }
}

/** How long a page waits for the server before showing saved data. */
export const READ_WAIT_MS = 6000;

/**
 * Waits for the server for READ_WAIT_MS; if it is still waiting, uses
 * `cache()` (saved data) instead, or keeps waiting if that fails.
 */
export async function withCacheFallback<R>(
  server: Promise<R>,
  cache: () => Promise<R>,
  waitMs = READ_WAIT_MS,
): Promise<R> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<'slow'>((resolve) => {
    timer = setTimeout(() => resolve('slow'), waitMs);
  });
  try {
    const first = await Promise.race([server, slow]);
    if (first !== 'slow') return first as R;
    // The server answer may still come (or fail) later; it is not needed then.
    server.catch(() => undefined);
    // Still waiting: saved data if there is any, else keep waiting.
    return await cache().catch(() => server);
  } finally {
    clearTimeout(timer);
  }
}
