import { Injectable, signal } from '@angular/core';
import {
  DocumentData,
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { firebaseFunctions, firestore } from '../../core/services/firebase-config';
import { firebaseStorage } from '../../core/services/firebase-storage';
import { fitWithin } from '../community/components/post-attachments/post-attachments';
import { MarketItem, MarketPhoto, readMarketItem, readSaved, toggleSaved } from './market.model';

/** The list copy is kept this long during a visit (the server keeps its own for 5 minutes). */
const VISIT_CACHE_MS = 5 * 60 * 1000;
export const MARKET_URL = '/api/market';
/** Stored photos: at most this many pixels a side, aimed at about 150 KB. */
export const MARKET_PHOTO_SIDE = 1080;
export const MARKET_PHOTO_TARGET_BYTES = 180 * 1024;
/** storage.rules refuses bigger files. */
export const MARKET_PHOTO_MAX_BYTES = 400 * 1024;

export interface MarketReport {
  id: string;
  reason: string;
  details: string;
  reporterId: string;
  createdAt: Date | null;
}

export interface MarketSeller {
  /** A date of birth is saved (serviceSellers/{uid}, shared with Services). */
  hasBirthDate: boolean;
  /** 18 or older. */
  adult: boolean;
  /** Accepted the prohibited items list. */
  accepted: boolean;
  country: string;
}

export interface MarketItemInput {
  id: string;
  title: string;
  category: string;
  description: string;
  price: number;
  negotiable: boolean;
  currency: string;
  condition: string;
  country: string;
  city: string;
  neighbourhood: string;
  delivery: boolean;
  photos: MarketPhoto[];
  companyId?: string;
  /** Category Vehicles. */
  vehicle?: Record<string, unknown>;
}

/** Firestore Timestamps to ms, so readMarketItem reads documents and the list copy alike. */
function plain(data: DocumentData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) out[key] = value instanceof Timestamp ? value.toMillis() : value;
  return out;
}

function ageInYears(birth: Date, now: Date): number {
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  if (now.getUTCMonth() < birth.getUTCMonth() || (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())) age--;
  return age;
}

/** Someone who wrote to the seller about an item. */
export interface MarketBuyer {
  id: string;
  name: string;
}

/**
 * Market data (network plan 6a). The list comes from the server copy
 * /api/market (one download, filtered in the browser); an item page reads
 * one document (or nothing, when the list handed it over); writes go
 * through the callables marketItemAction and reportMarketItem.
 */
@Injectable({ providedIn: 'root' })
export class MarketService {
  private readonly items = collection(firestore, 'marketItems');
  private current: { at: number; load: Promise<MarketItem[]> } | null = null;
  private readonly known = new Map<string, MarketItem>();

  /** Saved item ids of the signed-in member (null until loaded). */
  readonly saved = signal<string[] | null>(null);
  private savedFor = '';

  /** Every active item, newest first: one download per 5 minutes of a visit. */
  list(): Promise<MarketItem[]> {
    if (!this.current || Date.now() - this.current.at > VISIT_CACHE_MS) {
      const load = this.fetchList().then((items) => {
        items.forEach((item) => this.known.set(item.id, item));
        return items;
      });
      this.current = { at: Date.now(), load };
      load.catch(() => (this.current = null));
    }
    return this.current.load;
  }

  /** Forget the list copy (after the member lists, changes or removes an item). */
  refresh(): void {
    this.current = null;
  }

  private async fetchList(): Promise<MarketItem[]> {
    try {
      const response = await fetch(MARKET_URL, { headers: { accept: 'application/json' } });
      if (response.ok) {
        const raw = (await response.json()) as { items?: (Record<string, unknown> & { id: string })[] };
        if (Array.isArray(raw.items)) return raw.items.map((item) => readMarketItem(String(item.id), item));
      }
    } catch {
      // Offline, or ng serve without credentials: Firestore below.
    }
    const snapshot = await getDocs(query(this.items, where('status', '==', 'active'), orderBy('listedAt', 'desc'), limit(200)));
    const now = Date.now();
    return snapshot.docs.map((d) => readMarketItem(d.id, plain(d.data()))).filter((item) => !item.expiresAt || item.expiresAt > now);
  }

  /** The list's copy of an item (first photo only, no description), if it has one. */
  preview(id: string): MarketItem | null {
    return this.known.get(id) ?? null;
  }

  /** One item: active or sold, or the caller's own; null when not readable, undefined when the read failed. */
  async get(id: string): Promise<MarketItem | null | undefined> {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
    try {
      const snapshot = await getDoc(doc(this.items, id));
      return snapshot.exists() ? readMarketItem(snapshot.id, plain(snapshot.data())) : null;
    } catch (error) {
      // Not readable (paused, expired or hidden, someone else's): not found. Anything else (offline): undefined.
      return (error as { code?: string })?.code === 'permission-denied' ? null : undefined;
    }
  }

