/**
 * The countries Zebron serves. The visitor's country decides which jobs and
 * blog posts they see (CountryService); organizations also have a country
 * (with its currency, time zone and default language).
 *
 * Codes are ISO 3166-1 alpha-2. Add a country here to open Zebron in it.
 */
export interface ZebronCountry {
  code: CountryCode;
  name: string;
  /** The name in French, for French screens. */
  nameFr: string;
  currency: string;
  timeZone: string;
  /** Language a new organization in this country starts with. */
  defaultLanguage: 'en' | 'fr';
  /** International dialling code, digits only. */
  phoneCode: string;
}

export type CountryCode = 'US' | 'CM';

export const ZEBRON_COUNTRIES: readonly ZebronCountry[] = [
  {
    code: 'US',
    name: 'United States',
    nameFr: 'États-Unis',
    currency: 'USD',
    timeZone: 'America/New_York',
    defaultLanguage: 'en',
    phoneCode: '1',
  },
  {
    code: 'CM',
    name: 'Cameroon',
    nameFr: 'Cameroun',
    currency: 'XAF',
    timeZone: 'Africa/Douala',
    defaultLanguage: 'fr',
    phoneCode: '237',
  },
];

export const DEFAULT_COUNTRY: CountryCode = 'US';

/**
 * Name of the <meta> tag the server adds to every page with the country of
 * the visitor's IP address (src/server.ts). Only the country is passed on;
 * the IP address is never stored.
 */
export const IP_COUNTRY_META = 'zebron-ip-country';

/** What the server passes to the app for one request (src/server.ts). */
export interface ZebronRequestContext {
  /** Country of the visitor's IP address, when Zebron serves it; null for robots. */
  ipCountry?: CountryCode | null;
}

export function isCountryCode(value: unknown): value is CountryCode {
  return ZEBRON_COUNTRIES.some((country) => country.code === value);
}

export function zebronCountry(code: string | null | undefined): ZebronCountry {
  return ZEBRON_COUNTRIES.find((country) => country.code === code) ?? ZEBRON_COUNTRIES[0];
}

/** Country names and codes as people type them ("Cameroun", "CM", "Republic of Cameroon"). */
const NAME_TO_CODE: Record<string, CountryCode> = {
  cm: 'CM',
  cmr: 'CM',
  cameroon: 'CM',
  cameroun: 'CM',
  'republic of cameroon': 'CM',
  'république du cameroun': 'CM',
  'republique du cameroun': 'CM',
  us: 'US',
  usa: 'US',
  'united states': 'US',
  'united states of america': 'US',
  'états-unis': 'US',
  'etats-unis': 'US',
};

/** A country code from free text, or null when it is not one Zebron serves. */
export function countryCodeFromText(text: string | null | undefined): CountryCode | null {
  const key = (text ?? '').trim().toLowerCase().replace(/\.$/, '');
  return NAME_TO_CODE[key] ?? null;
}

/**
 * Which Zebron country a job belongs to. Jobs store their country as text
 * (location.country). Jobs in Cameroon belong to Cameroon; every other job
 * (the United States, and USAJOBS posts abroad such as Germany or Japan)
 * belongs to the United States board.
 */
export function jobCountryCode(location: { country?: string } | null | undefined): CountryCode {
  return countryCodeFromText(location?.country) === 'CM' ? 'CM' : 'US';
}

/**
 * Whether a blog post is shown in a country: posts without countries are
 * shown everywhere.
 */
export function shownInCountry(countries: readonly string[] | null | undefined, country: CountryCode): boolean {
  return !countries?.length || countries.includes(country);
}

/** The country a browser's time zone points to, if Zebron serves it. */
export function countryFromTimeZone(timeZone: string | null | undefined): CountryCode | null {
  return timeZone === 'Africa/Douala' ? 'CM' : null;
}
