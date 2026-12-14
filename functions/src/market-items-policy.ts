/* eslint-disable max-len */
/**
 * Market (/market, network plan 6a): a place where members list goods and
 * buyers contact them through Messages. Zebron takes no payment, order or
 * delivery. Pure, so it is unit tested (tests/unit/market-items-policy.test.ts);
 * the callables in market-items.ts use it.
 *
 * Sellers must be 18 or older everywhere (goods mean meeting strangers). The
 * date of birth is the one given for Services (serviceSellers/{uid}), so a
 * member states it once for both.
 */

import {ageInYears} from "./service-listings-policy";

export const MARKET_CATEGORIES = [
  "phones", "electronics", "vehicles", "clothing", "home", "building",
  "agriculture", "beauty", "books", "business", "free",
] as const;
export type MarketCategory = typeof MARKET_CATEGORIES[number];

export const MARKET_CONDITIONS = ["new", "used"] as const;
export type MarketCondition = typeof MARKET_CONDITIONS[number];

export const MARKET_CURRENCIES = ["XAF", "USD"] as const;

/** Statuses the seller sets. "expired" is set by expireMarketItems, "hidden" only by Zebron. */
export const SELLER_STATUSES = ["active", "paused", "sold"] as const;
export type SellerStatus = typeof SELLER_STATUSES[number];
export const HIDDEN_STATUS = "hidden";
export const EXPIRED_STATUS = "expired";

export const MARKET_MIN_AGE = 18;
export const MAX_PHOTOS = 5;
/** Items listed (active or paused) at once. */
export const MAX_ITEMS_PER_SELLER = 30;
/** Items listed at once under a verified company page. */
export const MAX_ITEMS_VERIFIED_COMPANY = 200;
/** An item stays listed this long unless renewed. */
export const LISTING_DAYS = 30;
/** Renew opens this many days before the end (and any time after it). */
export const RENEW_WINDOW_DAYS = 7;
/** Sold and expired items are deleted (with their photos) this long after they end. */
export const DELETE_AFTER_DAYS = 90;
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Version of the prohibited items list a seller accepted (raise it when the list changes). */
export const MARKET_RULES_VERSION = 1;

/** Prohibited items (shown to sellers before they first sell; client copy in features/market/market.model.ts). */
export const PROHIBITED_ITEMS = [
  "weapons", "drugs", "medicines", "counterfeit", "wildlife", "documents",
  "stolen", "alcohol-tobacco", "animals", "adult",
] as const;

/**
 * Words that are refused in a title (a prohibited item said plainly). Kept
 * short on purpose: anything subtler is for reports and Admin → Market.
 */
const BLOCKED_WORDS = new Set([
  "pistol", "pistolet", "revolver", "fusil", "rifle", "shotgun", "munition", "munitions", "ammunition",
  "cannabis", "marijuana", "cocaine", "tramadol", "pangolin",
]);

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").slice(0, max) : "";
const line = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

export type Checked<T> = {ok: true; value: T} | {ok: false; message: string};

