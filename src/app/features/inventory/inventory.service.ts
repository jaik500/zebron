import { DECISIONS } from './approvals/approvals-model';
import { Injectable, computed, inject, signal } from '@angular/core';
import {
  DocumentData,
  Firestore,
  QueryConstraint,
  QueryDocumentSnapshot,
  collection,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getBlob, ref } from 'firebase/storage';

import { isProductionEnvironment } from '../../core/environment/environments';
import { I18nService } from '../../core/i18n/i18n.service';
import { ApplicationAccess, accessOf, deletingRank, effectiveRank } from '../../core/application-access';
import { PARTNER_ROLE_RANK, PartnerRole } from '../../core/services/partner-access.service';
import { OFFLINE_INVENTORY_KEY, firebaseApp, firebaseAuth, firebaseFunctions } from '../../core/services/firebase-config';
import { firebaseStorage } from '../../core/services/firebase-storage';
import {
  CatalogueItem,
  Ci,
  CiEvent,
  DEFAULT_RELATIONSHIP_TYPES,
  InventorySettings,
  ItemType,
  Label,
  MoveKind,
  Relationship,
  RelationshipType,
  ReturnList,
  StoreLocation,
  inLanguage,
  matchesSearch,
  searchTerm,
} from './inventory-model';
import { GraphSource, LINKS_PER_ITEM } from './graph/graph-model';
import { parseScan, tagLink } from './scan/scan-code';
import type { StockItem } from './stock/stock-model';
import { toItem } from './stock/stock-records';

type Data = Record<string, unknown>;

/** The shared database with Zebron POS; an organization can have its own (tenants/{org}.dataHome). */
const SHARED_DATABASE = 'zebron-pos';
export const PAGE_SIZE = 50;

export type InventoryState = 'loading' | 'off' | 'setup' | 'ready' | 'error';

export interface CiFilter {
  search: string;
  typeId: string;
  status: string;
  storeId: string;
}

export type Lookup =
  | { kind: 'ci'; ci: Ci }
  /** Assigned to a person: only managers can open it. */
  | { kind: 'personal'; code: string }
  | { kind: 'catalogue'; item: CatalogueItem }
  /** An item of the stock catalogue. */
  | { kind: 'stock'; item: StockItem }
  | { kind: 'other' }
  | { kind: 'missing'; code: string };

export interface Person {
  id: string;
  name: string;
  jobTitle: string;
}

