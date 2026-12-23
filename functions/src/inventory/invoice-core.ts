/* eslint-disable max-len */
/**
 * Suppliers' invoices compared with the order and what arrived (three-way
 * match, ZEB-INV-ARC-001 section 6), as pure functions, tested in
 * tests/unit/inventory-invoices.test.ts. Zebron does not pay anything and is
 * not the accounts: the result says whether an invoice can be paid as it is.
 */
import {Data, InventoryError, cleanNumber, cleanText} from "./inventory-core";
import {OrderLine, lineTotal, roundMoney, sumMoney} from "./purchase-core";

export const DEFAULT_TOLERANCE = 2;
export const INVOICE_STATUSES = ["matched", "mismatch", "accepted", "cancelled"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
export const PROBLEMS = ["more_than_received", "price_higher", "total_differs"] as const;
export type Problem = (typeof PROBLEMS)[number];

export interface InvoiceLine { index: number; name: string; qty: number; unitPrice: number; total: number }
export interface Difference { problem: Problem; /** The line; -1: the whole invoice. */ index: number; name: string; expected: number; actual: number }
export interface Invoice { number: string; lines: InvoiceLine[]; other: number; total: number }

/** The percentage a price or total may differ by; 2 when nobody chose one. */
export function checkTolerance(value: unknown): number {
  if (value === undefined || value === null || value === "") return DEFAULT_TOLERANCE;
  return Math.round((cleanNumber(value, "Accepted price difference (%)", 0, 20) ?? DEFAULT_TOLERANCE) * 100) / 100;
}

/** The invoice as a manager copies it: quantities and prices for the order's lines, other costs, and the total printed on it. */
export function checkInvoice(input: unknown, orderLines: OrderLine[], currency: string): Invoice {
  const data = (input ?? {}) as Data;
  const number = cleanText(data.number, 60);
  if (!number) throw new InventoryError("ZINV-INV-001", "Write the number of the invoice.", "invalid-argument");
  const seen = new Set<number>();
  const lines = (Array.isArray(data.lines) ? data.lines as Data[] : []).slice(0, 100).flatMap((row): InvoiceLine[] => {
    const index = Number(row?.index);
    const line = orderLines[index];
    if (!Number.isInteger(index) || !line || seen.has(index)) throw new InventoryError("ZINV-INV-001", "A line of the invoice is not on the order. Reload the page.", "invalid-argument");
    seen.add(index);
    const qty = Math.round((cleanNumber(row.qty, "Quantity", 0, 1e9) ?? 0) * 1000) / 1000;
    if (!qty) return [];
    const unitPrice = Math.round((cleanNumber(row.unitPrice, "Price", 0, 1e12) ?? 0) * 100) / 100;
    return [{index, name: line.name, qty, unitPrice, total: lineTotal(qty, unitPrice, currency)}];
  });
  if (!lines.length) throw new InventoryError("ZINV-INV-001", "Write the quantity of at least one line.", "invalid-argument");
  const other = roundMoney(cleanNumber(data.other, "Taxes and other costs", 0, 1e12) ?? 0, currency);
  const total = cleanNumber(data.total, "Total of the invoice", 0, 1e12);
  if (!total) throw new InventoryError("ZINV-INV-001", "Write the total of the invoice.", "invalid-argument");
  return {number, lines, other, total: roundMoney(total, currency)};
}

/**
 * Quantities must have arrived (and not be on another invoice); a price may
 * be above the order's by the tolerance; the lines and other costs must make
 * the total. A lower price is never a problem.
 */
export function matchInvoice(invoice: Invoice, orderLines: (OrderLine & {invoiced?: number})[], currency: string, tolerance: number): Difference[] {
  const found: Difference[] = [];
  for (const line of invoice.lines) {
    const ordered = orderLines[line.index];
    const open = Math.round((Number(ordered.received ?? 0) - Number(ordered.invoiced ?? 0)) * 1000) / 1000;
    if (line.qty > open) found.push({problem: "more_than_received", index: line.index, name: line.name, expected: Math.max(0, open), actual: line.qty});
    if (line.unitPrice > ordered.unitPrice * (1 + tolerance / 100) + 0.005) found.push({problem: "price_higher", index: line.index, name: line.name, expected: ordered.unitPrice, actual: line.unitPrice});
  }
  const sum = sumMoney([...invoice.lines.map((line) => line.total), invoice.other], currency);
  if (Math.abs(sum - invoice.total) > Math.max(1, sum * tolerance / 100)) found.push({problem: "total_differs", index: -1, name: "", expected: sum, actual: invoice.total});
  return found;
}

/** The order's lines after an invoice is counted (sign 1) or cancelled (-1). */
export function countInvoiced<T extends {invoiced?: number}>(orderLines: T[], lines: Pick<InvoiceLine, "index" | "qty">[], sign: 1 | -1): T[] {
  return orderLines.map((line, index) => {
    const qty = lines.filter((item) => item.index === index).reduce((sum, item) => sum + item.qty, 0);
    return qty ? {...line, invoiced: Math.max(0, Math.round((Number(line.invoiced ?? 0) + sign * qty) * 1000) / 1000)} : line;
  });
}

/** One invoice number per supplier, however it is written: "FA 12/2026" and "fa-12-2026" are the same. */
export const invoiceKey = (supplierId: string, number: string): string =>
  `${supplierId}_${number.toUpperCase().normalize("NFD").replace(/[^A-Z0-9]/g, "").slice(0, 60) || "X"}`.slice(0, 200);
