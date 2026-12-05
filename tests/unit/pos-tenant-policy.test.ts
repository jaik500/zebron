import { describe, expect, it } from 'vitest';

import { isPosTenantActive } from '../../functions/src/pos-tenant-policy';

describe('isPosTenantActive', () => {
  const active = { status: 'active' };

  it('is on for an active organization with an active pos entitlement', () => {
    expect(isPosTenantActive({ status: 'active' }, active)).toBe(true);
    expect(isPosTenantActive({ status: 'onboarding' }, active)).toBe(true);
  });

  it('is off when the entitlement is missing or not active', () => {
    expect(isPosTenantActive({ status: 'active' }, undefined)).toBe(false);
    expect(isPosTenantActive({ status: 'active' }, { status: 'suspended' })).toBe(false);
    expect(isPosTenantActive({ status: 'active' }, { status: 'provisioning' })).toBe(false);
  });

  it('is off when the organization is suspended, archived, missing or unknown', () => {
    expect(isPosTenantActive({ status: 'suspended' }, active)).toBe(false);
    expect(isPosTenantActive({ status: 'archived' }, active)).toBe(false);
    expect(isPosTenantActive(undefined, active)).toBe(false);
    expect(isPosTenantActive({ status: 'weird' }, active)).toBe(false);
  });

  it('reads legacy organizations from the active flag', () => {
    expect(isPosTenantActive({ active: true }, active)).toBe(true);
    expect(isPosTenantActive({ active: false }, active)).toBe(false);
  });
});
