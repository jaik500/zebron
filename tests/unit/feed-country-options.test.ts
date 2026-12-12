import { describe, expect, it } from 'vitest';

import { feedCountryOptions, profileCountryCode, resolveFeedCountry } from '../../src/app/features/community/feed-country-options';

const codes = (options: { code: string }[]) => options.map((option) => option.code);

/** RondConnect's "Posts from" menu in the Community header. */
describe('feedCountryOptions', () => {
  const base = { language: 'en', everyCountryLabel: 'Every country' };

  it('lists Zebron’s countries, the visitor’s first, then Every country', () => {
    expect(feedCountryOptions({ ...base, visitor: 'US' })).toEqual([
      { code: 'US', label: 'United States' },
      { code: 'CM', label: 'Cameroon' },
      { code: '', label: 'Every country' },
    ]);
    expect(codes(feedCountryOptions({ ...base, visitor: 'CM' }))).toEqual(['CM', 'US', '']);
  });

  it('adds the member’s profile country when it is another one', () => {
    const options = feedCountryOptions({ ...base, visitor: 'US', profileCountry: 'Canada' });
    expect(options).toEqual([
      { code: 'US', label: 'United States' },
      { code: 'CM', label: 'Cameroon' },
      { code: 'CA', label: 'Canada' },
      { code: '', label: 'Every country' },
    ]);
  });

  it('does not repeat a Zebron country or add an unknown one', () => {
    expect(codes(feedCountryOptions({ ...base, visitor: 'US', profileCountry: 'Cameroun' }))).toEqual(['US', 'CM', '']);
    expect(codes(feedCountryOptions({ ...base, visitor: 'US', profileCountry: 'Atlantis' }))).toEqual(['US', 'CM', '']);
    expect(codes(feedCountryOptions({ ...base, visitor: 'US', profileCountry: '' }))).toEqual(['US', 'CM', '']);
  });

  it('keeps the country being shown in the list', () => {
    expect(codes(feedCountryOptions({ ...base, visitor: 'US', profileCountry: 'France', selected: 'CA' }))).toEqual([
      'US',
      'CM',
      'FR',
      'CA',
      '',
    ]);
    expect(codes(feedCountryOptions({ ...base, visitor: 'US', selected: '' }))).toEqual(['US', 'CM', '']);
  });

  it('names countries in French on French screens', () => {
    const options = feedCountryOptions({ language: 'fr', everyCountryLabel: 'Tous les pays', visitor: 'CM', profileCountry: 'Canada' });
    expect(options.map((option) => option.label)).toEqual(['Cameroun', 'États-Unis', 'Canada', 'Tous les pays']);
  });
});

describe('resolveFeedCountry', () => {
  it('uses the choice made on the page first', () => {
    expect(resolveFeedCountry('CA', 'CM', 'US')).toBe('CA');
    expect(resolveFeedCountry('', 'CM', 'US')).toBe('');
  });

  it('then the country saved on the profile, including every country', () => {
    expect(resolveFeedCountry(null, 'CA', 'US')).toBe('CA');
    expect(resolveFeedCountry(null, '', 'US')).toBe('');
  });

  it('else the visitor’s country, ignoring a bad saved value', () => {
    expect(resolveFeedCountry(null, undefined, 'CM')).toBe('CM');
    expect(resolveFeedCountry(null, 'canada', 'US')).toBe('US');
    expect(resolveFeedCountry(null, 42, 'US')).toBe('US');
  });
});

describe('profileCountryCode', () => {
  it('reads the profile’s Current country', () => {
    expect(profileCountryCode('Canada')).toBe('CA');
    expect(profileCountryCode('United States')).toBe('US');
    expect(profileCountryCode('Côte d’Ivoire')).toBe('CI');
    expect(profileCountryCode(undefined)).toBe('');
  });
});
