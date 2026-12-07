import { describe, expect, it } from 'vitest';

import { WORLD_COUNTRY_CODES as APP_CODES, countryChoices, countryName } from '../../src/app/core/country/world';
import { WORLD_COUNTRY_CODES as SERVER_CODES, worldCountryCode } from '../../functions/src/world-countries';
import { directoryCountry } from '../../functions/src/people-directory-policy';

/** Every country in the profile picker and the People page's country menu. */
describe('World countries', () => {
  it('has the same list in the app and on the server', () => {
    expect(APP_CODES).toEqual(SERVER_CODES);
    expect(new Set(APP_CODES).size).toBe(APP_CODES.length);
    expect(APP_CODES).toContain('CA');
  });

  it('reads country names in English and French', () => {
    expect(worldCountryCode('Canada')).toBe('CA');
    expect(worldCountryCode('Allemagne')).toBe('DE');
    expect(worldCountryCode('Côte d’Ivoire')).toBe('CI');
    expect(worldCountryCode("cote d'ivoire")).toBe('CI');
    expect(worldCountryCode('Atlantis')).toBe('');
  });

  it('gives the directory a code for any country, keeping Zebron’s spellings', () => {
    expect(directoryCountry('Canada')).toBe('CA');
    expect(directoryCountry('Cameroun')).toBe('CM');
    expect(directoryCountry('USA')).toBe('US');
    expect(directoryCountry('')).toBe('');
  });

  it('saves the English name and shows the reader’s language', () => {
    const fr = countryChoices('fr');
    expect(fr.find((choice) => choice.value === 'Germany')?.label).toBe('Allemagne');
    expect(countryName('CA', 'fr')).toBe('Canada');
    expect(countryName('US', 'fr')).toBe('États-Unis');
    // The saved English name is read back by the server.
    for (const choice of countryChoices('en')) expect(worldCountryCode(choice.value), choice.value).not.toBe('');
  });
});
