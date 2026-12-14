import { describe, expect, it } from 'vitest';

import {
  ageInYears,
  checkListing,
  checkSeller,
  hidesListing,
  isUnder18,
  minimumSellerAge,
} from '../../functions/src/service-listings-policy';
import { contactMessage, countryFirst } from '../../src/app/features/services/service-listing.model';

const NOW = Date.UTC(2026, 11, 13); // 13 December 2026

const valid = {
  title: 'I build websites',
  category: 'software',
  description: 'Websites for small businesses, with hosting and a contact form.',
  country: 'cm',
  city: 'Douala',
  mode: 'remote',
  price: '25000.4',
  currency: 'xaf',
  deliveryDays: 7,
  languages: ['French', 'English', 'French'],
  portfolio: ['https://example.com/work'],
};

describe('service sellers', () => {
  it('needs 15 in Cameroon and 18 elsewhere', () => {
    expect(minimumSellerAge('CM')).toBe(15);
    expect(minimumSellerAge('US')).toBe(18);
    expect(checkSeller({ birthDate: '2011-12-13', country: 'CM' }, NOW).ok).toBe(true); // 15 today
    expect(checkSeller({ birthDate: '2011-12-14', country: 'CM' }, NOW)).toEqual({
      ok: false,
      message: 'You must be at least 15 to offer services in this country.',
    });
    expect(checkSeller({ birthDate: '2009-01-01', country: 'US' }, NOW).ok).toBe(false); // 17
    expect(checkSeller({ birthDate: '2008-12-13', country: 'us' }, NOW)).toEqual({
      ok: true,
      value: { birthMs: Date.UTC(2008, 11, 13), country: 'US' },
    });
  });

  it('refuses dates that do not exist or are in the future', () => {
    for (const birthDate of ['', '2010-02-30', '13/12/2000', '2030-01-01', '1900-01-01']) {
      expect(checkSeller({ birthDate, country: 'CM' }, NOW).ok).toBe(false);
    }
    expect(checkSeller({ birthDate: '2000-01-01', country: '' }, NOW)).toEqual({ ok: false, message: 'Choose your country.' });
  });

  it('counts whole years', () => {
    expect(ageInYears(Date.UTC(2008, 11, 14), NOW)).toBe(17);
    expect(isUnder18(Date.UTC(2008, 11, 14), NOW)).toBe(true);
    expect(isUnder18(Date.UTC(2008, 11, 13), NOW)).toBe(false);
  });
});

describe('service listings', () => {
  it('cleans a valid listing', () => {
    const checked = checkListing(valid, false);
    expect(checked).toEqual({
      ok: true,
      value: expect.objectContaining({ country: 'CM', currency: 'XAF', price: 25000, languages: ['French', 'English'] }),
    });
  });

  it('keeps sellers under 18 to remote services', () => {
    expect(checkListing({ ...valid, mode: 'onsite' }, true)).toEqual({ ok: false, message: 'Sellers under 18 can offer remote services only.' });
    expect(checkListing({ ...valid, mode: 'both' }, true).ok).toBe(false);
    expect(checkListing(valid, true).ok).toBe(true);
    expect(checkListing({ ...valid, mode: 'onsite' }, false).ok).toBe(true);
  });

  it('refuses missing or bad fields', () => {
    expect(checkListing({ ...valid, title: 'Web' }, false).ok).toBe(false);
    expect(checkListing({ ...valid, category: 'other' }, false).ok).toBe(false);
    expect(checkListing({ ...valid, description: 'short' }, false).ok).toBe(false);
    expect(checkListing({ ...valid, mode: 'onsite', city: ' ' }, false).ok).toBe(false);
    expect(checkListing({ ...valid, price: -1 }, false).ok).toBe(false);
    expect(checkListing({ ...valid, currency: 'EUR' }, false).ok).toBe(false);
    expect(checkListing({ ...valid, deliveryDays: 0 }, false).ok).toBe(false);
    expect(checkListing({ ...valid, portfolio: ['http://example.com'] }, false)).toEqual({
      ok: false,
      message: 'Portfolio links must start with https://.',
    });
  });

  it('keeps cents for dollars only', () => {
    const checked = checkListing({ ...valid, currency: 'USD', price: 19.999 }, false);
    expect(checked.ok && checked.value.price).toBe(20);
    const cents = checkListing({ ...valid, currency: 'USD', price: 19.5 }, false);
    expect(cents.ok && cents.value.price).toBe(19.5);
  });
});

describe('service directory helpers', () => {
  it('puts the visitor country first and keeps the order', () => {
    const list = [{ id: 'a', country: 'US' }, { id: 'b', country: 'CM' }, { id: 'c', country: 'US' }, { id: 'd', country: 'CM' }];
    expect(countryFirst(list, 'CM').map((l) => l.id)).toEqual(['b', 'd', 'a', 'c']);
  });

  it('writes a first message with the listing link', () => {
    expect(contactMessage({ id: 'x1', title: 'Logo design' }, 'https://zebron.org')).toBe(
      'Hello, I\'m interested in your service "Logo design": https://zebron.org/services/x1',
    );
  });
});

describe('service reports', () => {
  it('hides on the third open report, or at once for a young person\'s safety', () => {
    expect(hidesListing('scam', 1)).toBe(false);
    expect(hidesListing('spam', 2)).toBe(false);
    expect(hidesListing('other', 3)).toBe(true);
    expect(hidesListing('minor-safety', 1)).toBe(true);
  });
});
