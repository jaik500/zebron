/**
 * Stock in Zebron Assets & Inventory (ZEB-INV-ARC-001 phase 2): the real
 * inventoryAction against the Firestore emulator, with sales written as the
 * till writes them.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/inventory-stock.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const files = vi.hoisted(() => ({ saved: [] as string[], deleted: [] as string[] }));
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/storage/index.js", () => ({
  getStorage: () => ({ bucket: () => ({ file: (path: string) => ({
    save: async () => void files.saved.push(path),
    delete: async () => void files.deleted.push(path),
  }) }) }),
}));

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { FieldValue, Timestamp, getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { refreshOrganization } from "../../functions/src/inventory/inventory-daily";
import { inventoryHome } from "../../functions/src/inventory/inventory-store";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_stock";
const PICTURE = `data:image/webp;base64,${Buffer.from("RIFF0000WEBPpicture").toString("base64")}`;
const pathOf = (file: string) => `organizations/${ORG}/products/${file}`;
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
const shop = (id = "shop") => tenant().collection("stores").doc(id);
const product = async (id: string, store = "shop") => (await shop(store).collection("products").doc(id).get()).data() as Result;
const ledger = async (id: string, store = "shop") => (await shop(store).collection("stockMovements").where("productId", "==", id).get()).docs.map((item) => item.data() as Result);
const signal = async (id: string, store = "shop") => (await tenant().collection("signals").doc(`${store}_${id}`).get()).data() as Result | undefined;

/** One sale, as the till's batch writes it. */
async function sell(saleId: string, productId: string, qty: number, extra: Record<string, unknown> = {}) {
  const batch = pos().batch();
  batch.set(shop().collection("sales").doc(saleId), {
    receiptNo: `DLA-C1-${saleId}`, register: "C1", cashierId: "staff", totals: { total: 1000 * qty, vatRate: 19.25 },
    lines: [{ productId, name: productId, unit: "unit", qty, unitPrice: 1000, total: 1000 * qty, taxable: true }], payments: [],
  });
  batch.set(shop().collection("stockMovements").doc(`${saleId}-0`), { productId, change: -qty, reason: "sale", saleId, by: "staff", at: FieldValue.serverTimestamp(), ...extra });
  batch.update(shop().collection("products").doc(productId), { stock: FieldValue.increment(-qty) });
  await batch.commit();
}
const posProduct = (name: string, extra: Record<string, unknown> = {}) => ({ name, barcode: "", plu: "", price: 1000, taxable: true, unit: "unit", stock: 20, lowStock: 5, quickKey: false, active: true, ...extra });
const link = (ids: string[], store = "shop") => call("manager", "linkProducts", { storeId: store, lines: ids.map((productId) => ({ productId })) });
const pageOf = (countId: string, uid: string, lines: object[]) =>
  tenant().collection("counts").doc(countId).collection("pages").doc(`${uid}_d_0`).set({ by: uid, byName: uid, device: `${uid}_d`, lines });

