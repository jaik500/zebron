import { LocalText, PRICED_APPLICATIONS, PriceCurrency, PublishedPricing, isOffered } from './pricing-core';

/**
 * What a new organization says it wants, for Zebron's reviewer only
 * (organizationApplicationRequests: wantedPackage, wantedApplications).
 *
 * Never merged into requestedApplications: approving an application switches
 * those on, while a package, Zebron POS or Assets & Inventory is agreed first
 * and then follows Contract & Billing and application access.
 */
export interface PackageWish {
  /** The published price's identifier. */
  id: string;
  /** The name when the applicant chose it: published prices can change later. */
  name: LocalText;
  applications: string[];
}

/** Applications the form offers one by one but never switches on by itself. */
export const WANTED_ONLY_APPLICATIONS = ['pos', 'assets-inventory'] as const;

export function currencyOfCountry(countryCode: string): PriceCurrency {
  return countryCode === 'CM' ? 'XAF' : 'USD';
}

/** The published packages this country can have today; none without published prices. */
export function packageChoices(pricing: PublishedPricing | null, currency: PriceCurrency): (PackageWish & { description: LocalText })[] {
  return (pricing?.content?.items ?? [])
    .filter((item) => item.kind === 'package' && !item.hidden && !item.notYet && isOffered(item, currency))
    .map(({ id, name, applications, description }) => ({ id, name, applications, description }));
}

/**
 * Zebron POS only while a package offered in the country contains it, so that
 * hiding or publishing the till packages in Admin → Prices decides it here too.
 */
export function wantedOnlyApplications(choices: readonly PackageWish[]): string[] {
  return WANTED_ONLY_APPLICATIONS.filter((id) => id !== 'pos' || choices.some((item) => item.applications.includes(id)));
}

/** Only applications Zebron has: the applicant's browser wrote the list. */
export function readWantedApplications(value: unknown): string[] {
  return Array.isArray(value) ? PRICED_APPLICATIONS.map((app) => app.id).filter((id) => value.includes(id)) : [];
}

/** A saved wish made safe to show; null when there is none or it is unreadable. */
export function readPackageWish(value: unknown): PackageWish | null {
  const data = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const name = data['name'] && typeof data['name'] === 'object' ? (data['name'] as Record<string, unknown>) : {};
  const text = (raw: unknown): string => (typeof raw === 'string' ? raw.trim().slice(0, 60) : '');
  const en = text(name['en']) || text(name['fr']);
  const id = text(data['id']);
  return id && en ? { id, name: { en, fr: text(name['fr']) || en }, applications: readWantedApplications(data['applications']) } : null;
}
