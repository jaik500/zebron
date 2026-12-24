import { Injectable, inject } from '@angular/core';
import {
  DocumentData,
  QueryConstraint,
  QueryDocumentSnapshot,
  collection,
  doc,
  documentId,
  endAt,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  startAt,
  where,
} from 'firebase/firestore';

import { firebaseAuth } from '../../../core/services/firebase-config';
import { InventoryService } from '../inventory.service';
import { searchTerm } from '../inventory-model';
import { amount, list, millis, text, unit } from '../stock/stock-records';
import type { Page } from '../stock/stock.service';
import { Approvals, CatalogueChoice, OrderStatus, PurchaseOrder, PurchaseRequest, Receipt, RequestStatus, Supplier, SupplierInvoice, SupplierPrice } from './purchase-model';

const PAGE = 20;
/** Suppliers are chosen from one list, read once while the application is open. */
const MAX_SUPPLIERS = 300;

const toRequest = (id: string, data: DocumentData): PurchaseRequest => ({
  ...(data as PurchaseRequest),
  id,
  round: amount(data['round']) ?? 0,
  waitingFor: list<string>(data['waitingFor']),
  approvals: list(data['approvals']),
  poIds: list<string>(data['poIds']),
  closedByName: text(data['closedByName']),
  createdAt: millis(data['createdAt']),
  submittedAt: millis(data['submittedAt']),
});

const toOrder = (id: string, data: DocumentData): PurchaseOrder => ({
  ...(data as PurchaseOrder),
  id,
  buyer: data['buyer'] ?? null,
  completedOn: text(data['completedOn']),
  closedReason: text(data['closedReason']),
  closedByName: text(data['closedByName']),
  createdAt: millis(data['createdAt']),
});

const toSupplier = (id: string, data: DocumentData): Supplier => ({
  ...(data as Supplier),
  id,
  leadTimeDays: amount(data['leadTimeDays']),
  stats: { orders: 0, onTime: 0, late: 0, lateDays: 0, leadDays: 0, short: 0, ...(data['stats'] ?? {}) },
});

const toChoice = (id: string, data: DocumentData): CatalogueChoice => {
  const stock = data['kind'] === 'stock';
  const per = stock ? amount(data['perPurchaseUnit']) : null;
  const cost = amount(data['costPrice']);
  return {
    itemId: id,
    kind: stock ? 'stock' : 'ci',
    name: text(data['name']),
    detail: text(data['category']) || text(data['sku']),
    unit: stock ? unit(data['unit']) : 'unit',
    per: per || null,
    perName: per ? text(data['purchaseUnit']) : '',
    price: cost ? Math.round(cost * (per || 1) * 100) / 100 : null,
    usualSupplierId: text(data['usualSupplierId']),
  };
};

/**
 * Reads of purchasing: straight from the organization's data home, a page at
 * a time, never listened to (its firestore.rules let people read their own
 * requests and managers everything). Every change goes through inventoryAction.
 */
@Injectable({ providedIn: 'root' })
export class PurchaseService {
  private readonly inventory = inject(InventoryService);
  private kept: { organizationId: string; list: Promise<Supplier[]> } | null = null;

  readonly uid = (): string => firebaseAuth.currentUser?.uid ?? '';

  private collection(name: string) {
    return collection(this.inventory.database(), 'tenants', this.inventory.organizationId(), name);
  }

  private async page<T>(name: string, map: (id: string, data: DocumentData) => T, after: QueryDocumentSnapshot | null, ...filters: QueryConstraint[]): Promise<Page<T>> {
    const snapshot = await getDocs(query(this.collection(name), ...filters, orderBy('createdAt', 'desc'), ...(after ? [startAfter(after)] : []), limit(PAGE)));
    return { items: snapshot.docs.map((item) => map(item.id, item.data())), last: snapshot.size === PAGE ? (snapshot.docs.at(-1) ?? null) : null };
  }

  private async one<T>(name: string, id: string, map: (id: string, data: DocumentData) => T): Promise<T | null> {
    const snapshot = await getDoc(doc(this.collection(name), id));
    return snapshot.exists() ? map(snapshot.id, snapshot.data()) : null;
  }

  // ---------------------------------------------------------- requests

  myRequests(after: QueryDocumentSnapshot | null): Promise<Page<PurchaseRequest>> {
    return this.page('requests', toRequest, after, where('requesterUid', '==', this.uid()));
  }
  requests(status: RequestStatus | '', after: QueryDocumentSnapshot | null): Promise<Page<PurchaseRequest>> {
    return this.page('requests', toRequest, after, ...(status ? [where('status', '==', status)] : []));
  }
  /** Requests this person can decide now, oldest first. */
  async waitingForMe(): Promise<PurchaseRequest[]> {
    const snapshot = await getDocs(query(this.collection('requests'), where('waitingFor', 'array-contains', this.uid()), limit(50)));
    return snapshot.docs.map((item) => toRequest(item.id, item.data())).sort((a, b) => (a.submittedAt ?? 0) - (b.submittedAt ?? 0));
  }
  /** Services this person has to do, the oldest first. */
  async toDo(): Promise<PurchaseRequest[]> {
    const snapshot = await getDocs(query(this.collection('requests'), where('doer.uid', '==', this.uid()), where('status', '==', 'approved'), limit(50)));
    return snapshot.docs.map((item) => toRequest(item.id, item.data())).sort((a, b) => (a.submittedAt ?? 0) - (b.submittedAt ?? 0));
  }
  request(id: string): Promise<PurchaseRequest | null> {
    return this.one('requests', id, toRequest);
  }

