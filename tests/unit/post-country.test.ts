import { describe, expect, it } from 'vitest';

import { postCountry } from '../../src/app/core/country/country';

/** Network plan 1b: the country a public Community post belongs to. */
describe('postCountry', () => {
  it('uses the author’s current country when Zebron serves it', () => {
    expect(postCountry('Cameroun', 'US')).toBe('CM');
    expect(postCountry(' Republic of Cameroon ', 'US')).toBe('CM');
    expect(postCountry('United States', 'CM')).toBe('US');
  });

  it('uses any other country in the world, so "Posts from" can show it', () => {
    expect(postCountry('Canada', 'US')).toBe('CA');
    expect(postCountry('France', 'CM')).toBe('FR');
  });

  it('falls back to the country Zebron uses for the author', () => {
    expect(postCountry('', 'CM')).toBe('CM');
    expect(postCountry(undefined, 'US')).toBe('US');
    expect(postCountry('Atlantis', 'CM')).toBe('CM');
  });
});