/** A refusal in the person's language, ending in its error ID (ZEB-INV-ERR-001). */
export class InventoryFailure extends Error {
  constructor(
    message: string,
    readonly id: string,
  ) {
    super(message);
  }
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const amount = (value: unknown): number | null => (typeof value === 'number' ? value : null);
const millis = (value: unknown): number | null => (value && typeof (value as { toMillis?: unknown }).toMillis === 'function' ? (value as { toMillis: () => number }).toMillis() : null);
const names = (value: unknown): Label => ({ en: text((value as Data)?.['en']), fr: text((value as Data)?.['fr']) });

export function toCi(id: string, data: DocumentData): Ci {
  const assignee = data['assignee'] as Data | null | undefined;
  const rel = (data['rel'] ?? {}) as Data;
  const lastSeen = data['lastSeen'] as Data | null | undefined;
  const repair = data['repair'] as Data | null | undefined;
  const tickets = (data['tickets'] ?? {}) as Data;
  // Counters of a year that is over say nothing about this one.
  const thisYear = tickets['year'] === new Date().getFullYear();
  return {
    id,
    name: text(data['name']),
    class: data['class'],
    typeId: text(data['typeId']),
    typeName: names(data['typeName']),
    itemId: text(data['itemId']),
    poId: text(data['poId']),
    poNumber: text(data['poNumber']),
    tag: text(data['tag']),
    status: text(data['status']),
    serial: text(data['serial']),
    storeId: text(data['storeId']),
    storeName: text(data['storeName']),
    assignee: assignee
      ? {
          key: text(assignee['key']),
          kind: assignee['kind'] as 'person',
          name: text(assignee['name']),
          userId: text(assignee['userId']) || null,
          since: millis(assignee['since']),
          photoPath: text(assignee['photoPath']),
          confirmedAt: millis(assignee['confirmedAt']),
          confirmedBy: text(assignee['confirmedBy']),
        }
      : null,
    personal: data['personal'] === true,
    returnDue: text(data['returnDue']),
    repair: repair ? { supplier: text(repair['supplier']), expectedAt: text(repair['expectedAt']), ticketId: text(repair['ticketId']), ticketNo: text(repair['ticketNo']) } : null,
    cost: amount(data['cost']),
    currency: text(data['currency']) || 'XAF',
    supplier: text(data['supplier']),
    notes: text(data['notes']),
    custom: (data['custom'] ?? {}) as Data,
    purchasedAt: text(data['purchasedAt']),
    warrantyEnd: text(data['warrantyEnd']),
    insuranceEnd: text(data['insuranceEnd']),
    nextServiceAt: text(data['nextServiceAt']),
    serviceEveryMonths: amount(data['serviceEveryMonths']),
    lastServiceAt: text(data['lastServiceAt']),
    lifeYears: amount(data['lifeYears']),
    residualPct: amount(data['residualPct']),
    vendor: text(data['vendor']),
    version: text(data['version']),
    seats: amount(data['seats']),
    seatsUsed: amount(data['seatsUsed']) ?? 0,
    keyLast4: text(data['keyLast4']),
    startDate: text(data['startDate']),
    endDate: text(data['endDate']),
    importance: text(data['importance']),
    hours: text(data['hours']),
    provider: text(data['provider']),
    reference: text(data['reference']),
    owner: data['owner'] ? { employeeId: text(data['owner']['employeeId']), name: text(data['owner']['name']) } : null,
    rel: { up: amount(rel['up']) ?? 0, down: amount(rel['down']) ?? 0, dependents: amount(rel['dependents']) ?? 0 },
    tickets: {
      open: amount(tickets['open']) ?? 0,
      total: amount(tickets['total']) ?? 0,
      thisYear: thisYear ? (amount(tickets['thisYear']) ?? 0) : 0,
      repairThisYear: thisYear ? (amount(tickets['repairThisYear']) ?? 0) : 0,
    },
    lastSeen: lastSeen ? { at: millis(lastSeen['at']), byName: text(lastSeen['byName']), storeName: text(lastSeen['storeName']), action: text(lastSeen['action']) } : null,
    createdAt: millis(data['createdAt']),
  };
}

function toRelationship(id: string, data: DocumentData): Relationship {
  return {
    id,
    fromKey: text(data['fromKey']),
    toKey: text(data['toKey']),
    from: data['from'],
    to: data['to'],
    type: text(data['type']),
    active: data['active'] === true,
    startDate: text(data['startDate']),
    endDate: text(data['endDate']),
    note: text(data['note']),
    loop: data['loop'] === true,
    personal: data['personal'] === true,
    createdByName: text(data['createdByName']),
    createdAt: millis(data['createdAt']),
  };
}

const toCatalogue = (id: string, data: DocumentData): CatalogueItem => ({
  id,
  name: text(data['name']),
  typeId: text(data['typeId']),
  sku: text(data['sku']),
  barcodes: Array.isArray(data['barcodes']) ? data['barcodes'].map(String) : [],
  costPrice: amount(data['costPrice']),
  currency: text(data['currency']) || 'XAF',
  active: data['active'] !== false,
});

/**
 * Data of Zebron Assets & Inventory (ZEB-INV-ARC-001). The browser reads the
 * organization's records straight from the zebron-pos database (its
 * firestore.rules decide who sees what); every change goes through the
 * callable inventoryAction. Lists are read once, never listened to, and the
 * small lists (settings, types, locations) are kept while the page is open.
 */
@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly i18n = inject(I18nService);

  readonly organizationId = signal('');
  readonly state = signal<InventoryState>('loading');
  /**
   * 1 member, 2 staff, 3 manager, 4 administrator, 5 owner: from the sign-in
   * token, lowered by the organization's own access levels, as in firestore.rules.
   */
  readonly rank = signal(0);
  /** Goes up after each decision (DECISIONS), so My approvals reads again. */
  readonly decided = signal(0);
  /** The same for retiring, disposing and losing equipment. */
  readonly moveRank = signal(0);
  readonly settings = signal<InventorySettings | null>(null);
  readonly types = signal<ItemType[]>([]);
  readonly locations = signal<StoreLocation[]>([]);
  readonly relationshipTypes = signal<RelationshipType[]>(DEFAULT_RELATIONSHIP_TYPES);

