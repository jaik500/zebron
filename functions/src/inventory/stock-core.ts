/* eslint-disable max-len */
/**
 * Stock in Zebron Assets & Inventory (ZEB-INV-ARC-001, phase 2): the rules
 * as pure functions (no Firebase), tested in tests/unit/inventory-stock.test.ts.
 *
 * One ledger, shared with Zebron POS: a location's product holds `stock`, and
 * every change of it has a line in `stockMovements`. The till writes sales;
 * everything else is written by inventoryAction.
 */
import {Data, InventoryError, cleanDate, cleanNote, cleanNumber, cleanText} from "./inventory-core";

export const UNITS = ["unit", "kg"] as const;
export type Unit = (typeof UNITS)[number];

/** What people can record by hand. Sales, transfers and counts have their own actions. */
export const MOVE_KINDS = ["received", "returned", "damaged", "adjusted"] as const;
export type StockMoveKind = (typeof MOVE_KINDS)[number];
/** Why a quantity was adjusted. */
export const ADJUST_REASONS = ["correction", "lost", "found", "used", "supplier_return", "other"] as const;

export const MAX_MOVE_LINES = 100;
export const MAX_LINK_LINES = 50;
/** Batches kept on one product: those with something left. */
export const MAX_BATCHES = 30;
export const COUNT_PAGE_LINES = 200;
/** "Expiring" is within this many days. */
export const EXPIRY_DAYS = 30;

/** Three decimals: kilograms are weighed to the gram, and sums of them drift. */
export const round3 = (value: number): number => Math.round(value * 1000) / 1000 || 0;
const round2 = (value: number): number => Math.round(value * 100) / 100;

/** A quantity above zero: whole for units, to the gram for kilograms. */
export function checkQty(value: unknown, unit: Unit, name: string): number {
  const qty = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(qty) || round3(qty) <= 0 || qty > 1e7 || (unit === "unit" && !Number.isInteger(qty))) {
    throw new InventoryError("ZINV-STK-004", unit === "unit" ? "{name}: enter a whole quantity above zero." : "{name}: enter a quantity above zero.", "invalid-argument", {name});
  }
  return round3(qty);
}

// ------------------------------------------------------------ low stock

/** Low: at the minimum or under it, as the POS Products page shows it. */
export const isLow = (stock: number, min: number): boolean => round3(stock) <= min;

/** What a change does to the low-stock signal: opens it, closes it or nothing. */
export function signalChange(before: {stock: number; min: number}, after: {stock: number; min: number}): "open" | "close" | "" {
  const was = isLow(before.stock, before.min);
  const is = isLow(after.stock, after.min);
  return is === was ? "" : is ? "open" : "close";
}

// ------------------------------------------------------------ cost

/** Moving average cost after a delivery; unchanged when its cost is not known. */
export function averageCost(stock: number, cost: number | null, qty: number, unitCost: number | null): number | null {
  if (unitCost === null) return cost;
  const base = Math.max(0, stock);
  if (cost === null || base === 0) return round2(unitCost);
  return round2((base * cost + qty * unitCost) / (base + qty));
}

// ------------------------------------------------------------ batches

/** `qty`: what was left of it at the last change made by the server. Sales since then are worked out (allocate). */
export interface Batch { no: string; expiry: string; qty: number }

const LAST = "9999-12-31";
/** First to expire first; without a date last. */
const byExpiry = (a: Batch, b: Batch): number => (a.expiry || LAST).localeCompare(b.expiry || LAST) || a.no.localeCompare(b.no);

export function readBatches(value: unknown): Batch[] {
  return (Array.isArray(value) ? value as Data[] : [])
    .map((item) => ({no: String(item?.no ?? ""), expiry: String(item?.expiry ?? ""), qty: Number(item?.qty) || 0}))
    .filter((item) => item.qty > 0);
}

/**
 * First expiry, first out (design 11.5): sales do not say which batch they
 * took, so the stock now belongs to the batches that expire last, and what is
 * gone came from stock without a batch, then from the first to expire.
 */
export function allocate(batches: Batch[], stock: number): Batch[] {
  let left = Math.max(0, round3(stock));
  const result: Batch[] = [];
  for (const batch of [...batches].sort(byExpiry).reverse()) {
    const qty = round3(Math.min(batch.qty, left));
    left = round3(left - qty);
    if (qty > 0) result.push({...batch, qty});
  }
  return result.reverse();
}

const sameBatch = (a: Pick<Batch, "no" | "expiry">, b: Pick<Batch, "no" | "expiry">): boolean => a.no === b.no && a.expiry === b.expiry;

