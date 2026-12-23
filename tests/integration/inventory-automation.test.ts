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
});
