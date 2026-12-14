/* eslint-disable max-len */
/**
 * Services marketplace (network plan 3a): what a seller and a listing may
 * hold. Pure, so it is unit tested (tests/unit/service-listings-policy.test.ts);
 * the callable serviceListingAction (service-listings.ts) uses it.
 *
 * Age (owner's decision, 13 December 2026): sellers in Cameroon may be 15 or
 * older, elsewhere 18 or older. Sellers under 18 offer remote services only,
 * are reached only through Zebron Messages, and buyers see that the seller is
 * under 18 (not the age). The birth date is the seller's own statement.
 */

export const SERVICE_CATEGORIES = [
  "software", "design", "marketing", "writing", "engineering",
  "business", "tutoring", "photo-video", "construction",
] as const;
export type ServiceCategory = typeof SERVICE_CATEGORIES[number];

export const SERVICE_MODES = ["remote", "onsite", "both"] as const;
export type ServiceMode = typeof SERVICE_MODES[number];

export const SERVICE_CURRENCIES = ["XAF", "USD"] as const;
export const SERVICE_STATUSES = ["published", "paused"] as const;
/** Set only by Zebron (reports or an administrator); the seller cannot change it. */
export const HIDDEN_STATUS = "hidden";
export type ServiceStatus = typeof SERVICE_STATUSES[number];

export const MAX_LISTINGS_PER_SELLER = 20;

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().replace(/\s+\n/g, "\n").slice(0, max) : "";
const line = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

/**
 * The youngest a seller may be in a country.
 * @param {string} country Two-letter code.
 * @return {number} Years.
 */
export function minimumSellerAge(country: string): number {
  return country === "CM" ? 15 : 18;
}

/**
 * Whole years between a birth date and now.
 * @param {number} birthMs Birth date (UTC midnight) in ms.
 * @param {number} nowMs Now in ms.
 * @return {number} Age in years.
 */
export function ageInYears(birthMs: number, nowMs: number): number {
  const birth = new Date(birthMs);
  const now = new Date(nowMs);
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday = now.getUTCMonth() < birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age--;
  return age;
}

export type Checked<T> = {ok: true; value: T} | {ok: false; message: string};

/**
 * A seller's statement: birth date (YYYY-MM-DD) and country.
 * @param {Record<string, unknown>} input From the form.
 * @param {number} nowMs Now in ms.
 * @return {Checked} The birth date in ms and the country, or why not.
 */
export function checkSeller(
  input: Record<string, unknown>,
  nowMs: number,
): Checked<{birthMs: number; country: string}> {
  const date = line(input.birthDate, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const birthMs = match ? Date.UTC(+match[1], +match[2] - 1, +match[3]) : NaN;
  const valid = match && new Date(birthMs).getUTCDate() === +match[3] && birthMs < nowMs;
  if (!valid) return {ok: false, message: "Enter your date of birth."};
  if (ageInYears(birthMs, nowMs) > 110) return {ok: false, message: "Enter your date of birth."};
  const country = line(input.country, 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return {ok: false, message: "Choose your country."};
  const minimum = minimumSellerAge(country);
  if (ageInYears(birthMs, nowMs) < minimum) {
    return {ok: false, message: `You must be at least ${minimum} to offer services in this country.`};
  }
  return {ok: true, value: {birthMs, country}};
}

/**
 * Whether a seller is under 18 now (and so limited to remote services).
 * @param {number} birthMs Birth date in ms.
 * @param {number} nowMs Now in ms.
 * @return {boolean} True below 18.
 */
export function isUnder18(birthMs: number, nowMs: number): boolean {
  return ageInYears(birthMs, nowMs) < 18;
}

export interface ListingFields {
  title: string;
  category: ServiceCategory;
  description: string;
  country: string;
  city: string;
  mode: ServiceMode;
  price: number;
  currency: string;
  deliveryDays: number;
  languages: string[];
  portfolio: string[];
}

/**
 * A listing's fields from the form, checked.
 * @param {Record<string, unknown>} input From the form.
 * @param {boolean} under18 The seller is under 18 (remote only).
 * @return {Checked} The fields to store, or why not.
 */
export function checkListing(
  input: Record<string, unknown>,
  under18: boolean,
): Checked<ListingFields> {
  const title = line(input.title, 120);
  if (title.length < 5) return {ok: false, message: "Give your service a title (at least 5 characters)."};
  const category = input.category as ServiceCategory;
  if (!SERVICE_CATEGORIES.includes(category)) return {ok: false, message: "Choose a category."};
  const description = text(input.description, 5000);
  if (description.length < 30) return {ok: false, message: "Describe your service (at least 30 characters)."};
  const country = line(input.country, 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return {ok: false, message: "Choose a country."};
  const city = line(input.city, 80);
  const mode = input.mode as ServiceMode;
  if (!SERVICE_MODES.includes(mode)) return {ok: false, message: "Choose where you work: remote, on site or both."};
  if (under18 && mode !== "remote") {
    return {ok: false, message: "Sellers under 18 can offer remote services only."};
  }
  if (mode !== "remote" && !city) return {ok: false, message: "Enter the city where you work on site."};
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000_000) {
    return {ok: false, message: "Enter a starting price (0 or more)."};
  }
  const currency = line(input.currency, 3).toUpperCase();
  if (!(SERVICE_CURRENCIES as readonly string[]).includes(currency)) return {ok: false, message: "Choose a currency."};
  const deliveryDays = Number(input.deliveryDays);
  if (!Number.isInteger(deliveryDays) || deliveryDays < 1 || deliveryDays > 365) {
    return {ok: false, message: "Enter a delivery time between 1 and 365 days."};
  }
  const list = (value: unknown, max: number, each: number) =>
    (Array.isArray(value) ? value : []).map((item) => line(item, each)).filter(Boolean)
      .filter((item, index, all) => all.indexOf(item) === index).slice(0, max);
  const languages = list(input.languages, 5, 40);
  const portfolio = list(input.portfolio, 6, 500);
  if (portfolio.some((url) => !/^https:\/\/[^\s]+\.[^\s]+$/i.test(url))) {
    return {ok: false, message: "Portfolio links must start with https://."};
  }
  return {
    ok: true,
    value: {
      title, category, description, country, city,
      mode, price: currency === "XAF" ? Math.round(price) : Math.round(price * 100) / 100,
      currency, deliveryDays, languages, portfolio,
    },
  };
}


/** Statuses: the seller publishes or pauses; Zebron hides (only an administrator restores). */
export const SERVICE_REPORT_REASONS = ["scam", "inappropriate", "minor-safety", "spam", "other"] as const;
export type ServiceReportReason = typeof SERVICE_REPORT_REASONS[number];

/** Open reports from different members that hide a listing until review. */
export const AUTO_HIDE_REPORTS = 3;

/**
 * Whether a new report hides the listing until an administrator reviews it:
 * the third open report, or at once for a report about a young person's
 * safety.
 * @param {ServiceReportReason} reason The new report's reason.
 * @param {number} openReports Open reports including the new one.
 * @return {boolean} True to hide.
 */
export function hidesListing(reason: ServiceReportReason, openReports: number): boolean {
  return reason === "minor-safety" || openReports >= AUTO_HIDE_REPORTS;
}
