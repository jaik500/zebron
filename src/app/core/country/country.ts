/**
 * The countries Zebron serves. The visitor's country decides which jobs and
 * blog posts they see (CountryService); organizations also have a country
 * (with its currency, time zone and default language).
 *
 * Codes are ISO 3166-1 alpha-2. Add a country here to open Zebron in it.
 */
import type { PublishedPricing } from '../pricing/pricing-core';
import { worldCountryCode } from './world';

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
  /**
   * The /api/directory JSON (published resources, categories, places,
   * resource types, bootcamps), from server.ts's 5-minute copy, so
   * server-rendered /bootcamps reads nothing itself (DirectoryService).
   */
  directoryJson?: () => Promise<string>;
  /** The open jobs of one country as /api/jobs/list sends them, for server-rendered /jobs (FirestoreJobRepository). */
  jobListJson?: (country: string) => Promise<string>;
  /** The published prices, from server.ts's one-minute copy, for /pricing (PricingService). */
  pricing?: () => Promise<PublishedPricing>;
  /** Set while drawing: the page went out before its data was there, so it is not kept (forServerPage). */
  unfinished?: boolean;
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
 * The country a public Community post belongs to (network plan 1b): the
 * author's current country (their profile), any country in the world
 * ('CA' for Canada), so RondConnect's "Posts from" menu can show it;
 * otherwise the country Zebron uses for them (CountryService: profile
 * choice, device, IP).
 */
export function postCountry(currentCountry: string | null | undefined, visitorCountry: CountryCode): string {
  return countryCodeFromText(currentCountry) ?? (worldCountryCode(currentCountry) || visitorCountry);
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

/**
 * Where a resource is for: a Zebron country, or WORLD for one anyone can use
 * from anywhere (an online course open to every country).
 */
export type ResourceCountry = CountryCode | 'WORLD';

/**
 * A resource's country: the one saved on it (Admin → Resources → Country);
 * otherwise its place's country; otherwise the United States, since the
 * resources listed before countries existed are all in the United States.
 * Online alone does not make a resource WORLD: most online services only
 * serve the residents of one country.
 */
export function resourceCountry(
  resource: { country?: string | null },
  place?: { country?: string | null } | null,
): ResourceCountry {
  if (resource.country === 'WORLD') return 'WORLD';
  if (isCountryCode(resource.country)) return resource.country;
  return countryCodeFromText(place?.country) ?? 'US';
}

/**
 * A country named in a search ("scholarships usa", "formation cameroun"):
 * the search is about that country, so its resources come first. Returns the
 * country and the words left to match. "us" is not taken (a common word).
 */
export function countryInSearch(words: readonly string[]): { country: CountryCode | null; rest: string[] } {
  const named = (word: string): CountryCode | null =>
    word === 'us' ? null : word === 'america' || word === 'american' ? 'US' : countryCodeFromText(word);
  const index = words.findIndex((word) => named(word) !== null);
  if (index < 0) return { country: null, rest: [...words] };
  return { country: named(words[index]), rest: words.filter((_, i) => i !== index) };
}

/** The country a browser's time zone points to, if Zebron serves it. */
export function countryFromTimeZone(timeZone: string | null | undefined): CountryCode | null {
  return timeZone === 'Africa/Douala' ? 'CM' : null;
}
