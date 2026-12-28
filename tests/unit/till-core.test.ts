import { describe, expect, it } from 'vitest';
import { devicesChecked, ownSeries, seriesLetters, seriesNames } from '../../functions/src/inventory/till-core';
import { tillStaffValue } from '../../functions/src/pos-tenant-policy';

describe('series of receipt numbers', () => {
  it('names them C1, C1B, … C1Z, C1AA', () => {
    expect([0, 1, 2, 25, 26, 27, 51, 52].map(seriesLetters)).toEqual(['', 'B', 'C', 'Z', 'AA', 'AB', 'AZ', 'BA']);
    expect(seriesNames('C1', 1, 3)).toEqual(['C1B', 'C1C', 'C1D']);
  });

  it('gives a series to one device only', () => {
    // A new till.
    expect(ownSeries('C1', undefined, undefined, false)).toBe('C1');
    // Before devices were approved: only the device that made the numbers goes on with them.
    expect(ownSeries('C1', { lastSeq: 40 }, undefined, true)).toBe('C1');
    expect(ownSeries('C1', { lastSeq: 40 }, undefined, false)).toBeNull();
    // Another device has them, whatever this one says.
    expect(ownSeries('C1', { series: 'C1', lastSeq: 40 }, undefined, true)).toBeNull();
    // Back on its till.
    expect(ownSeries('C1', { series: 'C1B' }, { allSeries: { C1: 'C1' } }, false)).toBe('C1');
  });
});

describe('who and where', () => {
  it('checks a store unless it is listed; none before the organization has the list', () => {
    expect(devicesChecked(undefined, 'shop')).toBe(false);
    expect(devicesChecked(['shop'], 'shop')).toBe(false);
    expect(devicesChecked([], 'shop')).toBe(true);
  });

  it('"Can use the till" counts for the Staff role only', () => {
    expect(tillStaffValue({ role: 'org_staff', active: true, canUseTill: true })).toBe(true);
    expect(tillStaffValue({ role: 'org_staff', active: false, canUseTill: true })).toBe(false);
    expect(tillStaffValue({ role: 'org_staff', active: true, canUseTill: false })).toBe(false);
    expect(tillStaffValue({ role: 'org_staff', active: true })).toBeNull();
    expect(tillStaffValue({ role: 'org_member', active: true, canUseTill: true })).toBeNull();
    expect(tillStaffValue(undefined)).toBeNull();
  });
});
