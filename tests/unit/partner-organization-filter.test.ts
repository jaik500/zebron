import { describe, expect, it } from 'vitest';

import {
  isPartnerOrganization,
  partnerOrganizations,
} from '../../src/app/core/organizations/partner-organization-filter';

const approvedAt = { seconds: 1 };

const provisioned = { id: 'org_a', status: 'active', active: true, ownerUserId: 'u1', approvedAt };
const onboarding = { id: 'org_b', status: 'onboarding', active: true, ownerUserId: 'u2', approvedAt };
// What Admin → Jobs makes when a job is posted for a new employer.
const jobsEmployer = { id: 'SxXy', active: true, verified: false };
const archivedEmployer = { id: 'ypzO', status: 'archived', active: false };

describe('Partner Portal organization filter', () => {
  it('shows provisioned organizations, active or onboarding', () => {
    expect(isPartnerOrganization(provisioned)).toBe(true);
    expect(isPartnerOrganization(onboarding)).toBe(true);
  });

  it('hides employer records made by Zebron Jobs', () => {
    expect(isPartnerOrganization(jobsEmployer)).toBe(false);
    expect(isPartnerOrganization(archivedEmployer)).toBe(false);
  });

  it('hides suspended, archived and deactivated organizations', () => {
    expect(isPartnerOrganization({ ...provisioned, status: 'suspended' })).toBe(false);
    expect(isPartnerOrganization({ ...provisioned, status: 'archived' })).toBe(false);
    expect(isPartnerOrganization({ ...provisioned, active: false })).toBe(false);
    expect(isPartnerOrganization({ ...provisioned, status: 'pending' })).toBe(false);
  });

  it('needs an owner and an approval date', () => {
    expect(isPartnerOrganization({ ...provisioned, ownerUserId: '' })).toBe(false);
    expect(isPartnerOrganization({ ...provisioned, approvedAt: null })).toBe(false);
    expect(isPartnerOrganization(null)).toBe(false);
  });

  it('filters a list and keeps the order', () => {
    expect(
      partnerOrganizations([jobsEmployer, provisioned, null, archivedEmployer, onboarding]).map((o) => o.id),
    ).toEqual(['org_a', 'org_b']);
  });

  it('puts demo spaces last, so the real organization opens by itself', () => {
    const demo = { ...provisioned, id: 'demo_org_a' };
    expect(partnerOrganizations([demo, provisioned, onboarding]).map((o) => o.id)).toEqual(['org_a', 'org_b', 'demo_org_a']);
  });
});
