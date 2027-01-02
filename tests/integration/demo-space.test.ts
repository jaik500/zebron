/**
 * The demo space (ZEB-PLT-ARC-011): the real demoSpaceAction against the
 * Firestore emulator. Files are replaced by a list: no storage emulator here.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/demo-space.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { Timestamp, getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { syncDemoMember } from "../../functions/src/demo/demo-members";
import { demoFiles, demoSpaceAction, runDemoSpaceDaily } from "../../functions/src/demo/demo-space";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const deletedFiles: string[] = [];
demoFiles.remove = async (demoId) => void deletedFiles.push(demoId);

const ORG = "org_shop";
const DEMO = `demo_${ORG}`;
const DAY = 86_400_000;
type Result = Record<string, any>;

const call = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (demoSpaceAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId: ORG, op, ...data }, rawRequest: {} }) as Promise<Result>;
const stock = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (inventoryAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId: DEMO, op, ...data }, rawRequest: {} }) as Promise<Result>;
const code = (promise: Promise<unknown>) => promise.then(() => "allowed", (error) => String(error?.code ?? error));

const db = () => getFirestore();
const pos = () => getFirestore("zebron-pos");
const member = async (uid: string) => (await db().doc(`organizationMemberships/${uid}_${DEMO}`).get()).data() as Result | undefined;
/** The demo's shop: a new id at every filling. */
const shopId = async () => (await pos().collection(`tenants/${DEMO}/stores`).get()).docs.map((item) => item.id).find((id) => id.startsWith("demo-shop-")) as string;
const bells = async () => (await db().collectionGroup("notifications").get()).size;
/** Every document below a document. */
async function everything(path: any): Promise<string[]> {
  const found: string[] = [];
  for (const collection of await path.listCollections()) {
    for (const item of (await collection.get()).docs) found.push(item.ref.path, ...await everything(item.ref));
  }
  return found;
}

