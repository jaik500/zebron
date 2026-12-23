/**
 * Zebron Assets & Inventory (ZEB-INV-ARC-001 phase 1): the real inventoryAction
 * and the employee hooks, against the Firestore emulator.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/inventory-action.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const files = vi.hoisted(() => ({ saved: [] as string[], deleted: [] as string[] }));
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/storage/index.js", () => ({
  getStorage: () => ({ bucket: () => ({ file: (path: string) => ({
    save: async () => void files.saved.push(path),
    delete: async () => void files.deleted.push(path),
  }), deleteFiles: async () => undefined }) }),
}));
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/auth/index.js", () => ({
  getAuth: () => ({ getUserByEmail: async (email: string) => {
    if (email === "member@example.test") return { uid: "member", emailVerified: true };
    if (email === "unverified@example.test") return { uid: "manager", emailVerified: false };
    throw new Error("not found");
  } }),
}));

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { cancelReturns, forgetEmployee, linkEquipmentAccount, listAssetsToReturn } from "../../functions/src/inventory/inventory-employees";
import { updateApplicationAccess } from "../../functions/src/application-access";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_inv";
type Result = Record<string, any>;
const PHOTO = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]).toString("base64")}`;

const call = (uid: string, op: string, data: Record<string, unknown> = {}, organizationId = ORG) =>
  (inventoryAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId, op, ...data }, rawRequest: {} }) as Promise<Result>;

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
const ci = async (id: string) => (await tenant().collection("cis").doc(id).get()).data() as Result;
const store = async (id: string) => (await tenant().collection("stores").doc(id).get()).data() as Result;
const events = async (id: string) => (await tenant().collection("cis").doc(id).collection("events").orderBy("at").get()).docs.map((item) => item.data());

const laptop = (extra: Record<string, unknown> = {}) => ({ typeId: "laptop", name: "HP ProBook 450", serial: "5CD1", storeId: "akwa", cost: 450000, purchasedAt: "2026-01-15", ...extra });
const add = async (requestId: string, extra: Record<string, unknown> = {}) => (await call("manager", "createCi", { requestId, ci: laptop(extra) })).items[0];

describe("inventoryAction", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    files.saved.length = files.deleted.length = 0;
    const db = getFirestore();
    for (const database of [db, pos()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    const member = (uid: string, role: string) => db.doc(`organizationMemberships/${uid}_${ORG}`).set({ userId: uid, organizationId: ORG, role, active: true });
    await Promise.all([
      db.doc(`organizations/${ORG}`).set({ name: "Zebron Douala", status: "active", active: true, country: "CM", defaultLanguage: "fr" }),
      db.doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "active" }),
      ...(["owner", "admin", "manager", "staff", "member"] as const).map((role) => member(role, `org_${role}`)),
      db.doc("users/zadmin").set({ displayName: "Zed", platformRole: "platform-admin" }),
      db.doc(`organizations/${ORG}/employees/e1`).set({ name: "Marie Ngo", email: "member@example.test", jobTitle: "Technician", endDate: null }),
      db.doc(`organizations/${ORG}/employees/e2`).set({ name: "Paul Biya", email: "unverified@example.test", jobTitle: "Driver", endDate: null }),
    ]);
    await syncPosTenant(ORG);
    await call("admin", "setup", { tagPrefix: "zb", currency: "XAF" });
    await Promise.all([tenant().collection("stores").doc("akwa").set({ name: "Akwa office", kind: "office" }), tenant().collection("stores").doc("bona").set({ name: "Bonaberi" })]);
  });

  it("switches on with the entitlement, apart from the POS", async () => {
    expect((await tenant().get()).data()).toMatchObject({ active: false, inventory: true, dataHome: "zebron-pos" });
    await getFirestore().doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "suspended" });
    await syncPosTenant(ORG);
    expect((await tenant().get()).data()).toMatchObject({ active: false, inventory: false });
    expect(await refusal(call("owner", "createCi", { requestId: "x", ci: laptop() }))).toBe("ZINV-ACC-001");
  });

  it("applies the organization's own access levels", async () => {
    const application = getFirestore().doc(`organizations/${ORG}/applications/assets-inventory`);
    const save = async (uid: string, access: Record<string, unknown>, applicationId = "assets-inventory") => {
      await (updateApplicationAccess as any).run({ auth: { uid, token: {} }, data: { organizationId: ORG, applicationId, access }, rawRequest: {} });
      await syncPosTenant(ORG);
    };
    const said = async (work: Promise<unknown>) => work.then(() => "saved", (error) => /ZPLT-ACC-\d+/.exec(String(error.message))?.[0] ?? String(error));
    const { items } = await call("manager", "createCi", { requestId: "a", ci: laptop() });
    const ciId = items[0].ciId;

    // Who may change it, and to what.
    expect(await said(save("manager", { see: 1, open: 3, edit: 3, delete: 4 }))).toBe("ZPLT-ACC-005");
    expect(await said(save("admin", { see: 1, open: 1, edit: 3, delete: 4 }))).toBe("ZPLT-ACC-003");
    expect(await said(save("admin", { see: 1, open: 2, edit: 3, delete: 5 }))).toBe("ZPLT-ACC-006");
    expect(await said(save("owner", { see: 1, open: 2, edit: 3, delete: 3 }, "pos"))).toBe("ZPLT-ACC-007");

    // Staff may no longer open it, managers no longer change it.
    await save("admin", { see: 1, open: 3, edit: 4, delete: 4 });
    expect((await tenant().get()).get("access")["assets-inventory"]).toEqual({ see: 1, open: 3, edit: 4, delete: 4 });
    expect(await refusal(call("staff", "relocate", { ciId, storeId: "bona" }))).toBe("ZINV-ACC-005");
    expect(await refusal(call("manager", "createCi", { requestId: "b", ci: laptop() }))).toBe("ZINV-ACC-005");
    expect(await refusal(call("member", "relocate", { ciId, storeId: "bona" }))).toBe("ZINV-ACC-003");
    await call("admin", "createCi", { requestId: "c", ci: laptop({ serial: "5CD2" }) });

    // Deleting kept for the owner: administrators keep everything else.
    await save("owner", { see: 1, open: 2, edit: 3, delete: 5 });
    expect(await refusal(call("admin", "move", { ciId, move: "retire", note: "old" }))).toBe("ZINV-ACC-005");
    expect((await call("admin", "people")).people).toHaveLength(2);
    expect(await said(save("admin", { see: 1, open: 2, edit: 3, delete: 4 }))).toBe("ZPLT-ACC-008");
    await call("owner", "move", { ciId, move: "retire", note: "old" });
    expect((await ci(ciId)).status).toBe("retired");

    // Switched off and on again: the levels stay.
    await application.set({ status: "suspended" }, { merge: true });
    await application.set({ status: "active" }, { merge: true });
    await syncPosTenant(ORG);
    expect((await tenant().get()).get("access")["assets-inventory"].delete).toBe(5);
    expect((await getFirestore().collection(`organizations/${ORG}/auditLogs`).where("action", "==", "application_access_changed").get()).size).toBe(2);
  });

  it("checks roles; Zebron administrators without a role have no access", async () => {
    expect(await refusal(call("zadmin", "people"))).toBe("ZINV-ACC-003");
    expect(await refusal(call("staff", "createCi", { requestId: "x", ci: laptop() }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("manager", "saveType", { type: {} }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("member", "relocate", { ciId: "x", storeId: "bona" }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("stranger", "people"))).toBe("permission-denied");
    const { items } = await call("manager", "createCi", { requestId: "a", ci: laptop() });
    expect(await refusal(call("manager", "move", { ciId: items[0].ciId, move: "retire", note: "old" }))).toBe("ZINV-ACC-003");
    expect((await call("manager", "people")).people.map((item: Result) => item.name)).toEqual(["Marie Ngo", "Paul Biya"]);
  });

  it("numbers tags without gaps, once, also when several people add at once", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, index) => add(`par${index}`)));
    expect(results.map((item) => item.tag).sort()).toEqual(Array.from({ length: 8 }, (_, index) => `ZB-LAP-000${index + 1}`));
    // The same request again (a lost answer) adds nothing and takes no number.
    expect((await add("par0")).tag).toBe(results[0].tag);
    expect((await add("next")).tag).toBe("ZB-LAP-0009");
    const batch = await call("manager", "createCi", { requestId: "many", ci: laptop(), serials: ["S1", "S2", "S3"] });
    expect(batch.items.map((item: Result) => item.tag)).toEqual(["ZB-LAP-0010", "ZB-LAP-0011", "ZB-LAP-0012"]);
    expect((await ci("many-2")).serial).toBe("S2");
    expect((await store("akwa")).rel.down).toBe(12);
  });

  it("keeps stickers already in use, never gives a tag twice, and skips their numbers", async () => {
    expect((await add("old", { tag: "zb-lap-0002" })).tag).toBe("ZB-LAP-0002");
    expect(await refusal(call("manager", "createCi", { requestId: "dup", ci: laptop({ tag: "ZB-LAP-0002" }) }))).toBe("ZINV-TAG-001");
    expect((await add("one")).tag).toBe("ZB-LAP-0001");
    expect((await add("three")).tag).toBe("ZB-LAP-0003");
    await call("admin", "move", { ciId: "old", move: "retire", note: "broken" });
    expect(await refusal(call("manager", "createCi", { requestId: "dup2", ci: laptop({ tag: "ZB-LAP-0002" }) }))).toBe("ZINV-TAG-001");
  });

  it("imports rows, reports the bad ones and is safe to send again", async () => {
    const rows = [
      { line: 2, ...laptop({ name: "Laptop A", tag: "OLD-1" }) },
      { line: 3, ...laptop({ name: "Laptop B" }) },
      { line: 4, ...laptop({ name: "Laptop C", tag: "OLD-1" }) },
      { line: 5, ...laptop({ name: "Laptop D", warrantyEnd: "31/12/2026" }) },
      { line: 6, ...laptop({ name: "Laptop E", storeId: "nowhere" }) },
      { line: 7, typeId: "service", name: "Office internet" },
    ];
    const first = await call("manager", "importCis", { importId: "imp1", rows });
    expect(first.added.map((item: Result) => [item.line, item.tag])).toEqual([[2, "OLD-1"], [3, "ZB-LAP-0001"], [7, ""]]);
    expect(first.failed.map((item: Result) => [item.line, item.id]).sort()).toEqual([[4, "ZINV-TAG-001"], [5, "ZINV-AST-003"], [6, "ZINV-AST-006"]]);
    const again = await call("manager", "importCis", { importId: "imp1", rows: rows.slice(0, 2) });
    expect(again.added.map((item: Result) => item.tag).sort()).toEqual(["OLD-1", "ZB-LAP-0001"]);
    expect((await tenant().collection("cis").get()).size).toBe(3);
  });

  it("assigns, asks for confirmation, returns and checks in, with history and links", async () => {
    await add("lap");
    await call("manager", "move", { ciId: "lap", move: "assign", target: { kind: "person", id: "e1" }, photo: PHOTO, note: "With charger" });
    let item = await ci("lap");
    expect(item).toMatchObject({ status: "assigned", personal: true, returnDue: "employment_end", assignee: { key: "emp_e1", name: "Marie Ngo", userId: "member", confirmedAt: null }, rel: { up: 2, down: 0, dependents: 1 } });
    expect(files.saved[0]).toMatch(new RegExp(`^organizations/${ORG}/inventory/lap/member/[a-z0-9]+\\.jpeg$`));
    const bell = await getFirestore().collection("users/member/notifications").get();
    expect(bell.docs[0].data()).toMatchObject({ title: "Un équipement vous a été attribué", link: `/partner/org/${ORG}/inventory/mine` });
    expect((await getFirestore().collection("learnerDigestQueue").get()).empty).toBe(true);

    expect(await refusal(call("staff", "confirm", { ciId: "lap" }))).toBe("ZINV-AST-009");
    expect(await refusal(call("manager", "confirm", { ciId: "lap" }))).toBe("ZINV-AST-009");
    await call("member", "confirm", { ciId: "lap", photo: PHOTO });
    expect((await ci("lap")).assignee).toMatchObject({ confirmedBy: "member" });
    expect(await refusal(call("staff", "relocate", { ciId: "lap", storeId: "bona" }))).toBe("ZINV-ACC-002");
    expect(await refusal(call("manager", "move", { ciId: "lap", move: "assign", target: { kind: "person", id: "e2" } }))).toBe("ZINV-AST-001");

    await call("manager", "move", { ciId: "lap", move: "return", storeId: "bona" });
    item = await ci("lap");
    expect(item).toMatchObject({ status: "returned", personal: false, assignee: null, storeId: "bona", storeName: "Bonaberi", rel: { up: 1, down: 0, dependents: 0 }, lastSeen: { storeId: "bona", action: "return" } });
    expect((await store("akwa")).rel.down).toBe(0);
    expect((await store("bona")).rel.down).toBe(1);
    const link = (await tenant().collection("relationships").doc("ci_lap~assigned_to~emp_e1").get()).data();
    expect(link).toMatchObject({ active: false, personal: true });
    expect(link?.periods).toHaveLength(1);

    await call("manager", "move", { ciId: "lap", move: "check_in" });
    await call("manager", "move", { ciId: "lap", move: "assign", target: { kind: "person", id: "e1" } });
    const again = (await tenant().collection("relationships").doc("ci_lap~assigned_to~emp_e1").get()).data();
    expect(again).toMatchObject({ active: true });
    expect(again?.periods).toHaveLength(2);
    const lines = await events("lap");
    expect(lines.map((line) => line.type)).toEqual(["created", "assign", "confirm", "return", "check_in", "assign"]);
    expect(lines.filter((line) => line.personal).map((line) => line.type)).toEqual(["assign", "confirm", "return", "assign"]);
    expect((await tenant().collection("relationshipLog").where("personal", "==", false).get()).size).toBe(0);
  });

  it("does not link an unverified email to an account; a manager confirms for that person", async () => {
    await add("lap");
    await call("manager", "move", { ciId: "lap", move: "assign", target: { kind: "person", id: "e2" } });
    expect((await ci("lap")).assignee.userId).toBeNull();
    await call("manager", "confirm", { ciId: "lap", note: "Signed on paper" });
    expect((await ci("lap")).assignee.confirmedBy).toBe("manager");
    await linkEquipmentAccount(ORG, "e2", "uid2");
    expect((await ci("lap")).assignee.userId).toBe("uid2");
  });

  it("sends to repair and back to the same person, with the cost", async () => {
    await add("lap");
    await call("manager", "move", { ciId: "lap", move: "assign", target: { kind: "person", id: "e1" } });
    await call("manager", "move", { ciId: "lap", move: "repair_out", supplier: "Akwa Tech", expectedAt: "2027-01-10" });
    expect(await ci("lap")).toMatchObject({ status: "in_repair", personal: true, repair: { supplier: "Akwa Tech", expectedAt: "2027-01-10" } });
    await call("manager", "move", { ciId: "lap", move: "repair_in", cost: 15000 });
    expect(await ci("lap")).toMatchObject({ status: "assigned", repair: null, assignee: { name: "Marie Ngo" } });
    expect((await events("lap")).at(-1)).toMatchObject({ type: "repair_in", from: "Akwa Tech", cost: 15000 });
  });

  it("refuses a bad photo and removes one whose change is refused", async () => {
    await add("lap");
    expect(await refusal(call("manager", "move", { ciId: "lap", move: "assign", target: { kind: "person", id: "e1" }, photo: "data:image/jpeg;base64,PHNjcmlwdD4=" }))).toBe("ZINV-AST-002");
    expect((await ci("lap")).status).toBe("in_stock");
    expect(files.saved).toEqual([]);
  });

  it("links: no duplicates, no self links, only allowed joins, counters on both ends", async () => {
    await add("router", { typeId: "network-device", name: "Router" });
    await add("rack", { typeId: "other-equipment", name: "Rack" });
    await call("manager", "createCi", { requestId: "net", ci: { typeId: "service", name: "Office internet" } });
    await call("manager", "createCi", { requestId: "lic", ci: { typeId: "licence", name: "Microsoft 365", seats: 2 } });
    const link = (ciId: string, typeId: string, id: string, extra = {}) => call("staff", "link", { ciId, typeId, target: { kind: "ci", id }, ...extra });

    const { relId } = await link("net", "runs_on", "router");
    expect(relId).toBe("ci_net~runs_on~ci_router");
    expect(await refusal(link("net", "runs_on", "router"))).toBe("ZINV-REL-001");
    expect(await refusal(link("router", "runs_on", "net", { reverse: true }))).toBe("ZINV-REL-001");
    expect(await refusal(link("net", "depends_on", "net"))).toBe("ZINV-REL-002");
    expect(await refusal(link("router", "runs_on", "net"))).toBe("ZINV-REL-004");
    expect(await refusal(link("router", "located_at", "rack"))).toBe("ZINV-REL-004");
    expect((await ci("net")).rel).toEqual({ up: 1, down: 0, dependents: 0 });
    expect((await ci("router")).rel).toEqual({ up: 1, down: 1, dependents: 1 });

    // Both ways round it is the same connection.
    await link("router", "connected_to", "rack");
    expect(await refusal(link("rack", "connected_to", "router"))).toBe("ZINV-REL-001");

    // A person is personal data: managers only, and it takes a licence seat.
    const person = { ciId: "lic", typeId: "licensed_to", target: { kind: "person", id: "e1" } };
    expect(await refusal(call("staff", "link", person))).toBe("ZINV-ACC-003");
    const licensed = await call("manager", "link", person);
    expect(await ci("lic")).toMatchObject({ seatsUsed: 1, rel: { up: 1, dependents: 1 } });
    expect(await refusal(call("staff", "unlink", { relId: licensed.relId }))).toBe("ZINV-ACC-003");
    await call("manager", "unlink", { relId: licensed.relId });
    expect(await ci("lic")).toMatchObject({ seatsUsed: 0, rel: { up: 0, dependents: 0 } });

    await call("staff", "unlink", { relId });
    expect((await ci("router")).rel).toMatchObject({ down: 1, dependents: 0 });
    await call("staff", "unlink", { relId }); // Twice changes nothing.
    expect((await ci("router")).rel).toMatchObject({ down: 1, dependents: 0 });
    await link("net", "runs_on", "router"); // Again: the same record, a second period.
    expect((await tenant().collection("relationships").doc(relId).get()).get("periods")).toHaveLength(2);
    expect(await refusal(call("staff", "unlink", { relId: "ci_router~located_at~loc_akwa" }))).toBe("ZINV-REL-004");
  });

  it("warns about a loop and adds it only when confirmed", async () => {
    for (const id of ["a", "b", "c"]) await call("manager", "createCi", { requestId: id, ci: { typeId: "service", name: `Service ${id}` } });
    const link = (from: string, to: string, extra = {}) => call("staff", "link", { ciId: from, typeId: "depends_on", target: { kind: "ci", id: to }, ...extra });
    await link("a", "b");
    await link("b", "c");
    const warned = await link("c", "a");
    expect(warned).toEqual({ id: "ZINV-REL-003", loop: ["Service c", "Service a", "Service b", "Service c"] });
    expect((await tenant().collection("relationships").get()).size).toBe(2);
    const { relId } = await link("c", "a", { confirmLoop: true });
    expect((await tenant().collection("relationships").doc(relId).get()).get("loop")).toBe(true);
  });

  it("records prints, reprints and replaced tags", async () => {
    const { tag } = await add("lap");
    await call("staff", "print", { tags: [tag], layoutId: "a4-3x8", reason: "new" });
    await call("staff", "print", { tags: [tag], layoutId: "receipt-80", reason: "reprint" });
    expect(await refusal(call("staff", "print", { tags: [tag], reason: "replace" }))).toBe("ZINV-ACC-003");
    await call("manager", "print", { tags: [tag], reason: "replace" });
    expect(await refusal(call("staff", "print", { tags: ["ZB-LAP-9999"] }))).toBe("ZINV-TAG-002");
    expect((await tenant().collection("tags").doc(tag).get()).data()).toMatchObject({ ciId: "lap", printCount: 3, replacedCount: 1 });
    expect((await events("lap")).map((line) => line.type)).toEqual(["created", "tag_printed", "tag_reprinted", "tag_replaced"]);
    expect((await tenant().collection("printJobs").get()).size).toBe(3);
  });

  it("lists what a leaving employee must return and closes the list by itself", async () => {
    await add("lap");
    await add("pho", { typeId: "phone", name: "Tecno" });
    await call("manager", "createCi", { requestId: "lic", ci: { typeId: "licence", name: "Microsoft 365", seats: 5 } });
    for (const ciId of ["lap", "pho"]) await call("manager", "move", { ciId, move: "assign", target: { kind: "person", id: "e1" } });
    await call("manager", "link", { ciId: "lic", typeId: "licensed_to", target: { kind: "person", id: "e1" } });

    expect(await listAssetsToReturn(ORG, "e1", "Marie Ngo", 1)).toBe(3);
    expect(await listAssetsToReturn(ORG, "e2", "Paul Biya", 1)).toBe(0);
    expect(await listAssetsToReturn("org_without", "e1", "Marie Ngo", 1)).toBe(0);
    const list = async () => (await tenant().collection("returns").doc("e1").get()).data() as Result;
    expect(await list()).toMatchObject({ status: "open", licences: [{ name: "Microsoft 365" }] });
    expect((await getFirestore().collection("users/manager/notifications").get()).docs[0].get("title")).toBe("Équipements à rendre : Marie Ngo");

    await call("manager", "move", { ciId: "lap", move: "return", storeId: "akwa" });
    expect((await list()).status).toBe("open");
    await call("admin", "move", { ciId: "pho", move: "lose", note: "Stolen" });
    // The licence seat is still taken.
    expect((await list()).status).toBe("open");
    await call("manager", "unlink", { relId: (await list()).licences[0].relId });
    expect(await list()).toMatchObject({ status: "done", licences: [{ name: "Microsoft 365", freedAt: expect.any(Number) }] });
    expect((await list()).assets.map((line: Result) => line.outcome).sort()).toEqual(["lost", "returned"]);
    await cancelReturns(ORG, "e1");
    expect((await list()).status).toBe("done");

    await forgetEmployee(ORG, "e1");
    const everything = JSON.stringify([
      ...(await tenant().collection("relationships").get()).docs.map((item) => item.data()),
      ...(await tenant().collection("relationshipLog").get()).docs.map((item) => item.data()),
      await events("lap"), await events("pho"), await ci("lap"),
    ]);
    expect(everything).not.toContain("Marie");
    expect(everything).toContain("Former employee");
  });

  it("saves types, relationship types, locations and settings, with their limits", async () => {
    const { typeId } = await call("admin", "saveType", { type: { name: { en: "Drill", fr: "Perceuse" }, class: "equipment", tagPrefix: "drl", fields: [{ label: { en: "Voltage" }, type: "number", required: true }] } });
    expect(await refusal(call("admin", "saveType", { type: { name: { en: "Other" }, class: "equipment", tagPrefix: "LAP" } }))).toBe("ZINV-TAG-006");
    expect(await refusal(call("manager", "createCi", { requestId: "d", ci: { typeId, name: "Bosch", storeId: "akwa" } }))).toBe("ZINV-AST-003");
    expect((await call("manager", "createCi", { requestId: "d", ci: { typeId, name: "Bosch", storeId: "akwa", custom: { f_voltage: 18 } } })).items[0].tag).toBe("ZB-DRL-0001");
    await call("admin", "saveSettings", { tagPrefix: "DLA", currency: "XAF", projects: [{ name: "New shop" }] });
    expect((await call("manager", "createCi", { requestId: "d2", ci: { typeId, name: "Bosch", storeId: "akwa", custom: { f_voltage: 18 } } })).items[0].tag).toBe("DLA-DRL-0002");
    const project = (await tenant().collection("settings").doc("inventory").get()).get("projects")[0];
    await call("manager", "move", { ciId: "d", move: "assign", target: { kind: "project", id: project.id } });
    expect(await ci("d")).toMatchObject({ personal: false, assignee: { name: "New shop" } });
    const { storeId } = await call("admin", "saveLocation", { name: "Warehouse", kind: "warehouse" });
    await call("staff", "relocate", { ciId: "d2", storeId });
    expect(await ci("d2")).toMatchObject({ storeName: "Warehouse", rel: { up: 1 } });
    await call("manager", "saveItem", { item: { name: "HP ProBook 450", typeId: "laptop", barcodes: ["0195697123456"] } });
    expect(await refusal(call("manager", "saveItem", { item: { name: "Copy", typeId: "laptop", barcodes: ["0195697123456"] } }))).toBe("ZINV-TAG-001");
  });

  it("edits an item and says what changed; the tag stays", async () => {
    const { tag } = await add("lap");
    await call("manager", "updateCi", { ciId: "lap", ci: laptop({ name: "HP ProBook 460", cost: 460000 }) });
    expect(await ci("lap")).toMatchObject({ name: "HP ProBook 460", tag, status: "in_stock", currency: "XAF" });
    expect((await events("lap")).at(-1)).toMatchObject({ type: "edited", note: "name, cost" });
    expect((await ci("lap")).search).toContain("460");
  });
});
