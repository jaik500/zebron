/**
 * Purchasing (ZEB-INV-ARC-001, phase 3): what the pages show, as pure data
 * and functions. The lists, limits and sums are copies of
 * functions/src/inventory/purchase-core.ts;
 * tests/unit/inventory-purchase-model.test.ts checks that they agree.
 */
import type { StockUnit } from '../stock/stock-model';

export const MAX_LINES = 50;
export const MAX_RULES = 10;
export const MAX_STEPS = 3;
export const MAX_EQUIPMENT = 50;

export const REQUEST_STATUSES = ['draft', 'submitted', 'changes_requested', 'approved', 'rejected', 'withdrawn', 'ordered', 'done'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const ORDER_STATUSES = ['draft', 'issued', 'partly_received', 'received', 'closed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type LineKind = 'stock' | 'ci' | 'other';
export type StepRole = 'manager' | 'admin' | 'owner' | 'people';

export interface Step {
  role: StepRole;
  people: { uid: string; name: string }[];
  all: boolean;
}
export interface ApprovalRule {
  from: number;
  to: number | null;
  steps: Step[];
}
export interface PersonLimit {
  name: string;
  limit: number | null;
  storeIds: string[];
}
export interface Approvals {
  currency: string;
  rules: ApprovalRule[];
  people: Record<string, PersonLimit>;
  rates: Record<string, number>;
  /** How much an invoice may differ from the order, in percent. */
  tolerance?: number;
}
export const DEFAULT_TOLERANCE = 2;
export interface Approver {
  uid: string;
  name: string;
  rank: number;
}

/** Quantities and prices are for one pack when `per` is set. */
export interface PurchaseLine {
  itemId: string;
  kind: LineKind;
  name: string;
  unit: StockUnit;
  per: number | null;
  perName: string;
  qty: number;
  unitPrice: number;
  total: number;
}
export interface RequestLine extends PurchaseLine {
  supplierId: string;
  supplierName: string;
  poId: string;
}
export interface OrderLine extends PurchaseLine {
  requestLine: number;
  received: number;
  /** On a supplier's invoice already. */
  invoiced?: number;
}

export type InvoiceStatus = 'matched' | 'mismatch' | 'accepted' | 'cancelled';
export interface InvoiceDifference {
  problem: 'more_than_received' | 'price_higher' | 'total_differs';
  index: number;
  name: string;
  expected: number;
  actual: number;
}
export interface SupplierInvoice {
  id: string;
  number: string;
  date: string;
  status: InvoiceStatus;
  total: number;
  differences: InvoiceDifference[];
  note: string;
  reason: string;
  photoPath: string;
  byName: string;
  acceptedByName: string;
  closedByName: string;
  createdAt: number | null;
}

export interface Decision {
  step: number;
  round: number;
  byUid: string;
  byName: string;
  decision: 'approve' | 'change' | 'reject';
  note: string;
  at: number;
}

export interface PurchaseRequest {
  id: string;
  /** A service somebody asked for: one line, with answers and who does it (design 15.9). */
  type?: 'purchase' | 'service';
  offerId?: string;
  answers?: { question: string; answer: string }[];
  doer?: { uid: string; name: string } | null;
  doneNote?: string;
  number: string;
  status: RequestStatus;
  requesterUid: string;
  requesterName: string;
  storeId: string;
  storeName: string;
  reason: string;
  neededBy: string;
  lines: RequestLine[];
  total: number;
  currency: string;
  baseCurrency: string;
  totalBase: number | null;
  rate: number | null;
  rule: ApprovalRule | null;
  step: number;
  round: number;
  waitingFor: string[];
  approvals: Decision[];
  poIds: string[];
  closedByName: string;
  createdAt: number | null;
  submittedAt: number | null;
}

/** The parties of an order, copied on it when it is issued. */
export interface SupplierCopy {
  name: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  niu: string;
  paymentTerms: string;
}
export interface Buyer {
  name: string;
  address: string;
  niu: string;
  rccm: string;
}

export interface PurchaseOrder {
  id: string;
  number: string;
  status: OrderStatus;
  supplierId: string;
  supplier: SupplierCopy;
  storeId: string;
  storeName: string;
  storeAddress: string;
  buyer: Buyer | null;
  lines: OrderLine[];
  total: number;
  approvedTotal: number;
  currency: string;
  requestId: string;
  requestNumber: string;
  expectedAt: string;
  note: string;
  issuedOn: string;
  issuedByName: string;
  completedOn: string;
  closedReason: string;
  closedByName: string;
  createdByName: string;
  createdAt: number | null;
}

export interface ReceivedItem {
  ciId: string;
  tag: string;
  name: string;
  serial: string;
}
export interface Receipt {
  id: string;
  number: string;
  arrivedOn: string;
  note: string;
  photoPath: string;
  byName: string;
  at: number | null;
  lines: { name: string; unit: StockUnit; per: number | null; perName: string; qty: number; batchNo: string; expiry: string; items: ReceivedItem[] }[];
}

export interface SupplierStats {
  orders: number;
  onTime: number;
  late: number;
  lateDays: number;
  leadDays: number;
  short: number;
}
export interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  niu: string;
  paymentTerms: string;
  currency: string;
  leadTimeDays: number | null;
  notes: string;
  active: boolean;
  stats: SupplierStats;
}
export interface SupplierPrice {
  itemId: string;
  name: string;
  unit: StockUnit;
  per: number | null;
  perName: string;
  unitPrice: number;
  currency: string;
  leadTimeDays: number | null;
  /** The order it comes from; empty when typed by hand. */
  source: string;
  updatedAt: number | null;
}

/** An entry of the catalogue to put on a line: goods in stock or a model of equipment. */
export interface CatalogueChoice {
  itemId: string;
  kind: 'stock' | 'ci';
  name: string;
  detail: string;
  unit: StockUnit;
  per: number | null;
  perName: string;
  /** What one line unit (a pack, when there is one) cost last, in the organization's currency. */
  price: number | null;
  usualSupplierId: string;
}

// ------------------------------------------------------------ words

export const REQUEST_LABELS: Record<RequestStatus, string> = {
  draft: 'Draft',
  submitted: 'Waiting for approval',
  changes_requested: 'To change',
  approved: 'Approved, not ordered yet',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  ordered: 'Ordered',
  done: 'Done',
};
/** The status in words: an approved service has nothing to order. */
export const requestLabel = (request: Pick<PurchaseRequest, 'type' | 'status'>): string => (request.type === 'service' && request.status === 'approved' ? 'To be done' : REQUEST_LABELS[request.status]);
export const ORDER_LABELS: Record<OrderStatus, string> = {
  draft: 'Draft',
  issued: 'Awaiting delivery',
  partly_received: 'Partly received',
  received: 'All received',
  closed: 'Closed, part not delivered',
  cancelled: 'Cancelled',
};
const WAITING = 'bg-amber-100 text-amber-800';
const GOOD = 'bg-emerald-100 text-emerald-800';
const QUIET = 'bg-slate-100 text-slate-700';
export const REQUEST_PILLS: Record<RequestStatus, string> = {
  draft: QUIET,
  submitted: WAITING,
  changes_requested: WAITING,
  approved: GOOD,
  rejected: 'bg-red-100 text-red-800',
  withdrawn: QUIET,
  ordered: 'bg-sky-100 text-sky-800',
  done: GOOD,
};
export const ORDER_PILLS: Record<OrderStatus, string> = {
  draft: QUIET,
  issued: 'bg-sky-100 text-sky-800',
  partly_received: WAITING,
  received: GOOD,
  closed: QUIET,
  cancelled: QUIET,
};
export const INVOICE_LABELS: Record<InvoiceStatus, string> = {
  matched: 'Matches',
  mismatch: 'Does not match',
  accepted: 'Accepted',
  cancelled: 'Cancelled',
};
export const INVOICE_PILLS: Record<InvoiceStatus, string> = { matched: GOOD, mismatch: WAITING, accepted: GOOD, cancelled: QUIET };
export const PROBLEM_TEXTS: Record<InvoiceDifference['problem'], string> = {
  more_than_received: '{name}: {actual} invoiced, but {expected} arrived and not invoiced yet.',
  price_higher: '{name}: {actual} for one, but {expected} on the order.',
  total_differs: 'The total is {actual}, but the lines and other costs make {expected}.',
};
export const ROLE_LABELS: Record<StepRole, string> = {
  manager: 'A manager, administrator or owner',
  admin: 'An administrator or owner',
  owner: 'An owner',
  people: 'Chosen people',
};
export const DECISION_LABELS: Record<Decision['decision'], string> = { approve: 'Approved', change: 'Sent back', reject: 'Rejected' };

// ------------------------------------------------------------ sums

export const roundMoney = (value: number, currency: string): number => (currency === 'XAF' ? Math.round(value) : Math.round(value * 100) / 100);
export const lineTotal = (qty: number, unitPrice: number, currency: string): number => roundMoney(qty * unitPrice, currency);
export const sumMoney = (values: number[], currency: string): number => roundMoney(values.reduce((sum, value) => sum + value, 0), currency);

/** An amount typed by a person: "45 000", "45,5". null: not a price above zero. */
export function readPrice(text: unknown): number | null {
  const value = typeof text === 'number' ? text : Number(String(text ?? '').trim().replace(/\s/g, '').replace(',', '.') || NaN);
  return Number.isFinite(value) && value > 0 && value <= 1e12 ? Math.round(value * 100) / 100 : null;
}

const byRole = (role: StepRole): Step => ({ role, people: [], all: false });
export function defaultApprovals(currency: string): Approvals {
  const [low, high] = currency === 'XAF' ? [100_000, 1_000_000] : [150, 1_500];
  return {
    currency,
    people: {},
    rates: {},
    rules: [
      { from: 0, to: low, steps: [byRole('manager')] },
      { from: low, to: high, steps: [byRole('admin')] },
      { from: high, to: null, steps: [byRole('admin'), byRole('owner')] },
    ],
  };
}

/** Packs are counted whole, whatever is in them. */
export const countedIn = (line: Pick<PurchaseLine, 'unit' | 'per'>): StockUnit => (line.per ? 'unit' : line.unit);

export const stillToCome = (line: OrderLine): number => Math.max(0, Math.round((line.qty - line.received) * 1000) / 1000);

/** How many packs or pieces bring a low product back to its maximum (or to twice its minimum when it has none). */
export function quantityToOrder(product: { stock: number; min: number; max: number | null }, per: number | null, unit: StockUnit): number {
  const missing = Math.max(product.max ?? product.min * 2, product.min) - product.stock;
  if (missing <= 0) return 1;
  return per ? Math.ceil(missing / per) : unit === 'unit' ? Math.ceil(missing) : Math.round(missing * 1000) / 1000;
}

/** Percent of finished deliveries that came on time; null before the first. */
export function onTimePercent(stats: SupplierStats): number | null {
  const known = stats.onTime + stats.late;
  return known ? Math.round((stats.onTime / known) * 100) : null;
}
/** Average days from an order to its last delivery. */
export function averageLead(stats: SupplierStats): number | null {
  const finished = stats.orders - stats.short;
  return finished > 0 ? Math.round(stats.leadDays / finished) : null;
}