  readonly isStaff = computed(() => this.rank() >= 2);
  readonly isManager = computed(() => this.rank() >= 3);
  readonly isAdmin = computed(() => this.rank() >= 4);

  /** Opened from what this device kept, without a connection. */
  readonly offline = signal(false);

  /** The last code read by a USB or Bluetooth scanner, for the Scan page. */
  readonly scanned = signal<{ code: string; at: number } | null>(null);

  private db: Firestore = getFirestore(firebaseApp, SHARED_DATABASE);
  private home = SHARED_DATABASE;
  private uid = '';
  private access: ApplicationAccess = accessOf('assets-inventory', undefined);
  private listsLoaded: Promise<void> | null = null;
  private relationshipTypesLoaded: Promise<void> | null = null;
  private peopleLoaded: Promise<Person[]> | null = null;

  /** The organization's data home, for the stock pages. */
  database(): Firestore {
    return this.db;
  }

  /** Opens an organization's register: two or three reads, once. */
  async open(organizationId: string, again = false): Promise<InventoryState> {
    const uid = firebaseAuth.currentUser?.uid ?? '';
    if (!again && organizationId === this.organizationId() && uid === this.uid && this.state() === 'ready') return 'ready';
    this.organizationId.set(organizationId);
    this.uid = uid;
    this.settings.set(null);
    this.types.set([]);
    this.locations.set([]);
    this.relationshipTypes.set(DEFAULT_RELATIONSHIP_TYPES);
    this.listsLoaded = this.relationshipTypesLoaded = this.peopleLoaded = null;
    this.state.set('loading');
    this.offline.set(false);
    const state = await this.load(organizationId).catch((error) => {
      // Without a connection, a phone that opened it before can still count.
      if (this.openSaved(organizationId, uid)) return 'ready' as const;
      console.error('[Inventory] Could not be opened.', error);
      return 'error' as const;
    });
    if (this.organizationId() === organizationId) this.state.set(state);
    return state;
  }

  private async load(organizationId: string): Promise<InventoryState> {
    const roleRank = await this.rankIn(organizationId);
    this.rank.set(0);
    if (!roleRank || !(await this.connect(organizationId))) return 'off';
    this.rank.set(effectiveRank(roleRank, this.access));
    this.moveRank.set(deletingRank(roleRank, this.access));
    if (this.rank() < 2) return 'ready';
    const settings = await getDoc(this.document('settings', 'inventory'));
    if (!settings.exists()) return 'setup';
    this.useSettings(settings.data());
    this.remember(organizationId);
    return 'ready';
  }

  /** What opening needs, kept on this device for the person signed in: the role, the database and the settings. */
  private remember(organizationId: string): void {
    try {
      localStorage.setItem(OFFLINE_INVENTORY_KEY, JSON.stringify({ organizationId, uid: this.uid, rank: this.rank(), moveRank: this.moveRank(), home: this.home, settings: this.settings() }));
    } catch {
      // Storage full or private mode: the application then needs a connection to open.
    }
  }

  /** Opens from what was kept. The server still checks every read and change. */
  private openSaved(organizationId: string, uid: string): boolean {
    try {
      const saved = JSON.parse(localStorage.getItem(OFFLINE_INVENTORY_KEY) ?? 'null') as { organizationId: string; uid: string; rank: number; moveRank?: number; home: string; settings: InventorySettings } | null;
      if (!uid || saved?.uid !== uid || saved.organizationId !== organizationId || !saved.settings) return false;
      this.home = saved.home;
      this.db = getFirestore(firebaseApp, saved.home);
      this.rank.set(saved.rank);
      this.moveRank.set(saved.moveRank ?? saved.rank);
      this.settings.set(saved.settings);
      this.offline.set(true);
      return true;
    } catch {
      return false;
    }
  }

