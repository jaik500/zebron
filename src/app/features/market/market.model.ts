import { formatMoney } from '../../core/country/money';
import { normaliseText, searchWords } from '../community/models/people-directory';
import type { ChatItemRef } from '../community/chat/models/chat-message.model';
import { Rating, toRating } from '../../shared/reviews/review.model';
import { searchItems } from './market-search';

/**
 * Market (/market, network plan 6a): goods members sell, contact through
 * Messages; no payment, order or delivery through Zebron. Items are written
 * only by the callable marketItemAction (functions/src/market-items.ts),
 * checked by market-items-policy.ts; keep the lists below in step with
 * MARKET_CATEGORIES, MARKET_CONDITIONS, PROHIBITED_ITEMS and
 * MARKET_REPORT_REASONS there. Pure helpers, unit tested in
 * tests/unit/market.test.ts.
 */

/** active and sold: public; paused: the seller; expired: set by the daily job; hidden: set by Zebron. */
export type MarketStatus = 'active' | 'paused' | 'sold' | 'expired' | 'hidden';
export type MarketCondition = 'new' | 'used';

export interface MarketPhoto {
  url: string;
  path: string;
  width: number;
  height: number;
}

export interface MarketCompany {
  id: string;
  name: string;
  slug: string;
  logoUrl: string;
  verified: boolean;
}

export interface MarketItem {
  id: string;
  title: string;
  category: string;
  /** Empty in the list copy (/api/market); the item page reads it. */
  description: string;
  price: number;
  negotiable: boolean;
  currency: string;
  condition: MarketCondition;
  country: string;
  city: string;
  neighbourhood: string;
  delivery: boolean;
  /** Category Vehicles: make, model, year, mileage …; null otherwise. */
  vehicle: MarketVehicle | null;
  /** Only the first one in the list copy. */
  photos: MarketPhoto[];
  sellerId: string;
  sellerName: string;
  sellerPhotoUrl: string;
  sellerSince: number | null;
  sellerEmailVerified: boolean;
  company: MarketCompany | null;
  /** The seller's stars; only in the list copy (/api/market). */
  sellerRating?: Rating;
  status: MarketStatus;
  /** Search words (title, category, neighbourhood, city), written by the server. */
  words: string[];
  reportCount: number;
  /** When it was listed or last renewed (ms): the list's order. */
  listedAt: number;
  expiresAt: number | null;
  updatedAt: number | null;
}

export type VehicleType = 'car' | 'suv' | 'pickup' | 'van' | 'truck' | 'motorbike';
export type VehicleFuel = 'petrol' | 'diesel' | 'hybrid' | 'electric';
export type VehicleTransmission = 'manual' | 'automatic';
export type VehicleOrigin = 'imported' | 'local';

/** A vehicle's details (category Vehicles; checkVehicle in functions/src/market-items-policy.ts). */
export interface MarketVehicle {
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  /** Kilometres, or null when not given. */
  mileage: number | null;
  fuel: VehicleFuel | '';
  transmission: VehicleTransmission | '';
  /** imported: "venue d'Europe", never driven in the country; local: used in the country. */
  origin: VehicleOrigin | '';
  /** Customs cleared (dédouané); null when not said. */
  customsCleared: boolean | null;
  /** Registration papers (carte grise) in the seller's name; null when not said. */
  papersInName: boolean | null;
}

export const VEHICLE_TYPES: readonly { key: VehicleType; label: string }[] = [
  { key: 'car', label: 'Car' },
  { key: 'suv', label: 'SUV or 4×4' },
  { key: 'pickup', label: 'Pickup' },
  { key: 'van', label: 'Van or bus' },
  { key: 'truck', label: 'Truck' },
  { key: 'motorbike', label: 'Motorbike' },
];
export const VEHICLE_FUELS: readonly { key: VehicleFuel; label: string }[] = [
  { key: 'petrol', label: 'Petrol' },
  { key: 'diesel', label: 'Diesel' },
  { key: 'hybrid', label: 'Hybrid' },
  { key: 'electric', label: 'Electric' },
];
export const VEHICLE_TRANSMISSIONS: readonly { key: VehicleTransmission; label: string }[] = [
  { key: 'manual', label: 'Manual' },
  { key: 'automatic', label: 'Automatic' },
];
export const VEHICLE_ORIGINS: readonly { key: VehicleOrigin; label: string }[] = [
  { key: 'imported', label: 'Imported, never driven here' },
  { key: 'local', label: 'Used in the country' },
];