  /** The seller's own items, any status. */
  async mine(userId: string): Promise<MarketItem[]> {
    const snapshot = await getDocs(query(this.items, where('sellerId', '==', userId), orderBy('updatedAt', 'desc'), limit(250)));
    return snapshot.docs.map((d) => readMarketItem(d.id, plain(d.data())));
  }

  /**
   * Items for sale on a profile or company page: a member's active items
   * (sold as themselves) or a company page's, newest first. Equality filters
   * only, so no composite index; at most `max` + 1 reads (the extra tells
   * whether there are more).
   */
  async forSale(kind: 'member' | 'company', key: string, max = 6): Promise<{ items: MarketItem[]; more: boolean }> {
    const field = kind === 'company' ? 'company.slug' : 'sellerId';
    const snapshot = await getDocs(query(this.items, where(field, '==', key), where('status', '==', 'active'), limit(kind === 'member' ? 3 * max : max + 1)));
    const now = Date.now();
    const items = snapshot.docs
      .map((d) => readMarketItem(d.id, plain(d.data())))
      .filter((item) => (kind === 'company' || !item.company) && (!item.expiresAt || item.expiresAt > now))
      .sort((a, b) => b.listedAt - a.listedAt);
    return { items: items.slice(0, max), more: items.length > max };
  }

  /** A new item id (photos are uploaded under it before the item is saved). */
  newId(): string {
    return doc(this.items).id;
  }

  /** The member's seller statement (shared with Services). */
  async seller(userId: string): Promise<MarketSeller> {
    const snapshot = await getDoc(doc(firestore, 'serviceSellers', userId));
    const birth = snapshot.get('birthDate');
    const birthDate = birth instanceof Timestamp ? birth.toDate() : null;
    return {
      hasBirthDate: !!birthDate,
      adult: !!birthDate && ageInYears(birthDate, new Date()) >= 18,
      accepted: Number(snapshot.get('marketRulesVersion') ?? 0) >= 1,
      country: String(snapshot.get('country') ?? ''),
    };
  }

  /** Accept the prohibited items list (and give a date of birth when none is saved yet). */
  async acceptRules(birth?: { birthDate: string; country: string }): Promise<void> {
    await this.call({ action: 'seller', accept: true, ...(birth ?? {}) });
  }

  async save(input: MarketItemInput): Promise<string> {
    const id = (await this.call<{ id: string }>({ action: 'save', ...input })).data.id;
    this.refresh();
    return id;
  }

  async setStatus(id: string, status: 'active' | 'paused' | 'sold'): Promise<void> {
    await this.call({ action: 'status', id, status });
    this.refresh();
  }

  /** Who wrote to the seller about a sold item; empty once the buyer is named. */
  async buyers(id: string): Promise<MarketBuyer[]> {
    return (await this.call<{ buyers: MarketBuyer[] }>({ action: 'buyers', id })).data.buyers;
  }

  async nameBuyer(id: string, buyerId: string): Promise<void> {
    await this.call({ action: 'buyer', id, buyerId });
  }

  async renew(id: string): Promise<number> {
    const result = await this.call<{ expiresAt: number }>({ action: 'renew', id });
    this.refresh();
    return result.data.expiresAt;
  }

  async remove(id: string): Promise<void> {
    await this.call({ action: 'delete', id });
    this.known.delete(id);
    this.refresh();
  }

  /** Report this item: true when it is now hidden until review. */
  async report(id: string, reason: string, details: string): Promise<boolean> {
    const call = httpsCallable<Record<string, unknown>, { hidden: boolean }>(firebaseFunctions, 'reportMarketItem');
    return (await call({ id, reason, details })).data.hidden;
  }

  // ----- Saved items (users/{uid}/preferences/market) -----

  /** Loads the member's saved ids once per member (one read). */
  async loadSaved(userId: string): Promise<string[]> {
    if (this.savedFor === userId && this.saved()) return this.saved()!;
    this.savedFor = userId;
    try {
      const snapshot = await getDoc(doc(firestore, 'users', userId, 'preferences', 'market'));
      this.saved.set(readSaved(snapshot.get('saved')));
    } catch {
      this.saved.set([]);
    }
    return this.saved()!;
  }

  /** Heart: saves or unsaves an item; returns whether it is now saved. */
  async toggleSaved(userId: string, id: string): Promise<boolean> {
    const before = await this.loadSaved(userId);
    const after = toggleSaved(before, id);
    this.saved.set(after);
    try {
      await setDoc(doc(firestore, 'users', userId, 'preferences', 'market'), { saved: after, updatedAt: serverTimestamp() });
    } catch (error) {
      this.saved.set(before);
      throw error;
    }
    return after.includes(id);
  }

  // ----- Photos -----

