/**
 * An organization that leaves: exporting and deleting its Assets & Inventory
 * data (functions/src/organization-data-*.ts), against the Firestore emulator.
 * Storage is kept in memory.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/organization-data-inventory.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => ({ files: new Map<string, Uint8Array>(), failDelete: false }));
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/storage/index.js", () => {
  const file = (name: string) => ({
    name,
    metadata: { size: storage.files.get(name)?.length ?? 0 },
    save: async (bytes: Uint8Array) => void storage.files.set(name, bytes),
    delete: async () => void storage.files.delete(name),
    download: async () => [Buffer.from(storage.files.get(name)!)],
  });
  const under = (prefix: string) => [...storage.files.keys()].filter((name) => name.startsWith(prefix));
  return {
    getStorage: () => ({ bucket: () => ({
      file,
      getFiles: async ({ prefix }: { prefix: string }) => [under(prefix).map(file)],
      deleteFiles: async ({ prefix }: { prefix: string }) => {
        if (storage.failDelete) throw new Error("Storage is not answering");
        for (const name of under(prefix)) storage.files.delete(name);
      },
    }) }),
  };
});

import { strFromU8, unzipSync } from "../../functions/node_modules/fflate";
import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { Timestamp, getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { posDataDeletion, runDueDataDeletions } from "../../functions/src/organization-data-deletion";
import { exportOrganizationData } from "../../functions/src/organization-data-export";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_leaves";
const OTHER = "org_stays";
type Result = Record<string, any>;

const run = (fn: unknown, uid: string, data: Result) =>
  (fn as any).run({ auth: { uid, token: { name: uid } }, data, rawRequest: {} }) as Promise<Result>;
const deletion = (uid: string, action: string, extra: Result = {}) =>
  run(posDataDeletion, uid, { organizationId: ORG, application: "assets-inventory", action, ...extra });
const exported = (uid: string, application = "assets-inventory") => run(exportOrganizationData, uid, { organizationId: ORG, application });
const daily = () => (runDueDataDeletions as any).run({}) as Promise<void>;
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.code ?? error);
  }
  throw new Error("Expected a refusal");
}

const home = () => getFirestore("zebron-pos");
const tenant = (org = ORG) => home().doc(`tenants/${org}`);
const platform = (path: string) => getFirestore().doc(`organizations/${ORG}/${path}`);

/** Every document below an organization, as path: data. */
async function everything(org = ORG): Promise<Record<string, Result>> {
  const found: Record<string, Result> = {};
  const read = async (ref: any): Promise<void> => {
    for (const collection of await ref.listCollections()) {
      for (const document of await collection.listDocuments()) {
        const data = (await document.get()).data();
        if (data) found[document.path.split("/").slice(2).join("/")] = data;
        await read(document);
      }
    }
  };
  await read(tenant(org));
  return found;
}

