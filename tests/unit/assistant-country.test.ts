import { describe, expect, it } from 'vitest';

import { countryInQuestion, countryWeight } from '../../functions/src/assistant-country';

describe('help assistant country preference', () => {
  it('finds the country a question names', () => {
    expect(countryInQuestion('how do I find a job in Douala')).toBe('CM');
    expect(countryInQuestion('formation au Cameroun')).toBe('CM');
    expect(countryInQuestion('scholarships in the USA')).toBe('US');
    expect(countryInQuestion('food bank in Maryland')).toBe('US');
    expect(countryInQuestion('how do I reset my password')).toBeNull();
    // Both named: let the person's own country decide.
    expect(countryInQuestion('move from Douala to Maryland')).toBeNull();
  });

  it('favours the wanted country and lowers the others', () => {
    expect(countryWeight('CM', 'CM')).toBeGreaterThan(1);
    expect(countryWeight('US', 'CM')).toBeLessThan(0.5);
    expect(countryWeight('WORLD', 'CM')).toBe(1);
    expect(countryWeight(null, 'CM')).toBe(1);
    expect(countryWeight('US', null)).toBe(1);
  });
});
