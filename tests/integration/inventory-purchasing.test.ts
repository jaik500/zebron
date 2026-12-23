/**
 * Purchasing in Zebron Assets & Inventory (ZEB-INV-ARC-001 phase 3): the real
 * inventoryAction against the Firestore emulator.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/inventory-purchasing.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_buy";
type Result = Record<string, any>;

const call = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (inventoryAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId: ORG, op, ...data }, rawRequest: {} }) as Promise<Result>;
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error("Expected a refusal");
}

const pos = () => getFirestore("zebron-pos");
const tenant = () => pos().doc(`tenants/${ORG}`);
const read = async (path: string) => (await tenant().collection(path.split("/")[0]).doc(path.split("/").slice(1).join("/")).get()).data() as Result;
const year = new Date().getFullYear();
const today = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);

const LINES = [
  { itemId: "rice", qty: 10, unitPrice: 3000, supplierId: "gros" },
  { itemId: "", name: "Desk lamp", qty: 2, unitPrice: 5000 },
];
const save = (uid: string, requestId: string, request: object = {}, submit = true) =>
  call(uid, "saveRequest", { requestId, submit, request: { lines: LINES, storeId: "shop", reason: "Restock", ...request } });
const decide = (uid: string, requestId: string, decision = "approve", extra: object = {}) =>
  call(uid, "decideRequest", { requestId, decision, step: 0, round: 1, ...extra });
const priced = (total: number) => ({ lines: [{ name: "Generator", qty: 1, unitPrice: total }] });

/** An approved request with its one order, issued. */
async function issued(requestId = "r1", lines: object[] = [LINES[0]]): Promise<string> {
  await save("staff", requestId, { lines });
  const { poIds } = await decide("manager", requestId, "approve", { createOrders: true, suppliers: lines.map(() => "gros") });
  await call("manager", "issueOrder", { poId: poIds[0] });
  return poIds[0];
}

