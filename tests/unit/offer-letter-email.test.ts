import { describe, expect, it } from 'vitest';
import {
  OFFER_EMAIL_RESERVE,
  allowanceLeft,
  defaultSenderId,
  displayName,
  isEmailAddress,
  offerEmail,
  offerPdfName,
} from '../../functions/src/offer-letter-email-core';
import { loadLogo, offerLetterPdf, pdfText, readLogo, unsupportedCharacter } from '../../functions/src/offer-letter-pdf';
import { OfferLetterText, offerLetterBlocks as serverBlocks } from '../../functions/src/offer-letter-text';
import { OfferLetter, offerLetterBlocks as browserBlocks } from '../../src/app/features/jobs/review/offer-letter-template';

/** Send by email for offer letters (ZEB-PLT-ARC-004 §12). */
const NOW = Date.UTC(2027, 0, 1);
const DAY = 86400000;
const letter: OfferLetterText = {
  language: 'en',
  candidateName: 'Aïcha N.',
  jobTitle: 'Cashier',
  type: 'employee',
  startDate: NOW + 14 * DAY,
  pay: { amount: 1250000, currency: 'XAF', period: 'month' },
  placeOfWork: 'Douala, Akwa',
  manager: 'Paul M.',
  replyBy: NOW + 7 * DAY,
  extraTerms: 'Probation: 3 months.\n\nWorking hours: 40 a week.',
  signatoryName: 'Marie Ngo',
  signatoryTitle: 'Director',
  employerName: 'Douala Supermarket',
  employerAddress: 'Rue Joss, Douala',
  employerLogoUrl: '',
};
const pages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;

describe('the wording on the server and in the browser', () => {
  it('is the same for every language, type and pay', () => {
    for (const language of ['en', 'fr'] as const) {
      for (const type of ['employee', 'contractor', 'intern', 'volunteer'] as const) {
        for (const pay of [null, letter.pay, { amount: 12.5, currency: 'USD', period: 'hour' }, { amount: 30000, currency: 'USD', period: 'year' }] as const) {
          for (const optional of [{}, { placeOfWork: '', manager: '', extraTerms: '' }]) {
            const value = { ...letter, language, type, pay, ...optional } as OfferLetterText;
            expect(serverBlocks(value, NOW)).toEqual(browserBlocks(value as unknown as OfferLetter, NOW));
          }
        }
      }
    }
  });
});

describe('the sender', () => {
  const sender = (id: string) => ({ id, name: id, replyTo: `${id}@zebron.org` });
  it('is the HR mailbox when there is one, else the first', () => {
    expect(defaultSenderId([sender('main'), sender('sales'), sender('hr')])).toBe('hr');
    expect(defaultSenderId([sender('main'), sender('rh')])).toBe('rh');
    expect(defaultSenderId([sender('main'), sender('sales')])).toBe('main');
    expect(defaultSenderId([])).toBe('');
  });
  it('has a name that cannot break the From line', () => {
    expect(displayName('Shop"\r\nBcc: <x@y.z>, Akwa')).toBe('Shop Bcc: x@y.z Akwa');
  });
  it('accepts one plain address only', () => {
    expect(isEmailAddress('cara@example.test')).toBe(true);
    for (const bad of ['', 'cara', 'a@b.c,d@e.f', 'a@b.c d@e.f', 'Cara <a@b.c>']) expect(isEmailAddress(bad)).toBe(false);
  });
  it('keeps some of the day’s emails for sign-in', () => {
    expect(allowanceLeft(100, 50, 10)).toBe(40 - OFFER_EMAIL_RESERVE);
    expect(allowanceLeft(100, 95, 0)).toBe(0);
  });
});

describe('the email around the letter', () => {
  it('follows the letter’s language and never mentions the pay', () => {
    const en = offerEmail(letter);
    const fr = offerEmail({ ...letter, language: 'fr' });
    expect(en.subject).toBe('Job offer: Cashier');
    expect(fr.subject).toBe('Offre d’emploi : Cashier');
    expect(en.text).toContain('8 January 2027');
    expect(fr.text).toContain('8 janvier 2027');
    for (const email of [en, fr]) expect(email.text + email.html + email.subject).not.toMatch(/250|FCFA/);
  });
  it('escapes what people typed', () => {
    expect(offerEmail({ ...letter, candidateName: '<img src=x>' }).html).not.toContain('<img');
    expect(offerEmail({ ...letter, jobTitle: 'Cashier\r\nBcc: x@y.z' }).subject).not.toMatch(/[\r\n]/);
  });
  it('names the PDF after the candidate and revision', () => {
    expect(offerPdfName(letter, 2)).toBe('offer-letter-aicha-n-rev2.pdf');
    expect(offerPdfName({ ...letter, language: 'fr', candidateName: 'ŋ' }, 1)).toBe('lettre-offre-candidate-rev1.pdf');
  });
});

describe('the PDF', () => {
  it('is one page for an ordinary letter, and continues on more for a long one', async () => {
    for (const language of ['en', 'fr'] as const) {
      const pdf = await offerLetterPdf({ ...letter, language }, NOW);
      expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(pages(pdf)).toBe(1);
      expect(pdf.length).toBeLessThan(50_000);
    }
    expect(pages(await offerLetterPdf({ ...letter, extraTerms: Array(60).fill('One more term of this offer.').join('\n\n') }, NOW))).toBeGreaterThan(1);
  });
  it('shows French letters and refuses what it cannot show', async () => {
    expect(unsupportedCharacter('Œuvre, cœur, l’été : 1\u202f250\u202f000 FCFA — « oui »')).toBe('');
    expect(pdfText('1\u202f250')).toBe('1 250');
    expect(pdfText('e\u0301')).toBe('é');
    await expect(offerLetterPdf({ ...letter, candidateName: 'Ŋgo Mɛ' }, NOW)).rejects.toMatchObject({ details: { character: 'Ŋ' } });
  });
  it('takes a logo only from Zebron’s own storage, and only PNG or JPEG', async () => {
    expect(await loadLogo('https://example.com/logo.png', 'zebron-test')).toBeNull();
    expect(await loadLogo('https://firebasestorage.googleapis.com/v0/b/other/o/logo.png', 'zebron-test')).toBeNull();
    expect(readLogo(Buffer.from('RIFF....WEBPVP8 and some more bytes'))).toBeNull();
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const logo = readLogo(png);
    expect(logo).toMatchObject({ format: 'PNG', width: 1, height: 1 });
    expect((await offerLetterPdf(letter, NOW, logo)).toString('latin1')).toContain('/Subtype /Image');
  });
});
