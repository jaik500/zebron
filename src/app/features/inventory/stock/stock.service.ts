import { Injectable, inject } from '@angular/core';
import {
  QueryDocumentSnapshot,
  collection,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  where,
} from 'firebase/firestore';

import { firebaseAuth } from '../../../core/services/firebase-config';
import { searchTerm } from '../inventory-model';
import { InventoryService } from '../inventory.service';
import { parseScan } from '../scan/scan-code';
import type { CountLine, CountResult, Movement, StockCount, StockItem, StockProduct, StockSummary, Transfer } from './stock-model';
import { COUNT_PAGE_LINES } from './stock-model';
import { amount, list, millis, text, toCount, toItem, toProduct, toTransfer } from './stock-records';

export type Page<T> = { items: T[]; last: QueryDocumentSnapshot | null };
/** An item with its stock at each location. */
export interface ItemStock {
  item: StockItem;
  products: StockProduct[];
}

const PAGE = 50;
/** "All locations" reads each item's product at every location, so fewer at a time. */
const ALL_PAGE = 20;

/**
 * Reads of stock: straight from the zebron-pos database, a page at a time,
 * never listened to. Totals come from the morning summaries, not from reading
 * every product. Changes go through inventoryAction; only the pages of a
 * count are written here (rules allow the counting person's own).
 */
