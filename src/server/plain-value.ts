import { Timestamp } from 'firebase-admin/firestore';

/**
 * A Firestore value as plain JSON for /api/directory: Timestamps become
 * {"__ts": millis} (the browser turns them back, directory-json.ts),
 * GeoPoints {latitude, longitude}; references and other objects are left
 * out (they would not survive JSON).
 */
export function plainValue(value: unknown): unknown {
  if (value instanceof Timestamp) return { __ts: value.toMillis() };
  if (Array.isArray(value)) return value.map(plainValue);
  if (value && typeof value === 'object') {
    if (Object.getPrototypeOf(value) !== Object.prototype) {
      const point = value as { latitude?: unknown; longitude?: unknown };
      return typeof point.latitude === 'number' && typeof point.longitude === 'number'
        ? { latitude: point.latitude, longitude: point.longitude }
        : undefined;
    }
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plainValue(item)]));
  }
  return value;
}
