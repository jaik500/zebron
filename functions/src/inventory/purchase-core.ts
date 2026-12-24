/* eslint-disable max-len */
/**
 * Purchasing in Zebron Assets & Inventory (ZEB-INV-ARC-001, phase 3): who
 * approves a request, how it becomes purchase orders and what a delivery
 * changes, as pure functions (no Firebase), tested in
 * tests/unit/inventory-purchasing.test.ts. The web app keeps a copy of the
 * few it shows (purchasing/purchase-model.ts; a test checks that they agree).
 */
import {CURRENCIES, Data, InventoryError, RANK, cleanDate, cleanNote, cleanNumber, cleanText} from "./inventory-core";
import {Unit, checkQty, round3} from "./stock-core";

export type Currency = (typeof CURRENCIES)[number];

export const MAX_LINES = 50;
export const MAX_RULES = 10;
export const MAX_STEPS = 3;
/** Pieces of equipment registered by one delivery (each has a tag and a history). */
export const MAX_EQUIPMENT = 50;

export const REQUEST_STATUSES = ["draft", "submitted", "changes_requested", "approved", "rejected", "withdrawn", "ordered", "done"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const ORDER_STATUSES = ["draft", "issued", "partly_received", "received", "closed", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// ------------------------------------------------------------ money

/** Whole francs; cents for dollars and euros. */
export const roundMoney = (value: number, currency: string): number => (currency === "XAF" ? Math.round(value) : Math.round(value * 100) / 100);
export const lineTotal = (qty: number, unitPrice: number, currency: string): number => roundMoney(qty * unitPrice, currency);
export const sumMoney = (values: number[], currency: string): number => roundMoney(values.reduce((sum, value) => sum + value, 0), currency);

/** An amount in a sentence: "150 000 FCFA", with plain spaces. */
export function moneyText(amount: number, currency: string, french: boolean): string {
  const text = new Intl.NumberFormat(french ? "fr-FR" : "en-US", {maximumFractionDigits: currency === "XAF" ? 0 : 2}).format(amount).replace(/[\u00a0\u202f]/g, " ");
  return `${text} ${currency === "XAF" ? "FCFA" : currency}`;
}

/** What one unit of another currency is worth in the organization's own. */
export type Rates = Partial<Record<Currency, number>>;

/** The amount the approval rules look at, and the rate used (kept on the request). */
export function toBase(total: number, currency: string, base: string, rates: Rates): {totalBase: number; rate: number} {
  if (currency === base) return {totalBase: total, rate: 1};
  const rate = rates[currency as Currency];
  if (!rate) throw new InventoryError("ZINV-REQ-004", "There is no exchange rate for {currency} yet. An administrator sets it under Rules, Approvals.", "failed-precondition", {currency});
  return {totalBase: Math.round(total * rate * 100) / 100, rate};
}

// ------------------------------------------------------------ lines of a request

/** stock: raises stock when it arrives; ci: equipment, licence…; other: only noted, or registered as equipment on arrival. */
export type LineKind = "stock" | "ci" | "other";

/** Quantities and prices are for one pack when `per` is set (a carton of 24), else for one unit or kilogram. */
export interface LineItem {
  itemId: string; kind: LineKind; name: string; unit: Unit; per: number | null; perName: string;
}
export interface RequestLine extends LineItem {
  qty: number; unitPrice: number; total: number; supplierId: string; supplierName: string; poId: string;
}

/** A line as the form sends it, before the catalogue is read. */
export interface LineInput { itemId: string; name: string; qty: unknown; unitPrice: unknown; supplierId: string }

export function readLines(input: unknown): LineInput[] {
  const rows = Array.isArray(input) ? input as Data[] : [];
  if (!rows.length || rows.length > MAX_LINES) throw new InventoryError("ZINV-REQ-005", "Put 1 to {max} lines on a request.", "invalid-argument", {max: MAX_LINES});
  return rows.map((row) => ({
    itemId: typeof row?.itemId === "string" ? row.itemId : "", name: cleanText(row?.name, 160), qty: row?.qty, unitPrice: row?.unitPrice,
    supplierId: typeof row?.supplierId === "string" ? row.supplierId : "",
  }));
}

/** What a line says about its catalogue item; free text without one. */
export function lineItem(input: LineInput, item: Data | undefined): LineItem {
  if (!item) {
    if (input.name.length < 2) throw new InventoryError("ZINV-REQ-005", "Say what each line is.", "invalid-argument");
    return {itemId: "", kind: "other", name: input.name, unit: "unit", per: null, perName: ""};
  }
  const per = item.kind === "stock" ? cleanNumber(item.perPurchaseUnit, "Quantity in one carton", 0, 1e6) || null : null;
  return {
    itemId: input.itemId, kind: item.kind === "stock" ? "stock" : "ci", name: String(item.name ?? ""),
    unit: item.kind === "stock" && item.unit === "kg" ? "kg" : "unit", per, perName: per ? cleanText(item.purchaseUnit, 40) : "",
  };
}

/** Packs are counted whole, whatever is in them. */
const countedIn = (line: Pick<LineItem, "unit" | "per">): Unit => (line.per ? "unit" : line.unit);

/** The price of one, above zero: approval depends on it. */
export function checkPrice(value: unknown, name: string): number {
  const price = cleanNumber(value, "Price", 0, 1e12);
  if (!price) throw new InventoryError("ZINV-REQ-005", "{name}: enter the price of one, or your best estimate.", "invalid-argument", {name});
  return Math.round(price * 100) / 100;
}

export function checkLine(input: LineInput, item: LineItem, currency: string, supplierName: string): RequestLine {
  const qty = checkQty(input.qty, countedIn(item), item.name);
  const unitPrice = checkPrice(input.unitPrice, item.name);
  return {...item, qty, unitPrice, total: lineTotal(qty, unitPrice, currency), supplierId: supplierName ? input.supplierId : "", supplierName, poId: ""};
}

// ------------------------------------------------------------ approval rules (design 10.6)

export const STEP_ROLES = ["manager", "admin", "owner"] as const;
export type StepRole = (typeof STEP_ROLES)[number];
/** Someone with this role or a higher one; or named people, any one of them or all. */
export interface Step { role: StepRole | "people"; people: {uid: string; name: string}[]; all: boolean }
/** Amounts from `from` (included) to `to` (not included; null: no end). */
export interface ApprovalRule { from: number; to: number | null; steps: Step[] }
/** What one person may approve: up to an amount, and for some locations only. */
export interface PersonLimit { name: string; limit: number | null; storeIds: string[] }
export interface Approvals { currency: string; rules: ApprovalRule[]; people: Record<string, PersonLimit>; rates: Rates }

/** A manager, administrator or owner of the organization. */
export interface Approver { uid: string; name: string; rank: number }

const byRole = (role: StepRole): Step => ({role, people: [], all: false});

/** What applies until an administrator changes it (section 16, decision 8; the same steps in dollars and euros). */
export function defaultApprovals(currency: string): Approvals {
  const [low, high] = currency === "XAF" ? [100_000, 1_000_000] : [150, 1_500];
  return {
    currency, people: {}, rates: {},
    rules: [
      {from: 0, to: low, steps: [byRole("manager")]},
      {from: low, to: high, steps: [byRole("admin")]},
      {from: high, to: null, steps: [byRole("admin"), byRole("owner")]},
    ],
  };
}

/** The one rule whose range holds the amount: the ranges follow each other, so there is always exactly one. */
export function chooseRule(rules: ApprovalRule[], amount: number): ApprovalRule {
  const rule = rules.find((item) => amount >= item.from && (item.to === null || amount < item.to));
  if (!rule) throw nobody(amount);
  return rule;
}

/** Digits in threes, read the same in English and French. */
const grouped = (amount: number): string => new Intl.NumberFormat("fr-FR", {maximumFractionDigits: 2}).format(amount).replace(/[\u00a0\u202f]/g, " ");

const nobody = (amount: number) => new InventoryError(
  "ZINV-REQ-003", "Nobody can approve an amount of {amount}: nobody approves their own request, and the rules or limits leave no one else. An administrator changes this under Rules, Approvals.", "failed-precondition", {amount: grouped(amount)},
);

export interface Decision { step: number; round: number; byUid: string; byName: string; decision: "approve" | "change" | "reject"; note: string; at: number }

/** What a decision is about. */
export interface Asked { requesterUid: string; totalBase: number; storeId: string }

/**
 * Why this person may not approve this step, or null when they may.
 * `approved`: who approved a step of this round already. One person does not
 * stand for two steps, except an owner, whose word is the last one anyway.
 */
export function refusalOf(asked: Asked, step: Step, person: Approver, limits: Record<string, PersonLimit>, approved: {uid: string; step: number}[], stepIndex: number): InventoryError | null {
  if (person.uid === asked.requesterUid) return new InventoryError("ZINV-REQ-001", "You cannot approve your own request.", "permission-denied");
  const named = step.people.some((item) => item.uid === person.uid);
  if (person.rank < RANK.manager || (step.role === "people" ? !named : person.rank < RANK[step.role])) {
    return new InventoryError("ZINV-REQ-006", "This step waits for someone else.", "permission-denied");
  }
  const mine = approved.filter((item) => item.uid === person.uid);
  if (mine.some((item) => item.step === stepIndex) || (mine.length && person.rank < RANK.owner)) {
    return new InventoryError("ZINV-REQ-007", "You already approved this request. Another person approves this step.", "permission-denied");
  }
  const own = limits[person.uid];
  if (own && own.limit !== null && asked.totalBase > own.limit) return new InventoryError("ZINV-REQ-002", "The amount is above your approval limit. Someone with a higher limit approves it.", "permission-denied");
  if (own?.storeIds.length && !own.storeIds.includes(asked.storeId)) return new InventoryError("ZINV-REQ-008", "You approve for other locations only.", "permission-denied");
  return null;
}

/** Whether a step has every approval it needs. */
export function stepDone(step: Step, approvedBy: string[]): boolean {
  return step.role === "people" && step.all ? step.people.every((item) => approvedBy.includes(item.uid)) : approvedBy.length > 0;
}

/**
 * Whether the people there are can complete all steps, so a request never
 * waits for nobody. Tries who could take which step (at most 3 steps).
 */
export function canFinish(asked: Asked, steps: Step[], people: Approver[], limits: Record<string, PersonLimit>): boolean {
  const needs = steps.flatMap((step, index) => (step.role === "people" && step.all ? step.people.map((item) => ({step, index, uid: item.uid})) : [{step, index, uid: ""}]));
  const fill = (at: number, approved: {uid: string; step: number}[]): boolean => {
    if (at === needs.length) return true;
    const {step, index, uid} = needs[at];
    return people.some((person) => (!uid || person.uid === uid) && !refusalOf(asked, step, person, limits, approved, index) && fill(at + 1, [...approved, {uid: person.uid, step: index}]));
  };
  return fill(0, []);
}

export function refuseUnapprovable(asked: Asked, steps: Step[], people: Approver[], limits: Record<string, PersonLimit>, shown = asked.totalBase): void {
  if (!canFinish(asked, steps, people, limits)) throw nobody(shown);
}

/** The rules, limits and rates as the Rules page sends them. */
export function checkApprovals(input: unknown, currency: string, people: Approver[]): Approvals {
  const data = (input ?? {}) as Data;
  const byUid = new Map(people.map((person) => [person.uid, person]));
  const rows = (Array.isArray(data.rules) ? data.rules as Data[] : []).slice(0, MAX_RULES + 1);
  if (!rows.length || rows.length > MAX_RULES) throw new InventoryError("ZINV-REQ-009", "Keep 1 to {max} approval rules.", "invalid-argument", {max: MAX_RULES});
  const starts = rows.map((row) => cleanNumber(row?.from, "From", 0, 1e12) ?? 0);
  if (starts[0] !== 0) throw new InventoryError("ZINV-REQ-009", "The first rule starts at 0.", "invalid-argument");
  if (starts.some((from, index) => index > 0 && from <= starts[index - 1])) throw new InventoryError("ZINV-REQ-009", "Each rule starts at a higher amount than the one before.", "invalid-argument");
  const rules = rows.map((row, index): ApprovalRule => {
    const steps = (Array.isArray(row.steps) ? row.steps as Data[] : []).map((step): Step => {
      if (STEP_ROLES.includes(step?.role as never)) return byRole(step.role as StepRole);
      const uids = [...new Set((Array.isArray(step?.people) ? step.people as Data[] : []).map((item) => String(item?.uid ?? "")))];
      const named = uids.flatMap((uid) => byUid.get(uid) ?? []).slice(0, 10).map(({uid, name}) => ({uid, name}));
      if (!named.length) throw new InventoryError("ZINV-REQ-009", "Choose the people of each step. They must be managers, administrators or owners.", "invalid-argument");
      return {role: "people", people: named, all: step.all === true};
    });
    if (!steps.length || steps.length > MAX_STEPS) throw new InventoryError("ZINV-REQ-009", "Give each rule 1 to {max} steps.", "invalid-argument", {max: MAX_STEPS});
    return {from: starts[index], to: starts[index + 1] ?? null, steps};
  });
  const limits: Record<string, PersonLimit> = {};
  for (const [uid, value] of Object.entries((data.people ?? {}) as Record<string, Data>)) {
    const person = byUid.get(uid);
    // An owner cannot be limited by an administrator.
    if (!person || person.rank >= RANK.owner) continue;
    const limit = cleanNumber(value?.limit, "Approval limit", 0, 1e12);
    const storeIds = (Array.isArray(value?.storeIds) ? value.storeIds : []).filter((storeId): storeId is string => typeof storeId === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(storeId)).slice(0, 100);
    if (limit !== null || storeIds.length) limits[uid] = {name: person.name, limit, storeIds};
  }
  const rates: Rates = {};
  for (const code of CURRENCIES) {
    const rate = code === currency ? null : cleanNumber((data.rates as Data | undefined)?.[code], "Exchange rate", 0, 1e9);
    if (rate) rates[code] = rate;
  }
  // The highest amount of each range must have someone, whoever asks for it.
  for (const rule of rules) refuseUnapprovable({requesterUid: "", totalBase: rule.to === null ? rule.from : rule.to - 0.01, storeId: ""}, rule.steps, people, limits, rule.from);
  return {currency, rules, people: limits, rates};
}

// ------------------------------------------------------------ purchase orders

export interface OrderLine extends LineItem {
  /** Its line on the request. */
  requestLine: number;
  qty: number; unitPrice: number; total: number; received: number;
  /** On a supplier's invoice already (invoice-core.ts). */
  invoiced?: number;
}

export interface OrderGroup { supplierId: string; lines: OrderLine[]; total: number }

/** One order per supplier, in the order the suppliers first appear; lines already ordered are left out. */
export function groupBySupplier(lines: RequestLine[], currency: string): OrderGroup[] {
  const groups = new Map<string, OrderGroup>();
  lines.forEach((line, index) => {
    if (line.poId) return;
    if (!line.supplierId) throw new InventoryError("ZINV-PO-003", "{name}: choose a supplier.", "invalid-argument", {name: line.name});
    const group = groups.get(line.supplierId) ?? {supplierId: line.supplierId, lines: [], total: 0};
    const {itemId, kind, name, unit, per, perName, qty, unitPrice, total} = line;
    group.lines.push({itemId, kind, name, unit, per, perName, qty, unitPrice, total, requestLine: index, received: 0});
    groups.set(line.supplierId, group);
  });
  for (const group of groups.values()) group.total = sumMoney(group.lines.map((line) => line.total), currency);
  return [...groups.values()];
}

/**
 * The lines of a draft order after a change of quantity or price. The total
 * stays within what was approved: more needs a new request.
 */
export function changeOrder(lines: OrderLine[], input: unknown, currency: string, approvedTotal: number): {lines: OrderLine[]; total: number} {
  const rows = Array.isArray(input) ? input as Data[] : [];
  if (rows.length !== lines.length) throw new InventoryError("ZINV-PO-001", "This order has changed. Reload the page.");
  const next = lines.map((line, index) => {
    const qty = checkQty(rows[index]?.qty, countedIn(line), line.name);
    const unitPrice = checkPrice(rows[index]?.unitPrice, line.name);
    return {...line, qty, unitPrice, total: lineTotal(qty, unitPrice, currency)};
  });
  const total = sumMoney(next.map((line) => line.total), currency);
  if (total > approvedTotal) {
    throw new InventoryError("ZINV-PO-004", "The total is above the {amount} that was approved. Lower it, or make a new request.", "failed-precondition", {amount: moneyText(approvedTotal, currency, true)});
  }
  return {lines: next, total};
}

// ------------------------------------------------------------ deliveries

export interface ReceiptRow {
  index: number; qty: number; batchNo: string; expiry: string; serials: string[];
  /** For a line without a catalogue item: register it as equipment of this type. */
  typeId: string;
}

/**
 * What arrived, checked against the order. The same line may come twice (two
 * batches). More than was ordered is refused until the person confirms it.
 */
export function checkReceipt(lines: OrderLine[], input: unknown, confirmMore: boolean): ReceiptRow[] {
  const rows = (Array.isArray(input) ? input as Data[] : []).slice(0, 200);
  const result = rows.flatMap((row): ReceiptRow[] => {
    const index = Number(row?.index);
    const line = Number.isInteger(index) ? lines[index] : undefined;
    if (!line) throw new InventoryError("ZINV-PO-001", "This order has changed. Reload the page.");
    if (row.qty === "" || row.qty === null || Number(row.qty) === 0) return [];
    const qty = checkQty(row.qty, countedIn(line), line.name);
    const serials = (Array.isArray(row.serials) ? row.serials : []).map((serial) => cleanText(serial, 80)).filter(Boolean);
    if (serials.length > qty) throw new InventoryError("ZINV-RCV-003", "{name}: there are more serial numbers than pieces.", "invalid-argument", {name: line.name});
    const twice = serials.find((serial, at) => serials.indexOf(serial) !== at);
    if (twice) throw new InventoryError("ZINV-RCV-003", "The serial number {serial} is written twice.", "invalid-argument", {serial: twice});
    return [{
      index, qty, serials, batchNo: cleanText(row.batchNo, 40), expiry: cleanDate(row.expiry, "Expiry date"),
      typeId: line.kind === "other" && typeof row.typeId === "string" ? row.typeId : "",
    }];
  });
  if (!result.length) throw new InventoryError("ZINV-RCV-002", "Enter what arrived.", "invalid-argument");
  if (!confirmMore) {
    lines.forEach((line, index) => {
      const arrived = result.reduce((sum, row) => (row.index === index ? sum + row.qty : sum), 0);
      const left = Math.max(0, round3(line.qty - line.received));
      if (round3(arrived) > left) {
        throw new InventoryError("ZINV-RCV-001", "{name}: only {qty} were still to come. Check the quantity, or confirm that more arrived.", "failed-precondition", {name: line.name, qty: left});
      }
    });
  }
  return result;
}

/** The order after a delivery: how much of each line has arrived in all, and whether anything is still to come. */
export function applyReceipt(lines: OrderLine[], rows: ReceiptRow[]): {lines: OrderLine[]; status: "partly_received" | "received"} {
  const next = lines.map((line, index) => ({...line, received: round3(rows.reduce((sum, row) => (row.index === index ? sum + row.qty : sum), line.received))}));
  return {lines: next, status: next.every((line) => line.received >= line.qty) ? "received" : "partly_received"};
}

/** The pieces that enter the stock, and what one of them cost in the organization's currency. */
export function toStock(line: OrderLine, qty: number, rate: number): {qty: number; unitCost: number} {
  const per = line.per ?? 1;
  return {qty: round3(qty * per), unitCost: Math.round((line.unitPrice * rate * 100) / per) / 100};
}

// ------------------------------------------------------------ suppliers

const daysBetween = (from: string, to: string): number => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** How a completed order changes a supplier's history (added to its counters). */
export function deliveryStats(issuedOn: string, expectedOn: string, completedOn: string): Record<string, number> {
  const late = expectedOn ? Math.max(0, daysBetween(expectedOn, completedOn)) : 0;
  return {
    orders: 1, leadDays: Math.max(0, daysBetween(issuedOn, completedOn)),
    ...(expectedOn ? late ? {late: 1, lateDays: late} : {onTime: 1} : {}),
  };
}

export interface SupplierFields {
  name: string; contact: string; phone: string; email: string; address: string; niu: string; paymentTerms: string; currency: string; leadTimeDays: number | null; notes: string; active: boolean;
}

export function checkSupplier(input: unknown, currency: string): SupplierFields {
  const data = (input ?? {}) as Data;
  const name = cleanText(data.name, 120);
  if (name.length < 2) throw new InventoryError("ZINV-SUP-001", "Give the supplier a name.", "invalid-argument");
  const email = cleanText(data.email, 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InventoryError("ZINV-SUP-001", "This email address is not complete.", "invalid-argument");
  const leadTimeDays = cleanNumber(data.leadTimeDays, "Days to deliver", 0, 365);
  return {
    name, email, contact: cleanText(data.contact, 120), phone: cleanText(data.phone, 60), address: cleanNote(data.address, 300), niu: cleanText(data.niu, 40).toUpperCase(),
    paymentTerms: cleanText(data.paymentTerms, 200), currency: CURRENCIES.includes(data.currency as never) ? String(data.currency) : currency,
    leadTimeDays: leadTimeDays === null ? null : Math.round(leadTimeDays), notes: cleanNote(data.notes, 500), active: data.active !== false,
  };
}
