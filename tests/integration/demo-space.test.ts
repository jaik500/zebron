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
import { companyJobAction } from "../../functions/src/company-jobs";
import { syncDemoMember } from "../../functions/src/demo/demo-members";
import { demoFiles, demoSpaceAction, runDemoSpaceDaily } from "../../functions/src/demo/demo-space";
import { educoreAction } from "../../functions/src/educore/educore-action";
import { educorePortal } from "../../functions/src/educore/educore-portal";
import { employeeAction } from "../../functions/src/employees";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { syncPosTenant } from "../../functions/src/pos-tenants";
import { tellLate, workAction } from "../../functions/src/work";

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
const school = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (educoreAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId: DEMO, schoolId: "demo-school", op, ...data }, rawRequest: {} }) as Promise<Result>;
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

  describe("with the school", () => {
    const at = () => pos().doc(`tenants/${DEMO}/schools/demo-school`);
    const all = async (name: string) => (await at().collection(name).get()).docs;
    /** What both databases hold outside the demo, with its content. */
    const outside = async () => {
      const found: Record<string, string> = {};
      const walk = async (collection: any): Promise<void> => {
        for (const item of (await collection.get()).docs) {
          if (!item.ref.path.includes(DEMO) && !item.ref.path.startsWith("demoSpaces/")) found[item.ref.path] = JSON.stringify(item.data());
          for (const below of await item.ref.listCollections()) await walk(below);
        }
      };
      for (const database of [db(), pos()]) for (const collection of await database.listCollections()) await walk(collection);
      return found;
    };
    beforeEach(async () => {
      await Promise.all([
        db().doc("platformConfig/demoSpace").set({ on: true, applications: ["educore"] }),
        db().doc(`organizations/${ORG}/applications/educore`).set({ applicationId: "educore", status: "active" }),
        pos().doc(`tenants/${ORG}`).set({ educore: true }),
        pos().doc(`tenants/${ORG}/schools/real`).set({ name: "Real school", pupilCount: 1 }),
        pos().doc(`tenants/${ORG}/schools/real/pupils/real`).set({ lastName: "Real pupil" }),
        db().doc("users/manager").set({ displayName: "The manager" }),
      ]);
    });
    /** The real organization's audit log gets one line for each switch: the only thing written outside. */
    const quiet = (records: Record<string, string>) => Object.fromEntries(Object.entries(records).filter(([path]) => !path.startsWith(`organizations/${ORG}/auditLogs/`)));

    it("fills a school whose figures agree, and changes nothing outside the demo", async () => {
      const before = await outside();
      const started = Date.now();
      expect(await call("owner", "on")).toMatchObject({ status: "on", included: ["educore"] });
      console.log("with the school, filled in ms:", Date.now() - started);
      const documents = await everything(pos().doc(`tenants/${DEMO}`));
      console.log("with the school, documents:", documents.length);
      expect(documents.length).toBeGreaterThan(120);
      expect(documents.length).toBeLessThan(260);
      expect(quiet(await outside())).toEqual(before);
      expect(await bells()).toBe(0);
      expect((await db().collection(`organizations/${DEMO}/auditLogs`).get()).size).toBe(0);

      const now = (await at().get()).data() as Result;
      expect(now).toMatchObject({ name: "Collège de l’Exemple (Démo)", pupilCount: 20, nextNumber: 21, numberPrefix: "DEMO", portals: { parents: true, pupils: true } });
      // The motto and the rules come from the demo's own page About our school.
      expect(now["about"]).toMatchObject({ motto: { en: "Learn, share, grow." }, rulesSection: "schoolrules" });
      expect(now["about"].rules.fr.split("\n")).toHaveLength(3);
      expect((await db().doc(`organizations/${DEMO}`).get()).get("aboutPage")).toBe("on");
      expect((await pos().doc(`tenants/${DEMO}`).get()).get("educore")).toBe(true);
      expect((await all("classes")).map((item) => item.get("pupilCount"))).toEqual([10, 10]);
      expect((await all("pupils")).map((item) => item.get("number")).sort()).toEqual(Array.from({ length: 20 }, (_, index) => `DEMO-${String(index + 1).padStart(4, "0")}`));
      // No telephone number, no address. Times and document ids hold digits too, so only the texts count.
      const people = (await Promise.all(["pupils", "pupilDetails", "guardians", "staff", "payments"].map(all))).flat().map((item) => item.data());
      const texts: string[] = [];
      JSON.stringify(people, (_, value) => (typeof value === "string" ? (texts.push(value), value) : value));
      expect(texts.length).toBeGreaterThan(300);
      expect(texts.filter((text) => /@|\+\d|\d[\d .]{7,}/.test(text))).toEqual([]);
      expect((await all("pupilDetails")).every((item) => item.get("guardianPhone") === "")).toBe(true);

      // What each pupil paid is the sum of the receipts that stand.
      const payments = await all("payments");
      expect(now["nextReceipt"]).toBe(payments.length + 1);
      for (const account of await all("pupilAccounts")) {
        const own = payments.filter((item) => item.get("pupilId") === account.get("pupilId") && !item.get("cancelledOn"));
        expect(account.get("paid"), account.id).toBe(own.reduce((sum, item) => sum + item.get("amount"), 0));
        const fees = (await at().collection("classFees").doc(account.get("classId")).get()).get("lines") as Result[];
        const last = own.sort((a, b) => a.get("receipt").localeCompare(b.get("receipt"))).at(-1);
        expect(last?.get("left"), account.id).toBe(fees.reduce((sum, line) => sum + line["amount"], 0) - (account.get("discount") ?? 0) - account.get("paid"));
      }

      // One closed term in both classes; the cards of one, shown to families.
      const states = await all("classTerms");
      expect(states.map((item) => item.get("closed"))).toEqual([true, true]);
      expect(states.filter((item) => item.get("shownToParents") === 1)).toHaveLength(1);
      expect(await all("reportCards")).toHaveLength(10);
      for (const result of await all("classResults")) expect(result.data()).toMatchObject({ ranked: 10, missing: 0 });
      expect((await all("clubs")).map((item) => item.get("memberCount"))).toEqual([4, 3]);
    }, 90_000);

    it("can be used: a payment in the same form, the other cards, the portal, and no invitation", async () => {
      await call("owner", "on");
      const before = await outside();
      const yearId = (await at().get()).get("currentYearId");
      const example = (await all("payments")).find((item) => item.id === "demo-payment-1")?.data() as Result;
      const next = (await at().get()).get("nextReceipt");
      const { paymentId, receipt } = await school("owner", "recordPayment", { requestId: "mine", pupilId: "demo-8", yearId, payment: { amount: 10_000, method: "cash" } });
      expect(receipt).toBe(`DEMO-R${String(next).padStart(5, "0")}`);
      const made = (await at().collection("payments").doc(paymentId).get()).data() as Result;
      expect(Object.keys(example).sort()).toEqual(Object.keys(made).sort());
      for (const key of Object.keys(made)) expect(typeof example[key], key).toBe(typeof made[key]);

      const waiting = (await all("classTerms")).find((item) => !item.get("cards"));
      expect(await school("manager", "publishCards", { classId: waiting?.get("classId"), termId: waiting?.get("termId") })).toEqual({ version: 1 });

      const home = await school("manager", "previewPortal", { page: "home", kind: "parent", pupilId: "demo-1" });
      expect(home).toMatchObject({ name: "ACACIA Rose", fees: { left: 0 } });
      expect(home["card"].average).toBeGreaterThan(0);
      expect(home["news"]).toHaveLength(2);

      const refused = await school("owner", "inviteGuardian", { guardianId: "demo-family-3" }).catch((error) => error);
      expect(refused).toMatchObject({ code: "failed-precondition", details: { id: "ZPLT-DEM-001" } });
      expect(await school("owner", "confirmLinks", { guardianIds: ["demo-family-2"] })).toEqual({ confirmed: 1 });
      await school("owner", "limitLink", { guardianId: "demo-family-1", stop: true });
      expect(await (educorePortal as any).run({ auth: { uid: "stranger", token: {} }, data: { op: "people" }, rawRequest: {} })).toEqual({ people: [] });
      expect(await outside()).toEqual(before);
      expect(await bells()).toBe(0);
    }, 90_000);

    it("gives everybody who may enter a role in the school", async () => {
      await call("owner", "on");
      const person = async (uid: string) => (await at().collection("staff").doc(uid).get()).data() as Result | undefined;
      expect(await person("manager")).toMatchObject({ name: "The manager", roles: ["head", "bursar", "registrar"] });
      expect((await at().get()).get("memberUids")).toEqual(expect.arrayContaining(["admin", "manager"]));
      // The invented staff have no account; the page must not call them people who left, and their classes can be changed.
      const { people } = await school("owner", "people");
      const invented = (await all("staff")).filter((item) => item.id.startsWith("demo-"));
      expect(invented).toHaveLength(4);
      for (const item of invented) expect(people).toContainEqual({ uid: item.id, name: item.get("name") });
      const before = (await person("demo-teacher-1")) as Result;
      await school("owner", "saveStaff", { uid: "demo-teacher-1", roles: ["teacher"], teaching: before["teaching"].slice(0, 1) });
      expect(await person("demo-teacher-1")).toMatchObject({ name: before["name"], classIds: [before["classIds"][0]] });
      expect(await code(school("owner", "saveStaff", { uid: "demo-nobody", roles: ["teacher"], teaching: [] }))).toBe("failed-precondition");
      expect(await person("owner")).toBeUndefined();
      expect(await person("staff")).toBeUndefined();
      expect(await code(school("staff", "people"))).toBe("permission-denied");

      await call("owner", "allowStaff", { allow: true });
      const teacher = (await person("staff")) as Result;
      expect(teacher["roles"]).toEqual(["teacher"]);
      expect(teacher["markKeys"]).toHaveLength(6);
      expect((await at().get()).get("teacherCount")).toBe(3);
      await school("staff", "saveMarks", { classId: teacher["classIds"][0], termId: "demo-term-2", subjectId: "start-3", marks: { "demo-1": { tests: 12 } } });

      await db().doc(`organizationMemberships/staff_${ORG}`).update({ role: "org_manager" });
      await syncDemoMember("staff", ORG);
      expect((await person("staff"))?.["roles"]).toEqual(["head", "bursar", "registrar"]);
      expect((await at().get()).get("teacherCount")).toBe(2);
    }, 90_000);

    it("opens on zebron.org to customers in their demo, and a real school stays closed", async () => {
      await call("owner", "on");
      const project = process.env["GCLOUD_PROJECT"];
      const real = (op: string) => (educoreAction as any).run({ auth: { uid: "owner", token: {} }, data: { op, organizationId: ORG, schoolId: "demo-school" }, rawRequest: {} });
      try {
        process.env["GCLOUD_PROJECT"] = "zebron-2b49f";
        expect((await school("owner", "people")).people.length).toBeGreaterThan(4);
        expect((await school("manager", "people")).people.length).toBeGreaterThan(4);
        expect(await code(school("stranger", "people"))).toBe("permission-denied");
        await expect(real("people")).rejects.toThrow("ZEDU-ACC-005");
        await expect((educorePortal as any).run({ auth: { uid: "owner", token: {} }, data: { op: "people" }, rawRequest: {} })).rejects.toThrow("ZEDU-ACC-005");
      } finally {
        process.env["GCLOUD_PROJECT"] = project;
      }
    }, 90_000);

    it("starts again, switches off and is deleted without leaving anything", async () => {
      await db().doc(`organizations/${ORG}`).update({ defaultLanguage: "en" });
      const before = await outside();
      await call("owner", "on");
      expect((await at().get()).get("name")).toBe("Example College (Demo)");
      await school("owner", "savePupil", { requestId: "mine", classId: (await all("classes"))[0].id, pupil: { lastName: "Mine" } });
      await call("owner", "restart");
      expect((await at().collection("pupils").doc("mine").get()).exists).toBe(false);
      expect(await all("pupils")).toHaveLength(20);
      expect((await at().collection("staff").doc("manager").get()).exists).toBe(true);

      await call("owner", "off");
      expect((await pos().doc(`tenants/${DEMO}`).get()).get("educore")).toBe(false);
      expect(await code(school("owner", "people"))).toBe("permission-denied");
      expect(await runDemoSpaceDaily(Date.now() + 31 * DAY)).toMatchObject({ deleted: 1 });
      expect(await everything(pos().doc(`tenants/${DEMO}`))).toEqual([]);
      expect((await pos().doc(`tenants/${DEMO}`).get()).exists).toBe(false);
      expect(quiet(await outside())).toEqual(before);
    }, 90_000);

    it("fits in one demo together with every other example", async () => {
      await db().doc("platformConfig/demoSpace").set({ on: true, applications: ["educore", "employees", "work", "pos", "assets-inventory"] });
      const started = Date.now();
      await call("owner", "on");
      const documents = await everything(pos().doc(`tenants/${DEMO}`));
      const others = await everything(db().doc(`organizations/${DEMO}`));
      console.log("everything, filled in ms:", Date.now() - started, "documents:", documents.length, "+", others.length);
      expect(others.some((path) => path.includes("/employees/"))).toBe(true);
      expect(documents.length + others.length).toBeLessThan(1500);
    }, 90_000);
  });

  describe("with Employees and My work", () => {
    /** Every record of the real organization, without its audit log (the demo's switch is noted there). */
    const real = async () => {
      const paths = (await everything(db().doc(`organizations/${ORG}`))).filter((path) => !path.includes("/auditLogs/")).sort();
      return JSON.stringify(await Promise.all(paths.map(async (path) => [path, (await db().doc(path).get()).data()])));
    };
    const ask = (action: any, uid: string, data: Record<string, unknown>) =>
      action.run({ auth: { uid, token: { name: uid, email: `${uid}@shop.test`, email_verified: true } }, data: { organizationId: DEMO, ...data }, rawRequest: {} }) as Promise<Result>;
    const work = (uid: string, op: string, data: Record<string, unknown> = {}) => ask(workAction, uid, { op, ...data });
    const employees = (uid: string, action: string, data: Record<string, unknown> = {}) => ask(employeeAction, uid, { action, ...data });
    const keys = (value: Result) => Object.keys(value).sort();

    beforeEach(async () => {
      await Promise.all([
        db().doc("platformConfig/demoSpace").set({ on: true, applications: ["employees", "work"] }),
        db().doc(`organizations/${ORG}/employees/real`).set({ name: "Real person", email: "manager@shop.test", userId: "manager", jobTitle: "Real job", startDate: Timestamp.fromMillis(0), checklist: [] }),
        db().doc(`organizations/${ORG}/workTasks/real`).set({ title: "Real task", assigneeUid: "owner", open: false, closedOn: "2020-01-01" }),
        ...["owner", "admin", "manager", "staff", "member"].map((uid) => db().doc(`users/${uid}`).set({ displayName: `Name ${uid}` })),
      ]);
    });

    it("fills both pages, alone and small, and switches no application on", async () => {
      const before = await real();
      const started = Date.now();
      expect(await call("owner", "on")).toMatchObject({ status: "on", included: ["employees", "work"] });
      const documents = await everything(db().doc(`organizations/${DEMO}`));
      console.log("Employees and My work, filled in ms:", Date.now() - started, "documents:", documents.length);
      expect(documents.length).toBeLessThan(100);
      expect(documents.filter((path) => path.includes("/applications/"))).toEqual([`organizations/${DEMO}/applications/core`]);

      const list = await employees("owner", "list");
      expect(list.employees).toHaveLength(6);
      expect(list.employees.map((item: Result) => item.pay)).toEqual(Array(6).fill(null));
      // For a manager the answer has no pay at all.
      expect((await employees("manager", "list")).employees.map((item: Result) => item.pay)).toEqual(Array(6).fill(undefined));

      for (const uid of ["owner", "admin", "manager"]) {
        const page = await work(uid, "load");
        expect(page.missing).toEqual([]);
        expect(page.tasks).toHaveLength(5);
        expect(page.tasks.filter((task: Result) => task.open && task.due < page.today)).toHaveLength(1);
        expect(page.tasks.filter((task: Result) => task.open && task.due === page.today)).toHaveLength(1);
      }
      const team = await work("manager", "team");
      expect(team.teams).toHaveLength(2);
      expect(team.people).toHaveLength(8);
      // Nobody in the example looks like somebody who left.
      expect(team.tasks.filter((task: Result) => task.left)).toEqual([]);
      expect(await real()).toBe(before);
      expect(await bells()).toBe(0);
    }, 60_000);

    it("writes the same form as the applications", async () => {
      await call("owner", "on");
      const saved = async (path: string) => (await db().doc(`organizations/${DEMO}/${path}`).get()).data() as Result;
      const { employeeId } = await employees("owner", "create", { employee: { name: "New person", jobTitle: "Cashier", type: "employee", startDate: Date.now() } });
      expect(keys(await saved("employees/demo-staff"))).toEqual(keys(await saved(`employees/${employeeId}`)));

      const { task } = await work("owner", "giveTask", { assigneeUid: "demo-cashier", task: { title: "Clean the counter" } });
      await work("owner", "editTask", { taskId: task.id, task: { title: "Clean the counters" } });
      expect(keys(await saved("workTasks/demo-count"))).toEqual(keys(await saved(`workTasks/${task.id}`)));
      const { team } = await work("owner", "saveTeam", { team: { name: "Mine", leadUid: "demo-staff", memberUids: ["demo-intern", "manager"] } });
      expect(keys(await saved("workTeams/demo-till"))).toEqual(keys(await saved(`workTeams/${team.id}`)));
    }, 60_000);

    it("tells nobody, whatever is tried, and reaches nobody outside", async () => {
      await call("owner", "on");
      const mine = (await work("owner", "load")).tasks.find((task: Result) => task.open);
      await work("owner", "giveTask", { assigneeUid: "manager", task: { title: "For a real colleague" } });
      await work("owner", "giveTask", { assigneeUid: "demo-driver", task: { title: "For Issa" } });
      await work("manager", "comment", { taskId: mine.id, text: "Hello" });
      await work("owner", "moveTask", { taskId: mine.id, state: "blocked", reason: "No answer" });
      // The mornings on which the example tasks become late.
      for (const days of [-2, -1, 0, 1, 2, 3, 4, 5]) expect(await tellLate(Date.now() + days * DAY)).toBe(0);
      expect(await bells()).toBe(0);

      // A real person's address typed into the demo does not show that person a job.
      await employees("owner", "create", { employee: { name: "Typed", jobTitle: "Cashier", type: "employee", startDate: Date.now(), email: "member@shop.test" } });
      expect((await ask(employeeAction, "member", { action: "mine", organizationId: undefined })).records).toEqual([]);
      expect((await ask(employeeAction, "manager", { action: "mine", organizationId: undefined })).records).toMatchObject([{ organizationId: ORG }]);
      // Nor does the demo post on the public job board.
      await expect(ask(companyJobAction, "owner", { action: "save", job: {} })).rejects.toThrow("ZPLT-DEM-001");
    }, 60_000);

    it("gives staff their own tasks when they are let in later, once", async () => {
      await call("owner", "on");
      await call("owner", "allowStaff", { allow: true });
      const { tasks } = await work("staff", "load");
      expect(tasks).toHaveLength(5);
      const first = tasks.find((task: Result) => task.open && task.repeat === "none");
      await work("staff", "moveTask", { taskId: first.id, state: "done" });
      await call("owner", "allowStaff", { allow: false });
      await call("owner", "allowStaff", { allow: true });
      expect((await work("staff", "load")).tasks.find((task: Result) => task.id === first.id).state).toBe("done");
      expect(await code(work("member", "load"))).toBe("permission-denied");
      expect(await code(employees("staff", "list"))).toBe("permission-denied");
    }, 60_000);

    it("starts again from the examples, closes when switched off, and is deleted whole", async () => {
      const before = await real();
      await call("owner", "on");
      await work("owner", "giveTask", { task: { title: "Tried it" } });
      await work("owner", "deleteTeam", { teamId: "demo-till" });
      const { employeeId } = await employees("owner", "create", { employee: { name: "Tried", jobTitle: "Cashier", type: "employee", startDate: Date.now() } });
      await call("owner", "restart");
      expect((await work("owner", "load")).tasks).toHaveLength(5);
      expect((await work("owner", "team")).teams).toHaveLength(2);
      const after = (await employees("owner", "list")).employees.map((item: Result) => item.id);
      expect(after).toHaveLength(6);
      expect(after).not.toContain(employeeId);

      await call("owner", "off");
      expect(await code(work("owner", "load"))).toBe("permission-denied");
      expect(await code(employees("owner", "list"))).toBe("permission-denied");
      expect(await runDemoSpaceDaily(Date.now() + 31 * DAY)).toMatchObject({ deleted: 1 });
      expect(await everything(db().doc(`organizations/${DEMO}`))).toEqual([]);
      expect((await db().doc(`organizations/${DEMO}`).get()).exists).toBe(false);
      expect(await real()).toBe(before);
      expect(await bells()).toBe(0);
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
