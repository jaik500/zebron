/** The till's example of the demo space (ZEB-PLT-ARC-011): in the till's own form, and every total right. */
import { describe, expect, it } from "vitest";

import { PRODUCTS } from "../../functions/src/demo/demo-inventory";
import { SALES_DAYS, posExample, priceOf } from "../../functions/src/demo/demo-pos";
import { localTime } from "../../functions/src/inventory/sales-core";

type Row = Record<string, any>;
const ZONE = "Africa/Douala";
// A Friday, 16:30 in Douala.
const NOW = Date.UTC(2027, 0, 1, 15, 30);
const make = (now = NOW, zone = ZONE, language: "en" | "fr" = "en") => posExample("demo_org_a", "demo-shop-1", language, zone, now);
const rows = (map: Map<string, Row>): Row[] => [...map.values()];
const sum = (list: Row[], of: (row: Row) => number) => list.reduce((total, row) => total + of(row), 0);

describe("the till's example", () => {
  const example = make();
  const sales = rows(example.sales);

  it("has 30 days and today until now, in far fewer than 1,500 records", () => {
    const days = new Set(sales.map((sale) => localTime(Date.parse(sale.clientCreatedAt), ZONE).day));
    expect(days.size).toBe(SALES_DAYS + 1);
    expect(sales.every((sale) => Date.parse(sale.clientCreatedAt) <= NOW)).toBe(true);
    const records = example.sales.size + example.movements.size + example.refunds.size + example.events.size + example.closes.size + PRODUCTS.length + 2;
    console.log("records:", records, "sales:", example.sales.size);
    expect(records).toBeLessThan(1400);
  });

  it("writes a sale as the till does (zebron-pos: models.ts and sale-batch.ts)", () => {
    const wanted = ["organizationId", "storeId", "receiptNo", "storeCode", "register", "series", "deviceId", "seq", "cashierId", "cashierName", "lines", "totals", "payments", "cashReceived", "change", "language", "clientCreatedAt", "status", "createdAt"];
    for (const sale of sales) {
      expect(Object.keys(sale).filter((key) => !key.startsWith("paymentCheck")).sort()).toEqual([...wanted].sort());
      expect(Object.keys(sale.lines[0]).sort()).toEqual(["barcode", "name", "productId", "qty", "taxable", "total", "unit", "unitPrice"]);
      const total = sum(sale.lines, (line) => line.total);
      expect(sale.totals.total).toBe(total);
      expect(sale.totals.exempt + sale.totals.taxable).toBe(total);
      expect(sale.totals.vat).toBe(Math.round((sale.totals.taxable * 0.1925) / 1.1925));
      expect(sum(sale.payments, (payment) => payment.amount)).toBe(total);
      if (sale.payments[0].method === "cash") expect(sale.cashReceived - sale.change).toBe(total);
      for (const line of sale.lines) {
        expect(line.total).toBe(Math.round(priceOf(line.productId) * line.qty));
        expect(Number.isInteger(line.unitPrice) && line.qty > 0).toBe(true);
      }
    }
    expect(sales.map((sale) => sale.seq)).toEqual(sales.map((_, index) => index + 1));
    expect(example.lastSeq).toBe(sales.length);
  });

  it("has receipt numbers of its own, and nothing that looks like a real shop or person", () => {
    expect(sales.every((sale) => /^DEMO-C1-\d{6}$/.test(sale.receiptNo))).toBe(true);
    expect(sales.every((sale) => sale.cashierName.endsWith("Exemple"))).toBe(true);
    expect(rows(example.closes).every((close) => close.closedByName.endsWith("Exemple"))).toBe(true);
  });

  it("moves the stock once for each line, and gives back what was returned", () => {
    for (const [id, sale] of example.sales) {
      sale.lines.forEach((line: Row, index: number) => expect(example.movements.get(`${id}-${index}`)).toMatchObject({ productId: line.productId, change: -line.qty, reason: "sale", saleId: id }));
    }
    for (const product of PRODUCTS) {
      const change = sum(rows(example.movements).filter((movement) => movement.productId === product.id), (movement) => movement.change);
      expect(example.sold[product.id] ?? 0).toBeCloseTo(-change, 3);
    }
    expect(example.refunds.size).toBe(1);
  });

  it("closed every day before today with the right cash, and left today open", () => {
    expect(example.closes.size).toBe(SALES_DAYS);
    for (const close of rows(example.closes)) {
      const ofDay = sales.filter((sale) => localTime(Date.parse(sale.clientCreatedAt), ZONE).day === close.day);
      const cash = sum(ofDay.flatMap((sale) => sale.payments).filter((payment) => payment.method === "cash"), (payment) => payment.amount);
      expect(close).toMatchObject({ sales: ofDay.length, total: sum(ofDay, (sale) => sale.totals.total), expectedCash: close.openingFloat + cash - (close.refunds?.cash ?? 0) });
      expect(close.difference).toBe(close.countedCash - close.expectedCash);
      expect(Date.parse(close.clientClosedAt)).toBeLessThan(NOW);
    }
    expect(example.closes.has("2027-01-01_C1")).toBe(false);
    expect(rows(example.closes).filter((close) => close.refunds)).toHaveLength(1);
  });

  it("works in any time zone, at any hour and in French", () => {
    for (const zone of ["America/New_York", "Asia/Tokyo", "Pacific/Auckland"]) {
      const other = make(NOW, zone);
      expect(other.closes.size).toBe(SALES_DAYS);
      expect(rows(other.closes).every((close) => Date.parse(close.clientClosedAt) < NOW)).toBe(true);
    }
    // Just after midnight: today has no sale yet, yesterday is closed.
    const night = make(Date.UTC(2027, 0, 1, 23, 30));
    expect(night.closes.has("2027-01-01_C1")).toBe(true);
    expect(rows(night.sales).some((sale) => localTime(Date.parse(sale.clientCreatedAt), ZONE).day === "2027-01-02")).toBe(false);
    expect(rows(make(NOW, ZONE, "fr").sales)[0]).toMatchObject({ language: "fr" });
  });
});
