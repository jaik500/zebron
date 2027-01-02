/* eslint-disable max-len */
/**
 * The example set of Zebron POS (ZEB-PLT-ARC-011 sections 5 and 7): the shop
 * of the stock example, with 30 days of sales by two invented cashiers, one
 * refund, a few till events and every day closed until yesterday. Today is
 * left open, so closing the day can be tried.
 *
 * Sales are written by the till itself, never by a function, so they are made
 * here in the till's own form (the zebron-pos repository: models.ts,
 * sale-batch.ts, close.page.ts). tests/unit/demo-pos.test.ts checks the form.
 *
 * The till works in whole CFA francs, whatever the organization's currency.
 * Prices and tax marks are invented: no advice.
 */
import {FieldValue, Timestamp} from "firebase-admin/firestore";
import {Data} from "../inventory/inventory-core";
import {dayStart, timeZoneOf} from "../inventory/inventory-sales";
import {Home} from "../inventory/inventory-store";
import {localTime, plusDays} from "../inventory/sales-core";
import {planRefund, round3} from "../inventory/stock-core";
import {DemoLanguage, PRODUCTS, fillInventory} from "./demo-inventory";

/** Bump when the examples change: a demo says which one filled it. */
export const POS_SET_VERSION = 1;

/** Days of sales before today. */
export const SALES_DAYS = 30;
const TILL = "C1";
const STORE_CODE = "DEMO";
const VAT_RATE = 19.25;
const FLOAT = 20_000;
const HOUR = 3_600_000;
const CASHIERS = [{uid: "demo-staff", name: "Bruno Exemple"}, {uid: "demo-cashier", name: "Awa Exemple"}];
const MANAGER = {uid: "demo-manager", name: "Estelle Exemple"};

/** How each product is sold: price in CFA francs, how often, and its place among the quick keys. */
const SOLD: Record<string, {price: number; often: number; exempt?: true; plu?: string}> = {
  "oil": {price: 1600, often: 4}, "rice": {price: 3500, often: 5, exempt: true}, "sugar": {price: 900, often: 5}, "salt": {price: 200, often: 2},
  "flour": {price: 700, often: 3, exempt: true}, "pasta": {price: 450, often: 5}, "tomato-paste": {price: 750, often: 4}, "sardines": {price: 600, often: 4},
  "milk-powder": {price: 2600, often: 2}, "coffee": {price: 1200, often: 2}, "tea": {price: 650, often: 2}, "biscuits": {price: 400, often: 5},
  "water": {price: 400, often: 7}, "soda": {price: 1000, often: 5}, "juice": {price: 1100, often: 3}, "malt": {price: 550, often: 4},
  "eggs": {price: 2300, often: 3, exempt: true, plu: "101"}, "tomatoes": {price: 800, often: 5, exempt: true, plu: "102"},
  "onions": {price: 600, often: 4, exempt: true, plu: "103"}, "plantain": {price: 500, often: 4, exempt: true, plu: "104"},
  "yoghurt": {price: 300, often: 3}, "soap": {price: 1800, often: 2}, "detergent": {price: 1000, often: 2}, "tissue": {price: 850, often: 3},
  "toothpaste": {price: 650, often: 2}, "candles": {price: 500, often: 1},
};
export const priceOf = (productId: string): number => SOLD[productId].price;

