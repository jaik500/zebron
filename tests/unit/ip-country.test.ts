import { describe, expect, it } from 'vitest';

import { countryOfIp } from '../../src/server/ip-country';

/** Addresses from DB-IP Lite country 2026-12 (src/server/ip-country-data.ts). */
describe('countryOfIp', () => {
  it('finds Cameroon addresses', () => {
    expect(countryOfIp('41.202.40.17')).toBe('CM');
    expect(countryOfIp('2.16.134.0')).toBe('CM');
    expect(countryOfIp('2.16.134.255')).toBe('CM');
    expect(countryOfIp('::ffff:41.202.40.17')).toBe('CM');
    expect(countryOfIp('2001:470:7323::1')).toBe('CM');
  });

  it('finds United States addresses', () => {
    expect(countryOfIp('4.8.128.10')).toBe('US');
    expect(countryOfIp('104.92.140.1')).toBe('US');
    expect(countryOfIp('2001:4860:1c00::8888')).toBe('US');
  });

  it('gives null for other countries and for anything that is not an address', () => {
    expect(countryOfIp('41.202.41.1')).toBeNull(); // South Africa
    expect(countryOfIp('2.16.124.1')).toBeNull(); // France
    expect(countryOfIp('2001:4860::1')).toBeNull(); // Canada
    expect(countryOfIp('127.0.0.1')).toBeNull();
    expect(countryOfIp('::1')).toBeNull();
    expect(countryOfIp('')).toBeNull();
    expect(countryOfIp(undefined)).toBeNull();
    expect(countryOfIp('not an address')).toBeNull();
  });
});