/** Lower case, accents removed (same as people-directory-policy normaliseText). */
export function normaliseText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** The words of a text (as people-directory-policy searchWords). */
export function searchWords(value: unknown): string[] {
  return normaliseText(value)
    .split(/[^a-z0-9+#.]+/)
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .filter((word) => word.length > 0);
}

/** Category names in English and French, so "telephone" finds Phones. */
const CATEGORY_WORDS: Record<MarketCategory, string> = {
  phones: "phones phone telephone telephones smartphone",
  electronics: "electronics electronique",
  vehicles: "vehicles vehicle vehicules voiture car moto",
  clothing: "clothing clothes shoes vetements chaussures",
  home: "home furniture maison meubles",
  building: "building materials materiaux construction",
  agriculture: "agriculture food alimentation",
  beauty: "beauty beaute",
  books: "books school livres ecole",
  business: "business equipment equipement professionnel",
  free: "free gratuit",
};

/** Search words for an item: title, category (English and French), neighbourhood and city; at most 60. */
export function itemWords(item: {title: string; category: MarketCategory; city: string; neighbourhood: string}): string[] {
  const all = searchWords(`${item.title} ${CATEGORY_WORDS[item.category] ?? ""} ${item.neighbourhood} ${item.city}`);
  return Array.from(new Set(all.filter((word) => word.length > 1 || /\d/.test(word)))).slice(0, 60);
}

/** Whether a title names a prohibited item plainly. */
export function hasBlockedWord(title: string): boolean {
  return searchWords(title).some((word) => BLOCKED_WORDS.has(word));
}

/**
 * Whether a member may sell: 18 or older.
 * @param {number | null} birthMs Birth date (UTC midnight) in ms, or null when not given.
 * @param {number} nowMs Now in ms.
 * @return {Checked} True, or why not.
 */
export function checkMarketAge(birthMs: number | null, nowMs: number): Checked<true> {
  if (birthMs === null || !Number.isFinite(birthMs)) return {ok: false, message: "Enter your date of birth before you sell."};
  if (ageInYears(birthMs, nowMs) < MARKET_MIN_AGE) return {ok: false, message: "You must be 18 or older to sell on Market."};
  return {ok: true, value: true};
}

export interface ItemPhoto {
  url: string;
  path: string;
  width: number;
  height: number;
}

/**
 * The photos of an item: 1 to 5, each a file in the seller's own folder for
 * this item (marketItems/{sellerId}/{itemId}/…), served by Firebase Storage.
 * @param {unknown} value From the form.
 * @param {string} sellerId The seller's uid.
 * @param {string} itemId The item's id.
 * @return {Checked} The photos to store, or why not.
 */
export function checkPhotos(value: unknown, sellerId: string, itemId: string): Checked<ItemPhoto[]> {
  const list = Array.isArray(value) ? value : [];
  if (!list.length) return {ok: false, message: "Add at least one photo."};
  if (list.length > MAX_PHOTOS) return {ok: false, message: `Add at most ${MAX_PHOTOS} photos.`};
  const folder = `marketItems/${sellerId}/${itemId}/`;
  const photos: ItemPhoto[] = [];
  for (const item of list) {
    const photo = (item ?? {}) as Record<string, unknown>;
    const path = typeof photo.path === "string" ? photo.path : "";
    const url = typeof photo.url === "string" ? photo.url : "";
    const name = path.slice(folder.length);
    const pathOk = path.startsWith(folder) && /^[A-Za-z0-9._-]{1,100}$/.test(name);
    const urlOk = url.length <= 1000 && url.startsWith("https://firebasestorage.googleapis.com/v0/b/") &&
      url.includes(`/o/${encodeURIComponent(path)}?`);
    if (!pathOk || !urlOk) return {ok: false, message: "A photo could not be used. Add it again."};
    const width = Math.round(Number(photo.width));
    const height = Math.round(Number(photo.height));
    if (!(width > 0 && width <= 4000 && height > 0 && height <= 4000)) return {ok: false, message: "A photo could not be used. Add it again."};
    if (photos.some((p) => p.path === path)) continue;
    photos.push({url, path, width, height});
  }
  return {ok: true, value: photos};
}

export interface ItemFields {
  title: string;
  category: MarketCategory;
  description: string;
  price: number;
  negotiable: boolean;
  currency: string;
  condition: MarketCondition;
  country: string;
  city: string;
  neighbourhood: string;
  delivery: boolean;
  words: string[];
}

/**
 * An item's fields from the form, checked (photos are checked by checkPhotos).
 * @param {Record<string, unknown>} input From the form.
 * @return {Checked} The fields to store, or why not.
 */
export function checkItem(input: Record<string, unknown>): Checked<ItemFields> {
  const title = line(input.title, 100);
  if (title.length < 3) return {ok: false, message: "Give your item a title (at least 3 characters)."};
  if (hasBlockedWord(title)) return {ok: false, message: "This item is on Market's prohibited list."};
  const category = input.category as MarketCategory;
  if (!MARKET_CATEGORIES.includes(category)) return {ok: false, message: "Choose a category."};
  const description = text(input.description, 3000);
  const free = category === "free";
  const negotiable = !free && input.negotiable === true;
  const price = free ? 0 : Number(input.price ?? 0);
  if (!Number.isFinite(price) || price < 0 || price > 10_000_000_000) return {ok: false, message: "Enter a price (0 or more)."};
  if (!free && price === 0 && !negotiable) return {ok: false, message: "Enter a price, or choose Negotiable."};
  const currency = line(input.currency, 3).toUpperCase() || "XAF";
  if (!(MARKET_CURRENCIES as readonly string[]).includes(currency)) return {ok: false, message: "Choose a currency."};
  const condition = input.condition as MarketCondition;
  if (!MARKET_CONDITIONS.includes(condition)) return {ok: false, message: "Choose the condition: new or used."};
  const country = line(input.country, 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return {ok: false, message: "Choose a country."};
  const city = line(input.city, 60);
  if (city.length < 2) return {ok: false, message: "Enter the city."};
  const neighbourhood = line(input.neighbourhood, 60);
  const delivery = input.delivery === true;
  return {
    ok: true,
    value: {
      title, category, description,
      price: currency === "XAF" ? Math.round(price) : Math.round(price * 100) / 100,
      negotiable, currency, condition, country, city, neighbourhood, delivery,
      words: itemWords({title, category, city, neighbourhood}),
    },
  };
}

/**
 * How many items a seller may have listed (active or paused) at once.
 * @param {boolean} verifiedCompany Selling under a verified company page.
 * @return {number} The limit.
 */
export function itemLimit(verifiedCompany: boolean): number {
  return verifiedCompany ? MAX_ITEMS_VERIFIED_COMPANY : MAX_ITEMS_PER_SELLER;
}

/** When a listing that starts now ends. */
export function expiryFrom(nowMs: number): number {
  return nowMs + LISTING_DAYS * DAY_MS;
}

/**
 * Whether Renew is open: in the last RENEW_WINDOW_DAYS days of a listing,
 * or once it has expired (not earlier, so items are not pushed back to the
 * top every day).
 * @param {string} status The item's status.
 * @param {number} expiresMs When it ends.
 * @param {number} nowMs Now in ms.
 * @return {boolean} True when the seller may renew.
 */
export function canRenew(status: string, expiresMs: number, nowMs: number): boolean {
  if (status === EXPIRED_STATUS) return true;
  if (status !== "active" && status !== "paused") return false;
  return expiresMs - nowMs <= RENEW_WINDOW_DAYS * DAY_MS;
}

/**
 * Whether a seller may change an item to a status.
 * @param {string} from The current status.
 * @param {SellerStatus} to The status asked for.
 * @return {Checked} True, or why not.
 */
export function checkStatusChange(from: string, to: SellerStatus): Checked<true> {
  if (from === HIDDEN_STATUS) {
    return {ok: false, message: "Zebron has hidden this item after reports. To ask for a review, contact Zebron support."};
  }
  if (from === EXPIRED_STATUS && to !== "sold") return {ok: false, message: "This item has expired. Renew it to list it again."};
  return {ok: true, value: true};
}

/** Statuses that count toward the seller's limit. */
export function countsTowardLimit(status: string): boolean {
  return status === "active" || status === "paused";
}

/** What the scheduled job does with an item: expire it, delete it, or leave it. */
export function sweepAction(status: string, expiresMs: number | null, endedMs: number | null, nowMs: number): "expire" | "delete" | null {
  if (status === "active" && expiresMs !== null && nowMs >= expiresMs) return "expire";
  if ((status === EXPIRED_STATUS || status === "sold") && endedMs !== null && nowMs - endedMs >= DELETE_AFTER_DAYS * DAY_MS) return "delete";
  return null;
}

export const MARKET_REPORT_REASONS = ["scam", "prohibited", "counterfeit", "stolen", "misleading", "minor-safety", "spam", "other"] as const;
export type MarketReportReason = typeof MARKET_REPORT_REASONS[number];
export const AUTO_HIDE_REPORTS = 3;

/**
 * Whether a new report hides the item until an administrator reviews it:
 * the third open report, or at once for a report about a young person's safety.
 * @param {MarketReportReason} reason The new report's reason.
 * @param {number} openReports Open reports including the new one.
 * @return {boolean} True to hide.
 */
export function hidesItem(reason: MarketReportReason, openReports: number): boolean {
  return reason === "minor-safety" || openReports >= AUTO_HIDE_REPORTS;
}

/** Organization roles that may sell under the company page. */
export function canSellForCompany(membership: Record<string, unknown> | undefined): boolean {
  return membership?.active === true && (membership.role === "org_owner" || membership.role === "org_admin");
}
