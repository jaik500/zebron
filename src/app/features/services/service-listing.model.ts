import { formatMoney } from '../../core/country/money';

/**
 * Services marketplace (network plan 3a). A listing is written only by the
 * callable serviceListingAction (functions/src/service-listings.ts), which
 * checks it with service-listings-policy.ts; keep the lists below in step
 * with SERVICE_CATEGORIES and SERVICE_MODES there.
 */

export type ServiceMode = 'remote' | 'onsite' | 'both';
export type ServiceStatus = 'published' | 'paused';

export interface ServiceListing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhotoUrl: string;
  sellerUnder18: boolean;
  title: string;
  category: string;
  description: string;
  country: string;
  city: string;
  mode: ServiceMode;
  price: number;
  currency: string;
  deliveryDays: number;
  languages: string[];
  portfolio: string[];
  status: ServiceStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

/** Categories (key, English label, icon); labels are translated with the t pipe. */
export const SERVICE_CATEGORIES: readonly { key: string; label: string; icon: string }[] = [
  { key: 'software', label: 'Software development', icon: 'code' },
  { key: 'design', label: 'Design', icon: 'palette' },
  { key: 'marketing', label: 'Digital marketing', icon: 'campaign' },
  { key: 'writing', label: 'Writing and translation', icon: 'translate' },
  { key: 'engineering', label: 'Engineering and architecture', icon: 'architecture' },
  { key: 'business', label: 'Business services', icon: 'business_center' },
  { key: 'tutoring', label: 'Education and tutoring', icon: 'school' },
  { key: 'photo-video', label: 'Photo and video', icon: 'photo_camera' },
  { key: 'construction', label: 'Construction trades', icon: 'construction' },
];

export const SERVICE_MODES: readonly { key: ServiceMode; label: string }[] = [
  { key: 'remote', label: 'Remote' },
  { key: 'onsite', label: 'On site' },
  { key: 'both', label: 'Remote or on site' },
];

export function categoryOf(key: string): { key: string; label: string; icon: string } {
  return SERVICE_CATEGORIES.find((category) => category.key === key) ?? { key, label: key, icon: 'work_outline' };
}

export function modeLabel(mode: string): string {
  return SERVICE_MODES.find((item) => item.key === mode)?.label ?? mode;
}

/** "From 15 000 FCFA" style starting price ("Free" at 0 is left to the caller). */
export function listingPrice(listing: Pick<ServiceListing, 'price' | 'currency'>, language: string): string {
  return formatMoney(listing.price, listing.currency, language);
}

/** The message a buyer's Contact button puts in the box (they can change it before sending). */
export function contactMessage(listing: Pick<ServiceListing, 'id' | 'title'>, origin: string): string {
  return `Hello, I'm interested in your service "${listing.title}": ${origin}/services/${listing.id}`;
}

/**
 * Listings for the directory: the visitor's country first, then the rest,
 * newest first within each (stable sort keeps the query's order).
 */
export function countryFirst<T extends Pick<ServiceListing, 'country'>>(listings: readonly T[], country: string): T[] {
  return [...listings.filter((l) => l.country === country), ...listings.filter((l) => l.country !== country)];
}
