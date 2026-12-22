import { describe, expect, it } from 'vitest';

import {
  MAX_JOB_SKILLS,
  applyLink,
  companyJobExpiresAt,
  companyMayManage,
  readCompanyJob,
  readSkills,
} from '../../functions/src/company-jobs-policy';

const NOW = Date.UTC(2026, 11, 14, 12);
const DAY = 24 * 60 * 60 * 1000;

const valid = {
  title: 'Sales representative',
  description: 'Sell our products to shops in Douala. Two years of experience in sales.',
  employmentType: 'full-time',
  workArrangement: 'on-site',
  categoryName: 'Business & Finance',
  country: 'CM',
  city: 'Douala',
  payMin: '150 000',
  payMax: 250000,
  applyTo: 'jobs@example.cm',
  deadline: '2026-12-31',
  skills: 'Sales, negotiation, sales',
};

/** Company jobs (network plan 2e): what owners and administrators may post. */
describe('Company jobs policy', () => {
  it('accepts a complete job and cleans it', () => {
    const check = readCompanyJob(valid, NOW);
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.job.country).toBe('Cameroon');
    expect(check.job.pay).toEqual({ min: 150000, max: 250000, period: 'month', currency: 'XAF' });
    expect(check.job.applicationUrl).toBe('mailto:jobs@example.cm');
    expect(check.job.skills).toEqual(['Sales', 'negotiation']);
    expect(check.job.deadlineMillis).toBe(Date.UTC(2026, 11, 31));
    expect(check.job.status).toBe('active');
  });

  it('refuses missing or wrong fields with a message', () => {
    expect(readCompanyJob({ ...valid, title: 'ab' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, description: 'Too short.' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, employmentType: 'gig' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, country: 'FR' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, city: '' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, payMin: 300000, payMax: 100 }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, payMin: 'lots' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, applyTo: 'call me' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, deadline: '2026-12-01' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, deadline: '2028-01-01' }, NOW)).toMatchObject({ ok: false });
  });

  it('lets remote jobs leave the city empty, and pay out', () => {
    const check = readCompanyJob({ ...valid, workArrangement: 'remote', city: '', payMin: '', payMax: '', country: 'US', deadline: '' }, NOW);
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(check.job.pay).toBeNull();
      expect(check.job.deadlineMillis).toBeNull();
    }
  });

  it('keeps drafts as drafts', () => {
    const check = readCompanyJob({ ...valid, status: 'draft' }, NOW);
    expect(check.ok && check.job.status).toBe('draft');
  });

  it('reads apply links and emails', () => {
    expect(applyLink('https://example.com/apply')).toBe('https://example.com/apply');
    expect(applyLink('example.com/careers')).toBe('https://example.com/careers');
    expect(applyLink('mailto:hr@example.com')).toBe('mailto:hr@example.com');
    expect(applyLink('javascript:alert(1)')).toBe('');
    expect(applyLink('')).toBe('');
  });

  it('makes the apply link optional only with Apply on Zebron', () => {
    expect(readCompanyJob({ ...valid, applyTo: '' }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob({ ...valid, applyTo: '', applyOnZebron: true }, NOW)).toMatchObject({ ok: true, job: { applicationUrl: '', applyOnZebron: true } });
    expect(readCompanyJob({ ...valid, applyTo: 'call me', applyOnZebron: true }, NOW)).toMatchObject({ ok: false });
    expect(readCompanyJob(valid, NOW)).toMatchObject({ ok: true, job: { applyOnZebron: false } });
  });

  it('limits skills', () => {
    expect(readSkills(Array.from({ length: 30 }, (_, i) => `skill ${i}`))).toHaveLength(MAX_JOB_SKILLS);
    expect(readSkills(['  a ', 'A', 3])).toEqual(['a']);
  });

  it('closes jobs 5 days after the deadline, or 60 days after posting', () => {
    expect(companyJobExpiresAt(Date.UTC(2026, 11, 31), NOW)).toBe(Date.UTC(2026, 11, 31) + 5 * DAY);
    expect(companyJobExpiresAt(null, NOW)).toBe(NOW + 60 * DAY);
  });

  it('lets a company change only its own jobs, never imported copies', () => {
    expect(companyMayManage({ organizationId: 'o1', jobOrigin: 'organization' }, 'o1')).toBe(true);
    expect(companyMayManage({ organizationId: 'o1' }, 'o1')).toBe(true);
    expect(companyMayManage({ organizationId: 'o2' }, 'o1')).toBe(false);
    expect(companyMayManage({ organizationId: 'o1', jobOrigin: 'external' }, 'o1')).toBe(false);
    expect(companyMayManage({ organizationId: 'o1', source: { provider: 'usajobs' } }, 'o1')).toBe(false);
    expect(companyMayManage(undefined, 'o1')).toBe(false);
  });
});