/** The same examples in every demo: numbers from 0 to 1 that only look random. */
function numbers(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

const vatIncluded = (amount: number): number => Math.round((amount * VAT_RATE / 100) / (1 + VAT_RATE / 100));

export interface PosExample {
  /** By document id, in the till's own form. Times that the server writes are Timestamps here. */
  sales: Map<string, Data>;
  movements: Map<string, Data>;
  refunds: Map<string, Data>;
  events: Map<string, Data>;
  closes: Map<string, Data>;
  /** What was sold of each product, less what came back. */
  sold: Record<string, number>;
  lastSeq: number;
  lastReceiptNo: string;
  /** The first moment of the first day. */
  from: number;
}

/** Everything the till wrote in the last 30 days and today until now. Pure. */
export function posExample(organizationId: string, storeId: string, language: DemoLanguage, timeZone: string, now: number): PosExample {
  const say = (fr: string, en: string) => (language === "fr" ? fr : en);
  const next = numbers(20_270_101);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)];
  const basket = PRODUCTS.flatMap((product) => Array<typeof product>(SOLD[product.id].often).fill(product));
  const today = localTime(now, timeZone).day;
  const starts = Array.from({length: SALES_DAYS + 1}, (_, index) => {
    const name = plusDays(today, index - SALES_DAYS);
    return {name, at: Date.parse(dayStart(name, timeZone))};
  });
  const out: PosExample = {
    sales: new Map(), movements: new Map(), refunds: new Map(), events: new Map(), closes: new Map(), sold: {}, lastSeq: 0, lastReceiptNo: "", from: starts[0].at,
  };
  const move = (movementId: string, line: Data, change: number, by: {uid: string; name: string}, at: number, details: Data) => {
    out.movements.set(movementId, {productId: line.productId, change, by: by.uid, at: Timestamp.fromMillis(at), ...details});
    out.sold[String(line.productId)] = round3((out.sold[String(line.productId)] ?? 0) - change);
  };

  for (const [index, start] of starts.entries()) {
    const weekday = new Date(`${start.name}T00:00:00Z`).getUTCDay();
    const count = (weekday === 6 ? 11 : weekday === 0 ? 5 : 7) + Math.floor(next() * 3);
    // From 8 in the morning to 8 in the evening, more at noon and after work.
    const times = Array.from({length: count}, () => start.at + 8 * HOUR + Math.floor(pick([0, 1, 2, 3, 4, 4, 5, 6, 7, 8, 9, 9, 10, 10, 11]) * HOUR + next() * HOUR)).sort((a, b) => a - b);
    const ofDay: Data[] = [];
    for (const at of times) {
      const quantities = new Map<string, number>();
      for (let left = 1 + Math.floor(next() * 4); left > 0; left--) {
        const product = pick(basket);
        quantities.set(product.id, product.unit === "kg" ? round3(0.5 + Math.floor(next() * 30) / 20) : 1 + Math.floor(next() * next() * 4));
      }
      const way = next();
      const coin = pick([500, 1000, 5000]);
      // Drawn before this check: the same days come out whatever the hour the demo is filled.
      if (at > now) continue;
      const cashier = new Date(at - start.at).getUTCHours() < 14 ? CASHIERS[0] : CASHIERS[1];
      const lines = [...quantities].map(([productId, qty]): Data => {
        const product = PRODUCTS.find((entry) => entry.id === productId) as (typeof PRODUCTS)[number];
        const {price, exempt} = SOLD[productId];
        return {
          productId, name: say(product.fr, product.en), barcode: barcodeOf(productId), unit: product.unit ?? "unit", qty, unitPrice: price,
          total: Math.round(price * qty), taxable: !exempt,
        };
      });
      const sum = (taxable: boolean) => lines.filter((line) => line.taxable === taxable).reduce((total, line) => total + Number(line.total), 0);
      const total = sum(true) + sum(false);
      const method = way < 0.6 ? "cash" : way < 0.85 ? "mtn" : "orange";
      const seq = ++out.lastSeq;
      const saleId = `demo-sale-${String(seq).padStart(4, "0")}`;
      const receiptNo = `${STORE_CODE}-${TILL}-${String(seq).padStart(6, "0")}`;
      const cashReceived = method === "cash" ? Math.ceil(total / coin) * coin : 0;
      // The manager compared the older mobile payments with the statement; the last two days wait.
      const checked = method !== "cash" && index < SALES_DAYS - 1;
      const sale: Data = {
        organizationId, storeId, receiptNo, storeCode: STORE_CODE, register: TILL, series: TILL, deviceId: "demo-device", seq,
        cashierId: cashier.uid, cashierName: cashier.name, lines,
        totals: {
          items: lines.reduce((items, line) => items + (line.unit === "kg" ? 1 : Number(line.qty)), 0),
          exempt: sum(false), taxable: sum(true), vatRate: VAT_RATE, vat: vatIncluded(sum(true)), total,
        },
        payments: [{method, amount: total, ...(method === "cash" ? {} : {reference: `DEMO${String(seq).padStart(6, "0")}`, status: "recorded"})}],
        cashReceived, change: cashReceived ? cashReceived - total : 0, language, clientCreatedAt: new Date(at).toISOString(),
        status: "completed", createdAt: Timestamp.fromMillis(at),
        ...(checked ? {paymentChecks: {"0": "verified"}, paymentCheckedBy: MANAGER.uid, paymentCheckedAt: Timestamp.fromMillis(start.at + 20.5 * HOUR)} : {}),
      };
      out.sales.set(saleId, sale);
      out.lastReceiptNo = receiptNo;
      ofDay.push(sale);
      lines.forEach((line, position) => move(`${saleId}-${position}`, line, -Number(line.qty), cashier, at, {reason: "sale", saleId, receiptNo}));
    }
    if (!ofDay.length) continue;

    // A customer brings something back, five days ago.
    const refunds: Data[] = [];
    if (index === SALES_DAYS - 5) {
      const sale = ofDay[0];
      const saleId = `demo-sale-${String(sale.seq).padStart(4, "0")}`;
      const at = start.at + 19 * HOUR;
      const plan = planRefund(sale, [], [{index: 0, qty: (sale.lines as Data[])[0].qty, restock: true}]);
      const reason = say("Acheté par erreur", "Bought by mistake");
      const refundNo = `${sale.receiptNo}-R1`;
      const refund: Data = {
        saleId, receiptNo: sale.receiptNo, refundNo, lines: plan.lines, total: plan.total, taxable: plan.taxable, vat: plan.vat, method: "cash", reference: "", register: TILL,
        reason, by: MANAGER.uid, byName: MANAGER.name, clientAt: new Date(at).toISOString(), at: Timestamp.fromMillis(at),
      };
      refunds.push(refund);
      out.refunds.set("demo-refund", refund);
      move("r_demo-refund-0", plan.lines[0] as unknown as Data, plan.lines[0].qty, MANAGER, at, {
        itemId: plan.lines[0].productId, name: plan.lines[0].name, reason: "returned", saleId, receiptNo: sale.receiptNo, source: refundNo, note: reason, batchNo: "", expiry: "", unitCost: null, byName: MANAGER.name,
      });
    }

    // Now and then a line is taken off, a sale is cancelled, a receipt printed again.
    const type = index % 4 === 1 && index < SALES_DAYS ? (["line_removed", "reprint", "sale_cancelled", "qty_lowered"] as const)[Math.floor(index / 4) % 4] : null;
    const event: Data | null = type && eventOf(type, ofDay[0]);
    if (event) out.events.set(`demo-event-${index}`, event);

    if (index === SALES_DAYS) continue;
    out.closes.set(`${start.name}_${TILL}`, closeOf(start, ofDay, refunds, event, index));
  }
  return out;

  function eventOf(type: "line_removed" | "reprint" | "sale_cancelled" | "qty_lowered", sale: Data): Data {
    const line = {...(sale.lines as Data[])[0]};
    const at = Date.parse(String(sale.clientCreatedAt)) - 60_000;
    return {
      type, register: TILL, deviceId: "demo-device", storeCode: STORE_CODE, by: sale.cashierId, byName: sale.cashierName, at: Timestamp.fromMillis(at), clientAt: new Date(at).toISOString(),
      ...(type === "reprint" ? {receiptNo: sale.receiptNo} : type === "qty_lowered" ? {lines: [{...line, qty: 2, total: Number(line.unitPrice) * 2}], newQty: 1, value: Number(line.unitPrice)} : {lines: [line], value: line.total}),
    };
  }

  function closeOf(start: {name: string; at: number}, ofDay: Data[], refunds: Data[], event: Data | null, index: number): Data {
    const totals = (field: string) => ofDay.reduce((sum, sale) => sum + Number((sale.totals as Data)[field]), 0);
    const paid = (method: string) => {
      const payments = ofDay.flatMap((sale) => sale.payments as Data[]).filter((payment) => payment.method === method);
      return {count: payments.length, amount: payments.reduce((sum, payment) => sum + Number(payment.amount), 0)};
    };
    const counted = (wanted: string[]) => (event && wanted.includes(String(event.type)) ? {count: 1, amount: Number(event.value)} : {count: 0, amount: 0});
    const given = refunds.reduce((sum: number, refund) => sum + Number(refund.total), 0);
    const expectedCash = FLOAT + paid("cash").amount - given;
    // Most days are right; two are not, as in any shop.
    const difference = index === 9 ? -500 : index === 21 ? 200 : 0;
    const at = start.at + 20.25 * HOUR;
    return {
      id: `${start.name}_${TILL}`, day: start.name, register: TILL, storeCode: STORE_CODE, organizationId, storeId,
      sales: ofDay.length, items: totals("items"), firstReceiptNo: ofDay[0].receiptNo, lastReceiptNo: ofDay[ofDay.length - 1].receiptNo,
      exempt: totals("exempt"), taxable: totals("taxable"), vat: totals("vat"), total: totals("total"),
      byMethod: {cash: paid("cash"), mtn: paid("mtn"), orange: paid("orange")},
      cancelled: counted(["sale_cancelled"]), removed: counted(["line_removed", "qty_lowered"]), reprints: event?.type === "reprint" ? 1 : 0,
      ...(refunds.length ? {refunds: {count: refunds.length, amount: given, vat: refunds.reduce((sum: number, refund) => sum + Number(refund.vat), 0), cash: given, mtn: 0, orange: 0}} : {}),
      vatRate: VAT_RATE, openingFloat: FLOAT, expectedCash, countedCash: expectedCash + difference, difference,
      note: difference < 0 ? say("Compté deux fois", "Counted twice") : "", unsentIncluded: 0, closedBy: MANAGER.uid, closedByName: MANAGER.name,
      clientClosedAt: new Date(at).toISOString(), deviceId: "demo-device", closedAt: Timestamp.fromMillis(at),
    };
  }
}