describe("purchasing", () => {
  beforeAll(() => {
    if (!process.env.FIREBASE_EMULATOR_HUB) throw new Error("Run this through firebase emulators:exec.");
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    const db = getFirestore();
    for (const database of [db, pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    await Promise.all([
      db.doc(`organizations/${ORG}`).set({ name: "Zebron Douala", status: "active", active: true, country: "CM", address: "Rue 1", city: "Douala", taxIds: { niu: "M1", rccm: "R1" } }),
      db.doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "active" }),
      ...(["owner", "admin", "manager", "staff", "member"] as const).flatMap((role) => [
        db.doc(`organizationMemberships/${role}_${ORG}`).set({ userId: role, organizationId: ORG, role: `org_${role}`, active: true }),
        db.doc(`users/${role}`).set({ displayName: role }),
      ]),
    ]);
    await syncPosTenant(ORG);
    await call("admin", "setup", { tagPrefix: "ds", currency: "XAF" });
    await Promise.all([
      tenant().collection("stores").doc("shop").set({ name: "Akwa shop", address: "Akwa" }),
      tenant().collection("items").doc("rice").set({ kind: "stock", name: "Rice", sortName: "rice", unit: "unit", barcodes: [], stocked: {}, active: true }),
      ...["gros", "tech"].map((supplierId) => call("manager", "saveSupplier", { supplierId, supplier: { name: `Supplier ${supplierId}`, leadTimeDays: 5 } })),
    ]);
  });

  it("follows a request from a draft to an approval", async () => {
    expect(await save("staff", "r1", {}, false)).toMatchObject({ status: "draft" });
    expect((await read("requests/r1")).number).toBe("");
    expect(await save("staff", "r1")).toEqual({ requestId: "r1", number: `REQ-${year}-0001`, status: "submitted" });
    // The same press twice, and someone else's request.
    expect(await save("staff", "r1")).toMatchObject({ number: `REQ-${year}-0001` });
    expect(await refusal(save("manager", "r1"))).not.toBe("");
    const request = await read("requests/r1");
    expect(request).toMatchObject({ total: 40_000, totalBase: 40_000, round: 1, step: 0, storeName: "Akwa shop" });
    expect(request.waitingFor.sort()).toEqual(["admin", "manager", "owner"]);
    // Staff do not choose suppliers.
    expect(request.lines[0].supplierId).toBe("");

    expect(await refusal(decide("staff", "r1"))).toBe("ZINV-ACC-003");
    expect(await refusal(decide("manager", "r1", "change"))).toBe("ZINV-REQ-005");
    await decide("manager", "r1", "change", { note: "Fewer lamps" });
    expect(await read("requests/r1")).toMatchObject({ status: "changes_requested", waitingFor: [] });
    await save("staff", "r1");
    // What the approver saw was the round before.
    expect(await refusal(decide("manager", "r1"))).toBe("ZINV-REQ-010");
    expect(await decide("manager", "r1", "approve", { round: 2 })).toEqual({ status: "approved", poIds: [] });
    expect((await read("requests/r1")).approvals).toHaveLength(2);
    expect(await refusal(decide("admin", "r1", "approve", { round: 2 }))).toBe("ZINV-REQ-010");
  });

  it("compares invoices with the order and what arrived", async () => {
    const poId = await issued();
    const receive = (receiptId: string, qty: number) => call("manager", "receiveOrder", { poId, requestId: receiptId, lines: [{ index: 0, qty }] });
    await receive("rec1", 6);
    const invoice = (number: string, qty: number, unitPrice = 3000, total = qty * unitPrice, other = 0) => ({ number, date: today(), lines: [{ index: 0, qty, unitPrice }], other, total });
    const record = (requestId: string, body: object, uid = "manager") => call(uid, "saveInvoice", { requestId, poId, invoice: body });
    expect(await refusal(record("i0", invoice("F-1", 6), "staff"))).toBe("ZINV-ACC-003");
    expect(await refusal(record("i0", { ...invoice("F-1", 6), date: "2999-01-01" }))).toBe("ZINV-INV-001");
    const first = await record("i1", invoice("FA 1/26", 6, 3050, 18_300 + 500, 500));
    expect(first).toMatchObject({ status: "matched", differences: [] });
    expect((await record("i1", invoice("FA 1/26", 6, 3050))).status).toBe("matched");
    expect(await refusal(record("i2", invoice("fa-1-26", 1)))).toBe("ZINV-INV-002");
    expect(await read(`purchaseOrders/${poId}`)).toMatchObject({ invoices: 1, lines: [{ received: 6, invoiced: 6 }] });

    const second = await record("i3", invoice("FA2", 4));
    expect(second).toMatchObject({ status: "mismatch", differences: [{ problem: "more_than_received", expected: 0, actual: 4 }] });
    await receive("rec2", 4);
    expect(await call("manager", "recheckInvoice", { invoiceId: second.invoiceId })).toMatchObject({ status: "matched" });
    await call("manager", "cancelInvoice", { invoiceId: second.invoiceId, reason: "Typed twice" });
    expect(await read(`purchaseOrders/${poId}`)).toMatchObject({ invoices: 1, lines: [{ received: 10, invoiced: 6 }] });

    const dear = await record("i4", invoice("FA2", 4, 4000), "admin");
    expect(dear).toMatchObject({ status: "mismatch", differences: [{ problem: "price_higher", expected: 3000, actual: 4000 }] });
    expect(await refusal(call("manager", "acceptInvoice", { invoiceId: dear.invoiceId, reason: "x" }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("admin", "acceptInvoice", { invoiceId: dear.invoiceId, reason: "New price" }))).toBe("ZINV-INV-004");
    await call("owner", "acceptInvoice", { invoiceId: dear.invoiceId, reason: "New price" });
    expect(await read(`supplierInvoices/${dear.invoiceId}`)).toMatchObject({ status: "accepted", acceptedByName: "owner", poNumber: `PO-${year}-0001` });
    expect(await refusal(call("manager", "recheckInvoice", { invoiceId: dear.invoiceId }))).toBe("ZINV-INV-003");
  });

  it("asks for the approvals of the amount, never the requester's own", async () => {
    await save("manager", "own", priced(50_000));
    expect(await refusal(decide("manager", "own"))).toBe("ZINV-REQ-001");
    expect((await read("requests/own")).waitingFor.sort()).toEqual(["admin", "owner"]);
    await save("staff", "mid", priced(100_000));
    expect(await refusal(decide("manager", "mid"))).toBe("ZINV-REQ-006");
    await save("staff", "big", priced(1_000_000));
    expect(await decide("admin", "big")).toMatchObject({ status: "submitted" });
    expect(await read("requests/big")).toMatchObject({ step: 1, waitingFor: ["owner"] });
    expect(await refusal(decide("admin", "big", "approve", { step: 1 }))).toBe("ZINV-REQ-006");
    expect(await decide("owner", "big", "approve", { step: 1 })).toMatchObject({ status: "approved" });
    // An owner alone above everyone: nobody else can give the last approval.
    expect(await refusal(save("owner", "alone", priced(1_000_000)))).toBe("ZINV-REQ-003");
    expect(await save("owner", "small", priced(5000))).toMatchObject({ status: "submitted" });
  });

  it("applies personal limits, locations and exchange rates", async () => {
    const rules = [{ from: 0, steps: [{ role: "manager" }] }];
    expect(await refusal(call("manager", "saveApprovals", { approvals: { rules } }))).toBe("ZINV-ACC-003");
    expect((await call("admin", "approvers")).people.map((person: Result) => person.uid)).toEqual(["owner", "admin", "manager"]);
    expect(await refusal(save("staff", "usd", { ...priced(100), currency: "USD" }))).toBe("ZINV-REQ-004");
    await call("admin", "saveApprovals", { approvals: { rules, people: { manager: { limit: 20_000 }, admin: { storeIds: ["depot"] } }, rates: { USD: 600 } } });
    await save("staff", "usd", { ...priced(100), currency: "USD" });
    expect(await read("requests/usd")).toMatchObject({ total: 100, totalBase: 60_000, rate: 600, waitingFor: ["owner"] });
    expect(await refusal(decide("manager", "usd"))).toBe("ZINV-REQ-002");
    expect(await refusal(decide("admin", "usd"))).toBe("ZINV-REQ-008");
  });

  it("lets a member ask with words only", async () => {
    await save("member", "m1", { currency: "USD", lines: [{ itemId: "rice", name: "A chair", qty: 1, unitPrice: 20_000, supplierId: "gros" }] });
    expect(await read("requests/m1")).toMatchObject({ currency: "XAF", storeId: "", lines: [{ itemId: "", kind: "other", supplierId: "" }] });
    expect(await refusal(call("member", "withdrawRequest", { requestId: "nope" }))).not.toBe("");
    await call("member", "withdrawRequest", { requestId: "m1" });
    expect(await read("requests/m1")).toMatchObject({ status: "withdrawn", waitingFor: [] });
  });

  it("makes one order per supplier, and frees the lines of a cancelled one", async () => {
    await save("staff", "r1");
    expect(await refusal(decide("manager", "r1", "approve", { createOrders: true, suppliers: ["gros"] }))).toBe("ZINV-PO-003");
    expect((await read("requests/r1")).status).toBe("submitted");
    const { poIds, status } = await decide("manager", "r1", "approve", { createOrders: true, suppliers: ["gros", "tech"] });
    expect(status).toBe("ordered");
    expect(poIds).toHaveLength(2);
    const [rice, lamp] = await Promise.all((poIds as string[]).map((poId) => read(`purchaseOrders/${poId}`)));
    expect(rice).toMatchObject({ supplierId: "gros", total: 30_000, status: "draft", number: "" });
    expect(lamp).toMatchObject({ supplierId: "tech", total: 10_000 });

    const change = (qty: number) => call("manager", "saveOrder", { poId: poIds[0], storeId: "shop", expectedAt: "", note: "Prices include VAT", lines: [{ qty, unitPrice: 3000 }] });
    expect(await refusal(change(11))).toBe("ZINV-PO-004");
    expect(await change(9)).toEqual({ total: 27_000 });
    const numbers = await Promise.all([call("manager", "issueOrder", { poId: poIds[0] }), call("manager", "issueOrder", { poId: poIds[0] })]);
    expect(numbers).toEqual([{ number: `PO-${year}-0001` }, { number: `PO-${year}-0001` }]);
    expect(await refusal(change(8))).toBe("ZINV-PO-001");
    expect(await read(`purchaseOrders/${poIds[0]}`)).toMatchObject({ status: "issued", storeAddress: "Akwa", buyer: { name: "Zebron Douala", address: "Rue 1, Douala", niu: "M1", rccm: "R1" } });
    expect((await tenant().collection("suppliers").doc("gros").collection("prices").doc("rice").get()).data()).toMatchObject({ unitPrice: 3000, source: `PO-${year}-0001` });
    expect(await read("items/rice")).toMatchObject({ usualSupplierId: "gros" });

    await call("manager", "cancelOrder", { poId: poIds[1] });
    expect(await read(`purchaseOrders/${poIds[1]}`)).toBeUndefined();
    expect(await refusal(call("manager", "cancelOrder", { poId: poIds[0] }))).toBe("ZINV-PO-005");
    await call("manager", "cancelOrder", { poId: poIds[0], reason: "Too late" });
    const request = await read("requests/r1");
    expect(request).toMatchObject({ status: "approved", poIds: [] });
    expect(request.lines.map((line: Result) => line.poId)).toEqual(["", ""]);
    expect((await call("manager", "createOrders", { requestId: "r1", suppliers: ["tech", "tech"], storeId: "shop" })).poIds).toHaveLength(1);
  });

  it("receives in parts: stock, batches, average cost and history", async () => {
    const poId = await issued();
    const receive = (requestId: string, lines: object[], extra: object = {}) => call("manager", "receiveOrder", { requestId, poId, lines, ...extra });
    expect(await refusal(receive("d0", [{ index: 0, qty: 11 }]))).toBe("ZINV-RCV-001");
    expect(await refusal(receive("d0", [{ index: 0, qty: 1 }], { arrivedOn: "2020-01-01" }))).toBe("ZINV-RCV-004");
    expect(await refusal(call("staff", "receiveOrder", { requestId: "d0", poId, lines: [{ index: 0, qty: 1 }] }))).toBe("ZINV-ACC-003");
    const both = await Promise.all(["d1", "d1"].map((requestId) => receive(requestId, [{ index: 0, qty: 4, batchNo: "L1", expiry: "2030-01-31" }, { index: 0, qty: 2, batchNo: "L2", expiry: "2030-06-30" }])));
    expect(both.map((item) => item.already).sort()).toEqual([false, true]);
    const shelf = async () => (await tenant().collection("stores").doc("shop").collection("products").doc("rice").get()).data() as Result;
    expect(await shelf()).toMatchObject({ stock: 6, cost: 3000 });
    expect((await shelf()).batches).toHaveLength(2);
    expect(await read(`purchaseOrders/${poId}`)).toMatchObject({ status: "partly_received", lines: [{ received: 6 }] });
    expect(await refusal(call("manager", "cancelOrder", { poId, reason: "x" }))).toBe("ZINV-PO-001");
    // Two people enter the same rest at once: only one is right.
    const race = await Promise.allSettled(["d2", "d3"].map((requestId) => receive(requestId, [{ index: 0, qty: 4 }])));
    expect(race.filter((item) => item.status === "fulfilled")).toHaveLength(1);
    expect((await shelf()).stock).toBe(10);
    expect(await read(`purchaseOrders/${poId}`)).toMatchObject({ status: "received", completedOn: today() });
    expect((await read("suppliers/gros")).stats).toMatchObject({ orders: 1, onTime: 1, late: 0 });
    const moves = await tenant().collection("stores").doc("shop").collection("stockMovements").get();
    expect(moves.docs.reduce((sum, item) => sum + item.get("change"), 0)).toBe(10);
    expect(await refusal(receive("d9", [{ index: 0, qty: 1 }]))).toBe("ZINV-PO-001");
  });

  it("registers equipment with tags, and closes what will not come", async () => {
    const types = await tenant().collection("types").where("class", "==", "equipment").limit(1).get();
    const poId = await issued("r1", [{ name: "Laptop", qty: 3, unitPrice: 20_000 }]);
    const receive = () => call("manager", "receiveOrder", { requestId: "d1", poId, lines: [{ index: 0, qty: 2, typeId: types.docs[0].id, serials: ["S1"] }] });
    const result = await receive();
    expect(result.items).toHaveLength(2);
    expect(new Set(result.items.map((item: Result) => item.tag)).size).toBe(2);
    expect(result.items[0]).toMatchObject({ name: "Laptop", serial: "S1" });
    expect(await read(`cis/${result.items[0].ciId}`)).toMatchObject({ status: "in_stock", storeId: "shop", poId, poNumber: `PO-${year}-0001`, supplierId: "gros", cost: 20_000, serial: "S1", purchasedAt: today() });
    expect(await receive()).toMatchObject({ already: true, items: result.items });
    expect((await tenant().collection("cis").get()).size).toBe(2);
    expect(await refusal(call("manager", "closeOrder", { poId }))).toBe("ZINV-PO-005");
    await call("manager", "closeOrder", { poId, reason: "Out of stock" });
    expect(await read(`purchaseOrders/${poId}`)).toMatchObject({ status: "closed", closedReason: "Out of stock" });
    expect((await read("suppliers/gros")).stats).toMatchObject({ orders: 1, short: 1 });
  });

  it("keeps suppliers and their prices", async () => {
    expect(await refusal(call("manager", "saveSupplier", { supplierId: "gros2", supplier: { name: "supplier GROS" } }))).toBe("ZINV-SUP-002");
    expect(await refusal(call("staff", "saveSupplier", { supplierId: "x", supplier: { name: "Abc" } }))).toBe("ZINV-ACC-003");
    const price = (unitPrice: number | null) => call("manager", "savePrice", { supplierId: "gros", itemId: "rice", unitPrice, currency: "XAF", leadTimeDays: 3 });
    const saved = async () => (await tenant().collection("suppliers").doc("gros").collection("prices").doc("rice").get()).data();
    await price(2900);
    expect(await saved()).toMatchObject({ name: "Rice", unitPrice: 2900, leadTimeDays: 3 });
    await price(null);
    expect(await saved()).toBeUndefined();
  });
});
