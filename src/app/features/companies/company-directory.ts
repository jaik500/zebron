import { countryName } from '../../core/country/world';

/** What the /companies directory needs of a company. */
export interface DirectoryCompany {
  name: string;
  country: string;
}

/** One choice in the directory's Country menu; code '' is every country. */
export interface CompanyCountryOption {
  code: string;
  label: string;
}

/**
 * The Country menu on /companies (network plan 2c): the countries that have
 * companies, the visitor's first and the rest by name, then Every country.
 */
export function companyCountryOptions(
  companies: readonly DirectoryCompany[],
  visitor: string,
  language: string,
  everyCountryLabel: string,
): CompanyCountryOption[] {
  const codes = [...new Set(companies.map((company) => company.country).filter(Boolean))];
  const options = codes
    .map((code) => ({ code, label: countryName(code, language) }))
    .sort((a, b) => (a.code === visitor ? -1 : b.code === visitor ? 1 : a.label.localeCompare(b.label, language)));
  return [...options, { code: '', label: everyCountryLabel }];
}

/** The country the directory opens on: the visitor's when it has companies, else every country (''). */
export function defaultCompanyCountry(companies: readonly DirectoryCompany[], visitor: string): string {
  return companies.some((company) => company.country === visitor) ? visitor : '';
}

/**
 * The companies shown: those of the chosen country ('' = all, the visitor's
 * country first) whose name holds every word searched for.
 */
export function filterCompanies<T extends DirectoryCompany>(
  companies: readonly T[],
  country: string,
  search: string,
  visitor: string,
): T[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = companies.filter(
    (company) => (!country || company.country === country) && words.every((word) => company.name.toLowerCase().includes(word)),
  );
  if (country) return matches;
  return [...matches.filter((company) => company.country === visitor), ...matches.filter((company) => company.country !== visitor)];
}
