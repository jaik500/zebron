/**
 * Stock (ZEB-INV-ARC-001, phase 2): what the pages show, as pure data and
 * functions. allocate and the limits are copies of
 * functions/src/inventory/stock-core.ts; tests/unit/inventory-stock-model.test.ts
 * checks that they agree.
 */

export type StockUnit = 'unit' | 'kg';
export type MoveKindOfStock = 'received' | 'returned' | 'damaged' | 'adjusted';
export const STOCK_MOVES: readonly MoveKindOfStock[] = ['received', 'returned', 'damaged', 'adjusted'];
export const ADJUST_REASONS = ['correction', 'lost', 'found', 'used', 'supplier_return', 'other'] as const;
export const MAX_MOVE_LINES = 100;
export const MAX_LINK_LINES = 50;
export const COUNT_PAGE_LINES = 200;
export const EXPIRY_DAYS = 30;

export interface Batch {
  no: string;
  expiry: string;
  qty: number;
}

/**
 * `name` is the main name (French first), which older tills and pages change
 * without knowing the two others (ZEB-INV-ARC-001 section 15.11).
 */
export interface Names {
  name: string;
  nameFr?: string;
  nameEn?: string;
}
/** The names with their language; both '' while the only name has none, or when an older till changed it. */
export function namesOf(item: Names): { nameFr: string; nameEn: string } {
  const [nameFr, nameEn] = [item.nameFr ?? '', item.nameEn ?? ''];
  return item.name && (item.name === nameFr || item.name === nameEn) ? { nameFr, nameEn } : { nameFr: '', nameEn: '' };
}
/** The name in a language, else the one there is. */
export function nameIn(item: Names, language: string): string {
  const { nameFr, nameEn } = namesOf(item);
  return (language === 'fr' ? nameFr : nameEn) || item.name;
}
/** The name in the other language, when there is one. */
export function otherName(item: Names, language: string): string {
  const other = nameIn(item, language === 'fr' ? 'en' : 'fr');
  return other === nameIn(item, language) ? '' : other;
}

/** An item's stock at one location (the product Zebron POS sells). */
export interface StockProduct extends Names {
  id: string;
  storeId: string;
  itemId: string;
  category: string;
  barcode: string;
  /** Every code that means this product: the maker's barcodes and the internal code. */
  codes: string[];
  unit: StockUnit;
  stock: number;
  min: number;
  max: number | null;
  price: number;
  cost: number | null;
  active: boolean;
  batches: Batch[];
}

export interface StockItem extends Names {
  id: string;
  /** The file of its picture; '' without one. */
  photo?: string;
  sku: string;
  category: string;
  barcodes: string[];
  internalCode: string;
  unit: StockUnit;
  purchaseUnit: string;
  perPurchaseUnit: number | null;
  costPrice: number | null;
  tracksBatches: boolean;
  active: boolean;
  /** Location → its product. */
  stocked: Record<string, string>;
}

export interface Movement {
  id: string;
  change: number;
  reason: string;
  why: string;
  note: string;
  source: string;
  batchNo: string;
  expiry: string;
  receiptNo: string;
  byName: string;
  at: number | null;
}

export interface TransferLine {
  productId: string;
  itemId: string;
  name: string;
  unit: StockUnit;
  qty: number;
  received: number | null;
}
export interface Transfer {
  id: string;
  number: string;
  status: 'sent' | 'received' | 'discrepancy' | 'cancelled';
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  lines: TransferLine[];
  note: string;
  receivedNote: string;
  sentByName: string;
  sentAt: number | null;
  receivedByName: string;
  receivedAt: number | null;
}

export type CountType = 'full' | 'cycle' | 'verify';
export interface StockCount {
  id: string;
  number: string;
  type: CountType;
  status: 'open' | 'recount' | 'submitted' | 'approving' | 'approved' | 'cancelled';
  storeId: string;
  storeName: string;
  category: string;
  productIds: string[];
  blind: boolean;
  note: string;
  recount: Record<string, number>;
  summary: Record<string, number> | null;
  createdByName: string;
  createdAt: number | null;
  submittedByName: string;
  approvedByName: string;
  approvedAt: number | null;
}
export interface CountResultLine {
  productId: string;
  name: string;
  unit: StockUnit;
  counted: number;
  expected: number;
  diff: number;
  value: number;
  people: { name: string; counted: number }[];
}
export interface CountResult {
  at: number | null;
  lines: CountResultLine[];
  uncounted: { productId: string; name: string; stock: number }[];
  missing: { ciId: string; tag: string; name: string }[];
  elsewhere: { ciId: string; tag: string; name: string; status: string; storeName: string }[];
  unknownTags: string[];
}

