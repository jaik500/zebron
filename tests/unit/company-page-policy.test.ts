import { describe, expect, it } from 'vitest';

import { companyPageFrom, isListed, safeWebsite, samePage } from '../../functions/src/company-page-policy';

/** Company pages (companyPages/{organizationId}): what may be public. */
describe('company page policy', () => {
  const organization = {
    name: ' Acme Cameroun ',
    slug: 'acme-cameroun',
    description: 'We build things.',
    website: 'acme.cm',
    logoUrl: 'https://firebasestorage.googleapis.com/old.png',
    country: 'cm',
    status: 'active',
    verified: true,
    phone: '+237 600 000 000',
    email: 'ceo@acme.cm',
    companyNumber: 'RC/123',
    taxIds: { niu: 'M0123', rccm: 'RC/123' },
    ownerUserId: 'uid-1',
  };

  it('copies only the public fields', () => {
    const page = companyPageFrom(organization, { logoUrl: 'https://firebasestorage.googleapis.com/new.png' });
    expect(page).toEqual({
      name: 'Acme Cameroun',
      slug: 'acme-cameroun',
      description: 'We build things.',
      website: 'https://acme.cm/',
      logoUrl: 'https://firebasestorage.googleapis.com/new.png',
      country: 'CM',
      verified: true,
      listed: true,
    });
    const text = JSON.stringify(page);
    for (const secret of ['600 000', 'ceo@', 'RC/123', 'M0123', 'uid-1']) expect(text).not.toContain(secret);
  });

  it('falls back to the organization logo, and drops logos that are not https', () => {
    expect(companyPageFrom(organization, undefined)?.logoUrl).toBe('https://firebasestorage.googleapis.com/old.png');
    expect(companyPageFrom({ ...organization, logoUrl: 'http://x.cm/a.png' }, undefined)?.logoUrl).toBe('');
  });

  it('lists only active organizations', () => {
    expect(isListed({ status: 'active' })).toBe(true);
    for (const status of ['pending', 'provisioning', 'onboarding', 'suspended', 'archived']) {
      expect(isListed({ status, active: true })).toBe(false);
    }
    expect(isListed({ active: true })).toBe(true);
    expect(isListed({ active: false })).toBe(false);
  });

  it('has no page without a name or a valid slug', () => {
    expect(companyPageFrom(undefined, undefined)).toBeNull();
    expect(companyPageFrom({ ...organization, name: ' ' }, undefined)).toBeNull();
    expect(companyPageFrom({ ...organization, slug: 'Bad Slug!' }, undefined)).toBeNull();
  });

  it('accepts only http(s) websites', () => {
    expect(safeWebsite('javascript:alert(1)')).toBe('');
    expect(safeWebsite('ftp://acme.cm')).toBe('');
    expect(safeWebsite('localhost')).toBe('');
    expect(safeWebsite('http://acme.cm/jobs')).toBe('http://acme.cm/jobs');
    expect(safeWebsite('')).toBe('');
  });

  it('sees an unchanged page as the same', () => {
    const page = companyPageFrom(organization, undefined)!;
    expect(samePage({ ...page, updatedAt: 1 }, page)).toBe(true);
    expect(samePage({ ...page, verified: false }, page)).toBe(false);
    expect(samePage(undefined, page)).toBe(false);
  });
});
