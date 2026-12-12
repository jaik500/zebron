import { ZEBRON_COUNTRIES, countryCodeFromText } from '../../core/country/country';
import { countryName, worldCountryCode } from '../../core/country/world';

/** One choice in RondConnect's "Posts from" menu; code '' is every country. */
export interface FeedCountryOption {
  code: string;
  label: string;
}

/** The country code for a profile's Current country ("Canada" → 'CA'), or ''. */
export function profileCountryCode(currentCountry: string | null | undefined): string {
  return countryCodeFromText(currentCountry) ?? worldCountryCode(currentCountry);
}

/**
 * The country RondConnect's feed shows ('' = every country): the choice made
 * on this page, else the one saved on the member's profile (users/{uid}
 * feedCountry), else their Zebron country.
 */
export function resolveFeedCountry(choice: string | null, saved: unknown, visitor: string): string {
  if (choice !== null) return choice;
  if (typeof saved === 'string' && (saved === '' || /^[A-Z]{2}$/.test(saved))) return saved;
  return visitor;
}

/**
 * The "Posts from" menu in RondConnect's header: Zebron's countries (the
 * visitor's first), the member's profile country when it is another one
 * (Canada), the country being shown if it is none of these, then Every
 * country.
 */
export function feedCountryOptions(input: {
  visitor: string;
  profileCountry?: string | null;
  selected?: string;
  language: string;
  everyCountryLabel: string;
}): FeedCountryOption[] {
  const codes = ZEBRON_COUNTRIES.map((country) => country.code as string).sort((a, b) =>
    a === input.visitor ? -1 : b === input.visitor ? 1 : 0,
  );
  for (const code of [profileCountryCode(input.profileCountry), input.selected ?? '']) {
    if (code && !codes.includes(code)) codes.push(code);
  }
  return [
    ...codes.map((code) => ({ code, label: countryName(code, input.language) })),
    { code: '', label: input.everyCountryLabel },
  ];
}