export interface StockSummary {
  storeId: string;
  storeName: string;
  items: number;
  value: number;
  low: number;
  negative: number;
  unlinked: number;
  uncosted: number;
  expiringCount: number;
  expired: number;
  expiring: { productId: string; name: string; unit: StockUnit; no: string; expiry: string; qty: number }[];
  categories: string[];
  at: number | null;
}

// ------------------------------------------------------------ words

/** What happened to the stock, for the ledger. */
export const REASON_LABELS: Record<string, string> = {
  sale: 'Sold',
  received: 'Received',
  returned: 'Brought back',
  damaged: 'Damaged or expired',
  adjusted: 'Corrected',
  transfer_out: 'Sent to another location',
  transfer_in: 'Arrived from another location',
  counted: 'Corrected by a count',
};
export const MOVE_TITLES: Record<MoveKindOfStock | 'transfer', string> = {
  received: 'Receive stock',
  returned: 'Goods brought back',
  damaged: 'Damaged or expired',
  adjusted: 'Correct the stock',
  transfer: 'Send to another location',
};
export const MOVE_STOCK_ICONS: Record<MoveKindOfStock | 'transfer', string> = {
  received: 'move_to_inbox',
  returned: 'undo',
  damaged: 'delete_sweep',
  adjusted: 'exposure',
  transfer: 'local_shipping',
};
export const WHY_LABELS: Record<string, string> = {
  correction: 'The number was wrong',
  lost: 'Lost or stolen',
  found: 'Found',
  used: 'Used by us',
  supplier_return: 'Sent back to the supplier',
  other: 'Something else (write it in the note)',
};
export const TRANSFER_LABELS: Record<Transfer['status'], string> = {
  sent: 'On the way',
  received: 'All received',
  discrepancy: 'Received, some missing',
  cancelled: 'Cancelled',
};
export const COUNT_LABELS: Record<StockCount['status'], string> = {
  open: 'Being counted',
  recount: 'To count again',
  submitted: 'To check',
  approving: 'Being approved',
  approved: 'Approved',
  cancelled: 'Cancelled',
};
export const COUNT_TYPE_LABELS: Record<CountType, string> = { full: 'All stock', cycle: 'Part of the stock', verify: 'Equipment, by scanning tags' };
export const PILLS: Record<string, string> = {
  sent: 'bg-sky-100 text-sky-800',
  open: 'bg-sky-100 text-sky-800',
  recount: 'bg-amber-100 text-amber-800',
  submitted: 'bg-amber-100 text-amber-800',
  approving: 'bg-amber-100 text-amber-800',
  discrepancy: 'bg-red-100 text-red-800',
  received: 'bg-emerald-100 text-emerald-800',
  approved: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-slate-100 text-slate-700',
};

// ------------------------------------------------------------ numbers

export const round3 = (value: number): number => Math.round(value * 1000) / 1000 || 0;

/** 1250 → "1 250" in French; kilograms with their grams: "1.25 kg". */
export function quantity(value: number, unit: StockUnit, language: string): string {
  const text = new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 3 }).format(round3(value));
  return unit === 'kg' ? `${text} kg` : text;
}
export const signed = (value: number, unit: StockUnit, language: string): string => (value > 0 ? '+' : '') + quantity(value, unit, language);

/** A quantity typed on a phone: "1,5" and "1.5" are the same. null: not a quantity. */
export function readQuantity(text: unknown, unit: StockUnit, zero = false): number | null {
  const value = typeof text === 'number' ? text : Number(String(text ?? '').trim().replace(/\s/g, '').replace(',', '.') || NaN);
  if (!Number.isFinite(value) || value < 0 || (!zero && round3(value) === 0) || value > 1e7 || (unit === 'unit' && !Number.isInteger(value))) return null;
  return round3(value);
}