describe("demo space", () => {
  beforeAll(() => {
    if (!process.env.FIREBASE_EMULATOR_HUB) throw new Error("Run this through firebase emulators:exec.");
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    deletedFiles.length = 0;
    for (const database of [db(), pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    await Promise.all([
      db().doc(`organizations/${ORG}`).set({
        name: "Real shop", status: "active", active: true, country: "CM", currency: "XAF", defaultLanguage: "fr", phone: "699", email: "real@shop.test", taxIds: { niu: "M1" }, ownerUserId: "owner",
      }),
      db().doc("platformConfig/demoSpace").set({ on: true, applications: ["assets-inventory"] }),
      pos().doc(`tenants/${ORG}/items/real`).set({ name: "Real item" }),
      ...["owner", "admin", "manager", "staff", "member"].map((role) =>
        db().doc(`organizationMemberships/${role}_${ORG}`).set({ userId: role, organizationId: ORG, role: `org_${role}`, active: true })),
    ]);
  });

  it("fills a working example and copies nothing of the real organization", async () => {
    const started = Date.now();
    expect(await call("owner", "on")).toMatchObject({ status: "on", demoId: DEMO, allowStaff: false, included: ["assets-inventory"] });
    console.log("filled in ms:", Date.now() - started);

    const demo = (await db().doc(`organizations/${DEMO}`).get()).data() as Result;
    expect(demo).toMatchObject({ demo: true, demoOf: ORG, name: "Real shop (Démo)", currency: "XAF", status: "active" });
    expect(JSON.stringify(demo)).not.toMatch(/699|real@shop|M1/);
    expect(demo.slug ?? demo.createdAt).toBeUndefined();
    // The dashboard shows applications only after a finished first set-up; a demo keeps no history.
    expect((await db().doc(`organizationOnboarding/${DEMO}`).get()).get("status")).toBe("completed");
    expect((await db().collection(`organizations/${DEMO}/auditLogs`).get()).size).toBe(0);

    const documents = await everything(pos().doc(`tenants/${DEMO}`));
    const counts: Record<string, number> = {};
    for (const path of documents) counts[path.split("/")[2]] = (counts[path.split("/")[2]] ?? 0) + 1;
    console.log("documents:", documents.length, JSON.stringify(counts));
    expect(documents.length).toBeGreaterThan(80);
    expect(documents.length).toBeLessThan(1500);

    const orders = (await pos().collection(`tenants/${DEMO}/purchaseOrders`).get()).docs.map((item) => item.get("status")).sort();
    expect(orders).toEqual(["issued", "partly_received"]);
    // The application works on it like on any other organization.
    const shop = await shopId();
    const rice = (await pos().doc(`tenants/${DEMO}/items/rice`).get()).get("stocked")[shop];
    await stock("manager", "stockMove", { kind: "damaged", storeId: shop, requestId: "x1", note: "Broken", lines: [{ productId: rice, qty: 1 }] });
    // Nobody's bell rang, and the real stock is as it was.
    expect(await bells()).toBe(0);
    expect(await everything(pos().doc(`tenants/${ORG}`))).toEqual([`tenants/${ORG}/items/real`]);
  }, 60_000);

  it("gives each person the role of the real organization, and follows changes", async () => {
    await call("admin", "on");
    expect(await Promise.all(["owner", "admin", "manager", "staff", "member"].map(async (uid) => (await member(uid))?.role))).toEqual(["org_owner", "org_admin", "org_manager", undefined, undefined]);

    await call("owner", "allowStaff", { allow: true });
    expect((await member("staff"))?.active).toBe(true);
    await call("owner", "allowStaff", { allow: false });
    expect((await member("staff"))?.active).toBe(false);

    await db().doc(`organizationMemberships/manager_${ORG}`).update({ active: false });
    await syncDemoMember("manager", ORG);
    expect((await member("manager"))?.active).toBe(false);
    await db().doc(`organizationMemberships/member_${ORG}`).update({ role: "org_manager" });
    await syncDemoMember("member", ORG);
    expect(await member("member")).toMatchObject({ role: "org_manager", active: true });
  }, 60_000);

  it("refuses everybody else, and everybody while the platform's switch is off", async () => {
    expect(await Promise.all(["manager", "staff", "member", "stranger"].map((uid) => code(call(uid, "on"))))).toEqual(Array(4).fill("permission-denied"));
    expect(await code(call("owner", "on", { organizationId: DEMO }))).toBe("failed-precondition");
    expect(await code(call("owner", "savePlatform", { on: true }))).toBe("permission-denied");
    await db().doc("platformConfig/demoSpace").delete();
    expect(await call("owner", "status")).toMatchObject({ available: false, status: "none" });
    expect(await code(call("owner", "on"))).toBe("failed-precondition");
  }, 60_000);

  it("makes one demo when two people switch it on at the same moment", async () => {
    const answers = await Promise.allSettled([call("owner", "on"), call("admin", "on")]);
    expect(answers.filter((answer) => answer.status === "fulfilled")).toHaveLength(1);
    expect(String((answers.find((answer) => answer.status === "rejected") as PromiseRejectedResult).reason)).toContain("ZPLT-DEM-002");
    expect((await pos().collection(`tenants/${DEMO}/purchaseOrders`).get()).size).toBe(2);
  }, 60_000);

  it("keeps the demo when it is switched off and on, and starts again on request", async () => {
    await call("owner", "on");
    await pos().doc(`tenants/${DEMO}/items/mine`).set({ name: "Tried it" });
    expect(await call("owner", "off")).toMatchObject({ status: "off" });
    expect((await member("owner"))?.active).toBe(false);
    expect(await code(stock("owner", "saveSettings", {}))).toBe("permission-denied");

    await call("owner", "on");
    expect((await pos().doc(`tenants/${DEMO}/items/mine`).get()).exists).toBe(true);
    expect((await member("owner"))?.active).toBe(true);

    await call("owner", "restart");
    expect((await pos().doc(`tenants/${DEMO}/items/mine`).get()).exists).toBe(false);
    expect((await pos().doc(`tenants/${DEMO}/items/rice`).get()).exists).toBe(true);
    expect(await bells()).toBe(0);
  }, 90_000);

  it("is switched off after 60 days without a visit and deleted completely 30 days later", async () => {
    await call("owner", "on");
    const space = db().doc(`demoSpaces/${ORG}`);
    await space.update({ lastUsedAt: Timestamp.fromMillis(Date.now() - 54 * DAY) });
    expect(await runDemoSpaceDaily(Date.now())).toMatchObject({ noticed: 1 });
    expect((await db().collection("users/owner/notifications").get()).size).toBe(1);
    expect(await runDemoSpaceDaily(Date.now())).toEqual({ off: 0, deleted: 0, noticed: 0 });
    // A visit keeps it.
    await call("manager", "seen", { organizationId: DEMO });
    expect((await space.get()).get("lastUsedAt").toMillis()).toBeGreaterThan(Date.now() - DAY);

    expect(await runDemoSpaceDaily(Date.now() + 61 * DAY)).toMatchObject({ off: 1 });
    expect(await runDemoSpaceDaily(Date.now() + 29 * DAY)).toMatchObject({ deleted: 0 });
    expect(await runDemoSpaceDaily(Date.now() + 31 * DAY)).toMatchObject({ deleted: 1 });

    // A copy for the till that arrives after the deletion brings nothing back.
    await pos().doc(`tenants/${DEMO}`).set({ active: true, inventory: true });
    await syncPosTenant(DEMO);
    for (const path of [pos().doc(`tenants/${DEMO}`), db().doc(`organizations/${DEMO}`), db().doc(`organizationOnboarding/${DEMO}`)]) {
      expect((await path.get()).exists).toBe(false);
      expect(await everything(path)).toEqual([]);
    }
    expect((await db().collection("organizationMemberships").where("organizationId", "==", DEMO).get()).size).toBe(0);
    expect((await space.get()).exists).toBe(false);
    expect(new Set(deletedFiles)).toEqual(new Set([DEMO]));
    // The real organization is untouched.
    expect((await db().doc(`organizations/${ORG}`).get()).get("name")).toBe("Real shop");
    expect((await pos().doc(`tenants/${ORG}/items/real`).get()).exists).toBe(true);
    expect((await db().collection("organizationMemberships").where("organizationId", "==", ORG).get()).size).toBe(5);
  }, 90_000);

  describe("with the till", () => {
    beforeEach(() => db().doc("platformConfig/demoSpace").set({ on: true, applications: ["pos", "assets-inventory"] }));

    it("fills a shop that has sold for 30 days, and the figures agree", async () => {
      const started = Date.now();
      await call("owner", "on");
      console.log("with the till, filled in ms:", Date.now() - started);
      const documents = await everything(pos().doc(`tenants/${DEMO}`));
      console.log("with the till, documents:", documents.length);
      const shop = await shopId();
      const store = pos().doc(`tenants/${DEMO}/stores/${shop}`);
      const own = documents.filter((path) => /\/(sales|stockMovements|refunds|tillEvents|dayCloses|registers|settings)\//.test(path));
      expect(own.length).toBeGreaterThan(600);
      expect(own.length).toBeLessThan(1500);
      expect((await pos().doc(`tenants/${DEMO}`).get()).data()).toMatchObject({ active: true, inventory: true, tillCheckOff: [shop] });
      expect((await db().doc(`organizations/${DEMO}/applications/pos`).get()).get("status")).toBe("active");
      expect((await store.collection("settings").doc("store").get()).data()).toMatchObject({ code: "DEMO", niu: "", rccm: "" });

      // The ledger and the stock agree for every product.
      const change = new Map<string, number>();
      for (const item of (await store.collection("stockMovements").get()).docs) change.set(item.get("productId"), (change.get(item.get("productId")) ?? 0) + item.get("change"));
      for (const product of (await store.collection("products").get()).docs) {
        expect(product.get("stock"), product.id).toBeCloseTo(change.get(product.id) as number, 3);
        expect(product.get("price"), product.id).toBeGreaterThan(0);
        expect(product.get("active")).toBe(true);
      }

      // The Performance page counts the same sales.
      const sales = (await store.collection("sales").get()).docs;
      const to = new Date(Date.now() - DAY).toISOString().slice(0, 10);
      const from = new Date(Date.now() - 20 * DAY).toISOString().slice(0, 10);
      const figures = await stock("manager", "salesFigures", { period: "custom", from, to });
      const shown = (figures.stores[0].figures.now as Result[]).length;
      expect(figures.preparing).toBe(false);
      expect(shown).toBeGreaterThan(0);
      expect(sales.length).toBeGreaterThan(200);
      expect(await bells()).toBe(0);
      expect(await everything(pos().doc(`tenants/${ORG}`))).toEqual([`tenants/${ORG}/items/real`]);
    }, 90_000);

    it("gives the shop a new id at every start, and deletes the till's records with the demo", async () => {
      await call("owner", "on");
      const first = await shopId();
      await pos().doc(`tenants/${DEMO}/stores/${first}/sales/mine`).set({ total: 1 });
      await call("owner", "restart");
      const second = await shopId();
      expect(second).not.toBe(first);
      expect(await everything(pos().doc(`tenants/${DEMO}/stores/${first}`))).toEqual([]);
      expect((await pos().doc(`tenants/${DEMO}`).get()).get("tillCheckOff")).toEqual([second]);

      await call("owner", "off");
      expect((await pos().doc(`tenants/${DEMO}`).get()).get("active")).toBe(false);
      expect(await runDemoSpaceDaily(Date.now() + 31 * DAY)).toMatchObject({ deleted: 1 });
      expect(await everything(pos().doc(`tenants/${DEMO}`))).toEqual([]);
    }, 90_000);

    it("works without Assets & Inventory, and lets staff sell when they may enter", async () => {
      await db().doc("platformConfig/demoSpace").set({ on: true, applications: ["pos"] });
      await call("owner", "allowStaff", { allow: true });
      await call("owner", "on");
      expect((await pos().doc(`tenants/${DEMO}`).get()).data()).toMatchObject({ active: true, inventory: false });
      expect((await pos().collection(`tenants/${DEMO}/stores/${await shopId()}/products`).get()).size).toBe(26);
      expect(await member("staff")).toMatchObject({ active: true, canUseTill: true });
      expect((await member("manager"))?.canUseTill).toBeUndefined();
    }, 90_000);

    it("asks for a refill when the till is added to a demo that was filled without it", async () => {
      await db().doc("platformConfig/demoSpace").set({ on: true, applications: ["assets-inventory"] });
      await call("owner", "on");
      await call("owner", "off");
      await db().doc("platformConfig/demoSpace").set({ on: true, applications: ["assets-inventory", "pos"] });
      await call("owner", "on");
      expect((await pos().collection(`tenants/${DEMO}/stores/${await shopId()}/sales`).limit(1).get()).empty).toBe(false);
    }, 90_000);
  });

  it("deletes nothing that is not marked as a demo", async () => {
    await call("owner", "on");
    await call("owner", "off");
    await db().doc(`organizations/${DEMO}`).update({ demo: false });
    expect(await runDemoSpaceDaily(Date.now() + 31 * DAY)).toMatchObject({ deleted: 0 });
    expect((await pos().doc(`tenants/${DEMO}/items/rice`).get()).exists).toBe(true);
  }, 60_000);
});