/** Makes offered on the Sell form (any other can be typed). */
export const VEHICLE_MAKES: readonly string[] = [
  'Toyota', 'Hyundai', 'Kia', 'Mercedes-Benz', 'Nissan', 'Honda', 'Peugeot', 'Renault', 'Mitsubishi', 'Suzuki',
  'Ford', 'Volkswagen', 'BMW', 'Lexus', 'Mazda', 'Isuzu', 'Land Rover', 'Chevrolet', 'Audi', 'Opel', 'Citroën',
  'Jeep', 'Subaru', 'Dacia', 'Daewoo', 'Geely', 'Chery', 'Great Wall', 'BYD', 'JAC', 'Foton', 'Sinotruk',
  'Iveco', 'MAN', 'Scania', 'DAF', 'Yamaha', 'TVS', 'Bajaj', 'Haojue', 'Sanya', 'Nanfang', 'Dayun', 'Kymco',
];

/** Safety tips added on vehicles. */
export const VEHICLE_SAFETY_TIPS: readonly string[] = [
  "Check the registration papers (carte grise) and customs papers against the seller's ID.",
  'See the vehicle at a garage and have a mechanic check it before you pay.',
  'Never pay a deposit to "hold" a vehicle you have not seen: it is the most common vehicle scam.',
];

export function vehicleLabel(list: readonly { key: string; label: string }[], key: string): string {
  return list.find((entry) => entry.key === key)?.label ?? '';
}

/** A vehicle from stored data, or null when it is missing or malformed. */
export function readVehicle(value: unknown): MarketVehicle | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const str = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '');
  const pick = <T extends string>(list: readonly { key: T }[], x: unknown): T | '' =>
    (list.find((entry) => entry.key === x)?.key ?? '') as T | '';
  const type = pick(VEHICLE_TYPES, v['type']);
  const year = typeof v['year'] === 'number' && Number.isFinite(v['year']) ? Math.round(v['year']) : 0;
  if (!type || !str(v['make'], 30) || !year) return null;
  const mileage = typeof v['mileage'] === 'number' && Number.isFinite(v['mileage']) && v['mileage'] >= 0 ? Math.round(v['mileage']) : null;
  const yesNo = (x: unknown) => (x === true ? true : x === false ? false : null);
  return {
    type,
    make: str(v['make'], 30),
    model: str(v['model'], 40),
    year,
    mileage,
    fuel: pick(VEHICLE_FUELS, v['fuel']),
    transmission: pick(VEHICLE_TRANSMISSIONS, v['transmission']),
    origin: pick(VEHICLE_ORIGINS, v['origin']),
    customsCleared: yesNo(v['customsCleared']),
    papersInName: yesNo(v['papersInName']),
  };
}

/** "145,000 km" / "145 000 km". */
export function mileageText(km: number, language: string): string {
  return `${new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US').format(km)} km`;
}

/**
 * The short line under a vehicle's title on cards: "2012 · 145,000 km ·
 * Diesel · Automatic" (labels are translation keys; the caller translates).
 */
export function vehicleSummary(vehicle: MarketVehicle | null, language: string): { text: string; key?: boolean }[] {
  if (!vehicle) return [];
  const parts: { text: string; key?: boolean }[] = [{ text: String(vehicle.year) }];
  if (vehicle.mileage !== null) parts.push({ text: mileageText(vehicle.mileage, language) });
  if (vehicle.fuel) parts.push({ text: vehicleLabel(VEHICLE_FUELS, vehicle.fuel), key: true });
  if (vehicle.transmission) parts.push({ text: vehicleLabel(VEHICLE_TRANSMISSIONS, vehicle.transmission), key: true });
  return parts;
}