describe("stock", () => {
  beforeAll(() => {
    // Every test empties the database: only ever the emulator started for this run.
    if (!process.env.FIREBASE_EMULATOR_HUB) throw new Error("Run this through firebase emulators:exec.");
    console.info("Emulator:", process.env.FIRESTORE_EMULATOR_HOST);
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    files.saved.length = files.deleted.length = 0;
    const db = getFirestore();
    for (const database of [db, pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    await Promise.all([
      db.doc(`organizations/${ORG}`).set({ name: "Zebron Douala", status: "active", active: true, country: "CM" }),
      db.doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "active" }),
      db.doc(`organizations/${ORG}/applications/pos`).set({ status: "active" }),
      ...(["owner", "admin", "manager", "staff", "member"] as const).map((role) =>
        db.doc(`organizationMemberships/${role}_${ORG}`).set({ userId: role, organizationId: ORG, role: `org_${role}`, active: true })),
    ]);
    await syncPosTenant(ORG);
    await call("admin", "setup", { tagPrefix: "ds", currency: "XAF" });
    await Promise.all([
      shop().set({ name: "Akwa shop" }),
      shop("depot").set({ name: "Depot", kind: "warehouse" }),
      shop().collection("products").doc("rice").set(posProduct("Riz 5 kg", { barcode: "617001" })),
      shop().collection("products").doc("oil").set(posProduct("Huile 1 L")),
    ]);
  });

  it("links POS products without touching their stock, once", async () => {
    expect(await link(["rice", "oil"])).toEqual({ linked: 2, failed: [] });
    expect(await link(["rice", "oil"])).toEqual({ linked: 2, failed: [] });
    expect(await product("rice")).toMatchObject({ stock: 20, price: 1000, itemId: "rice", codes: ["617001"], sortName: "riz 5 kg" });
    const item = (await tenant().collection("items").doc("rice").get()).data() as Result;
    expect(item).toMatchObject({ kind: "stock", name: "Riz 5 kg", barcodes: ["617001"], stocked: { shop: "rice" } });
    // The same goods in another shop join the same item; a second product there cannot.
    await shop("depot").collection("products").doc("rice2").set(posProduct("Riz", { barcode: "617002" }));
    await shop("depot").collection("products").doc("rice3").set(posProduct("Riz"));
    const join = (productId: string) => call("manager", "linkProducts", { storeId: "depot", lines: [{ productId, itemId: "rice" }] });
    expect((await join("rice2")).linked).toBe(1);
    expect((await join("rice3")).failed).toHaveLength(1);
    expect(await product("rice2", "depot")).toMatchObject({ itemId: "rice", name: "Riz 5 kg", barcode: "617002" });
    expect(await refusal(call("staff", "linkProducts", { storeId: "shop", lines: [] }))).toBe("ZINV-ACC-003");
  });

  it("names in two languages go to every location; an older page changes one name and loses none", async () => {
    await link(["rice"]);
    const item = async (id = "rice") => (await tenant().collection("items").doc(id).get()).data() as Result;
    const save = (names: Record<string, unknown>) => call("manager", "saveStockItem", { itemId: "rice", item: { unit: "unit", barcodes: ["617001"], ...names } });
    await save({ nameFr: "Riz 5 kg", nameEn: "Rice 5 kg" });
    expect(await product("rice")).toMatchObject({ name: "Riz 5 kg", nameFr: "Riz 5 kg", nameEn: "Rice 5 kg", sortName: "riz 5 kg", stock: 20 });
    expect((await item()).search).toEqual(expect.arrayContaining(["riz", "rice", "617001"]));
    // A page opened before the update sends the main name only.
    await save({ name: "Riz 5 kg", category: "Alimentation" });
    expect(await product("rice")).toMatchObject({ nameFr: "Riz 5 kg", nameEn: "Rice 5 kg", category: "Alimentation" });
    await save({ name: "Riz long 5 kg" });
    expect(await product("rice")).toMatchObject({ name: "Riz long 5 kg", nameFr: "", nameEn: "" });
    await save({ nameFr: "", nameEn: "Rice 5 kg" });
    expect(await product("rice")).toMatchObject({ name: "Rice 5 kg", nameFr: "", nameEn: "Rice 5 kg" });
    expect(await refusal(save({ nameFr: " ", nameEn: "" }))).toBe("ZINV-AST-003");
    // Names typed at the till come along when the product is linked.
    await shop().collection("products").doc("salt").set(posProduct("Sel", { nameFr: "Sel", nameEn: "Salt" }));
    await link(["salt"]);
    expect(await item("salt")).toMatchObject({ name: "Sel", nameFr: "Sel", nameEn: "Salt" });
    expect((await item("salt")).search).toEqual(expect.arrayContaining(["sel", "salt"]));
  });

  it("the catalogue's picture goes to every till; the old file is removed", async () => {
    await link(["rice"]);
    const save = (more: Record<string, unknown>) => call("manager", "saveStockItem", { itemId: "rice", item: { nameFr: "Riz", unit: "unit", barcodes: ["617001"] }, ...more });
    await save({ photo: PICTURE });
    const first = (await product("rice")).photo as string;
    expect(first).toMatch(/^[a-f0-9]{20}\.webp$/);
    expect(files.saved).toEqual([pathOf(first)]);
    await save({});
    expect([(await product("rice")).photo, files.deleted.length]).toEqual([first, 0]);
    // It arrives with the goods at another location too.
    await call("manager", "stockMove", { kind: "received", storeId: "depot", requestId: "p1", lines: [{ itemId: "rice", qty: 1 }] });
    expect(await product("rice", "depot")).toMatchObject({ photo: first, nameFr: "Riz" });
    await save({ photo: PICTURE });
    const second = (await product("rice")).photo as string;
    expect([second !== first, (await product("rice", "depot")).photo, files.deleted]).toEqual([true, second, [pathOf(first)]]);
    await save({ photo: "" });
    expect([(await product("rice")).photo, files.deleted.at(-1)]).toEqual(["", pathOf(second)]);
    // Not a picture, or too large: refused, and nothing is kept.
    const large = `data:image/webp;base64,${Buffer.concat([Buffer.from("RIFF0000WEBP"), Buffer.alloc(61 * 1024)]).toString("base64")}`;
    for (const photo of ["hello", "data:image/png;base64,aGVsbG8=", large]) expect(await refusal(save({ photo }))).toBe("ZINV-STK-016");
    expect(files.saved).toHaveLength(2);
    // A refused change leaves no file behind.
    expect(await refusal(call("manager", "saveStockItem", { itemId: "rice", item: { nameFr: "Riz", unit: "kg" }, photo: PICTURE }))).toBe("ZINV-STK-007");
    expect(files.deleted.at(-1)).toBe(files.saved.at(-1));
    expect(await refusal(call("staff", "saveStockItem", { itemId: "rice", item: { nameFr: "Riz" }, photo: PICTURE }))).toBe("ZINV-ACC-003");
  });

  it("a till's own product has its own picture until it is linked", async () => {
    const save = (uid: string, productId: string, photo = PICTURE) => call(uid, "saveProductPhoto", { storeId: "shop", productId, photo });
    const { photo } = await save("manager", "rice");
    expect((await product("rice")).photo).toBe(photo);
    for (const uid of ["staff", "member"]) expect(await refusal(save(uid, "rice"))).toBe("ZINV-ACC-003");
    expect(await refusal(save("manager", "missing"))).toBe("ZINV-AST-005");
    expect(files.deleted).toHaveLength(1);
    // The new item takes the product's picture; from then on the catalogue looks after it.
    await link(["rice"]);
    expect((await tenant().collection("items").doc("rice").get()).get("photo")).toBe(photo);
    expect((await product("rice")).photo).toBe(photo);
    expect(await refusal(save("manager", "rice"))).toBe("ZINV-STK-017");
    // Joining an item that has a picture: the item's is kept, the product's file goes.
    await shop("depot").collection("products").doc("rice2").set(posProduct("Riz", { photo: "own.webp" }));
    await call("manager", "linkProducts", { storeId: "depot", lines: [{ productId: "rice2", itemId: "rice" }] });
    expect([(await product("rice2", "depot")).photo, files.deleted.at(-1)]).toEqual([photo, pathOf("own.webp")]);
  });

  it("receives, writes off and adjusts; the same request twice counts once", async () => {
    await link(["rice"]);
    const receive = (requestId: string) => call("manager", "stockMove", {
      kind: "received", storeId: "shop", requestId, source: "Grossiste", lines: [{ productId: "rice", qty: 10, unitCost: 3000, batchNo: "L1", expiry: "2027-06-30" }],
    });
    expect(await Promise.all([receive("r1"), receive("r1")])).toEqual(expect.arrayContaining([{ already: true }, { already: false }]));
    expect(await product("rice")).toMatchObject({ stock: 30, cost: 3000, batches: [{ no: "L1", expiry: "2027-06-30", qty: 10 }] });
    expect(await ledger("rice")).toHaveLength(1);
    await call("manager", "stockMove", { kind: "damaged", storeId: "shop", requestId: "d1", lines: [{ productId: "rice", qty: 4, batchNo: "L1", expiry: "2027-06-30" }] });
    expect(await product("rice")).toMatchObject({ stock: 26, batches: [{ no: "L1", expiry: "2027-06-30", qty: 6 }] });
    await call("manager", "stockMove", { kind: "adjusted", why: "lost", storeId: "shop", requestId: "a1", lines: [{ productId: "rice", qty: -2 }, { productId: "oil", qty: 5 }] });
    expect([(await product("rice")).stock, (await product("oil")).stock]).toEqual([24, 25]);
    expect(await refusal(call("manager", "stockMove", { kind: "damaged", storeId: "shop", requestId: "d2", lines: [{ productId: "rice", qty: 99 }] }))).toBe("ZINV-STK-003");
    expect(await refusal(call("manager", "stockMove", { kind: "adjusted", storeId: "shop", requestId: "a2", lines: [{ productId: "rice", qty: 1 }] }))).toBe("ZINV-STK-004");
    for (const role of ["staff", "member"]) expect(await refusal(call(role, "stockMove", { kind: "received", storeId: "shop", requestId: "x", lines: [{ productId: "rice", qty: 1 }] }))).toBe("ZINV-ACC-003");
    // The stock always equals what the ledger says.
    const total = (await ledger("rice")).reduce((sum, item) => sum + item.change, 20);
    expect(total).toBe((await product("rice")).stock);
  });

  it("a new item gets a code, arrives at a location, and is not for sale without a price", async () => {
    await call("manager", "saveStockItem", { itemId: "bag", item: { name: "Sac de charbon", unit: "unit", category: "Maison" } });
    await call("manager", "stockMove", { kind: "received", storeId: "shop", requestId: "n1", lines: [{ itemId: "bag", qty: 12, unitCost: 500 }] });
    expect(await product("bag")).toMatchObject({ stock: 12, price: 0, active: false, itemId: "bag", category: "Maison", cost: 500 });
    expect((await call("manager", "giveCodes", { itemIds: ["bag"] })).codes).toEqual([{ itemId: "bag", code: "DS-ITM-0001", name: "Sac de charbon" }]);
    expect((await call("manager", "giveCodes", { itemIds: ["bag"] })).codes[0].code).toBe("DS-ITM-0001");
    expect(await product("bag")).toMatchObject({ barcode: "DS-ITM-0001", codes: ["DS-ITM-0001"] });
    await call("staff", "print", { tags: ["DS-ITM-0001"], layoutId: "a4-3x8" });
    // A new name goes to the till; a maker's barcode takes over from the code only when the code is gone.
    await call("manager", "saveStockItem", { itemId: "bag", item: { name: "Charbon 5 kg", unit: "unit", barcodes: ["999"] } });
    expect(await product("bag")).toMatchObject({ name: "Charbon 5 kg", barcode: "DS-ITM-0001", codes: ["999", "DS-ITM-0001"], stock: 12 });
    expect(await refusal(call("manager", "saveStockItem", { itemId: "bag", item: { name: "Charbon", unit: "kg" } }))).toBe("ZINV-STK-007");
    expect(await refusal(call("manager", "saveStockItem", { itemId: "bag2", item: { name: "Autre", barcodes: ["999"] } }))).toBe("ZINV-TAG-001");
  });

  it("transfers: leaves, arrives short, is received once", async () => {
    await link(["rice", "oil"]);
    const send = () => call("manager", "sendTransfer", { requestId: "tr1", fromId: "shop", toId: "depot", lines: [{ productId: "rice", qty: 8 }, { productId: "oil", qty: 3 }] });
    expect((await send()).number).toBe("TR-0001");
    expect((await send()).number).toBe("TR-0001");
    expect((await product("rice")).stock).toBe(12);
    expect(await call("manager", "receiveTransfer", { transferId: "tr1", received: [7, 3], note: "One bag torn" })).toEqual({ status: "discrepancy" });
    expect(await product("rice", "depot")).toMatchObject({ stock: 7, price: 1000, active: true, itemId: "rice", barcode: "617001" });
    expect(await refusal(call("manager", "receiveTransfer", { transferId: "tr1", received: [7, 3] }))).toBe("ZINV-STK-002");
    expect(((await tenant().collection("items").doc("rice").get()).data() as Result).stocked).toEqual({ shop: "rice", depot: "rice" });
    // Sent by mistake: back on the shelf.
    await call("manager", "sendTransfer", { requestId: "tr2", fromId: "shop", toId: "depot", lines: [{ productId: "rice", qty: 2 }] });
    expect(await refusal(call("manager", "receiveTransfer", { transferId: "tr2", received: [5] }))).toBe("ZINV-STK-013");
    await call("manager", "cancelTransfer", { transferId: "tr2" });
    expect((await product("rice")).stock).toBe(12);
    expect(await refusal(call("manager", "sendTransfer", { requestId: "tr3", fromId: "shop", toId: "shop", lines: [{ productId: "rice", qty: 2 }] }))).toBe("ZINV-STK-011");
    expect(await refusal(call("manager", "sendTransfer", { requestId: "tr4", fromId: "shop", toId: "depot", lines: [{ productId: "rice", qty: 200 }] }))).toBe("ZINV-STK-003");
  });

  it("counts while the shop sells, also with a till that was offline", async () => {
    await link(["rice", "oil"]);
    const { countId, number } = await call("manager", "createCount", { requestId: "cn1", type: "full", storeId: "shop" });
    expect(number).toBe("CN-0001");
    // 20 in the books, 18 on the shelf. A sale of 3 made offline before the shelf was counted: 15 found.
    const offline = Timestamp.now();
    await new Promise((resolve) => setTimeout(resolve, 30));
    const { now } = await call("staff", "clock");
    await pageOf(countId, "staff", [{ productId: "rice", counted: 15, at: now }]);
    await new Promise((resolve) => setTimeout(resolve, 30));
    await sell("s1", "rice", 4);
    expect(await refusal(call("staff", "submitCount", { countId, device: "staff_d", lines: 2 }))).toBe("ZINV-CNT-002");
    expect((await call("staff", "submitCount", { countId, device: "staff_d", lines: 1 })).summary).toBeNull();
    const result = async () => (await tenant().collection("counts").doc(countId).collection("results").doc("latest").get()).data() as Result;
    expect((await result()).lines[0]).toMatchObject({ productId: "rice", counted: 15, expected: 20, diff: -5 });
    // The offline till comes back; the manager works the result out again.
    await sell("s2", "rice", 3, { soldAt: offline });
    expect((await call("manager", "reviewCount", { countId })).summary).toMatchObject({ counted: 1, differences: 1, uncounted: 1 });
    expect((await result()).lines[0]).toMatchObject({ expected: 17, diff: -2 });
    await call("manager", "approveCount", { countId });
    expect((await product("rice")).stock).toBe(20 - 4 - 3 - 2);
    expect((await product("oil")).stock).toBe(20);
    expect(await refusal(call("manager", "approveCount", { countId }))).toBe("ZINV-CNT-001");
    expect((await ledger("rice")).filter((item) => item.reason === "counted")).toHaveLength(1);
  });

  it("an approval that stopped half-way is finished without counting twice; an older count changes nothing", async () => {
    await link(["rice"]);
    const start = async (requestId: string) => (await call("manager", "createCount", { requestId, type: "cycle", productIds: ["rice"], storeId: "shop" })).countId as string;
    const [older, later] = [await start("a"), await start("b")];
    await pageOf(older, "staff", [{ productId: "rice", counted: 18, at: Date.now() }]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await pageOf(later, "staff", [{ productId: "rice", counted: 18, at: Date.now() }]);
    for (const countId of [older, later]) await call("staff", "submitCount", { countId, device: "staff_d", lines: 1 });
    await call("manager", "approveCount", { countId: later });
    expect((await product("rice")).stock).toBe(18);
    await tenant().collection("counts").doc(later).update({ status: "approving" });
    await call("manager", "approveCount", { countId: later });
    await call("manager", "approveCount", { countId: older });
    expect((await product("rice")).stock).toBe(18);
  });

  it("a recount drops the earlier answer; a skipped line changes nothing", async () => {
    await link(["rice", "oil"]);
    const { countId } = await call("manager", "createCount", { requestId: "c", type: "full", storeId: "shop" });
    await pageOf(countId, "staff", [{ productId: "rice", counted: 2, at: Date.now() }, { productId: "oil", counted: 19, at: Date.now() }]);
    await call("staff", "submitCount", { countId, device: "staff_d", lines: 2 });
    expect(await refusal(call("staff", "reviewCount", { countId, productIds: ["rice"] }))).toBe("ZINV-ACC-003");
    await call("manager", "reviewCount", { countId, productIds: ["rice"] });
    await new Promise((resolve) => setTimeout(resolve, 20));
    await tenant().collection("counts").doc(countId).collection("pages").doc("staff_d_1").set({ by: "staff", byName: "staff", device: "staff_d", lines: [{ productId: "rice", counted: 20, at: Date.now() }] });
    await call("staff", "submitCount", { countId, device: "staff_d", lines: 3 });
    await call("manager", "approveCount", { countId, skip: ["oil"] });
    expect([(await product("rice")).stock, (await product("oil")).stock]).toEqual([20, 20]);
  });

  it("verifies equipment by scan: found, missing, elsewhere, unknown", async () => {
    const add = async (requestId: string, storeId: string) => (await call("manager", "createCi", { requestId, ci: { typeId: "laptop", name: requestId, storeId } })).items[0].tag as string;
    const [here, , away] = [await add("here", "shop"), await add("gone", "shop"), await add("away", "depot")];
    const { countId } = await call("manager", "createCount", { requestId: "v1", type: "verify", storeId: "shop" });
    expect((await call("staff", "verifyPack", { countId })).assets.map((item: Result) => item.name).sort()).toEqual(["gone", "here"]);
    await pageOf(countId, "staff", [{ tag: here, at: 1 }, { tag: away, at: 2 }, { tag: "XX-1", at: 3 }]);
    for (let twice = 0; twice < 2; twice++) await call("staff", "submitCount", { countId, device: "staff_d", lines: 3 });
    const result = (await tenant().collection("counts").doc(countId).collection("results").doc("latest").get()).data() as Result;
    expect(result.summary).toEqual({ found: 1, missing: 1, elsewhere: 1, unknown: 1 });
    expect([result.missing[0].ciId, result.elsewhere[0].storeName, result.unknownTags]).toEqual(["gone", "Depot", ["XX-1"]]);
    const events = await tenant().collection("cis").doc("here").collection("events").where("type", "==", "verified").get();
    expect(events.size).toBe(1);
    expect((await call("manager", "approveCount", { countId })).summary.missing).toBe(1);
  });

  it("refunds: goods back in stock or written off, never more than was sold, once", async () => {
    // A shop whose devices are not checked; till-devices.test.ts has the others.
    await tenant().update({ tillCheckOff: ["shop"] });
    await sell("s1", "rice", 3);
    const refund = (requestId: string, qty: number, extra: object = {}) => call("manager", "refundSale", {
      requestId, storeId: "shop", saleId: "s1", method: "cash", register: "C1", reason: "Wrong size", lines: [{ index: 0, qty, ...extra }],
    });
    expect((await refund("f1", 1)).refund).toMatchObject({ refundNo: "DLA-C1-s1-R1", total: 1000 });
    expect((await refund("f1", 1)).already).toBe(true);
    expect((await product("rice")).stock).toBe(18);
    await refund("f2", 1, { restock: false });
    expect((await product("rice")).stock).toBe(18);
    expect((await ledger("rice")).map((item) => item.reason).sort()).toEqual(["damaged", "returned", "returned", "sale"]);
    expect(await refusal(refund("f3", 2))).toBe("ZINV-RFD-001");
    expect(await refusal(call("staff", "refundSale", { requestId: "f4", storeId: "shop", saleId: "s1", method: "cash", reason: "x", lines: [{ index: 0, qty: 1 }] }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("manager", "refundSale", { requestId: "f5", storeId: "shop", saleId: "nope", method: "cash", reason: "x", lines: [{ index: 0, qty: 1 }] }))).toBe("ZINV-RFD-004");
  });

  it("a POS without Assets & Inventory can refund and adjust, nothing else", async () => {
    await getFirestore().doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "suspended" });
    await syncPosTenant(ORG);
    await call("manager", "stockMove", { kind: "adjusted", why: "correction", storeId: "shop", requestId: "p1", lines: [{ productId: "rice", qty: 5 }] });
    expect((await product("rice")).stock).toBe(25);
    expect(await refusal(call("manager", "createCount", { requestId: "x", type: "full", storeId: "shop" }))).toBe("ZINV-ACC-001");
    await getFirestore().doc(`organizations/${ORG}/applications/pos`).set({ status: "suspended" });
    await syncPosTenant(ORG);
    expect(await refusal(call("manager", "stockMove", { kind: "adjusted", why: "correction", storeId: "shop", requestId: "p2", lines: [{ productId: "rice", qty: 5 }] }))).toBe("ZINV-ACC-001");
  });

  it("low stock opens and closes its signal, and the morning summary reads a location only when needed", async () => {
    await link(["rice", "oil"]);
    await call("manager", "stockMove", { kind: "adjusted", why: "lost", storeId: "shop", requestId: "l1", lines: [{ productId: "rice", qty: -16 }] });
    expect(await signal("rice")).toMatchObject({ open: true, stock: 4, min: 5 });
    await call("manager", "stockMove", { kind: "received", storeId: "shop", requestId: "l2", lines: [{ productId: "rice", qty: 10, unitCost: 100, expiry: "2027-01-05" }] });
    expect((await signal("rice"))?.open).toBe(false);
    await call("manager", "saveLevels", { storeId: "shop", productId: "oil", min: 30, max: 60 });
    expect((await signal("oil"))?.open).toBe(true);
    // A signal a till could not send is repaired.
    await sell("s1", "rice", 12);
    const home = await inventoryHome(ORG);
    expect((await refreshOrganization(home!)).done).toBe(2);
    expect((await signal("rice"))?.open).toBe(true);
    const summary = (await tenant().collection("summaries").doc("shop").get()).data() as Result;
    expect(summary).toMatchObject({ items: 2, low: 2, negative: 0, unlinked: 0, value: 200, expiringCount: 1 });
    expect((await refreshOrganization(home!)).done).toBe(1); // the shop only: a batch is about to expire
    expect(await refusal(call("manager", "refreshSummary", { storeId: "shop" }))).toBe("ZINV-STK-015");
  });
});
