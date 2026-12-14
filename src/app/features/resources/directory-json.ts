import { Timestamp } from 'firebase/firestore';

/**
 * JSON.parse reviver for /api/directory: {"__ts": millis} (written by
 * src/server/plain-value.ts) back into a Firestore Timestamp, so pages can
 * call toMillis() / toDate() as on data read from Firestore.
 */
export function reviveDirectoryValue(_key: string, value: unknown): unknown {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const ts = (value as { __ts?: unknown }).__ts;
    if (typeof ts === 'number' && Object.keys(value).length === 1) {
      return Timestamp.fromMillis(ts);
    }
  }
  return value;
}