  /**
   * Shrinks a picked photo in the browser: at most 1080 px a side, WebP
   * (JPEG where WebP is missing), about 150 KB; camera data such as the
   * place it was taken is left out.
   */
  async preparePhoto(file: File): Promise<{ blob: Blob; width: number; height: number; previewUrl: string }> {
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) throw new Error('Choose a JPEG, PNG or WebP photo.');
    if (file.size > 20 * 1024 * 1024) throw new Error('Choose a photo smaller than 20 MB.');
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      throw new Error('This photo could not be opened. Try another one.');
    }
    try {
      for (const [side, quality] of [
        [MARKET_PHOTO_SIDE, 0.8],
        [MARKET_PHOTO_SIDE, 0.65],
        [800, 0.65],
      ] as const) {
        const size = fitWithin(bitmap.width, bitmap.height, side);
        const canvas = document.createElement('canvas');
        canvas.width = size.width;
        canvas.height = size.height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('This browser could not prepare the photo.');
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap, 0, 0, size.width, size.height);
        const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
        let blob = await toBlob('image/webp');
        if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg');
        if (!blob) throw new Error('This browser could not prepare the photo.');
        if (blob.size <= MARKET_PHOTO_TARGET_BYTES || (side === 800 && blob.size <= MARKET_PHOTO_MAX_BYTES)) {
          return { blob, width: size.width, height: size.height, previewUrl: URL.createObjectURL(blob) };
        }
      }
      throw new Error('This photo is too large even after shrinking it.');
    } finally {
      bitmap.close();
    }
  }

  /** A saved photo as a file, so the photo editor can open it (needs the website's address in storage.cors.json). */
  async storedPhotoFile(url: string): Promise<File> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Photo not downloaded (${response.status}).`);
    const blob = await response.blob();
    return new File([blob], 'photo', { type: blob.type });
  }

  /** Uploads a prepared photo to marketItems/{uid}/{itemId}/ (storage.rules). */
  async uploadPhoto(userId: string, itemId: string, photo: { blob: Blob; width: number; height: number }, index: number): Promise<MarketPhoto> {
    const extension = photo.blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `marketItems/${userId}/${itemId}/photo-${Date.now()}-${index}.${extension}`;
    const fileRef = ref(firebaseStorage, path);
    await uploadBytes(fileRef, photo.blob, { contentType: photo.blob.type, cacheControl: 'public, max-age=31536000' });
    return { url: await getDownloadURL(fileRef), path, width: photo.width, height: photo.height };
  }

  /** Best effort (photos uploaded for an item that was never saved). */
  async removePhotos(photos: readonly Pick<MarketPhoto, 'path'>[]): Promise<void> {
    await Promise.all(photos.map((photo) => deleteObject(ref(firebaseStorage, photo.path)).catch(() => undefined)));
  }

  // ----- The member's city -----

  /** The city on the member's profile (communityProfiles/{uid}.city), once per visit. */
  async profileCity(userId: string): Promise<{ city: string; country: string }> {
    try {
      const snapshot = await getDoc(doc(firestore, 'communityProfiles', userId));
      return { city: String(snapshot.get('city') ?? '').trim(), country: String(snapshot.get('currentCountry') ?? '') };
    } catch {
      return { city: '', country: '' };
    }
  }

  // ----- Platform administrators (Admin → Market) -----

  /** Items with open reports, then hidden ones (two queries, 50 each). */
  async forReview(): Promise<MarketItem[]> {
    const [reported, hidden] = await Promise.all([
      getDocs(query(this.items, where('reportCount', '>', 0), orderBy('reportCount', 'desc'), limit(50))),
      getDocs(query(this.items, where('status', '==', 'hidden'), limit(50))),
    ]);
    const seen = new Set<string>();
    return [...reported.docs, ...hidden.docs]
      .map((d) => readMarketItem(d.id, plain(d.data())))
      .filter((item) => !seen.has(item.id) && !!seen.add(item.id));
  }

  async reports(itemId: string): Promise<MarketReport[]> {
    const snapshot = await getDocs(
      query(collection(firestore, 'marketReports'), where('itemId', '==', itemId), where('status', '==', 'open'), limit(50)),
    );
    return snapshot.docs.map((d) => {
      const created = d.get('createdAt');
      return {
        id: d.id,
        reason: String(d.get('reason') ?? ''),
        details: String(d.get('details') ?? ''),
        reporterId: String(d.get('reporterId') ?? ''),
        createdAt: created instanceof Timestamp ? created.toDate() : null,
      };
    });
  }

  async moderate(id: string, action: 'hide' | 'restore' | 'dismiss' | 'delete'): Promise<void> {
    await httpsCallable(firebaseFunctions, 'moderateMarketItem')({ id, action });
    this.refresh();
  }

  private call<T = unknown>(data: Record<string, unknown>) {
    return httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'marketItemAction')(data);
  }
}
