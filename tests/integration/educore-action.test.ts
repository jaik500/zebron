/**
 * Zebron EduCore (ZEB-EDU-ARC-001, step 1): the real educoreAction, the
 * tenant switch, and what the deletion and export of the other applications
 * leave alone, against the Firestore emulator.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/educore-action.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../functions/node_modules/firebase-admin/lib/esm/storage/index.js", () => ({
  getStorage: () => ({ bucket: () => ({ deleteFiles: async () => undefined, getFiles: async () => [[]] }) }),
}));

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { educoreAction } from "../../functions/src/educore/educore-action";
import { deleteInventory, readInventory } from "../../functions/src/organization-data-inventory";
import { runDueDataDeletions } from "../../functions/src/organization-data-deletion";
import { Timestamp } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_edu";
const OTHER = "org_other";
const SCHOOL = "school1";
type Result = Record<string, any>;

const call = (uid: string, op: string, data: Record<string, unknown> = {}, organizationId = ORG) =>
  (educoreAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId, schoolId: SCHOOL, op, ...data }, rawRequest: {} }) as Promise<Result>;
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error("Expected a refusal");
}

const home = () => getFirestore("zebron-pos");
const tenant = (org = ORG) => home().doc(`tenants/${org}`);
const school = () => tenant().collection("schools").doc(SCHOOL);
const read = async (path: string) => (await school().collection(path.split("/")[0]).doc(path.split("/")[1]).get()).data() as Result;
const YEAR = { name: "2026–2027", startsOn: "2026-09-07", endsOn: "2027-06-11", terms: [{ en: "First term", fr: "1er trimestre", startsOn: "2026-09-07", endsOn: "2026-12-18" }] };
const MATHS = { subjectId: "start-1", coefficient: 5 };
const FRENCH = { subjectId: "start-2", coefficient: 4 };
const DETAILS = { school: { name: "Collège Test", town: "Douala", language: "fr", numberPrefix: "ct" } };
const pupil = (lastName: string, extra: Record<string, unknown> = {}) => ({ lastName, firstName: "Test", ...extra });
let a = "";
let b = "";

describe("educoreAction", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });
  beforeEach(async () => {
    const db = getFirestore();
    for (const database of [db, home()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    const member = (uid: string, role: string, org = ORG, active = true) => Promise.all([
      db.doc(`organizationMemberships/${uid}_${org}`).set({ userId: uid, organizationId: org, role, active }),
      db.doc(`users/${uid}`).set({ displayName: `Name ${uid}` }),
    ]);
    await Promise.all([
      ...[ORG, OTHER].flatMap((org) => [
        db.doc(`organizations/${org}`).set({ name: org, status: "active", active: true, country: "CM" }),
        db.doc(`organizations/${org}/applications/educore`).set({ status: "active" }),
      ]),
      member("owner", "org_owner"), member("admin", "org_admin"),
      ...["head", "bursar", "registrar", "teacher"].map((uid) => member(uid, "org_member")),
      member("gone", "org_member", ORG, false), member("stranger", "org_owner", OTHER),
      db.doc("users/zadmin").set({ displayName: "Zed", platformRole: "platform-admin" }),
    ]);
    await Promise.all([syncPosTenant(ORG), syncPosTenant(OTHER)]);
    await call("owner", "createSchool", { requestId: SCHOOL, year: YEAR, ...DETAILS });
    // The school is ready for classes as soon as it is opened.
    const yearId = (await school().get()).get("currentYearId");
    a = (await call("owner", "saveClass", { yearId, class: { name: "6e A", subjects: [MATHS, FRENCH] } })).classId;
    b = (await call("owner", "saveClass", { yearId, class: { name: "6e B", subjects: [MATHS] } })).classId;
    for (const role of ["head", "bursar", "registrar"]) await call("owner", "saveStaff", { uid: role, roles: [role] });
    await call("head", "saveStaff", { uid: "teacher", roles: ["teacher"], teaching: [{ classId: a, subjectIds: ["start-1"] }] });
  });

  it("is switched on and off with the organization's application", async () => {
    expect((await tenant().get()).data()).toMatchObject({ educore: true, active: false, inventory: false });
    await getFirestore().doc(`organizations/${ORG}/applications/educore`).set({ status: "suspended" });
    await syncPosTenant(ORG);
    expect((await tenant().get()).get("educore")).toBe(false);
    expect(await refusal(call("owner", "saveSchool", DETAILS))).toBe("ZEDU-ACC-001");
  });

  it("lets only the organization's owner add a school, once per request", async () => {
    expect(await call("owner", "createSchool", { requestId: SCHOOL, year: YEAR, ...DETAILS })).toEqual({ schoolId: SCHOOL });
    expect((await school().collection("years").get()).docs.map((item) => item.get("name"))).toEqual([YEAR.name]);
    expect((await tenant().collection("schools").get()).size).toBe(1);
    expect((await school().get()).data()).toMatchObject({ numberPrefix: "CT", pupilCount: 0, scale: { max: 20, pass: 10 } });
    for (const uid of ["admin", "head"]) expect(await refusal(call(uid, "createSchool", { requestId: "s2", year: YEAR, ...DETAILS })), uid).toBe("ZEDU-ACC-002");
  });

  it("gives each role its actions and nothing to people without one", async () => {
    const actions: [string, Record<string, unknown>, string[]][] = [
      ["saveSchool", DETAILS, ["owner", "head"]],
      ["saveSubject", { subject: { en: "Chess", fr: "Échecs", coefficient: 1 }, subjectId: "start-6" }, ["owner", "head"]],
      ["people", {}, ["owner", "head"]],
      ["checkPupils", { rows: [{ line: 2, classId: a, ...pupil("X") }] }, ["owner", "head", "registrar"]],
    ];
    for (const [op, data, allowed] of actions) {
      for (const uid of ["owner", "admin", "head", "bursar", "registrar", "teacher"]) {
        if (allowed.includes(uid)) await call(uid, op, data);
        else expect(await refusal(call(uid, op, data)), `${uid} ${op}`).toBe("ZEDU-ACC-002");
      }
      for (const uid of ["stranger", "gone", "nobody"]) expect(await refusal(call(uid, op, data)), `${uid} ${op}`).toBe("permission-denied");
      expect(await refusal(call("zadmin", op, data))).toBe("ZEDU-ACC-002");
    }
    // An owner of another organization cannot reach this school through their own.
    expect(await refusal(call("stranger", "saveSchool", DETAILS, OTHER))).toBe("ZEDU-SET-002");
  });

  it("lets a head give only the roles registrar and teacher", async () => {
    expect(await refusal(call("head", "saveStaff", { uid: "admin", roles: ["bursar"] }))).toBe("ZEDU-ACC-004");
    expect(await refusal(call("head", "saveStaff", { uid: "bursar", roles: ["registrar"] }))).toBe("ZEDU-ACC-004");
    expect(await refusal(call("head", "removeStaff", { uid: "bursar" }))).toBe("ZEDU-ACC-004");
    expect(await refusal(call("owner", "saveStaff", { uid: "gone", roles: ["teacher"] }))).toBe("ZEDU-ACC-003");
    expect(await refusal(call("owner", "saveStaff", { uid: "stranger", roles: ["teacher"] }))).toBe("ZEDU-ACC-003");
    await call("head", "removeStaff", { uid: "registrar" });
    expect((await school().get()).get("memberUids").sort()).toEqual(["bursar", "head", "teacher"]);
    expect(await refusal(call("registrar", "savePupil", { requestId: "p1", classId: a, pupil: pupil("X") }))).toBe("ZEDU-ACC-002");
  });

  it("links a teacher to classes and to subjects taught there", async () => {
    expect(await read("staff/teacher")).toMatchObject({ classIds: [a], teaching: [{ classId: a, subjectIds: ["start-1"] }] });
    expect(await refusal(call("head", "saveStaff", { uid: "teacher", roles: ["teacher"], teaching: [{ classId: b, subjectIds: ["start-2"] }] }))).toBe("ZEDU-SET-001");
    // The only subject they teach leaves the class: so does the link.
    await call("head", "saveClass", { classId: a, class: { name: "6e A", subjects: [FRENCH] } });
    expect(await read("staff/teacher")).toMatchObject({ classIds: [], teaching: [] });
  });

  it("adds pupils with a number of their own, also at the same moment, and once per request", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, index) => call("registrar", "savePupil", { requestId: `p${index}`, classId: a, pupil: pupil(`Name${index}`) })));
    expect(new Set(results.map((result) => result.number)).size).toBe(8);
    expect(results.map((result) => result.number).sort()[0]).toBe("CT-0001");
    expect(await call("registrar", "savePupil", { requestId: "p0", classId: a, pupil: pupil("Name0") })).toEqual(results[0]);
    expect((await read(`classes/${a}`)).pupilCount).toBe(8);
    expect((await school().get()).get("pupilCount")).toBe(8);

    // A number typed by hand is kept, never given twice, and stepped over.
    await call("registrar", "savePupil", { requestId: "own", classId: a, pupil: pupil("Own", { number: "ct-0009" }) });
    expect(await refusal(call("registrar", "savePupil", { requestId: "twice", classId: a, pupil: pupil("Twice", { number: "CT-0009" }) }))).toBe("ZEDU-PUP-002");
    expect((await call("registrar", "savePupil", { requestId: "next", classId: a, pupil: pupil("Next") })).number).toBe("CT-0010");
  });

  it("keeps the parent's contact apart from what teachers read, and names out of the audit log", async () => {
    await call("registrar", "savePupil", { requestId: "p1", classId: a, pupil: pupil("Secretname", { birthDate: "2014-05-02", sex: "F", guardianName: "Parent Test", guardianPhone: "+237 600 000 001" }) });
    expect(Object.keys(await read("pupils/p1"))).not.toEqual(expect.arrayContaining(["birthDate"]));
    expect(JSON.stringify(await read("pupils/p1"))).not.toMatch(/Parent Test|600 000|2014-05-02/);
    expect(await read("pupilDetails/p1")).toMatchObject({ birthDate: "2014-05-02", guardianName: "Parent Test" });
    const logs = await getFirestore().collection(`organizations/${ORG}/auditLogs`).get();
    expect(logs.size).toBeGreaterThan(0);
    expect(JSON.stringify(logs.docs.map((item) => item.data()))).not.toContain("Secretname");
  });

  it("moves a pupil, marks them as left and brings them back, with the counts and the history right", async () => {
    await call("registrar", "savePupil", { requestId: "p1", classId: a, pupil: pupil("Mover") });
    await call("registrar", "movePupil", { pupilId: "p1", classId: b });
    await call("registrar", "movePupil", { pupilId: "p1", classId: b });
    expect(await read("pupils/p1")).toMatchObject({ classId: b, enrolments: [{ classId: a }, { classId: b, to: "" }] });
    expect([(await read(`classes/${a}`)).pupilCount, (await read(`classes/${b}`)).pupilCount]).toEqual([0, 1]);

    expect(await refusal(call("registrar", "leavePupil", { pupilId: "p1", leftOn: "2099-01-01", reason: "other" }))).toBe("ZEDU-PUP-001");
    await call("registrar", "leavePupil", { pupilId: "p1", leftOn: "2026-12-01", reason: "other_school" });
    expect(await refusal(call("registrar", "leavePupil", { pupilId: "p1", leftOn: "2026-12-01", reason: "other" }))).toBe("ZEDU-PUP-003");
    expect(await read("pupils/p1")).toMatchObject({ status: "left", classId: "", leftReason: "other_school" });
    expect((await school().get()).get("pupilCount")).toBe(0);
    await call("registrar", "movePupil", { pupilId: "p1", classId: a });
    expect(await read("pupils/p1")).toMatchObject({ status: "active", classId: a, leftOn: "" });
    expect((await school().get()).get("pupilCount")).toBe(1);
    // Someone was in 6e B: it stays. A new class nobody used can go.
    expect(await refusal(call("owner", "deleteClass", { classId: b }))).toBe("ZEDU-SET-005");
  });

  it("checks a file without saving, then saves it once", async () => {
    await call("registrar", "savePupil", { requestId: "p1", classId: a, pupil: pupil("Known", { number: "K1" }) });
    const row = (line: number, lastName: string, extra: Record<string, unknown> = {}) => ({ line, classId: a, ...pupil(lastName, extra) });
    const rows = [row(2, "Good"), row(3, "Known"), row(4, "Taken", { number: "K1" }), row(5, ""), row(6, "Lost", { classId: "nowhere" }), row(7, "Good")];
    const checked = await call("registrar", "checkPupils", { rows });
    expect(checked.ready).toBe(4);
    expect(checked.problems.map((item: Result) => [item.line, item.id, item.warning])).toEqual([
      [3, "ZEDU-PUP-005", true], [4, "ZEDU-PUP-002", false], [5, "ZEDU-PUP-001", false], [6, "ZEDU-PUP-001", false], [7, "ZEDU-PUP-001", true],
    ]);
    expect((await school().collection("pupils").get()).size).toBe(1);

    expect((await call("registrar", "importPupils", { importId: "imp", rows })).added).toBe(0);
    const good = [row(2, "Good"), row(8, "Better", { number: "K2" })];
    expect(await call("registrar", "importPupils", { importId: "imp", rows: good })).toEqual({ added: 2, problems: [] });
    expect(await call("registrar", "importPupils", { importId: "imp", rows: good })).toEqual({ added: 0, problems: [] });
    expect((await school().collection("pupils").get()).size).toBe(3);
    expect((await read(`classes/${a}`)).pupilCount).toBe(3);
  });

  it("saves a full group of 200 pupils, and refuses a class that would be too large", async () => {
    const rows = Array.from({ length: 200 }, (_, index) => ({ line: index + 2, classId: a, ...pupil(`Pupil${index}`) }));
    expect((await call("registrar", "importPupils", { importId: "big", rows })).added).toBe(200);
    expect(await refusal(call("registrar", "savePupil", { requestId: "p201", classId: a, pupil: pupil("Toomany") }))).toBe("ZEDU-PUP-004");
  });

  describe("fees", () => {
    const FEES = [{ en: "Second part", fr: "", amount: 30000, dueOn: "2027-01-15" }, { en: "", fr: "Inscription", amount: 20000, dueOn: "2026-09-10" }];
    let yearId = "";
    const pay = (requestId: string, amount: number, pupilId = "p1", uid = "bursar") => call(uid, "recordPayment", { requestId, pupilId, yearId, payment: { amount, method: "cash", reference: "" } });
    const account = (pupilId = "p1") => read(`pupilAccounts/${pupilId}_${yearId}`);
    beforeEach(async () => {
      yearId = (await school().get()).get("currentYearId");
      await call("registrar", "savePupil", { requestId: "p1", classId: a, pupil: pupil("Secretname") });
      await call("bursar", "saveFees", { classIds: [a], lines: FEES });
    });

    it("are for the owner and the bursar only", async () => {
      const { paymentId } = await pay("r0", 100);
      const actions: [string, Record<string, unknown>][] = [
        ["saveFees", { classIds: [a], lines: FEES }], ["saveDiscount", { pupilId: "p1", yearId, amount: 10, reason: "x" }],
        ["recordPayment", { requestId: "r1", pupilId: "p1", yearId, payment: { amount: 100, method: "cash" } }], ["cancelPayment", { paymentId, reason: "x" }],
      ];
      for (const [op, data] of actions) {
        for (const uid of ["admin", "head", "registrar", "teacher", "zadmin"]) expect(await refusal(call(uid, op, data)), `${uid} ${op}`).toBe("ZEDU-ACC-002");
        for (const uid of ["stranger", "gone", "nobody"]) expect(await refusal(call(uid, op, data)), `${uid} ${op}`).toBe("permission-denied");
        await call("owner", op, data);
      }
    });

    it("keep a fee list in the order of its days, for several classes at once", async () => {
      await call("bursar", "saveFees", { classIds: [a, b], lines: FEES });
      expect((await read(`classFees/${b}`)).lines).toMatchObject([{ en: "Inscription", fr: "Inscription", amount: 20000 }, { en: "Second part", fr: "Second part", amount: 30000 }]);
      for (const bad of [{ amount: 0 }, { amount: 10.5 }, { amount: "20" }, { dueOn: "2026-02-31" }, { fr: "" }]) {
        expect(await refusal(call("bursar", "saveFees", { classIds: [a], lines: [{ ...FEES[1], ...bad }] }))).toBe("ZEDU-FEE-001");
      }
      expect(await refusal(call("bursar", "saveFees", { classIds: [], lines: FEES }))).toBe("ZEDU-FEE-001");
      expect(await refusal(call("bursar", "saveFees", { classIds: [a, "other"], lines: FEES }))).toBe("ZEDU-SET-002");
      // A class added by mistake goes with its fee list.
      await call("owner", "deleteClass", { classId: b });
      expect(await read(`classFees/${b}`)).toBeUndefined();
    });

    it("never give the same receipt number twice, also at the same moment, and add up", async () => {
      for (const id of ["p2", "p3", "p4"]) await call("registrar", "savePupil", { requestId: id, classId: a, pupil: pupil(id) });
      const paid = await Promise.all(["p1", "p2", "p3", "p4"].flatMap((id) => [pay(`x${id}`, 1000, id), pay(`y${id}`, 500, id, "owner")]));
      expect(paid.map((item) => item.receipt).sort()).toEqual(Array.from({ length: 8 }, (_, index) => `CT-R0000${index + 1}`));
      const payments = (await school().collection("payments").get()).docs;
      expect(payments.reduce((sum, item) => sum + item.get("amount"), 0)).toBe(6000);
      for (const id of ["p1", "p2", "p3", "p4"]) expect((await account(id)).paid).toBe(1500);
    });

    it("make one payment of a request sent twice, and never take more than is owed", async () => {
      const [first, again] = await Promise.all([pay("same", 30000), pay("same", 30000)]);
      expect(first).toEqual(again);
      expect((await account()).paid).toBe(30000);
      expect(await refusal(pay("much", 20001))).toBe("ZEDU-FEE-003");
      // Two people taking the rest at the same moment: one of them is refused.
      const rest = await Promise.allSettled([pay("rest1", 20000), pay("rest2", 20000)]);
      expect(rest.map((item) => item.status).sort()).toEqual(["fulfilled", "rejected"]);
      expect((await account()).paid).toBe(50000);
      expect((await school().collection("payments").get()).size).toBe(2);
      for (const payment of [{ amount: -5, method: "cash" }, { amount: 5, method: "goats" }]) {
        expect(await refusal(call("bursar", "recordPayment", { requestId: "bad", pupilId: "p1", yearId, payment }))).toBe("ZEDU-FEE-001");
      }
    });

    it("cancel a payment once, with a reason, and keep its receipt", async () => {
      const { paymentId, receipt } = await pay("r1", 20000);
      expect(await refusal(call("bursar", "cancelPayment", { paymentId, reason: " " }))).toBe("ZEDU-FEE-001");
      const twice = await Promise.allSettled([1, 2].map(() => call("bursar", "cancelPayment", { paymentId, reason: "Wrong pupil" })));
      expect(twice.map((item) => item.status).sort()).toEqual(["fulfilled", "rejected"]);
      expect(await refusal(call("bursar", "cancelPayment", { paymentId, reason: "Again" }))).toBe("ZEDU-FEE-004");
      expect((await account()).paid).toBe(0);
      expect(await read(`payments/${paymentId}`)).toMatchObject({ receipt, amount: 20000, left: 30000, cancelReason: "Wrong pupil", cancelledByName: expect.any(String) });
      expect((await pay("r2", 100)).receipt).toBe("CT-R00002");
    });

    it("take a discount off, up to what is not paid yet", async () => {
      await pay("r1", 20000);
      expect(await refusal(call("bursar", "saveDiscount", { pupilId: "p1", yearId, amount: 30001, reason: "Staff" }))).toBe("ZEDU-FEE-005");
      expect(await refusal(call("bursar", "saveDiscount", { pupilId: "p1", yearId, amount: 10000 }))).toBe("ZEDU-FEE-001");
      await call("bursar", "saveDiscount", { pupilId: "p1", yearId, amount: 10000, reason: "Staff" });
      expect(await account()).toMatchObject({ discount: 10000, discountReason: "Staff", paid: 20000 });
      expect(await refusal(pay("r2", 20001))).toBe("ZEDU-FEE-003");
      await pay("r3", 20000);
      await call("bursar", "saveDiscount", { pupilId: "p1", yearId, amount: 0 });
      expect(await account()).toMatchObject({ discount: 0, discountReason: "" });
    });

    it("follow a pupil to another class, and can still be paid after they left", async () => {
      await pay("r1", 20000);
      await call("registrar", "movePupil", { pupilId: "p1", classId: b });
      expect(await account()).toMatchObject({ classId: b, active: true, paid: 20000 });
      expect(await refusal(pay("r2", 100))).toBe("ZEDU-FEE-002");
      await call("bursar", "saveFees", { classIds: [b], lines: [{ ...FEES[0], amount: 25000 }] });
      expect(await refusal(pay("r2", 5001))).toBe("ZEDU-FEE-003");
      await call("registrar", "leavePupil", { pupilId: "p1", leftOn: "2026-12-01", reason: "other" });
      expect((await account()).active).toBe(false);
      await pay("r3", 5000);
      expect(await account()).toMatchObject({ active: false, paid: 25000 });
      await call("registrar", "movePupil", { pupilId: "p1", classId: a });
      expect(await account()).toMatchObject({ active: true, classId: a });
    });

    it("write no pupil's name in the organization's audit log", async () => {
      const { paymentId } = await pay("r1", 20000);
      await call("bursar", "saveDiscount", { pupilId: "p1", yearId, amount: 5, reason: "Private reason" });
      await call("bursar", "cancelPayment", { paymentId, reason: "Private reason" });
      const text = JSON.stringify((await getFirestore().collection(`organizations/${ORG}/auditLogs`).get()).docs.map((item) => item.data()));
      expect(text).toContain("CT-R00001");
      expect(text).not.toMatch(/Secretname|Private reason/);
    });
  });

  describe("beside the other applications of the organization", () => {
    const pupils = async () => (await school().collection("pupils").get()).size;
    const extra = async () => {
      await call("registrar", "savePupil", { requestId: "p1", classId: a, pupil: pupil("Kept") });
      await tenant().collection("settings").doc("inventory").set({ tagPrefix: "ZB" });
      await tenant().collection("cis").doc("c1").set({ name: "Laptop" });
      await tenant().collection("stores").doc("shop").collection("products").doc("rice").set({ name: "Rice" });
      await tenant().collection("stores").doc("shop").set({ name: "Shop" });
    };

    it("is not in the export of Assets & Inventory", async () => {
      await extra();
      const paths = (await readInventory(home(), ORG)).map((item) => item.path);
      expect(paths.length).toBe(4);
      expect(paths.filter((path) => path.includes("/schools/"))).toEqual([]);
    });

    it("keeps its pupils when the Assets & Inventory data is deleted", async () => {
      await extra();
      expect(await deleteInventory(home(), ORG, false)).toMatchObject({ everything: true, schools: true });
      expect((await tenant().listCollections()).map((item) => item.id)).toEqual(["schools"]);
      expect((await tenant().get()).get("educore")).toBe(true);
      expect(await pupils()).toBe(1);
    });

    it("keeps its pupils when the POS data is deleted", async () => {
      await extra();
      await tenant().collection("settings").doc("inventory").delete();
      await getFirestore().doc(`organizations/${ORG}/dataDeletions/pos`).set({ status: "scheduled", deleteAfter: Timestamp.fromMillis(Date.now() - 1000) });
      await (runDueDataDeletions as any).run({});
      expect((await getFirestore().doc(`organizations/${ORG}/dataDeletions/pos`).get()).get("status")).toBe("deleted");
      expect((await tenant().collection("stores").get()).size).toBe(0);
      expect(await pupils()).toBe(1);
    });
  });
});