/** Everything the application can hold: real records for the main ones, a document in each other collection. */
async function fill(org: string, admin: string): Promise<string> {
  const call = (op: string, data: Result = {}) => run(inventoryAction, admin, { organizationId: org, op, ...data });
  await call("setup", { tagPrefix: "zb", currency: "XAF" });
  const stores = tenant(org).collection("stores");
  // The first location comes with the set-up; the test names its own.
  for (const store of (await stores.get()).docs) await store.ref.delete();
  await stores.doc("shop").set({ name: "Akwa shop", managerUids: ["x"], rel: { dependents: 1 } });
  await stores.doc("depot").set({ name: "Depot", kind: "warehouse" });
  const { items } = await call("createCi", { requestId: "pc", ci: { typeId: "laptop", name: "HP ProBook", storeId: "shop" } });
  const ciId = items[0].ciId as string;
  const product = { itemId: "rice", name: "Rice", sortName: "rice", price: 1500, stock: 4, cost: 900, max: 9, batches: [{ no: "L1", qty: 4 }], barcode: "619" };
  await Promise.all([
    ...["requests", "purchaseOrders", "receipts", "supplierInvoices", "problems", "changes", "serviceOffers", "ticketTimes", "baselines", "foundReports", "returns", "transfers", "printJobs", "signals", "daily"]
      .map((name) => tenant(org).collection(name).doc("a").set({ name })),
    tenant(org).collection("suppliers").doc("s").set({ name: "Tech Douala" }),
    tenant(org).collection("suppliers").doc("s").collection("prices").doc("rice").set({ price: 900 }),
    tenant(org).collection("counts").doc("c").set({ number: "C-1" }),
    tenant(org).collection("counts").doc("c").collection("pages").doc("p").set({ lines: [] }),
    tenant(org).collection("counts").doc("c").collection("results").doc("r").set({ lines: [] }),
    stores.doc("shop").collection("products").doc("rice").set(product),
    stores.doc("depot").collection("products").doc("rice").set(product),
    stores.doc("shop").collection("stockMovements").doc("m1").set({ productId: "rice", change: 4 }),
  ]);
  await getFirestore().doc(`supportTickets/${org}`).set({
    organizationId: org, subject: "Broken", createdAt: Timestamp.now(), ciIds: [ciId], ciLinks: [{ ciId, name: "HP ProBook" }],
  });
  await tenant(org).collection("cis").doc(ciId).update({ tickets: { total: 1, open: 1 } });
  storage.files.set(`organizations/${org}/inventory/${ciId}/none/e.jpeg`, new Uint8Array([1, 2, 3]));
  storage.files.set(`organizations/${org}/products/rice.webp`, new Uint8Array([4, 5]));
  return ciId;
}

/** The till's own records in the shop. */
async function sell(): Promise<void> {
  const shop = tenant().collection("stores").doc("shop");
  await Promise.all([
    ["sales", "s1"], ["registers", "1"], ["dayCloses", "d1"], ["tillEvents", "t1"], ["refunds", "r1"], ["settings", "store"],
  ].map(([name, id]) => shop.collection(name).doc(id).set({ total: 1500 })));
}

/** Asked, and its 30 days are over. */
async function due(application = "assets-inventory"): Promise<void> {
  await run(posDataDeletion, "owner", { organizationId: ORG, application, action: "request", confirmName: ORG });
  await platform(`dataDeletions/${application}`).update({ deleteAfter: Timestamp.fromMillis(Date.now() - 86_400_000) });
}
const status = async (application = "assets-inventory") => (await platform(`dataDeletions/${application}`).get()).get("status");
const usePos = () => platform("applications/pos").set({ status: "active" }).then(() => syncPosTenant(ORG));
const summaries = async () => (await getFirestore().collection(`organizations/${ORG}/auditLogs`).get()).docs.map((item) => item.get("summary")).join();