export function addBatch(batches: Batch[], batch: Batch, name: string): Batch[] {
  const found = batches.some((item) => sameBatch(item, batch));
  const next = found ? batches.map((item) => (sameBatch(item, batch) ? {...item, qty: round3(item.qty + batch.qty)} : item)) : [...batches, batch];
  if (next.length > MAX_BATCHES) throw new InventoryError("ZINV-STK-006", "{name} already has {max} batches with stock here. Count it, or write off old batches first.", "failed-precondition", {name, max: MAX_BATCHES});
  return next.sort(byExpiry);
}

/** Takes from one named batch (damaged, expired). */
export function takeFromBatch(batches: Batch[], batch: Pick<Batch, "no" | "expiry">, qty: number, name: string): Batch[] {
  const found = batches.find((item) => sameBatch(item, batch));
  if (!found || found.qty < qty) {
    throw new InventoryError("ZINV-STK-005", "{name}: only {qty} left in batch {batch}.", "failed-precondition", {name, qty: found?.qty ?? 0, batch: batch.no || batch.expiry || "?"});
  }
  return batches.map((item) => (item === found ? {...item, qty: round3(item.qty - qty)} : item)).filter((item) => item.qty > 0);
}

/** What leaves first when `qty` goes out: stock without a batch, then the first to expire. */
export function takeFirst(batches: Batch[], stock: number, qty: number): Batch[] {
  const now = allocate(batches, stock);
  const loose = round3(Math.max(0, stock) - now.reduce((sum, batch) => sum + batch.qty, 0));
  let left = round3(qty - Math.min(qty, loose));
  const taken: Batch[] = [];
  for (const batch of now) {
    const part = round3(Math.min(batch.qty, left));
    left = round3(left - part);
    if (part > 0) taken.push({...batch, qty: part});
  }
  return taken;
}

/** The part of a sent quantity that arrived: what is missing is taken off the last to expire. */
export function arrivedBatches(sent: Batch[], arrived: number): Batch[] {
  let left = arrived;
  return sent.map((batch) => {
    const qty = round3(Math.min(batch.qty, left));
    left = round3(left - qty);
    return {...batch, qty};
  }).filter((batch) => batch.qty > 0);
}

