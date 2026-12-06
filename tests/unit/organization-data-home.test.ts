import { describe, expect, it } from 'vitest';

import {
  applicationDatabaseFor,
  dataRegionFor,
  isApplicationDatabase,
  savedDataRegion,
} from '../../functions/src/organization-data-home';

/** Where an organization's data lives (docs/DATA-TENANCY-PLAN.md). */
describe('organization data home', () => {
  it('puts Cameroon in the africa region and everything else in us', () => {
    expect(dataRegionFor('CM')).toBe('africa');
    expect(dataRegionFor('US')).toBe('us');
    expect(dataRegionFor(null)).toBe('us');
  });

  it('keeps only known saved regions', () => {
    expect(savedDataRegion('africa')).toBe('africa');
    expect(savedDataRegion('eu')).toBeNull();
    expect(savedDataRegion(undefined)).toBeNull();
  });

  it('allows the shared database and databases of its own family only', () => {
    expect(isApplicationDatabase('pos', 'zebron-pos')).toBe(true);
    expect(isApplicationDatabase('pos', 'zebron-pos-org-abc123')).toBe(true);
    expect(isApplicationDatabase('pos', '(default)')).toBe(false);
    expect(isApplicationDatabase('pos', 'zebron-pos-')).toBe(false);
    expect(isApplicationDatabase('pos', 'zebron-pos-Org')).toBe(false);
    expect(isApplicationDatabase('pos', 'other-db')).toBe(false);
    expect(isApplicationDatabase('pos', `zebron-pos-${'a'.repeat(60)}`)).toBe(false);
  });

  it('uses the dedicated database when set and valid, else the shared one', () => {
    expect(applicationDatabaseFor('pos', undefined)).toBe('zebron-pos');
    expect(applicationDatabaseFor('pos', { dataHome: { pos: 'zebron-pos-org-abc' } })).toBe('zebron-pos-org-abc');
    expect(applicationDatabaseFor('pos', { dataHome: { pos: '(default)' } })).toBe('zebron-pos');
    expect(applicationDatabaseFor('pos', { dataHome: 'zebron-pos-x' })).toBe('zebron-pos');
  });
});