  /** Whether the application is on for the organization; also finds its database. */
  async connect(organizationId: string): Promise<boolean> {
    this.db = getFirestore(firebaseApp, SHARED_DATABASE);
    const tenant = await getDoc(doc(this.db, 'tenants', organizationId));
    if (tenant.get('inventory') !== true) return false;
    this.access = accessOf('assets-inventory', tenant.get('access')?.['assets-inventory']);
    const home = text(tenant.get('dataHome')) || SHARED_DATABASE;
    if (home !== SHARED_DATABASE) this.db = getFirestore(firebaseApp, home);
    this.home = home;
    this.organizationId.set(organizationId);
    return true;
  }

  private async rankIn(organizationId: string): Promise<number> {
    const token = await firebaseAuth.currentUser?.getIdTokenResult();
    const roles = (token?.claims['zorg'] ?? {}) as Record<string, PartnerRole>;
    return PARTNER_ROLE_RANK[roles[organizationId]] ?? 0;
  }

  private useSettings(data: DocumentData): void {
    const label = (data['label'] ?? {}) as Data;
    this.settings.set({
      tagPrefix: text(data['tagPrefix']),
      currency: text(data['currency']) || 'XAF',
      teams: Array.isArray(data['teams']) ? data['teams'] : [],
      projects: Array.isArray(data['projects']) ? data['projects'] : [],
      label: { layout: text(label['layout']) || 'a4-3x8', name: label['name'] !== false, serial: label['serial'] !== false, logo: label['logo'] === true, barcode: label['barcode'] !== false },
      foundPage: data['foundPage'] === true,
    });
  }

  private collection(name: string) {
    return collection(this.db, 'tenants', this.organizationId(), name);
  }

  private document(name: string, id: string) {
    return doc(this.db, 'tenants', this.organizationId(), name, id);
  }

  // ---------------------------------------------------------- small lists