/** YYYY-MM-DD moved by some days. */
export const addDays = (date: string, days: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** Batches with stock that have expired or expire within `days`. */
export function expiring(batches: Batch[], stock: number, today: string, days = EXPIRY_DAYS): Batch[] {
  const until = addDays(today, days);
  return allocate(batches, stock).filter((batch) => batch.expiry && batch.expiry <= until);
}

// ------------------------------------------------------------ items and lines

export interface ProductNames { name: string; nameFr: string; nameEn: string }

/**
 * The names of an item or product. `name` is the main one (French first),
 * which older tills and pages show and change; when it is neither of the two,
 * one of them changed it and it alone counts (ZEB-INV-ARC-001 section 15.11).
 */
export function readNames(data: Data | undefined): ProductNames {
  const [name, nameFr, nameEn] = [data?.name, data?.nameFr, data?.nameEn].map((value) => String(value ?? ""));
  return name && (name === nameFr || name === nameEn) ? {name, nameFr, nameEn} : {name, nameFr: "", nameEn: ""};
}

/** The names as a form sends them; an older form sends `name` only, and leaves the names it does not know as they were. */
function checkNames(data: Data, before?: Data): ProductNames {
  const [nameFr, nameEn] = [cleanText(data.nameFr, 120), cleanText(data.nameEn, 120)];
  if (nameFr || nameEn) return {name: nameFr || nameEn, nameFr, nameEn};
  const [name, old] = [cleanText(data.name, 120), readNames(before)];
  return name && [old.nameFr, old.nameEn].includes(name) ? old : {name, nameFr: "", nameEn: ""};
}

export interface StockItemFields extends ProductNames {
  sku: string; category: string; barcodes: string[]; unit: Unit; purchaseUnit: string; perPurchaseUnit: number | null;
  costPrice: number | null; tracksBatches: boolean; active: boolean;
}

/** Checks an item of the stock catalogue as the form sends it. */
export function checkStockItem(input: unknown, before?: Data): StockItemFields {
  const data = (input ?? {}) as Data;
  const names = checkNames(data, before);
  if (names.name.length < 2) throw new InventoryError("ZINV-AST-003", "Give the item a name.", "invalid-argument");
  const perPurchaseUnit = cleanNumber(data.perPurchaseUnit, "Quantity in one carton", 0.001, 100000);
  return {
    ...names,
    sku: cleanText(data.sku, 60),
    category: cleanText(data.category, 60),
    barcodes: [...new Set((Array.isArray(data.barcodes) ? data.barcodes : []).map((code) => cleanText(code, 48)).filter(Boolean))].slice(0, 10),
    unit: data.unit === "kg" ? "kg" : "unit",
    purchaseUnit: perPurchaseUnit ? cleanText(data.purchaseUnit, 40) : "",
    perPurchaseUnit,
    costPrice: cleanNumber(data.costPrice, "Cost", 0, 1e12),
    tracksBatches: data.tracksBatches === true,
    active: data.active !== false,
  };
}

/** The barcode a till reads: the maker's first one, else the internal code. */
export const mainCode = (barcodes: string[], internalCode: string): string => barcodes[0] ?? internalCode;

export interface MoveLine { productId: string; itemId: string; qty: unknown; batchNo: string; expiry: string; unitCost: number | null; note: string }

/** The lines of a movement recorded by hand, before the products are read. */
export function checkMoveLines(kind: StockMoveKind, input: unknown): MoveLine[] {
  const rows = Array.isArray(input) ? input as Data[] : [];
  if (!rows.length || rows.length > MAX_MOVE_LINES) throw new InventoryError("ZINV-STK-004", "Send 1 to {max} lines at a time.", "invalid-argument", {max: MAX_MOVE_LINES});
  return rows.map((row) => ({
    productId: String(row?.productId ?? ""),
    itemId: String(row?.itemId ?? ""),
    qty: row?.qty,
    batchNo: cleanText(row?.batchNo, 40),
    expiry: cleanDate(row?.expiry, "Expiry date"),
    unitCost: kind === "received" ? cleanNumber(row?.unitCost, "Cost", 0, 1e12) : null,
    note: cleanNote(row?.note, 200),
  }));
}

/** How a movement changes the stock: adjusted lines carry their sign. */
export function moveChange(kind: StockMoveKind, value: unknown, unit: Unit, name: string): number {
  if (kind === "damaged") return -checkQty(value, unit, name);
  if (kind === "adjusted" && Number(value) < 0) return -checkQty(-Number(value), unit, name);
  return checkQty(value, unit, name);
}

/** Only a till may take stock below zero. */
export function refuseBelowZero(stock: number, change: number, name: string): void {
  if (change < 0 && round3(stock + change) < 0) {
    throw new InventoryError("ZINV-STK-003", "{name}: only {qty} in stock here. Count it or correct the quantity first.", "failed-precondition", {name, qty: round3(stock)});
  }
}

// ------------------------------------------------------------ counts (design 11.4)

export const COUNT_TYPES = ["full", "cycle", "verify"] as const;
export type CountType = (typeof COUNT_TYPES)[number];

export interface CountPage { device: string; byName: string; lines: Data[] }
export interface MergedLine { productId: string; counted: number; at: number; people: {name: string; counted: number}[] }

/**
 * One quantity per product from all the phones. A phone's last answer
 * replaces its earlier ones; answers of several phones are added up (the shop
 * and the back room) and marked, so a manager can check them. Answers from
 * before a recount was asked are left out.
 */
export function mergeCount(pages: CountPage[], recount: Record<string, number>, now: number): MergedLine[] {
  const latest = new Map<string, {productId: string; counted: number; at: number; name: string}>();
  for (const page of pages) {
    for (const line of page.lines) {
      const productId = String(line?.productId ?? "");
      const counted = Number(line?.counted);
      const at = Math.min(Number(line?.at) || 0, now);
      if (!productId || at <= 0 || !Number.isFinite(counted) || counted < 0 || at <= (recount[productId] ?? 0)) continue;
      const key = `${page.device} ${productId}`;
      const before = latest.get(key);
      if (!before || before.at <= at) latest.set(key, {productId, counted: round3(counted), at, name: page.byName});
    }
  }
  const merged = new Map<string, MergedLine>();
  for (const {productId, counted, at, name} of latest.values()) {
    const line = merged.get(productId) ?? {productId, counted: 0, at: 0, people: []};
    line.counted = round3(line.counted + counted);
    line.at = Math.max(line.at, at);
    line.people.push({name, counted});
    merged.set(productId, line);
  }
  return [...merged.values()];
}

/** One movement as counts see it. `at`: when it really happened, not when it reached the server. */
export interface Happened { productId: string; change: number; at: number }

/**
 * When a movement really happened: a sale made offline carries its own time
 * (`soldAt`); a correction of a count belongs to the moment of counting.
 */
export function happenedAt(movement: {at: number; soldAt?: number | null; countedAt?: number | null}): number {
  return movement.countedAt ?? Math.min(movement.soldAt ?? movement.at, movement.at);
}

/**
 * The stock the books had at the moment `at`: the stock now, without what
 * happened since. Sales during and after the count, and sales of offline
 * tills that arrived late, therefore do not disturb it.
 */
export function expectedAt(stockNow: number, movements: Happened[], productId: string, at: number): number {
  return round3(movements.reduce((stock, item) => (item.productId === productId && item.at > at ? stock - item.change : stock), stockNow));
}

export interface CountDifference { productId: string; counted: number; expected: number; diff: number; at: number; people: {name: string; counted: number}[] }

/** Each counted product with what was expected. `lastCount`: products corrected by a later count are left out. */
export function countDifferences(lines: MergedLine[], stock: Map<string, number>, movements: Happened[], lastCount: Map<string, number>): CountDifference[] {
  return lines
    .filter((line) => stock.has(line.productId) && line.at > (lastCount.get(line.productId) ?? 0))
    .map((line) => {
      const expected = expectedAt(stock.get(line.productId) ?? 0, movements, line.productId, line.at);
      return {...line, expected, diff: round3(line.counted - expected)};
    });
}

// ------------------------------------------------------------ verify by scan (design 8.6)

export interface ExpectedAsset { ciId: string; tag: string; name: string }

/** What a verification found: at its place, missing, or belonging elsewhere (still to be looked up). */
export function verifyResult(expected: ExpectedAsset[], scanned: string[]): {found: ExpectedAsset[]; missing: ExpectedAsset[]; others: string[]} {
  const tags = new Set(scanned);
  const known = new Set(expected.map((item) => item.tag));
  return {
    found: expected.filter((item) => tags.has(item.tag)),
    missing: expected.filter((item) => !tags.has(item.tag)),
    others: [...tags].filter((tag) => !known.has(tag)),
  };
}

// ------------------------------------------------------------ refunds at the till

export const REFUND_METHODS = ["cash", "mtn", "orange"] as const;

export interface RefundLine { index: number; productId: string; name: string; unit: Unit; qty: number; unitPrice: number; total: number; taxable: boolean; restock: boolean }

/**
 * The lines of a refund, checked against the sale and its earlier refunds:
 * never more than was sold, and never more money than was paid.
 */
export function planRefund(sale: Data, earlier: Data[], input: unknown): {lines: RefundLine[]; total: number; taxable: number; vat: number} {
  const sold = Array.isArray(sale.lines) ? sale.lines as Data[] : [];
  const rows = Array.isArray(input) ? input as Data[] : [];
  const back = new Map<number, {qty: number; total: number}>();
  for (const refund of earlier) {
    for (const line of (Array.isArray(refund.lines) ? refund.lines as Data[] : [])) {
      const index = Number(line.index);
      const sum = back.get(index) ?? {qty: 0, total: 0};
      back.set(index, {qty: round3(sum.qty + Number(line.qty)), total: sum.total + Number(line.total)});
    }
  }
  const seen = new Set<number>();
  const lines = rows.map((row): RefundLine => {
    const index = Number(row?.index);
    const line = Number.isInteger(index) ? sold[index] : undefined;
    if (!line || seen.has(index)) throw new InventoryError("ZINV-RFD-002", "This line is not on the receipt.", "invalid-argument");
    seen.add(index);
    const name = String(line.name ?? "");
    const unit: Unit = line.unit === "kg" ? "kg" : "unit";
    const qty = checkQty(row.qty, unit, name);
    const before = back.get(index) ?? {qty: 0, total: 0};
    const left = round3(Number(line.qty) - before.qty);
    if (qty > left) throw new InventoryError("ZINV-RFD-001", "{name}: only {qty} can still be refunded on this receipt.", "failed-precondition", {name, qty: Math.max(0, left)});
    const money = Number(line.total) - before.total;
    const unitPrice = Number(line.unitPrice) || 0;
    return {
      index, productId: String(line.productId ?? ""), name, unit, qty, unitPrice, taxable: line.taxable === true, restock: row.restock !== false,
      total: qty === left ? money : Math.min(money, Math.round(unitPrice * qty)),
    };
  });
  if (!lines.length) throw new InventoryError("ZINV-RFD-002", "Choose what the customer brings back.", "invalid-argument");
  const total = lines.reduce((sum, line) => sum + line.total, 0);
  const taxable = lines.reduce((sum, line) => sum + (line.taxable ? line.total : 0), 0);
  const rate = Number((sale.totals as Data | undefined)?.vatRate ?? 0) / 100;
  return {lines, total, taxable, vat: Math.round((taxable * rate) / (1 + rate))};
}