const LAST = '9999-12-31';
const byExpiry = (a: Batch, b: Batch): number => (a.expiry || LAST).localeCompare(b.expiry || LAST) || a.no.localeCompare(b.no);

/** First expiry, first out: the stock now belongs to the batches that expire last (stock-core.ts). */
export function allocate(batches: Batch[], stock: number): Batch[] {
  let left = Math.max(0, round3(stock));
  const result: Batch[] = [];
  for (const batch of [...batches].sort(byExpiry).reverse()) {
    const qty = round3(Math.min(batch.qty, left));
    left = round3(left - qty);
    if (qty > 0) result.push({ ...batch, qty });
  }
  return result.reverse();
}

export type StockState = 'negative' | 'out' | 'low' | '';
export function stockState(product: Pick<StockProduct, 'stock' | 'min'>): StockState {
  return product.stock < 0 ? 'negative' : product.stock === 0 ? 'out' : round3(product.stock) <= product.min ? 'low' : '';
}
export const STATE_LABELS: Record<Exclude<StockState, ''>, string> = { negative: 'Below zero', out: 'None left', low: 'Low' };

// ------------------------------------------------------------ linking POS products

const plain = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export interface LinkProposal {
  product: StockProduct;
  /** '' : becomes a new item. */
  itemId: string;
  by: 'barcode' | 'name' | '';
}

/** For each product without an item: the item with its barcode, else with its name, in the same unit and free at this location. */
export function proposeLinks(products: StockProduct[], items: StockItem[], storeId: string): LinkProposal[] {
  const free = items.filter((item) => !item.stocked[storeId]);
  const byCode = new Map(free.flatMap((item) => item.barcodes.map((code) => [code, item] as const)));
  const byName = new Map(free.flatMap((item) => [item.nameEn, item.nameFr, item.name].filter(Boolean).map((name) => [plain(name!), item] as const)));
  const used = new Set<string>();
  return products
    .filter((product) => !product.itemId)
    .map((product) => {
      const code = product.barcode ? byCode.get(product.barcode) : undefined;
      const found = code ?? byName.get(plain(product.name));
      if (!found || found.unit !== product.unit || used.has(found.id)) return { product, itemId: '', by: '' };
      used.add(found.id);
      return { product, itemId: found.id, by: code ? 'barcode' : 'name' };
    });
}

// ------------------------------------------------------------ counting on a phone

/** One answer: how many of a product, or that a tag was seen. */
export interface CountLine {
  productId?: string;
  tag?: string;
  counted?: number;
  /** Server time in milliseconds (the phone's clock is corrected). */
  at: number;
}

/** What a phone keeps of a count, so it works and survives without a connection. */
export interface CountDraft {
  countId: string;
  /** `${uid}_${phone}`: also the beginning of its pages' IDs. */
  device: string;
  /** In the order first counted; a new answer replaces the old one in place. */
  lines: CountLine[];
  /** Pages changed since the server last confirmed them. */
  unsent: number[];
}

const keyOf = (line: CountLine): string => (line.tag ? `t ${line.tag}` : `p ${line.productId}`);

/** Writes an answer in the draft; returns a new draft with its page marked to send. */
export function answer(draft: CountDraft, line: CountLine): CountDraft {
  const found = draft.lines.findIndex((item) => keyOf(item) === keyOf(line));
  const index = found < 0 ? draft.lines.length : found;
  const lines = [...draft.lines];
  lines[index] = line;
  const page = Math.floor(index / COUNT_PAGE_LINES);
  return { ...draft, lines, unsent: draft.unsent.includes(page) ? draft.unsent : [...draft.unsent, page] };
}

export const pageLines = (draft: CountDraft, page: number): CountLine[] => draft.lines.slice(page * COUNT_PAGE_LINES, (page + 1) * COUNT_PAGE_LINES);

/** After the server confirmed a page: sent, unless it changed meanwhile. */
export function confirmPage(draft: CountDraft, page: number, sent: CountLine[]): CountDraft {
  const same = JSON.stringify(pageLines(draft, page)) === JSON.stringify(sent);
  return same ? { ...draft, unsent: draft.unsent.filter((item) => item !== page) } : draft;
}

/** Lines of the pages the server has not confirmed. */
export const unsentLines = (draft: CountDraft): number => draft.unsent.reduce((sum, page) => sum + pageLines(draft, page).length, 0);
