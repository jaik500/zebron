import { describe, expect, it } from 'vitest';
import { cleanVitalsRecord, percentile75, rateVital, routeGroup } from '../../src/app/core/performance/web-vitals';

const valid = {
  id: 'abc123xyz0',
  r: '/community',
  c: 'CM',
  l: 'fr',
  n: '3g',
  d: 2,
  i: false,
  rp: true,
  m: { LCP: 2600.4, CLS: 0.12345, INP: 180 },
};

describe('routeGroup', () => {
  it('keeps page names and hides ids and slugs', () => {
    expect(routeGroup('/')).toBe('/');
    expect(routeGroup('/community?tab=groups')).toBe('/community');
    expect(routeGroup('/community/chat')).toBe('/community/chat');
    expect(routeGroup('/jobs/Xk29aLmQpR7sT0uVwYz1')).toBe('/jobs/:id');
    expect(routeGroup('/resources/food-bank-of-douala')).toBe('/resources/:id');
    expect(routeGroup('/partner/org/abc123def456/community/chat')).toBe('/partner/org/:id');
    expect(routeGroup('/Courses/')).toBe('/courses');
  });
});

describe('cleanVitalsRecord', () => {
  it('accepts a valid record and rounds values', () => {
    expect(cleanVitalsRecord(valid)).toEqual({ ...valid, m: { LCP: 2600, CLS: 0.123, INP: 180 } });
  });

  it('drops device memory when absent', () => {
    const { d: _d, ...rest } = valid;
    expect(cleanVitalsRecord(rest)).toEqual({ ...rest, m: { LCP: 2600, CLS: 0.123, INP: 180 } });
  });

  it.each([
    ['not an object', 'x'],
    ['bad id', { ...valid, id: 'A B' }],
    ['route with personal text', { ...valid, r: '/u/jane.doe@example.com' }],
    ['bad country', { ...valid, c: 'cameroon' }],
    ['bad language', { ...valid, l: 'de' }],
    ['bad connection', { ...valid, n: 'wifi' }],
    ['odd device memory', { ...valid, d: 3 }],
    ['unknown metric', { ...valid, m: { LCP: 1, FID: 2 } }],
    ['negative value', { ...valid, m: { LCP: -1 } }],
    ['huge CLS', { ...valid, m: { CLS: 50 } }],
    ['no metrics', { ...valid, m: {} }],
  ])('refuses %s', (_label, input) => {
    expect(cleanVitalsRecord(input)).toBeNull();
  });
});

describe('percentile75 and rateVital', () => {
  it('computes the 75th percentile', () => {
    expect(percentile75([])).toBeNull();
    expect(percentile75([4, 1, 3, 2])).toBe(3);
    expect(percentile75([10])).toBe(10);
  });

  it('rates by Google thresholds', () => {
    expect(rateVital('LCP', 2500)).toBe('good');
    expect(rateVital('LCP', 3000)).toBe('needs-improvement');
    expect(rateVital('LCP', 4001)).toBe('poor');
    expect(rateVital('CLS', 0.05)).toBe('good');
  });
});
