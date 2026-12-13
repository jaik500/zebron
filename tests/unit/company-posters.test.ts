import { describe, expect, it } from 'vitest';

import { administeredOrganizations } from '../../src/app/features/companies/company-posters';

describe('administeredOrganizations (network plan 2b)', () => {
  it('keeps organizations where the person is an administrator or owner', () => {
    expect(
      administeredOrganizations({ zorg: { a: 'org_admin', b: 'org_owner', c: 'org_manager', d: 'org_staff', e: 'org_member' } }),
    ).toEqual(['a', 'b']);
  });

  it('gives none without the claim or with a wrong one', () => {
    expect(administeredOrganizations({})).toEqual([]);
    expect(administeredOrganizations({ zorg: 'org_admin' })).toEqual([]);
    expect(administeredOrganizations({ zorg: { a: 5 } })).toEqual([]);
  });

  it('keeps at most 10', () => {
    const zorg = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`o${i}`, 'org_owner']));
    expect(administeredOrganizations({ zorg })).toHaveLength(10);
  });
});
