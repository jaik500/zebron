import { describe, expect, it } from 'vitest';

import {
  companyCountryOptions,
  defaultCompanyCountry,
  filterCompanies,
} from '../../src/app/features/companies/company-directory';

const companies = [
  { name: 'Apave', country: 'CM' },
  { name: 'Acme Health', country: 'US' },
  { name: 'Bolt Care', country: 'CM' },
  { name: 'Nord Clinic', country: 'CA' },
  { name: 'No Country', country: '' },
];

describe('company directory (network plan 2c)', () => {
  it('lists countries with companies, the visitor first, then Every country', () => {
    const options = companyCountryOptions(companies, 'US', 'en', 'Every country');
    expect(options.map((option) => option.code)).toEqual(['US', 'CM', 'CA', '']); // Cameroon, then Canada
    expect(options.at(-1)?.label).toBe('Every country');
  });

  it("opens on the visitor's country only when it has companies", () => {
    expect(defaultCompanyCountry(companies, 'CM')).toBe('CM');
    expect(defaultCompanyCountry(companies, 'FR')).toBe('');
  });

  it('filters by country and by every word of the search', () => {
    expect(filterCompanies(companies, 'CM', '', 'CM').map((c) => c.name)).toEqual(['Apave', 'Bolt Care']);
    expect(filterCompanies(companies, 'CM', 'bolt', 'CM').map((c) => c.name)).toEqual(['Bolt Care']);
    expect(filterCompanies(companies, 'US', 'acme health', 'US').map((c) => c.name)).toEqual(['Acme Health']);
  });

  it("puts the visitor's country first for Every country", () => {
    expect(filterCompanies(companies, '', '', 'CM').map((c) => c.name)).toEqual([
      'Apave',
      'Bolt Care',
      'Acme Health',
      'Nord Clinic',
      'No Country',
    ]);
  });
});
