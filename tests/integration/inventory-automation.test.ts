/**
 * Phase 4 of Zebron Assets & Inventory (ZEB-INV-ARC-001): the morning
 * reminders and maintenance, against the Firestore emulator.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/inventory-automation.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { Timestamp, getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { accessOf } from "../../functions/src/application-access-core";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { reportFoundItem } from "../../functions/src/inventory/found-item";
import { forgetRules, runRules } from "../../functions/src/inventory/inventory-automation";
import { forgetEmployee } from "../../functions/src/inventory/inventory-employees";
import { morning } from "../../functions/src/inventory/inventory-daily";
import { inventoryHome } from "../../functions/src/inventory/inventory-store";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_auto";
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
/** A day from today, in Cameroon. */
const day = (offset = 0) => new Date(Date.now() + 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);
const daily = async () => morning((await inventoryHome(ORG))!, accessOf("assets-inventory", undefined));
const bell = async (uid: string) => (await getFirestore().collection(`users/${uid}/notifications`).get()).docs.map((item) => ({ id: item.id, ...item.data() })) as Result[];
const add = async (requestId: string, ci: object) => (await call("manager", "createCi", { requestId, ci: { typeId: "laptop", name: requestId, storeId: "shop", ...ci } })).items[0].ciId as string;

