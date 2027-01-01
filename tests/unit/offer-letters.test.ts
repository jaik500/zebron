import { describe, expect, it } from 'vitest';
import {
  canEditOfferLetter,
  checkOfferLetterInput,
  employeeTypeFromJob,
  offerLetterAllowed,
  offerLetterSummary,
  payFromJob,
} from '../../functions/src/offer-letters-core';
import {
  OfferLetter,
  offerLetterBlocks,
  offerLetterFileName,
  offerLetterHtml,
} from '../../src/app/features/jobs/review/offer-letter-template';

/** Offer letters (ZEB-PLT-ARC-004 phase 3). */
const NOW = Date.UTC(2026, 11, 23);
const DAY = 86400000;
const input = {
  language: 'en',
  candidateName: 'Aïcha N.',
  jobTitle: 'Cashier',
  type: 'employee',
  startDate: NOW + 14 * DAY,
  pay: { amount: 120000, currency: 'XAF', period: 'month' },
  placeOfWork: 'Douala, Akwa',
  manager: 'Paul M.',
  replyBy: NOW + 7 * DAY,
  extraTerms: 'Probation: 3 months.\n\nWorking hours: 40 a week.',
  signatoryName: 'Marie Ngo',
  signatoryTitle: 'Director',
  employerName: 'Douala Supermarket',
  employerAddress: 'Rue Joss, Douala',
  employerLogoUrl: 'https://example.com/logo.png',
};

describe('offer letters: who does what', () => {
  it('lets owners, administrators and platform administrators write letters, not managers', () => {
    expect(canEditOfferLetter(5, false)).toBe(true);
    expect(canEditOfferLetter(4, false)).toBe(true);
    expect(canEditOfferLetter(3, false)).toBe(false);
    expect(canEditOfferLetter(0, true)).toBe(true);
  });

  it('allows a letter only at Offer or Hired', () => {
    expect(offerLetterAllowed('offer')).toBe(true);
    expect(offerLetterAllowed('hired')).toBe(true);
    expect(offerLetterAllowed('interview')).toBe(false);
    expect(offerLetterAllowed('rejected')).toBe(false);
  });

  it('keeps no pay in the list summary', () => {
    expect(offerLetterSummary({ revision: 2, language: 'fr', sentAt: null, sentByName: '' })).toEqual({ revision: 2, language: 'fr', sentAt: null, sentByName: '', notDelivered: false });
  });
});

describe('offer letters: checks', () => {
  it('accepts a complete letter', () => {
    const result = checkOfferLetterInput(input, NOW);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.pay).toEqual({ amount: 120000, currency: 'XAF', period: 'month' });
  });

  it('accepts a letter without pay', () => {
    const result = checkOfferLetterInput({ ...input, pay: null }, NOW);
    expect(result.ok && result.value.pay).toBeNull();
  });

  it('refuses missing or wrong fields, with the error ID', () => {
    for (const bad of [
      { language: 'de' },
      { candidateName: 'x' },
      { type: 'boss' },
      { startDate: NOW + 400 * DAY },
      { replyBy: NOW - 3 * DAY },
      { pay: { amount: -5, currency: 'XAF', period: 'month' } },
      { pay: { amount: 5, currency: 'EUR', period: 'month' } },
      { signatoryName: '' },
      { employerName: '' },
    ]) {
      const result = checkOfferLetterInput({ ...input, ...bad }, NOW);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain('ZPLT-OFR-001');
    }
  });

  it('drops a logo that is not https', () => {
    const result = checkOfferLetterInput({ ...input, employerLogoUrl: 'javascript:alert(1)' }, NOW);
    expect(result.ok && result.value.employerLogoUrl).toBe('');
  });

  it('prefills type and pay from the job', () => {
    expect(employeeTypeFromJob('internship')).toBe('intern');
    expect(employeeTypeFromJob('contract')).toBe('contractor');
    expect(employeeTypeFromJob('full-time')).toBe('employee');
    expect(payFromJob({ min: 100000, max: 150000, period: 'month' }, 'Cameroon')).toEqual({ amount: 150000, currency: 'XAF', period: 'month' });
    expect(payFromJob({ min: 50000, period: 'year' }, 'United States')).toEqual({ amount: 50000, currency: 'USD', period: 'year' });
    expect(payFromJob(null, 'Cameroon')).toBeNull();
  });
});

describe('offer letter wording', () => {
  const letter = { ...input, revision: 1, updatedAt: null, updatedByName: '', sent: null } as OfferLetter;

  it('writes the English letter with the details', () => {
    const blocks = offerLetterBlocks(letter, NOW);
    const all = blocks.paragraphs.join(' ');
    expect(blocks.title).toBe('Offer letter');
    expect(blocks.greeting).toBe('Dear Aïcha N.,');
    expect(all).toContain('position of Cashier at Douala Supermarket, as an employee');
    expect(all).toContain('6 January 2027');
    expect(all).toContain('120,000 FCFA per month');
    expect(all).toContain('You will report to Paul M.');
    expect(all).toContain('by 30 December 2026');
    expect(blocks.extraTerms).toEqual(['Probation: 3 months.', 'Working hours: 40 a week.']);
  });

  it('writes the French letter', () => {
    const blocks = offerLetterBlocks({ ...letter, language: 'fr' }, NOW);
    const all = blocks.paragraphs.join(' ');
    expect(blocks.title).toBe('Lettre d’offre d’emploi');
    expect(all).toContain('poste de Cashier au sein de Douala Supermarket, en qualité de salarié(e)');
    expect(all).toContain('6 janvier 2027');
    expect(all).toMatch(/120\s000 FCFA par mois/);
  });

  it('leaves out pay, place and manager when empty', () => {
    const all = offerLetterBlocks({ ...letter, pay: null, placeOfWork: '', manager: '' }, NOW).paragraphs.join(' ');
    expect(all).not.toContain('pay');
    expect(all).not.toContain('report to');
  });

  it('never claims legal review', () => {
    for (const language of ['en', 'fr'] as const) {
      const html = offerLetterHtml({ ...letter, language }, NOW).toLowerCase();
      expect(html).not.toMatch(/legal|lawyer|juridique|avocat|conforme/);
    }
  });

  it('escapes every value in the printable page', () => {
    const html = offerLetterHtml({ ...letter, candidateName: '<script>x</script>', extraTerms: '<img src=x onerror=alert(1)>' }, NOW);
    expect(html).not.toContain('<script>x');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;');
  });

  it('names the download after the candidate and revision', () => {
    expect(offerLetterFileName({ ...letter, revision: 2 })).toBe('offer-letter-aicha-n-rev2.doc');
    expect(offerLetterFileName({ ...letter, language: 'fr' })).toBe('lettre-offre-aicha-n-rev1.doc');
  });
});