  // ---------------------------------------------------------- orders

  orders(statuses: OrderStatus[], after: QueryDocumentSnapshot | null): Promise<Page<PurchaseOrder>> {
    return this.page('purchaseOrders', toOrder, after, ...(statuses.length ? [where('status', 'in', statuses)] : []));
  }
  ordersOf(supplierId: string, after: QueryDocumentSnapshot | null): Promise<Page<PurchaseOrder>> {
    return this.page('purchaseOrders', toOrder, after, where('supplierId', '==', supplierId));
  }
  order(id: string): Promise<PurchaseOrder | null> {
    return this.one('purchaseOrders', id, toOrder);
  }
  /** One read, however many there are. */
  async awaiting(): Promise<number> {
    return (await getCountFromServer(query(this.collection('purchaseOrders'), where('status', 'in', ['issued', 'partly_received'])))).data().count;
  }
  async receipts(poId: string): Promise<Receipt[]> {
    const snapshot = await getDocs(query(this.collection('receipts'), where('poId', '==', poId), limit(50)));
    return snapshot.docs.map((item) => ({ ...(item.data() as Receipt), id: item.id, at: millis(item.get('at')) })).sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  }

  async invoicesOf(poId: string): Promise<SupplierInvoice[]> {
    const snapshot = await getDocs(query(this.collection('supplierInvoices'), where('poId', '==', poId), limit(50)));
    return snapshot.docs
      .map((item) => ({ ...(item.data() as SupplierInvoice), id: item.id, reason: text(item.get('reason')), acceptedByName: text(item.get('acceptedByName')), closedByName: text(item.get('closedByName')), createdAt: millis(item.get('createdAt')) }))
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }

  // ---------------------------------------------------------- suppliers

  suppliers(again = false): Promise<Supplier[]> {
    const organizationId = this.inventory.organizationId();
    if (again || this.kept?.organizationId !== organizationId) {
      const read = getDocs(query(this.collection('suppliers'), orderBy('sortName'), limit(MAX_SUPPLIERS))).then((snapshot) => snapshot.docs.map((item) => toSupplier(item.id, item.data())));
      this.kept = { organizationId, list: read };
      read.catch(() => (this.kept = null));
    }
    return this.kept!.list;
  }
  supplier(id: string): Promise<Supplier | null> {
    return this.one('suppliers', id, toSupplier);
  }
  async prices(supplierId: string): Promise<SupplierPrice[]> {
    const snapshot = await getDocs(query(collection(this.collection('suppliers'), supplierId, 'prices'), orderBy('sortName'), limit(200)));
    return snapshot.docs.map((item) => ({ ...(item.data() as SupplierPrice), itemId: item.id, updatedAt: millis(item.get('updatedAt')) }));
  }
  async price(supplierId: string, itemId: string): Promise<{ unitPrice: number; currency: string } | null> {
    const snapshot = await getDoc(doc(this.collection('suppliers'), supplierId, 'prices', itemId));
    return snapshot.exists() ? { unitPrice: amount(snapshot.get('unitPrice')) ?? 0, currency: text(snapshot.get('currency')) } : null;
  }

  // ---------------------------------------------------------- catalogue and rules

  /** Goods in stock with a word that begins like this, and models whose name begins like this. */
  async catalogue(search: string): Promise<CatalogueChoice[]> {
    const term = searchTerm(search);
    if (!term) return [];
    const items = this.collection('items');
    const start = search.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const [stock, models] = await Promise.all([
      getDocs(query(items, where('kind', '==', 'stock'), where('search', 'array-contains', term), orderBy('sortName'), limit(8))),
      getDocs(query(items, where('kind', '==', 'ci'), orderBy('sortName'), startAt(start), endAt(`${start}\uf8ff`), limit(5))),
    ]);
    return [...stock.docs, ...models.docs].filter((item) => item.get('active') !== false).map((item) => toChoice(item.id, item.data()));
  }
  async choices(ids: string[]): Promise<CatalogueChoice[]> {
    const groups = Array.from({ length: Math.ceil(ids.length / 30) }, (_, index) => ids.slice(index * 30, (index + 1) * 30));
    const found = await Promise.all(groups.map((group) => getDocs(query(this.collection('items'), where(documentId(), 'in', group)))));
    return found.flatMap((snapshot) => snapshot.docs.map((item) => toChoice(item.id, item.data())));
  }

  /** What an administrator saved; null while the standard rules apply. */
  async approvals(): Promise<Approvals | null> {
    const snapshot = await getDoc(doc(this.collection('settings'), 'approvals'));
    return snapshot.exists() ? (snapshot.data() as Approvals) : null;
  }
}