describe("phase 4", () => {
  beforeAll(() => {
    if (!process.env.FIREBASE_EMULATOR_HUB) throw new Error("Run this through firebase emulators:exec.");
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    forgetRules();
    const db = getFirestore();
    for (const database of [db, pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    await Promise.all([
      db.doc(`organizations/${ORG}`).set({ name: "Zebron Douala", status: "active", active: true, country: "CM" }),
      db.doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "active" }),
      ...(["owner", "admin", "manager", "staff", "member"] as const).flatMap((role) => [
        db.doc(`organizationMemberships/${role}_${ORG}`).set({ userId: role, organizationId: ORG, role: `org_${role}`, active: true }),
        db.doc(`users/${role}`).set({ displayName: role }),
      ]),
    ]);
    await syncPosTenant(ORG);
    await call("admin", "setup", { tagPrefix: "ds", currency: "XAF" });
    await tenant().collection("stores").doc("shop").set({ name: "Akwa shop" });
  });

  describe("reminders", () => {
    it("lists what is due once, tells managers once, and forgets what is done", async () => {
      await Promise.all([
        add("van", { typeId: "vehicle", nextServiceAt: day(5), insuranceEnd: day(20), warrantyEnd: day(200) }),
        add("pc", { warrantyEnd: day(-3) }),
        add("office", { typeId: "licence", endDate: day(10), storeId: "" }),
        add("rent", { typeId: "contract", endDate: day(10), storeId: "" }),
      ]);
      await tenant().collection("purchaseOrders").doc("po1").set({ number: "PO-1", status: "issued", expectedAt: day(-1), supplier: { name: "Gros" }, storeId: "shop" });
      await tenant().collection("purchaseOrders").doc("po2").set({ number: "PO-2", status: "received", expectedAt: day(-1), supplier: { name: "Gros" }, storeId: "shop" });
      await tenant().collection("returns").doc("e1").set({ status: "open", employeeName: "Awa", endDate: Date.now() - 8 * 86_400_000 });
      await tenant().collection("signals").doc("shop_rice").set({ open: true, storeId: "shop", productId: "rice", name: "Rice", stock: 2, min: 5, at: Timestamp.now() });
      expect((await daily()).fresh).toBe(8);
      const list = await read("daily/reminders");
      expect(list.counts).toEqual({ service: 1, insurance: 1, warranty: 1, licence: 1, contract: 1, order: 1, employment_return: 1, low: 1 });
      expect(list.lines.find((line: Result) => line.kind === "low")).toMatchObject({ name: "Rice", detail: "Akwa shop", qty: 2 });
      for (const uid of ["manager", "admin", "owner"]) expect((await bell(uid)).filter((item) => item.id.startsWith("inventory_daily"))).toHaveLength(1);
      expect(await bell("staff")).toEqual([]);
      // The next morning: nothing new. Low stock is news once.
      expect((await daily()).fresh).toBe(0);
      await call("manager", "recordService", { ciId: "van", nextServiceAt: day(90) });
      await daily();
      expect((await read("daily/reminders")).counts.service).toBeUndefined();
    });

    it("reminds people of their own equipment", async () => {
      await getFirestore().doc(`organizations/${ORG}/employees/e1`).set({ name: "Staff One", userId: "staff" });
      const [late, fresh] = [await add("late", {}), await add("fresh", {})];
      const holder = { key: "emp_e1", kind: "person", name: "Staff One", userId: "staff", confirmedAt: null };
      await tenant().collection("cis").doc(late).update({ status: "assigned", personal: true, returnDue: day(-1), assignee: { ...holder, since: Timestamp.fromMillis(Date.now() - 4 * 86_400_000) } });
      await tenant().collection("cis").doc(fresh).update({ status: "assigned", personal: true, returnDue: "employment_end", assignee: { ...holder, since: Timestamp.now() } });
      await daily();
      expect((await read("daily/reminders")).counts).toEqual({ return: 1, unconfirmed: 1 });
      expect(await bell("staff")).toMatchObject([{ title: "Equipment to give back", body: "late, late", link: `/partner/org/${ORG}/inventory/mine` }]);
    });

    it("leaves out what is switched off and what is out of use", async () => {
      const id = await add("pc", { warrantyEnd: day(3), insuranceEnd: day(3) });
      expect(await refusal(call("manager", "saveReminders", { reminders: {} }))).toBe("ZINV-ACC-003");
      await call("admin", "saveReminders", { reminders: { warranty: false } });
      await daily();
      expect((await read("daily/reminders")).counts).toEqual({ insurance: 1 });
      await tenant().collection("cis").doc(id).update({ status: "disposed" });
      await daily();
      expect((await read("daily/reminders")).lines).toEqual([]);
      expect(await refusal(call("staff", "refreshReminders"))).toBe("ZINV-ACC-003");
      expect(await refusal(call("manager", "refreshReminders"))).toBe("ZINV-STK-015");
    });
  });

  describe("figures and book value", () => {
    it("counts for dashboards and values equipment on any day", async () => {
      await tenant().collection("stores").doc("shop").collection("products").doc("rice").set({ name: "Rice", stock: 4, lowStock: 5, cost: 500, active: true, unit: "unit" });
      await add("pc", { cost: 360000, purchasedAt: day(-1).slice(0, 4) + "-01-01" });
      await add("old", { cost: 100000 });
      const lost = await add("gone", { cost: 1000, purchasedAt: "2026-01-01" });
      await tenant().collection("cis").doc(lost).update({ status: "lost" });
      await daily();
      expect(await read("daily/figures")).toMatchObject({ currency: "XAF", stockValue: 2000, low: 1, orders: 0, equipment: { in_stock: 2, lost: 1, assigned: 0 } });
      const year = Number(day(-1).slice(0, 4));
      const { rows } = await call("manager", "valueReport", { date: `${year + 1}-01-01` });
      expect(rows.map((row: Result) => [row.name, row.value]).sort()).toEqual([["old", null], ["pc", 240000]]);
      expect((await call("manager", "valueReport", { date: `${year - 1}-01-01` })).rows.map((row: Result) => row.name)).toEqual(["old"]);
      expect(await refusal(call("staff", "valueReport"))).toBe("ZINV-ACC-003");
    });
  });

  describe("maintenance", () => {
    it("plans the next service from the interval and records each one", async () => {
      const id = await add("van", { typeId: "vehicle", serviceEveryMonths: 6 });
      expect((await read(`cis/${id}`)).nextServiceAt > day(170)).toBe(true);
      const { nextServiceAt } = await call("manager", "recordService", { ciId: id, doneOn: day(-10), cost: 45000, note: "Oil" });
      expect(await read(`cis/${id}`)).toMatchObject({ lastServiceAt: day(-10), nextServiceAt, serviceEveryMonths: 6 });
      const events = await tenant().collection("cis").doc(id).collection("events").where("type", "==", "serviced").get();
      expect(events.docs.map((item) => item.data())).toMatchObject([{ from: day(-10), to: nextServiceAt, cost: 45000, note: "Oil", byName: "manager" }]);
      expect(await refusal(call("staff", "recordService", { ciId: id }))).toBe("ZINV-ACC-003");
      expect(await refusal(call("manager", "recordService", { ciId: id, doneOn: day(1) }))).toBe("ZINV-AST-010");
    });

    it("verifies a location every few months", async () => {
      await call("admin", "saveLocation", { storeId: "shop", name: "Akwa shop", kind: "store", verifyEveryMonths: 1 });
      const first = (await read("stores/shop")).nextVerifyAt;
      expect(first > day(26)).toBe(true);
      await tenant().collection("stores").doc("shop").update({ nextVerifyAt: day(2) });
      await daily();
      expect((await read("daily/reminders")).counts).toEqual({ verify: 1 });
      const { countId } = await call("manager", "createCount", { requestId: "v1", type: "verify", storeId: "shop" });
      await tenant().collection("counts").doc(countId).collection("pages").doc("staff_d_1").set({ by: "staff", byName: "staff", device: "staff_d", lines: [{ tag: "XX-1", at: 1 }] });
      await call("staff", "submitCount", { countId, device: "staff_d", lines: 1 });
      expect(await read("stores/shop")).toMatchObject({ lastVerifiedAt: day(), nextVerifyAt: first });
      await call("admin", "saveLocation", { storeId: "shop", name: "Akwa shop", kind: "store", verifyEveryMonths: null });
      expect(await read("stores/shop")).toMatchObject({ verifyEveryMonths: null, nextVerifyAt: "" });
    });
  });

  describe("automatic rules", () => {
    const link = (ciId: string, typeId: string, toCi: string) => call("manager", "link", { ciId, typeId, target: { kind: "ci", id: toCi } });
    const rule = (when: string, then: object[], conditions: object[] = []) => ({ id: "", name: "", active: true, when, if: conditions, then });
    const save = (rules: object[], uid = "admin") => call(uid, "saveAutomation", { rules });



    it("tells the person responsible for a service when what it needs goes to repair", async () => {
      await getFirestore().doc(`organizations/${ORG}/employees/e1`).set({ name: "Awa", userId: "staff" });
      const [server, mail] = await Promise.all([add("server", {}), add("mail", { typeId: "service", storeId: "", ownerId: "e1" })]);
      expect((await read(`cis/${mail}`)).owner).toEqual({ employeeId: "e1", name: "Awa", userId: "staff" });
      await link(mail, "runs_on", server);
      await call("manager", "move", { ciId: server, move: "repair_out", note: "No power" });
      expect(await bell("staff")).toMatchObject([{ link: `/partner/org/${ORG}/inventory/item/${server}?tab=map` }]);
      expect((await read("daily/automation"))).toMatchObject({ runs: 1, last: [{ when: "status", result: "done" }] });
      // Other changes keep the person; an employee who is deleted is forgotten.
      await call("manager", "updateCi", { ciId: mail, ci: { name: "Mail 2" } });
      expect((await read(`cis/${mail}`)).owner.name).toBe("Awa");
      await forgetEmployee(ORG, "e1");
      expect((await read(`cis/${mail}`)).owner).toBeNull();
    });

    it("saves only rules that make sense, and administrators only", async () => {
      expect(await refusal(save([], "manager"))).toBe("ZINV-ACC-003");
      expect(await refusal(save([rule("status", [])]))).toBe("ZINV-AUT-001");
      expect(await refusal(save([rule("status", [{ action: "draft_request" }])]))).toBe("ZINV-AUT-001");
      expect(await refusal(save([rule("batch", [{ action: "notify", roles: ["owner"] }], [{ field: "status", op: "is", value: "down" }])]))).toBe("ZINV-AUT-001");
      expect((await call("admin", "automation")).rules).toHaveLength(2);
      const { rules } = await save([rule("request_submitted", [{ action: "notify", roles: ["owner"], message: "Look" }], [{ field: "value", op: "above", value: 1000 }])]);
      expect(rules[0].by.uid).toBe("admin");
      // Reminders keep their switches beside the rules.
      expect((await save([{ ...rules[0] }], "owner")).rules[0].by.uid).toBe("admin");
    });

    it("prepares a purchase request for what is low, once", async () => {
      await save([rule("low", [{ action: "draft_request" }])], "admin");
      await tenant().collection("items").doc("rice").set({ kind: "stock", name: "Rice", sortName: "rice", unit: "unit", costPrice: 500, perPurchaseUnit: 10, purchaseUnit: "carton", stocked: {}, active: true });
      await tenant().collection("items").doc("tea").set({ kind: "stock", name: "Tea", sortName: "tea", unit: "unit", stocked: {}, active: true });
      const products = tenant().collection("stores").doc("shop").collection("products");
      await products.doc("p1").set({ name: "Rice", itemId: "rice", stock: 2, lowStock: 10, unit: "unit", active: true, available: true });
      await products.doc("p2").set({ name: "Tea", itemId: "tea", stock: 0, lowStock: 3, unit: "unit", active: true, available: true });
      await call("manager", "refreshStock").catch(() => undefined);
      await daily();
      await daily();
      const requests = (await tenant().collection("requests").get()).docs.map((item) => item.data());
      expect(requests).toMatchObject([{ status: "draft", requesterUid: "admin", lines: [{ itemId: "rice", qty: 2, unitPrice: 5000 }] }]);
      expect(requests[0].reason).toContain("Tea");
      expect((await bell("admin")).some((item) => item.link?.includes("/requests/auto_"))).toBe(true);
    });

    it("stops at the daily limit and tells administrators once", async () => {
      await tenant().collection("daily").doc("automation").set({ day: day(), runs: 499 });
      const fire = (id: string) => inventoryHome(ORG).then((home) => runRules(home!, accessOf("assets-inventory", undefined), [{ when: "found", id, key: id, name: id, path: "found", fields: {} }]));
      await save([rule("found", [{ action: "notify", roles: ["manager"] }])]);
      expect([await fire("a"), await fire("b"), await fire("c")]).toEqual([1, 0, 0]);
      expect((await bell("manager")).length).toBe(1);
      expect((await bell("owner")).filter((item) => item.id.startsWith("inventory_rules_paused"))).toHaveLength(1);
    });
  });

  describe("saved pictures", () => {
    it("keeps what surrounds an item and shows what changed", async () => {
      const [server, mail, pay] = await Promise.all([add("server", {}), add("mail", { typeId: "service", storeId: "" }), add("pay", { typeId: "service", storeId: "" })]);
      await call("manager", "link", { ciId: mail, typeId: "runs_on", target: { kind: "ci", id: server } });
      expect(await refusal(call("manager", "saveBaseline", { ciId: mail, name: "Before" }))).toBe("ZINV-ACC-003");
      const { baselineId, items } = await call("admin", "saveBaseline", { ciId: mail, name: "Before" });
      expect(items).toBe(3); // the shop the server stands in
      await call("manager", "link", { ciId: pay, typeId: "depends_on", target: { kind: "ci", id: mail } });
      await call("manager", "setStatus", { ciId: mail, status: "down" });
      const result = await call("manager", "compareBaseline", { baselineId });
      expect(result).toMatchObject({ added: [{ name: "pay" }], removed: [], changed: [{ before: "active", after: "down" }], linksAdded: [{ type: "depends_on" }], linksRemoved: [], capped: false });
      await call("admin", "deleteBaseline", { baselineId });
      expect(await refusal(call("manager", "compareBaseline", { baselineId }))).toBe("ZINV-BAS-001");
    });
  });

  describe("found this item", () => {
    const visit = (data: object) => (reportFoundItem as any).run({ data: { organizationId: ORG, ...data }, rawRequest: { headers: {}, ip: "1.2.3.4" } }) as Promise<Result>;
    const letter = { send: true, tag: "ds-lap-0001", name: "Paul", contact: "699000000", message: "On a bench", elapsedMs: 20_000 };

    it("is off until the owner switches it on, and never tells what a tag is", async () => {
      expect(await visit({})).toEqual({ on: false });
      expect(await visit(letter)).toEqual({ on: false });
      expect(await refusal(call("admin", "saveFoundPage", { on: true }))).toBe("ZINV-ACC-003");
      await call("owner", "saveFoundPage", { on: true });
      expect(await visit({ tag: "NOTHING" })).toEqual({ on: true, name: "Zebron Douala", logoUrl: "" });
      expect(await visit({ tag: "DS-LAP-0001" })).toEqual(await visit({ tag: "NOTHING" }));
      expect(await refusal(visit({ ...letter, contact: "" }))).toBe("ZINV-FND-001");
      expect(await visit({ ...letter, elapsedMs: 100 })).toEqual({ sent: true });
      expect((await tenant().collection("foundReports").get()).size).toBe(0);

      expect(await visit(letter)).toEqual({ sent: true });
      const [report] = (await tenant().collection("foundReports").get()).docs;
      expect(report.data()).toMatchObject({ tag: "DS-LAP-0001", status: "new", name: "Paul" });
      expect((await bell("manager")).map((item) => item.link)).toEqual([`/partner/org/${ORG}/inventory/found`]);
      expect(await refusal(call("staff", "handleFound", { reportId: report.id }))).toBe("ZINV-ACC-003");
      await call("manager", "handleFound", { reportId: report.id, note: "Collected" });
      expect((await report.ref.get()).data()).toMatchObject({ status: "done", handledByName: "manager" });
      for (let index = 0; index < 4; index++) await visit(letter);
      expect(await refusal(visit(letter))).toBe("ZINV-FND-002");
    });
  });
});