/** The barcode the stock example gave the product. */
const barcodeOf = (productId: string): string => `200${String(PRODUCTS.findIndex((product) => product.id === productId) + 1).padStart(10, "0")}`;

/**
 * Writes the example of the till into the shop of the stock example, and makes
 * that shop first when Assets & Inventory is not among the applications.
 */
export async function fillPos(home: Home, language: DemoLanguage, currency: string, shopId: string, now = Date.now()): Promise<void> {
  const shop = home.tenant.collection("stores").doc(shopId);
  if (!(await shop.get()).exists) await fillInventory(home, language, currency, shopId, now);
  const say = (fr: string, en: string) => (language === "fr" ? fr : en);
  const example = posExample(home.organizationId, shopId, language, await timeZoneOf(home.organizationId)(), now);

  const writer = home.db.bulkWriter();
  // A failed write is tried again a few times, then stops the filling.
  const writes: Promise<unknown>[] = [];
  const put = (collection: string, documents: Map<string, Data>) => documents.forEach((data, id) => writes.push(writer.set(shop.collection(collection).doc(id), data)));
  put("sales", example.sales);
  put("stockMovements", example.movements);
  put("refunds", example.refunds);
  put("tillEvents", example.events);
  put("dayCloses", example.closes);
  for (const product of PRODUCTS) {
    const {price, exempt, plu} = SOLD[product.id];
    writes.push(writer.update(shop.collection("products").doc(product.id), {
      price, taxable: !exempt, plu: plu ?? "", quickKey: !!plu, active: true, updatedAt: FieldValue.serverTimestamp(),
    }));
    // What was sold had arrived first, so the stock is the one of the stock example.
    const qty = example.sold[product.id] ?? 0;
    if (qty > 0) {
      writes.push(writer.set(shop.collection("stockMovements").doc(`demo-before-${product.id}`), {
        productId: product.id, itemId: product.id, name: say(product.fr, product.en), change: qty, reason: "received", note: say("Stock du mois", "Stock of the month"), source: "", batchNo: "", expiry: "", unitCost: null,
        by: MANAGER.uid, byName: MANAGER.name, at: Timestamp.fromMillis(example.from),
      }));
    }
  }
  writes.push(writer.set(shop.collection("registers").doc(TILL), {lastSeq: example.lastSeq, lastReceiptNo: example.lastReceiptNo, updatedAt: FieldValue.serverTimestamp()}));
  writes.push(writer.set(shop.collection("settings").doc("store"), {
    code: STORE_CODE, name: say("Magasin du centre (Démo)", "Town shop (Demo)"), address: say("Rue de l’Exemple 1", "1 Example Street"), phone: "", niu: "", rccm: "",
    footer: say("DÉMO : ce reçu n’est pas valable", "DEMO: this receipt is not valid"), language, vatRate: VAT_RATE, updatedAt: FieldValue.serverTimestamp(),
  }));
  // Selling can be tried at once; the check of devices can be switched on in Tills.
  writes.push(writer.update(home.tenant, {tillCheckOff: [shopId]}));
  const done = Promise.all(writes);
  await Promise.all([writer.close(), done]);
}