describe("the inventory of an organization that leaves", () => {
  let ciId = "";
  beforeAll(() => {
    if (!process.env.FIREBASE_EMULATOR_HUB) throw new Error("Run this through firebase emulators:exec.");
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    storage.files.clear();
    storage.failDelete = false;
    const db = getFirestore();
    for (const database of [db, home()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    const member = (uid: string, role: string, org: string) => db.doc(`organizationMemberships/${uid}_${org}`).set({ userId: uid, organizationId: org, role, active: true });
    await Promise.all([
      ...[ORG, OTHER].flatMap((org) => [
        db.doc(`organizations/${org}`).set({ name: org, status: "active", active: true, country: "CM" }),
        db.doc(`organizations/${org}/applications/assets-inventory`).set({ status: "active" }),
      ]),
      ...["owner", "admin", "manager", "staff", "member"].map((role) => member(role, `org_${role}`, ORG)),
      member("stranger", "org_owner", OTHER),
    ]);
    await syncPosTenant(ORG);
    await syncPosTenant(OTHER);
    ciId = await fill(ORG, "admin");
    await fill(OTHER, "stranger");
  });

  describe("export", () => {
    it("holds every record, with the photos, and is written in the audit log", async () => {
      const before = Object.keys(await everything());
      const result = await exported("admin");
      const zip = unzipSync(storage.files.get(result.path)!);
      const json = strFromU8(zip[Object.keys(zip).find((name) => name.endsWith(".json"))!]);
      expect(result.documents).toBe(before.length);
      for (const path of before) expect(json, path).toContain(path.split("/").at(-1)!);
      for (const kind of ["cis", "events", "prices", "pages", "results", "products", "stockMovements", "stores"]) expect(result.counts[kind], kind).toBeGreaterThan(0);
      expect(result.photos).toBe(2);
      expect([...zip["assets-inventory/product-pictures/rice.webp"]]).toEqual([4, 5]);
      expect([...zip[`assets-inventory/photos/${ciId}/none/e.jpeg`]]).toEqual([1, 2, 3]);
      expect(json).not.toContain(OTHER);
      expect(await summaries()).toContain("Zebron Assets & Inventory data exported");
    });

    it("keeps the till's records and the inventory's apart", async () => {
      await usePos();
      await sell();
      expect((await exported("owner")).counts.sales).toBeUndefined();
      const till = await exported("owner", "pos");
      expect(till.counts).toMatchObject({ sales: 1, refunds: 1, products: 2, stores: 2 });
      expect(till.counts.cis).toBeUndefined();
      // The pictures of products are the till's too; the photos of equipment are not.
      expect(till.photos).toBe(1);
    });

    it("is for owners and administrators, as far as the organization lets them", async () => {
      for (const uid of ["manager", "staff", "member", "stranger", "nobody"]) expect(await refusal(exported(uid)), uid).toBe("permission-denied");
      await platform("applications/assets-inventory").update({ access: { see: 1, open: 5, edit: 5, delete: 5 } });
      expect(await refusal(exported("admin"))).toBe("permission-denied");
      expect((await exported("owner")).documents).toBeGreaterThan(0);
      expect(await refusal(exported("owner", "courses"))).toBe("invalid-argument");
    });
  });

  describe("deletion", () => {
    it("is asked by an owner who types the name, switches the application off, and can be cancelled", async () => {
      for (const uid of ["admin", "manager", "staff", "member", "stranger", "nobody"]) {
        expect(await refusal(deletion(uid, "request", { confirmName: ORG })), uid).toBe("permission-denied");
      }
      expect(await refusal(deletion("owner", "request", { confirmName: "something" }))).toBe("failed-precondition");
      expect(await refusal(run(posDataDeletion, "owner", { organizationId: ORG, application: "courses", action: "status" }))).toBe("invalid-argument");
      expect((await tenant().get()).get("inventory")).toBe(true);

      const asked = await deletion("owner", "request", { confirmName: ORG });
      expect(asked.status).toBe("scheduled");
      expect(Math.round((Date.parse(asked.deleteAfter) - Date.now()) / 86_400_000)).toBe(30);
      expect((await tenant().get()).get("inventory")).toBe(false);
      expect(await refusal(deletion("owner", "request", { confirmName: ORG }))).toBe("already-exists");
      // Nothing goes before its day; the data can still be exported.
      const before = Object.keys(await everything());
      await daily();
      expect(Object.keys(await everything())).toEqual(before);
      expect((await exported("admin")).documents).toBe(before.length);

      expect(await refusal(deletion("admin", "cancel"))).toBe("permission-denied");
      expect((await deletion("owner", "cancel")).status).toBe("cancelled");
      expect((await tenant().get()).get("inventory")).toBe(true);
      // The POS deletion is another record, untouched.
      expect((await run(posDataDeletion, "admin", { organizationId: ORG, action: "status" })).status).toBe("none");
    });

    it("leaves nothing of an organization without the till, and changes nothing in another", async () => {
      const other = await everything(OTHER);
      await exported("owner");
      await due();
      await daily();
      expect(await status()).toBe("deleted");
      expect(await everything()).toEqual({});
      expect([...storage.files.keys()].filter((name) => name.includes(ORG))).toEqual([]);
      expect((await getFirestore().collection(`organizations/${ORG}/dataExports`).get()).empty).toBe(true);
      expect((await getFirestore().doc(`supportTickets/${ORG}`).get()).data()).toMatchObject({ subject: "Broken", ciIds: [], ciLinks: [] });
      expect(await summaries()).toContain("All Zebron Assets & Inventory data deleted");

      expect(await everything(OTHER)).toEqual(other);
      expect([...storage.files.keys()].filter((name) => name.includes(OTHER))).toHaveLength(2);
      expect((await getFirestore().doc(`supportTickets/${OTHER}`).get()).get("ciIds")).toHaveLength(1);
    });

    it("keeps what the till works with", async () => {
      await usePos();
      await sell();
      await due();
      expect((await tenant().get()).get("active")).toBe(true);
      await daily();
      expect(await status()).toBe("deleted");
      const left = await everything();
      expect(Object.keys(left).sort()).toEqual([
        "stores/shop", "stores/shop/dayCloses/d1", "stores/shop/products/rice", "stores/shop/refunds/r1", "stores/shop/registers/1",
        "stores/shop/sales/s1", "stores/shop/settings/store", "stores/shop/stockMovements/m1", "stores/shop/tillEvents/t1",
      ]);
      expect(left["stores/shop/products/rice"]).toEqual({ name: "Rice", sortName: "rice", price: 1500, stock: 4, barcode: "619" });
      expect(left["stores/shop"]).toEqual({ name: "Akwa shop" });
      const kept = () => [...storage.files.keys()].filter((name) => name.includes(ORG));
      expect(kept()).toEqual([`organizations/${ORG}/products/rice.webp`]);
      expect((await tenant().get()).get("active")).toBe(true);

      // The till's data goes later: nothing is left.
      await due("pos");
      await daily();
      expect(await everything()).toEqual({});
      expect(kept()).toEqual([]);
    });

    it("keeps the inventory when only the POS data goes, and the last one takes the rest", async () => {
      await usePos();
      await sell();
      await due("pos");
      await daily();
      const left = Object.keys(await everything());
      expect(left).toContain(`cis/${ciId}`);
      expect(left).toContain("stores/shop/products/rice");
      expect(storage.files.has(`organizations/${ORG}/products/rice.webp`)).toBe(true);
      expect(left.some((path) => path.includes("/sales/"))).toBe(false);
      await due();
      await daily();
      expect(await everything()).toEqual({});
    });

    it("does not take a till's sales when the POS was taken off the organization", async () => {
      await sell();
      await due();
      await daily();
      expect(Object.keys(await everything())).toContain("stores/shop/sales/s1");
    });

    it("goes on after it failed or was cut off, and does nothing more once done", async () => {
      await due();
      storage.failDelete = true;
      await daily();
      expect(await status()).toBe("failed");
      expect((await tenant().get()).get("inventory")).toBe(false);

      // Cut off part way: some of it is gone, the record still says running.
      storage.failDelete = false;
      await home().recursiveDelete(tenant().collection("cis"));
      await platform("dataDeletions/assets-inventory").update({ status: "running", startedAt: Timestamp.now() });
      await daily();
      expect(await status()).toBe("running");
      await platform("dataDeletions/assets-inventory").update({ startedAt: Timestamp.fromMillis(Date.now() - 86_400_000) });
      await daily();
      expect(await status()).toBe("deleted");
      expect(await everything()).toEqual({});

      const deletedAt = async () => (await platform("dataDeletions/assets-inventory").get()).get("deletedAt").toMillis();
      const first = await deletedAt();
      await daily();
      expect(await deletedAt()).toBe(first);
    });
  });
});