  /** Item types and locations: read once while the application is open. */
  loadLists(again = false): Promise<void> {
    if (again) this.listsLoaded = null;
    return (this.listsLoaded ??= Promise.all([getDocs(this.collection('types')), getDocs(this.collection('stores'))])
      .then(([types, stores]) => {
        const order = ['equipment', 'software', 'licence', 'service', 'network', 'contract'];
        this.types.set(
          types.docs
            .map((item) => ({ id: item.id, ...item.data() }) as ItemType)
            .sort((a, b) => order.indexOf(a.class) - order.indexOf(b.class) || a.name.en.localeCompare(b.name.en)),
        );
        this.locations.set(
          stores.docs
            .map((item) => ({ id: item.id, name: text(item.get('name')), kind: item.get('kind') ?? 'store', address: text(item.get('address')), verifyEveryMonths: amount(item.get('verifyEveryMonths')), nextVerifyAt: text(item.get('nextVerifyAt')), count: amount(item.get('rel.down')) ?? 0 }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch((error) => {
        this.listsLoaded = null;
        throw error;
      }));
  }

  loadRelationshipTypes(): Promise<void> {
    return (this.relationshipTypesLoaded ??= getDoc(this.document('settings', 'relationshipTypes'))
      .then((snapshot) => {
        if (snapshot.exists() && Array.isArray(snapshot.get('types'))) this.relationshipTypes.set(snapshot.get('types'));
      })
      .catch((error) => {
        this.relationshipTypesLoaded = null;
        throw error;
      }));
  }

  /** The organization's employees to choose from (managers): asked once. */
  people(): Promise<Person[]> {
    return (this.peopleLoaded ??= this.call<{ people: Person[] }>('people')
      .then((result) => result.people)
      .catch((error) => {
        this.peopleLoaded = null;
        throw error;
      }));
  }

  typeOf(id: string): ItemType | null {
    return this.types().find((type) => type.id === id) ?? null;
  }

  // ---------------------------------------------------------- items

  /** Staff only see items that name no person. */
  private visible(): QueryConstraint[] {
    return this.isManager() ? [] : [where('personal', '==', false)];
  }

  async list(filter: CiFilter, after: QueryDocumentSnapshot | null = null): Promise<{ items: Ci[]; last: QueryDocumentSnapshot | null }> {
    const term = searchTerm(filter.search);
    const snapshot = await getDocs(
      query(
        this.collection('cis'),
        ...this.visible(),
        ...(filter.typeId ? [where('typeId', '==', filter.typeId)] : []),
        ...(filter.status ? [where('status', '==', filter.status)] : []),
        ...(filter.storeId ? [where('storeId', '==', filter.storeId)] : []),
        ...(term ? [where('search', 'array-contains', term)] : []),
        orderBy('sortName'),
        ...(after ? [startAfter(after)] : []),
        limit(PAGE_SIZE),
      ),
    );
    return {
      items: snapshot.docs.map((item) => toCi(item.id, item.data())).filter((item) => !term || matchesSearch(item, filter.search)),
      last: snapshot.size === PAGE_SIZE ? (snapshot.docs.at(-1) ?? null) : null,
    };
  }

  /** null: no such item. Throws ZINV-ACC-002 when a manager is needed. */
  async item(id: string): Promise<Ci | null> {
    try {
      const snapshot = await getDoc(this.document('cis', id));
      return snapshot.exists() ? toCi(snapshot.id, snapshot.data()) : null;
    } catch (error) {
      if ((error as { code?: string })?.code === 'permission-denied') {
        throw new InventoryFailure(`${this.i18n.t('This item is assigned to a person. A manager can open it.')} (ZINV-ACC-002)`, 'ZINV-ACC-002');
      }
      throw error;
    }
  }

  /** What was given to the person signed in. */
  async mine(): Promise<Ci[]> {
    const snapshot = await getDocs(query(this.collection('cis'), where('assignee.userId', '==', firebaseAuth.currentUser?.uid ?? '-'), limit(100)));
    return snapshot.docs.map((item) => toCi(item.id, item.data())).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** What an employee has (managers). */
  async ofEmployee(employeeId: string): Promise<Ci[]> {
    const snapshot = await getDocs(query(this.collection('cis'), where('assignee.key', '==', `emp_${employeeId}`), limit(100)));
    return snapshot.docs.map((item) => toCi(item.id, item.data())).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * The item's history, newest first: its own events with the links added
   * and ended (the relationship log).
   */
  async history(ciId: string, size: number): Promise<CiEvent[]> {
    const [events, links] = await Promise.all([
      getDocs(query(collection(this.document('cis', ciId), 'events'), ...this.visible(), orderBy('at', 'desc'), limit(size))),
      getDocs(query(this.collection('relationshipLog'), where('keys', 'array-contains', `ci_${ciId}`), ...this.visible(), orderBy('at', 'desc'), limit(size))),
    ]);
    const lines: CiEvent[] = events.docs.map((item) => ({
      id: item.id,
      type: text(item.get('type')),
      from: text(item.get('from')),
      to: text(item.get('to')),
      note: text(item.get('note')),
      photoPath: text(item.get('photoPath')),
      cost: amount(item.get('cost')),
      byName: text(item.get('byName')),
      at: millis(item.get('at')),
      ticketId: text(item.get('ticketId')),
      ticketNo: text(item.get('ticketNo')),
      impactSeen: item.get('impactSeen') === true,
    }));
    // Assigned and returned are in the item's own events already.
    for (const item of links.docs) {
      if (item.get('type') === 'assigned_to') continue;
      lines.push({
        id: item.id,
        type: `link_${text(item.get('action'))}`,
        from: text(item.get('fromName')),
        to: text(item.get('toName')),
        note: text(item.get('note')),
        photoPath: text(item.get('type')),
        cost: null,
        byName: text(item.get('byName')),
        at: millis(item.get('at')),
      });
    }
    return lines.sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, size);
  }

  async links(key: string, active = true): Promise<Relationship[]> {
    const read = (end: 'fromKey' | 'toKey') => getDocs(query(this.collection('relationships'), where(end, '==', key), where('active', '==', active), ...this.visible(), limit(100)));
    const [from, to] = await Promise.all([read('fromKey'), read('toKey')]);
    return [...from.docs, ...to.docs].map((item) => toRelationship(item.id, item.data()));
  }

  /** What the map and the impact search read (graph/graph-model.ts): one page of links at a time, items 30 to a query. */
  readonly graph: GraphSource = {
    links: async (key, end, types, ended) => {
      const found = query(
        this.collection('relationships'),
        where(end === 'from' ? 'fromKey' : 'toKey', '==', key),
        ...(ended ? [] : [where('active', '==', true)]),
        ...(types ? [where('type', 'in', types)] : []),
        ...this.visible(),
      );
      const page = await getDocs(query(found, limit(LINKS_PER_ITEM + 1)));
      const more = page.size > LINKS_PER_ITEM ? (await getCountFromServer(found)).data().count - LINKS_PER_ITEM : 0;
      return { links: page.docs.slice(0, LINKS_PER_ITEM).map((item) => toRelationship(item.id, item.data())), more };
    },
    items: (ids) => this.items(ids),
  };

  /**
   * Several items at once; those this person may not see are left out.
   * Staff read them one by one (the same number of reads): Firestore refuses
   * a whole list by ID when one item in it belongs to a person.
   */
  async items(ids: string[]): Promise<Ci[]> {
    if (!this.isManager()) {
      const found = await Promise.all(ids.map(async (id) => {
        try {
          const item = await getDoc(this.document('cis', id));
          return item.exists() ? toCi(item.id, item.data()) : null;
        } catch (error) {
          if ((error as { code?: string })?.code === 'permission-denied') return null;
          throw error;
        }
      }));
      return found.filter((item) => item !== null);
    }
    const groups = Array.from({ length: Math.ceil(ids.length / 30) }, (_, index) => ids.slice(index * 30, index * 30 + 30));
    const found = await Promise.all(groups.map((group) => getDocs(query(this.collection('cis'), where(documentId(), 'in', group)))));
    return found.flatMap((snapshot) => snapshot.docs.map((item) => toCi(item.id, item.data())));
  }

  // ---------------------------------------------------------- scanning

  /** What a scanned or typed code is: a tag (two reads), then a maker's barcode (one query). */
  async lookup(code: string): Promise<Lookup> {
    const scan = parseScan(code, this.organizationId(), window.location.origin);
    if (scan.kind === 'other') return { kind: 'other' };
    if (scan.kind === 'empty') return { kind: 'missing', code: '' };
    if (scan.kind === 'tag') {
      const tag = await getDoc(this.document('tags', scan.tag));
      const itemId = text(tag.get('itemId'));
      if (itemId) {
        const item = await getDoc(this.document('items', itemId));
        if (item.exists()) return { kind: 'stock', item: toItem(item.id, item.data()) };
      }
      const ciId = text(tag.get('ciId'));
      if (ciId) {
        try {
          const ci = await this.item(ciId);
          if (ci) return { kind: 'ci', ci };
        } catch (error) {
          if (error instanceof InventoryFailure) return { kind: 'personal', code: scan.tag };
          throw error;
        }
      }
    }
    const barcode = scan.kind === 'tag' ? scan.tag : scan.code;
    const found = await getDocs(query(this.collection('items'), where('barcodes', 'array-contains', barcode), limit(1)));
    if (!found.empty && found.docs[0].get('kind') === 'stock') return { kind: 'stock', item: toItem(found.docs[0].id, found.docs[0].data()) };
    if (!found.empty) return { kind: 'catalogue', item: toCatalogue(found.docs[0].id, found.docs[0].data()) };
    return { kind: 'missing', code: barcode };
  }

  /** The address printed in a tag's QR code. */
  tagAddress(tag: string): string {
    return tagLink(isProductionEnvironment() ? 'https://zebron.org' : window.location.origin, this.organizationId(), tag);
  }

  // ---------------------------------------------------------- catalogue, returns

  async catalogue(): Promise<CatalogueItem[]> {
    const snapshot = await getDocs(query(this.collection('items'), where('kind', '==', 'ci'), orderBy('sortName'), limit(300)));
    return snapshot.docs.map((item) => toCatalogue(item.id, item.data()));
  }

  /** Items made from one catalogue entry, first 50. */
  async ofCatalogue(itemId: string): Promise<Ci[]> {
    const snapshot = await getDocs(query(this.collection('cis'), ...this.visible(), where('itemId', '==', itemId), orderBy('sortName'), limit(PAGE_SIZE)));
    return snapshot.docs.map((item) => toCi(item.id, item.data()));
  }

  private toReturns(id: string, data: DocumentData): ReturnList {
    return {
      employeeId: id,
      employeeName: text(data['employeeName']),
      endDate: amount(data['endDate']) ?? millis(data['endDate']),
      status: data['status'],
      assets: Array.isArray(data['assets']) ? data['assets'] : [],
      licences: Array.isArray(data['licences']) ? data['licences'] : [],
    };
  }

  async returns(status: 'open' | 'done'): Promise<ReturnList[]> {
    const snapshot = await getDocs(query(this.collection('returns'), where('status', '==', status), limit(50)));
    return snapshot.docs.map((item) => this.toReturns(item.id, item.data())).sort((a, b) => (b.endDate ?? 0) - (a.endDate ?? 0));
  }

  async returnsOf(employeeId: string): Promise<ReturnList | null> {
    const snapshot = await getDoc(this.document('returns', employeeId));
    return snapshot.exists() ? this.toReturns(snapshot.id, snapshot.data()) : null;
  }

  // ---------------------------------------------------------- changes

  async call<T = Data>(op: string, data: Data = {}): Promise<T> {
    try {
      const result = await httpsCallable<Data, T>(firebaseFunctions, 'inventoryAction')({ organizationId: this.organizationId(), op, ...data });
      if (DECISIONS.includes(op)) this.decided.update((count) => count + 1);
      return result.data;
    } catch (error) {
      throw this.failure(error);
    }
  }

  /** A refusal of the server in the person's language, with its error ID. */
  failure(error: unknown): Error {
    const { code, details } = (error ?? {}) as { code?: string; details?: { id?: string; template?: string; params?: Record<string, string | number> } };
    if (details?.id && details.template) return new InventoryFailure(this.message(details.id, details.template, details.params), details.id);
    if (code === 'functions/unavailable' || code === 'functions/internal' || code === 'functions/deadline-exceeded' || !navigator.onLine) {
      return new Error(this.i18n.t('Zebron could not be reached. Check your connection and try again.'));
    }
    return error instanceof Error ? error : new Error(String(error));
  }

  message(id: string, template: string, params: Record<string, string | number> = {}): string {
    const translated = Object.fromEntries(Object.entries(params).map(([key, value]) => [key, key === 'field' ? this.i18n.t(String(value)) : value]));
    return `${this.i18n.t(template, translated)} (${id})`;
  }

  /** Any error as a sentence to show. */
  explain(error: unknown): string {
    if (error instanceof InventoryFailure) return error.message;
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'permission-denied') return this.i18n.t('Your role in this organization does not allow this.');
    if (code === 'unavailable' || !navigator.onLine) return this.i18n.t('You are offline. This page needs a connection.');
    if (code) return this.i18n.t('That did not work. Try again.');
    return error instanceof Error && error.message ? error.message : this.i18n.t('That did not work. Try again.');
  }

  setUp(data: { tagPrefix: string; currency: string; locationName: string; locationKind: string }): Promise<Data> {
    return this.call('setup', data);
  }

  async saveSettings(settings: InventorySettings): Promise<void> {
    await this.call('saveSettings', { ...settings });
    const saved = await getDoc(this.document('settings', 'inventory'));
    if (saved.exists()) this.useSettings(saved.data());
  }

  async saveRelationshipTypes(types: RelationshipType[]): Promise<void> {
    const result = await this.call<{ types: RelationshipType[] }>('saveRelationshipTypes', { types });
    this.relationshipTypes.set(result.types);
  }

  move(ciId: string, move: MoveKind, data: Data): Promise<{ status: string }> {
    return this.call('move', { ciId, move, ...data });
  }

  /** The label of a type or field in the person's language. */
  label(label: Label | null | undefined): string {
    return inLanguage(label, this.i18n.language());
  }

  /** The picture of a product, by its file's name; the address lasts until URL.revokeObjectURL. */
  productPhoto(file: string): Promise<string> {
    return this.photo(`organizations/${this.organizationId()}/products/${file}`);
  }

  /** A condition photo; the address lasts until the page is closed (URL.revokeObjectURL). */
  async photo(path: string): Promise<string> {
    return URL.createObjectURL(await getBlob(ref(firebaseStorage, path)));
  }
}

/** The ID of a new request: sent again with it, the server adds nothing twice. */
export function requestId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
}