@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly inventory = inject(InventoryService);

  private tenant() {
    return doc(this.inventory.database(), 'tenants', this.inventory.organizationId());
  }
  private products(storeId: string) {
    return collection(this.tenant(), 'stores', storeId, 'products');
  }

  private async page<T>(read: ReturnType<typeof query>, size: number, map: (item: QueryDocumentSnapshot) => T): Promise<Page<T>> {
    const snapshot = await getDocs(read);
    const docs = snapshot.docs as QueryDocumentSnapshot[];
    return { items: docs.map(map), last: docs.length === size ? (docs.at(-1) ?? null) : null };
  }

  /** The stock of one location by name. */
  atLocation(storeId: string, category: string, after: QueryDocumentSnapshot | null): Promise<Page<StockProduct>> {
    return this.page(
      query(this.products(storeId), ...(category ? [where('category', '==', category)] : []), orderBy('sortName'), ...(after ? [startAfter(after)] : []), limit(PAGE)),
      PAGE,
      (item) => toProduct(storeId, item.id, item.data()),
    );
  }

  /** Every product of a location, also those not linked to the catalogue: for counting and linking. */
  async wholeLocation(storeId: string): Promise<StockProduct[]> {
    const snapshot = await getDocs(this.products(storeId));
    return snapshot.docs.map((item) => toProduct(storeId, item.id, item.data())).sort((a, b) => a.name.localeCompare(b.name));
  }

  async productsById(storeId: string, ids: string[]): Promise<StockProduct[]> {
    const groups = Array.from({ length: Math.ceil(ids.length / 30) }, (_, index) => ids.slice(index * 30, (index + 1) * 30));
    const found = await Promise.all(groups.map((group) => getDocs(query(this.products(storeId), where(documentId(), 'in', group)))));
    return found.flatMap((snapshot) => snapshot.docs.map((item) => toProduct(storeId, item.id, item.data()))).sort((a, b) => a.name.localeCompare(b.name));
  }

  async product(storeId: string, id: string): Promise<StockProduct | null> {
    const snapshot = await getDoc(doc(this.products(storeId), id));
    return snapshot.exists() ? toProduct(storeId, snapshot.id, snapshot.data()) : null;
  }

  /** Items of the stock catalogue whose name, code or category begins with what was typed. */
  async items(search: string, after: QueryDocumentSnapshot | null = null, size = ALL_PAGE): Promise<Page<StockItem>> {
    const term = searchTerm(search);
    return this.page(
      query(
        collection(this.tenant(), 'items'),
        where('kind', '==', 'stock'),
        ...(term ? [where('search', 'array-contains', term)] : []),
        orderBy('sortName'),
        ...(after ? [startAfter(after)] : []),
        limit(size),
      ),
      size,
      (item) => toItem(item.id, item.data()),
    );
  }

  async allItems(): Promise<StockItem[]> {
    const snapshot = await getDocs(query(collection(this.tenant(), 'items'), where('kind', '==', 'stock')));
    return snapshot.docs.map((item) => toItem(item.id, item.data()));
  }

  async item(id: string): Promise<StockItem | null> {
    const snapshot = await getDoc(doc(this.tenant(), 'items', id));
    return snapshot.exists() && snapshot.get('kind') === 'stock' ? toItem(snapshot.id, snapshot.data()) : null;
  }

  /** The products of items at every location that has them. */
  async everywhere(items: StockItem[]): Promise<ItemStock[]> {
    const byStore = new Map<string, string[]>();
    for (const item of items) for (const [storeId, productId] of Object.entries(item.stocked)) byStore.set(storeId, [...(byStore.get(storeId) ?? []), productId]);
    const products = (await Promise.all([...byStore].map(([storeId, ids]) => this.productsById(storeId, ids)))).flat();
    return items.map((item) => ({ item, products: products.filter((product) => item.stocked[product.storeId] === product.id) }));
  }

  /** An item of stock by a scanned or typed code (tag, QR link or barcode). */
  async byCode(code: string): Promise<StockItem | null> {
    const found = await this.inventory.lookup(code);
    return found.kind === 'stock' ? found.item : null;
  }

  /** Low stock at a location: from the open signals, then those products only. */
  async low(storeId: string): Promise<StockProduct[]> {
    const signals = await getDocs(query(collection(this.tenant(), 'signals'), where('storeId', '==', storeId), where('open', '==', true), limit(300)));
    return this.productsById(storeId, signals.docs.map((item) => text(item.get('productId'))));
  }

  async summaries(): Promise<StockSummary[]> {
    const snapshot = await getDocs(collection(this.tenant(), 'summaries'));
    return snapshot.docs.map((item) => ({ ...(item.data() as StockSummary), storeId: item.id, categories: list<string>(item.get('categories')), at: millis(item.get('at')) }));
  }

  async onTheWay(): Promise<number> {
    return (await getCountFromServer(query(collection(this.tenant(), 'transfers'), where('status', '==', 'sent')))).data().count;
  }

  /** The ledger of a product at a location, newest first (managers). */
  movements(storeId: string, productId: string, after: QueryDocumentSnapshot | null = null): Promise<Page<Movement>> {
    const size = 20;
    return this.page(
      query(collection(this.tenant(), 'stores', storeId, 'stockMovements'), where('productId', '==', productId), orderBy('at', 'desc'), ...(after ? [startAfter(after)] : []), limit(size)),
      size,
      (item) => {
        const data = item.data();
        return {
          id: item.id,
          change: amount(data['change']) ?? 0,
          reason: text(data['reason']),
          why: text(data['why']),
          note: text(data['note']),
          source: text(data['source']),
          batchNo: text(data['batchNo']),
          expiry: text(data['expiry']),
          receiptNo: text(data['receiptNo']),
          byName: text(data['byName']),
          at: millis(data['at']),
        };
      },
    );
  }

  transfers(after: QueryDocumentSnapshot | null = null): Promise<Page<Transfer>> {
    return this.page(query(collection(this.tenant(), 'transfers'), orderBy('sentAt', 'desc'), ...(after ? [startAfter(after)] : []), limit(20)), 20, (item) => toTransfer(item.id, item.data()));
  }

  counts(after: QueryDocumentSnapshot | null = null): Promise<Page<StockCount>> {
    return this.page(query(collection(this.tenant(), 'counts'), orderBy('createdAt', 'desc'), ...(after ? [startAfter(after)] : []), limit(20)), 20, (item) => toCount(item.id, item.data()));
  }

  async count(id: string): Promise<StockCount | null> {
    const snapshot = await getDoc(doc(this.tenant(), 'counts', id));
    return snapshot.exists() ? toCount(snapshot.id, snapshot.data()) : null;
  }

  async result(countId: string): Promise<CountResult | null> {
    const snapshot = await getDoc(doc(this.tenant(), 'counts', countId, 'results', 'latest'));
    if (!snapshot.exists()) return null;
    const data = snapshot.data();
    return { at: millis(data['at']), lines: list(data['lines']), uncounted: list(data['uncounted']), missing: list(data['missing']), elsewhere: list(data['elsewhere']), unknownTags: list(data['unknownTags']) };
  }

  /** One page of what this phone counted; resolves when the server has it. */
  async sendPage(countId: string, device: string, page: number, lines: CountLine[]): Promise<void> {
    const user = firebaseAuth.currentUser;
    await setDoc(doc(this.tenant(), 'counts', countId, 'pages', `${device}_${page}`), {
      by: user?.uid ?? '',
      byName: (user?.displayName || user?.email || '').slice(0, 120),
      device,
      lines,
      updatedAt: serverTimestamp(),
    });
  }

  /** What this phone sent before, when it no longer has its own copy (browser data deleted). */
  async sentLines(countId: string, device: string): Promise<CountLine[]> {
    const lines: CountLine[] = [];
    for (let page = 0; ; page++) {
      const found = await getDoc(doc(this.tenant(), 'counts', countId, 'pages', `${device}_${page}`));
      const part = found.exists() ? list<CountLine>(found.get('lines')) : [];
      lines.push(...part);
      if (part.length < COUNT_PAGE_LINES) return lines;
    }
  }

  /** The tag of a scanned code, for a verification; '' when it is not one of ours. */
  tagOf(code: string): string {
    const scan = parseScan(code, this.inventory.organizationId(), window.location.origin);
    return scan.kind === 'tag' ? scan.tag : '';
  }
}
