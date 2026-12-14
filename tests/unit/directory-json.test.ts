import { describe, expect, it } from 'vitest';
import { GeoPoint as AdminGeoPoint, Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import { Timestamp } from 'firebase/firestore';

import { plainValue } from '../../src/server/plain-value';
import { reviveDirectoryValue } from '../../src/app/features/resources/directory-json';

/** server.ts writes /api/directory with plainValue; DirectoryService reads it back with the reviver. */
const roundTrip = (value: unknown) => JSON.parse(JSON.stringify(plainValue(value)), reviveDirectoryValue);

describe('/api/directory JSON', () => {
  it('turns Firestore Timestamps into browser Timestamps', () => {
    const back = roundTrip({ createdAt: AdminTimestamp.fromMillis(1_765_000_000_123) });
    expect(back.createdAt).toBeInstanceOf(Timestamp);
    expect(back.createdAt.toMillis()).toBe(1_765_000_000_123);
  });

  it('keeps nested values, arrays and plain fields', () => {
    const back = roundTrip({
      name: 'A',
      count: 3,
      tags: ['x', 'y'],
      programs: [{ title: 'P', starts: [{ date: '2027-01-05' }], updatedAt: AdminTimestamp.fromMillis(5) }],
      empty: null,
    });
    expect(back.name).toBe('A');
    expect(back.count).toBe(3);
    expect(back.tags).toEqual(['x', 'y']);
    expect(back.programs[0].starts[0].date).toBe('2027-01-05');
    expect(back.programs[0].updatedAt.toMillis()).toBe(5);
    expect(back.empty).toBeNull();
  });

  it('keeps GeoPoints as coordinates and drops other objects', () => {
    const back = roundTrip({ where: new AdminGeoPoint(4.05, 9.7), other: new Map([['a', 1]]) });
    expect(back.where).toEqual({ latitude: 4.05, longitude: 9.7 });
    expect('other' in back).toBe(false);
  });

  it('does not touch objects that only look like a timestamp', () => {
    expect(roundTrip({ value: { __ts: 1, extra: true } }).value).toEqual({ __ts: 1, extra: true });
  });
});