export type MarketSort = 'best' | 'newest' | 'price-asc' | 'price-desc';
export const MARKET_SORTS: readonly { key: MarketSort; label: string }[] = [
  { key: 'best', label: 'Best match' },
  { key: 'newest', label: 'Newest' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
];

/** Category words for suggestions (as CATEGORY_WORDS in market-items-policy.ts). */
export const CATEGORY_SEARCH_WORDS: Record<string, string> = {
  phones: 'phones phone telephone telephones smartphone portable',
  electronics: 'electronics electronique',
  vehicles: 'vehicles vehicle vehicules voiture car moto',
  clothing: 'clothing clothes shoes vetements chaussures',
  home: 'home furniture maison meubles',
  building: 'building materials materiaux construction',
  agriculture: 'agriculture food alimentation',
  beauty: 'beauty beaute',
  books: 'books school livres ecole',
  business: 'business equipment equipement professionnel',
  free: 'free gratuit',
};

/** Items shown at a time; "Show more" adds as many again. */
export const MARKET_PAGE_SIZE = 24;
export const MAX_MARKET_PHOTOS = 5;
/** Saved items kept per member (users/{uid}/preferences/market, firestore.rules checks the same). */
export const MAX_SAVED_ITEMS = 100;

export const MARKET_CATEGORIES: readonly { key: string; label: string; icon: string }[] = [
  { key: 'phones', label: 'Phones', icon: 'smartphone' },
  { key: 'electronics', label: 'Electronics', icon: 'devices' },
  { key: 'vehicles', label: 'Vehicles', icon: 'directions_car' },
  { key: 'clothing', label: 'Clothing & shoes', icon: 'checkroom' },
  { key: 'home', label: 'Home & furniture', icon: 'chair' },
  { key: 'building', label: 'Building materials', icon: 'construction' },
  { key: 'agriculture', label: 'Agriculture & food', icon: 'agriculture' },
  { key: 'beauty', label: 'Beauty', icon: 'spa' },
  { key: 'books', label: 'Books & school', icon: 'menu_book' },
  { key: 'business', label: 'Business equipment', icon: 'store' },
  { key: 'free', label: 'Free', icon: 'volunteer_activism' },
];

/** A generic title per category, filled in on Sell when the category is chosen (the seller can change it). */
export const MARKET_DEFAULT_TITLES: Readonly<Record<string, string>> = {
  phones: 'Phone for sale',
  electronics: 'Electronics for sale',
  vehicles: 'Vehicle for sale',
  clothing: 'Clothes for sale',
  home: 'Furniture for sale',
  building: 'Building materials for sale',
  agriculture: 'Farm produce for sale',
  beauty: 'Beauty products for sale',
  books: 'Books for sale',
  business: 'Business equipment for sale',
  free: 'Free to give away',
};

/**
 * The title after the category changes: the new category's generic title when
 * the title is empty or still a generic one (in any language), else the
 * seller's own title unchanged.
 */
export function titleForCategory(title: string, category: string, translate: (text: string) => string = (t) => t): string {
  const current = title.trim();
  const generic = Object.values(MARKET_DEFAULT_TITLES).flatMap((t) => [t, translate(t)]);
  if (current && !generic.includes(current)) return title;
  const next = MARKET_DEFAULT_TITLES[category];
  return next ? translate(next) : title;
}

export const MARKET_CONDITIONS: readonly { key: MarketCondition; label: string }[] = [
  { key: 'new', label: 'Brand new' },
  { key: 'used', label: 'Used' },
];

/** What may not be sold (sellers accept it before their first item). */
export const PROHIBITED_ITEMS: readonly string[] = [
  'Weapons, ammunition and explosives',
  'Drugs and drug equipment',
  'Medicines, prescription products and medical devices',
  'Counterfeit goods and copies of brands',
  'Protected wildlife, ivory and animal parts',
  'Fake or official documents (diplomas, IDs, papers)',
  'Stolen goods',
  'Alcohol and tobacco',
  'Live animals',
  'Adult content and services',
];

export const MARKET_REPORT_REASONS: readonly { key: string; label: string }[] = [
  { key: 'scam', label: 'Scam or fraud' },
  { key: 'prohibited', label: 'Prohibited item' },
  { key: 'counterfeit', label: 'Counterfeit' },
  { key: 'stolen', label: 'Looks stolen' },
  { key: 'misleading', label: 'Wrong price, photos or description' },
  { key: 'minor-safety', label: 'Safety of a young person' },
  { key: 'spam', label: 'Spam' },
  { key: 'other', label: 'Something else' },
];

/** Safety tips shown on every item. */
export const SAFETY_TIPS: readonly string[] = [
  'Meet in a busy public place, in daylight, and bring someone with you.',
  'Check the item carefully before you pay.',
  'Never send Mobile Money or a deposit before you have seen the item.',
  'Zebron never asks you for payment, codes or passwords.',
];

export function marketCategory(key: string): { key: string; label: string; icon: string } {
  return MARKET_CATEGORIES.find((category) => category.key === key) ?? { key, label: key, icon: 'sell' };
}

export function reportReasonLabel(key: string): string {
  return MARKET_REPORT_REASONS.find((reason) => reason.key === key)?.label ?? key;
}

/** Given away: the Free category, or a price of 0 that is not "make an offer". */
export function isFree(item: Pick<MarketItem, 'category' | 'price' | 'negotiable'>): boolean {
  return item.category === 'free' || (item.price === 0 && !item.negotiable);
}

/**
 * The price as shown: "FCFA 25,000" / "25 000 FCFA", "Free", or the
 * translation key "Negotiable" when there is no price (the caller translates).
 */
export function priceText(item: Pick<MarketItem, 'category' | 'price' | 'negotiable' | 'currency'>, language: string): string {
  if (isFree(item)) return 'Free';
  if (item.price === 0) return 'Negotiable';
  return formatMoney(item.price, item.currency, language);
}

export interface MarketFilters {
  /** Two-letter code, or '' for every country. */
  country: string;
  /** A city (any spelling), or '' for the whole country. */
  city: string;
  category: string;
  text: string;
  minPrice: number | null;
  maxPrice: number | null;
  condition: '' | MarketCondition;
  delivery: boolean;
  sort: MarketSort;
  /** Vehicle filters: an item without vehicle details does not match them. */
  make: string;
  yearMin: number | null;
  yearMax: number | null;
  mileageMax: number | null;
  fuel: VehicleFuel | '';
  transmission: VehicleTransmission | '';
  customsCleared: boolean;
}

export const NO_FILTERS: MarketFilters = {
  country: '',
  city: '',
  category: '',
  text: '',
  minPrice: null,
  maxPrice: null,
  condition: '',
  delivery: false,
  sort: 'best',
  make: '',
  yearMin: null,
  yearMax: null,
  mileageMax: null,
  fuel: '',
  transmission: '',
  customsCleared: false,
};

/** Whether any vehicle filter is set. */
export function hasVehicleFilters(filters: MarketFilters): boolean {
  return !!(filters.make || filters.yearMin !== null || filters.yearMax !== null || filters.mileageMax !== null ||
    filters.fuel || filters.transmission || filters.customsCleared);
}

function matchesVehicle(item: Pick<MarketItem, 'vehicle'>, filters: MarketFilters): boolean {
  if (!hasVehicleFilters(filters)) return true;
  const v = item.vehicle;
  if (!v) return false;
  if (filters.make && normaliseText(v.make) !== normaliseText(filters.make)) return false;
  if (filters.yearMin !== null && v.year < filters.yearMin) return false;
  if (filters.yearMax !== null && v.year > filters.yearMax) return false;
  if (filters.mileageMax !== null && (v.mileage === null || v.mileage > filters.mileageMax)) return false;
  if (filters.fuel && v.fuel !== filters.fuel) return false;
  if (filters.transmission && v.transmission !== filters.transmission) return false;
  if (filters.customsCleared && v.customsCleared !== true) return false;
  return true;
}

/** Makes of the vehicles listed (for the Make filter), most items first. */
export function makeOptions(items: readonly MarketItem[]): string[] {
  const counts = new Map<string, { make: string; count: number }>();
  for (const item of items) {
    if (item.status !== 'active' || !item.vehicle) continue;
    const key = normaliseText(item.vehicle.make);
    const entry = counts.get(key) ?? { make: item.vehicle.make, count: 0 };
    entry.count++;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.make.localeCompare(b.make)).map((e) => e.make);
}

/** Whether every word typed begins one of the item's words ("tel" finds "telephone"). */
export function matchesText(item: Pick<MarketItem, 'words' | 'title'>, text: string): boolean {
  const typed = Array.from(new Set(searchWords(text))).slice(0, 6);
  if (!typed.length) return true;
  const own = item.words.length ? item.words : searchWords(item.title);
  return typed.every((word) => own.some((mine) => mine.startsWith(word)));
}

/** Same city, whatever the accents or case ("Yaoundé" = "yaounde"). */
export function sameCity(a: string, b: string): boolean {
  return !!a && normaliseText(a) === normaliseText(b);
}

/**
 * The items to show: filtered, the chosen city first, then the rest of the
 * country (or every country), newest first within each. Returns where the
 * other places start, so the page can put a heading there.
 */
export function browseItems<T extends MarketItem>(
  items: readonly T[],
  filters: MarketFilters,
): { items: T[]; elsewhereFrom: number; exact: boolean } {
  const minPrice = filters.minPrice ?? 0;
  const maxPrice = filters.maxPrice ?? Infinity;
  const matching = items.filter((item) => {
    if (item.status !== 'active') return false;
    if (filters.country && item.country !== filters.country) return false;
    if (filters.category === 'free' ? !isFree(item) : filters.category && item.category !== filters.category) return false;
    if (filters.condition && item.condition !== filters.condition) return false;
    if (filters.delivery && !item.delivery) return false;
    if ((filters.minPrice !== null || filters.maxPrice !== null) && (item.price < minPrice || item.price > maxPrice)) return false;
    return matchesVehicle(item, filters);
  });
  // Words typed: every word (or, when no item has them all, the closest), forgiving typos and synonyms.
  const found = searchItems(matching, filters.text);
  const score = new Map(found.items.map(({ item, score }) => [item.id, score]));
  const priceOf = (item: T) => (item.price > 0 ? item.price : isFree(item) ? 0 : Infinity);
  const order = (a: T, b: T): number => {
    if (filters.sort === 'price-asc') return priceOf(a) - priceOf(b) || b.listedAt - a.listedAt;
    if (filters.sort === 'price-desc') {
      const pa = priceOf(a) === Infinity ? -1 : priceOf(a);
      const pb = priceOf(b) === Infinity ? -1 : priceOf(b);
      return pb - pa || b.listedAt - a.listedAt;
    }
    if (filters.sort === 'best' && filters.text.trim()) return (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0) || b.listedAt - a.listedAt;
    return b.listedAt - a.listedAt;
  };
  const ordered = found.items.map(({ item }) => item).sort(order);
  if (!filters.city) return { items: ordered, elsewhereFrom: -1, exact: found.exact };
  const here = ordered.filter((item) => sameCity(item.city, filters.city));
  const elsewhere = ordered.filter((item) => !sameCity(item.city, filters.city));
  return { items: [...here, ...elsewhere], elsewhereFrom: elsewhere.length ? here.length : -1, exact: found.exact };
}

/** Cities with active items in a country ('' = all), most items first, in their most used spelling. */
export function cityOptions(items: readonly MarketItem[], country: string): { city: string; count: number }[] {
  const byKey = new Map<string, { spellings: Map<string, number>; count: number }>();
  for (const item of items) {
    if (item.status !== 'active' || (country && item.country !== country) || !item.city) continue;
    const key = normaliseText(item.city);
    const entry = byKey.get(key) ?? { spellings: new Map<string, number>(), count: 0 };
    entry.count++;
    entry.spellings.set(item.city, (entry.spellings.get(item.city) ?? 0) + 1);
    byKey.set(key, entry);
  }
  return [...byKey.values()]
    .map((entry) => ({ city: [...entry.spellings.entries()].sort((a, b) => b[1] - a[1])[0][0], count: entry.count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}

/** Countries with active items, the visitor's first, then most items. */
export function countryOptions(items: readonly MarketItem[], visitorCountry: string): { country: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) if (item.status === 'active' && item.country) counts.set(item.country, (counts.get(item.country) ?? 0) + 1);
  if (visitorCountry && !counts.has(visitorCountry)) counts.set(visitorCountry, 0);
  return [...counts.entries()]
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => (a.country === visitorCountry ? -1 : b.country === visitorCountry ? 1 : b.count - a.count));
}

/** How long ago, as a translation key and its number. */
export function postedAgo(listedAt: number, now: number): { key: string; n: number } {
  const minutes = Math.max(0, Math.floor((now - listedAt) / 60000));
  if (minutes < 1) return { key: 'Just now', n: 0 };
  if (minutes < 60) return { key: '{n} min ago', n: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { key: '{n} h ago', n: hours };
  const days = Math.floor(hours / 24);
  return { key: days === 1 ? 'Yesterday' : '{n} days ago', n: days };
}

/** Days left before an item expires (0 once it has). */
export function daysLeft(expiresAt: number | null, now: number): number {
  return expiresAt === null ? 0 : Math.max(0, Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000)));
}

/** Renew opens 7 days before the end (as canRenew in market-items-policy.ts). */
export function canRenew(item: Pick<MarketItem, 'status' | 'expiresAt'>, now: number): boolean {
  if (item.status === 'expired') return true;
  if (item.status !== 'active' && item.status !== 'paused') return false;
  return (item.expiresAt ?? 0) - now <= 7 * 24 * 60 * 60 * 1000;
}

export function itemUrl(origin: string, id: string): string {
  return `${origin}/market/${id}`;
}

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** The message "Is this still available?" sends (in the buyer's language). */
export function availableMessage(item: Pick<MarketItem, 'id' | 'title'>, origin: string, t: Translate): string {
  return t('Hello, is this still available? "{title}" {url}', { title: item.title, url: itemUrl(origin, item.id) });
}

/** The first message Message puts in the box (not sent). */
export function contactMessage(item: Pick<MarketItem, 'id' | 'title'>, origin: string, t: Translate): string {
  return t('Hello, I am interested in "{title}": {url}', { title: item.title, url: itemUrl(origin, item.id) });
}

/** Make an offer: "Would you take 20 000 FCFA for …?". */
export function offerMessage(
  item: Pick<MarketItem, 'id' | 'title' | 'currency'>,
  amount: number,
  language: string,
  origin: string,
  t: Translate,
): string {
  return t('Hello, would you take {amount} for "{title}"? {url}', {
    amount: formatMoney(Math.round(amount), item.currency, language),
    title: item.title,
    url: itemUrl(origin, item.id),
  });
}

/** WhatsApp share link: title, price and the item's address (WhatsApp builds the preview). */
export function whatsappShareUrl(title: string, price: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${title} · ${price}\n${url}`)}`;
}

/** The saved item ids from users/{uid}/preferences/market, cleaned. */
export function readSaved(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [];
  return Array.from(new Set(list.filter((id): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id)))).slice(
    0,
    MAX_SAVED_ITEMS,
  );
}

/** Saved ids after a heart tap: newest first, at most MAX_SAVED_ITEMS. */
export function toggleSaved(saved: readonly string[], id: string): string[] {
  return saved.includes(id) ? saved.filter((s) => s !== id) : [id, ...saved].slice(0, MAX_SAVED_ITEMS);
}

/** An item from the list copy (/api/market) or a Firestore document turned plain (dates in ms). */
export function readMarketItem(id: string, data: Record<string, unknown>): MarketItem {
  const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
  const str = (value: unknown) => (typeof value === 'string' ? value : '');
  const photos = (Array.isArray(data['photos']) ? data['photos'] : [])
    .map((p) => (p ?? {}) as Record<string, unknown>)
    .filter((p) => typeof p['url'] === 'string' && /^https:\/\//.test(p['url'] as string))
    .map((p) => ({ url: str(p['url']), path: str(p['path']), width: Number(p['width']) || 0, height: Number(p['height']) || 0 }))
    .slice(0, MAX_MARKET_PHOTOS);
  const company = data['company'] as Record<string, unknown> | null | undefined;
  return {
    id,
    title: str(data['title']),
    category: str(data['category']),
    description: str(data['description']),
    price: num(data['price']) ?? 0,
    negotiable: data['negotiable'] === true,
    currency: str(data['currency']) || 'XAF',
    condition: data['condition'] === 'new' ? 'new' : 'used',
    country: str(data['country']),
    city: str(data['city']),
    neighbourhood: str(data['neighbourhood']),
    delivery: data['delivery'] === true,
    vehicle: readVehicle(data['vehicle']),
    photos,
    sellerId: str(data['sellerId']),
    sellerName: str(data['sellerName']),
    sellerPhotoUrl: str(data['sellerPhotoUrl']),
    sellerSince: num(data['sellerSince']),
    sellerEmailVerified: data['sellerEmailVerified'] === true,
    company:
      company && typeof company['id'] === 'string'
        ? {
            id: str(company['id']),
            name: str(company['name']),
            slug: str(company['slug']),
            logoUrl: str(company['logoUrl']),
            verified: company['verified'] === true,
          }
        : null,
    sellerRating: toRating(data['sellerRating']),
    status: (['active', 'paused', 'sold', 'expired', 'hidden'].includes(str(data['status'])) ? data['status'] : 'paused') as MarketStatus,
    words: Array.isArray(data['words']) ? data['words'].filter((w): w is string => typeof w === 'string') : [],
    reportCount: num(data['reportCount']) ?? 0,
    listedAt: num(data['listedAt']) ?? 0,
    expiresAt: num(data['expiresAt']),
    updatedAt: num(data['updatedAt']),
  };
}

/** What Messages shows about the item the buyer wrote from (a copy: no reads to show it). */
export function chatItemFrom(item: Pick<MarketItem, 'id' | 'title' | 'price' | 'currency' | 'photos' | 'sellerId'>): ChatItemRef {
  return {
    kind: 'market',
    id: item.id,
    title: item.title.slice(0, 200),
    price: item.price > 0 ? item.price : 0,
    currency: item.currency,
    photoUrl: item.photos[0]?.url ?? '',
    sellerId: item.sellerId,
  };
}

/**
 * A seller's shop: the active items of a member (sold as themselves, not
 * under a company page) or of a company page (by slug), newest first.
 */
export function shopItems<T extends MarketItem>(items: readonly T[], kind: 'member' | 'company', key: string): T[] {
  return items
    .filter((item) => item.status === 'active' && (kind === 'company' ? item.company?.slug === key : item.sellerId === key && !item.company))
    .sort((a, b) => b.listedAt - a.listedAt);
}

/**
 * "From sellers you follow": newest active items of followed members and
 * company pages, in the chosen country ('' = every country), at most `max`.
 */
export function followedItems<T extends MarketItem>(
  items: readonly T[],
  followed: { members: ReadonlySet<string>; companies: ReadonlySet<string> },
  country: string,
  max = 12,
): T[] {
  if (!followed.members.size && !followed.companies.size) return [];
  return items
    .filter(
      (item) =>
        item.status === 'active' &&
        (!country || item.country === country) &&
        (item.company ? followed.companies.has(item.company.slug) : followed.members.has(item.sellerId)),
    )
    .sort((a, b) => b.listedAt - a.listedAt)
    .slice(0, max);
}

/** Where a seller's shop is: the company page's shop, or the member's. */
export function shopRoute(item: Pick<MarketItem, 'sellerId' | 'company'>): string[] {
  return item.company?.slug ? ['/market/company', item.company.slug] : ['/market/seller', item.sellerId];
}
