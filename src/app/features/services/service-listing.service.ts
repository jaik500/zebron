import { Injectable } from '@angular/core';
import {
  DocumentData,
  DocumentSnapshot,
  QueryDocumentSnapshot,
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions, firestore } from '../../core/services/firebase-config';
import { toRating } from '../../shared/reviews/review.model';
import { ServiceListing, ServiceStatus } from './service-listing.model';

/** How many listings /services loads (3b adds search and paging). */
export const SERVICES_SHOWN = 60;

export interface ServiceReport {
  id: string;
  reason: string;
  details: string;
  reporterId: string;
  createdAt: Date | null;
}

export interface ListingInput {
  id?: string;
  title: string;
  category: string;
  description: string;
  country: string;
  city: string;
  mode: string;
  price: number;
  currency: string;
  deliveryDays: number;
  languages: string[];
  portfolio: string[];
}

function toDate(value: unknown): Date | null {
  return value instanceof Timestamp ? value.toDate() : null;
}

function fromSnapshot(snapshot: DocumentSnapshot<DocumentData> | QueryDocumentSnapshot<DocumentData>): ServiceListing {
  const data = snapshot.data() ?? {};
  const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
  return {
    id: snapshot.id,
    sellerId: String(data['sellerId'] ?? ''),
    sellerName: String(data['sellerName'] ?? ''),
    sellerPhotoUrl: String(data['sellerPhotoUrl'] ?? ''),
    sellerUnder18: data['sellerUnder18'] === true,
    title: String(data['title'] ?? ''),
    category: String(data['category'] ?? ''),
    description: String(data['description'] ?? ''),
    country: String(data['country'] ?? ''),
    city: String(data['city'] ?? ''),
    mode: (data['mode'] ?? 'remote') as ServiceListing['mode'],
    price: Number(data['price'] ?? 0),
    currency: String(data['currency'] ?? 'XAF'),
    deliveryDays: Number(data['deliveryDays'] ?? 0),
    languages: list(data['languages']),
    portfolio: list(data['portfolio']),
    status: (data['status'] ?? 'paused') as ServiceStatus,
    reportCount: Number(data['reportCount'] ?? 0),
    rating: toRating(data['rating']),
    createdAt: toDate(data['createdAt']),
    updatedAt: toDate(data['updatedAt']),
  };
}

/**
 * Services marketplace data (network plan 3a). Reads go straight to
 * Firestore (serviceListings: published ones for everyone, the seller's own;
 * serviceSellers/{uid}: the seller only); writes go through the callable
 * serviceListingAction.
 */
@Injectable({ providedIn: 'root' })
export class ServiceListingService {
  private readonly listings = collection(firestore, 'serviceListings');

  /** The newest published listings: one query. */
  async latest(): Promise<ServiceListing[]> {
    const snapshot = await getDocs(
      query(this.listings, where('status', '==', 'published'), orderBy('createdAt', 'desc'), limit(SERVICES_SHOWN)),
    );
    return snapshot.docs.map(fromSnapshot);
  }

  /** One listing (published, or the caller's own), or null. */
  async get(id: string): Promise<ServiceListing | null> {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
    try {
      const snapshot = await getDoc(doc(this.listings, id));
      return snapshot.exists() ? fromSnapshot(snapshot) : null;
    } catch {
      return null; // a paused listing of someone else: not readable
    }
  }

  /** The seller's own listings, any status. */
  async mine(userId: string): Promise<ServiceListing[]> {
    const snapshot = await getDocs(
      query(this.listings, where('sellerId', '==', userId), orderBy('updatedAt', 'desc'), limit(20)),
    );
    return snapshot.docs.map(fromSnapshot);
  }

  /** Whether the member has given their date of birth (serviceSellers/{uid}), and if they are under 18. */
  async seller(userId: string): Promise<{ under18: boolean; country: string } | null> {
    const snapshot = await getDoc(doc(firestore, 'serviceSellers', userId));
    if (!snapshot.exists()) return null;
    const birth = snapshot.get('birthDate');
    const birthDate = birth instanceof Timestamp ? birth.toDate() : null;
    return { under18: birthDate ? ageInYears(birthDate, new Date()) < 18 : false, country: String(snapshot.get('country') ?? '') };
  }

  async saveSeller(birthDate: string, country: string): Promise<{ under18: boolean }> {
    return (await this.call<{ under18: boolean }>({ action: 'seller', birthDate, country })).data;
  }

  async save(input: ListingInput): Promise<string> {
    return (await this.call<{ id: string }>({ action: 'save', ...input })).data.id;
  }

  async setStatus(id: string, status: ServiceStatus): Promise<void> {
    await this.call({ action: 'status', id, status });
  }

  async remove(id: string): Promise<void> {
    await this.call({ action: 'delete', id });
  }

  /** Report this service (signed in): true when it is now hidden until review. */
  async report(id: string, reason: string, details: string): Promise<boolean> {
    const call = httpsCallable<Record<string, unknown>, { hidden: boolean }>(firebaseFunctions, 'reportServiceListing');
    return (await call({ id, reason, details })).data.hidden;
  }

  // ----- Platform administrators (Admin → Services) -----

  /** Listings with open reports, then hidden ones (two queries, 50 each). */
  async forReview(): Promise<ServiceListing[]> {
    const [reported, hidden] = await Promise.all([
      getDocs(query(this.listings, where('reportCount', '>', 0), orderBy('reportCount', 'desc'), limit(50))),
      getDocs(query(this.listings, where('status', '==', 'hidden'), limit(50))),
    ]);
    const seen = new Set<string>();
    return [...reported.docs, ...hidden.docs].map(fromSnapshot).filter((l) => !seen.has(l.id) && !!seen.add(l.id));
  }

  /** A listing's open reports. */
  async reports(listingId: string): Promise<ServiceReport[]> {
    const snapshot = await getDocs(
      query(collection(firestore, 'serviceReports'), where('listingId', '==', listingId), where('status', '==', 'open'), limit(50)),
    );
    return snapshot.docs.map((d) => ({
      id: d.id,
      reason: String(d.get('reason') ?? ''),
      details: String(d.get('details') ?? ''),
      reporterId: String(d.get('reporterId') ?? ''),
      createdAt: toDate(d.get('createdAt')),
    }));
  }

  async moderate(id: string, action: 'hide' | 'restore' | 'dismiss' | 'delete'): Promise<void> {
    await httpsCallable(firebaseFunctions, 'moderateServiceListing')({ id, action });
  }

  private call<T = unknown>(data: Record<string, unknown>) {
    return httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'serviceListingAction')(data);
  }
}

/** Whole years (same rule as the server's ageInYears). */
export function ageInYears(birth: Date, now: Date): number {
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  if (now.getUTCMonth() < birth.getUTCMonth() || (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())) {
    age--;
  }
  return age;
}
