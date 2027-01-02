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
import { aboutChanged } from "../../functions/src/educore/educore-home";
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
  it("in production answers platform administrators with a role only", async () => {
    const project = process.env.GCLOUD_PROJECT;
    const change = () => ({ classId: a, class: { name: "6e A", subjects: [MATHS, FRENCH] } });
    const yearId = (await school().get()).get("currentYearId");
    await getFirestore().doc("users/owner").set({ displayName: "Name owner" });
    try {
      process.env.GCLOUD_PROJECT = "zebron-2b49f";
      expect(await refusal(call("owner", "saveClass", { yearId, ...change() }))).toBe("ZEDU-ACC-005");
      expect(await refusal(call("zadmin", "saveClass", { yearId, ...change() }))).toBe("ZEDU-ACC-002");
      await getFirestore().doc("users/owner").set({ platformRole: "platform-admin" }, { merge: true });
      expect((await call("owner", "saveClass", { yearId, ...change() })).classId).toBe(a);
    } finally {
      if (project === undefined) delete process.env.GCLOUD_PROJECT;
      else process.env.GCLOUD_PROJECT = project;
    }
  });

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

  describe("the school home", () => {
    const widget = (type: string, extra: Record<string, unknown> = {}) => ({ id: type, type, size: "m", roles: ["owner", "head", "bursar", "registrar", "teacher"], lines: 5, title: { en: "", fr: "" }, ...extra });
    const field = async (name: string) => (await school().get()).get(name);

    it("is arranged by the owner and the head, and never gives more than a block allows", async () => {
      const save = (uid: string, widgets: unknown) => call(uid, "saveHome", { home: { widgets } });
      for (const uid of ["bursar", "registrar", "teacher", "admin", "zadmin"]) expect(await refusal(save(uid, [widget("numbers")])), uid).toBe("ZEDU-ACC-002");
      for (const uid of ["stranger", "gone"]) expect(await refusal(save(uid, [widget("numbers")])), uid).toBe("permission-denied");
      expect(await refusal(save("head", []))).toBe("ZEDU-HOM-001");
      expect(await refusal(save("head", Array.from({ length: 21 }, (_, index) => widget("note", { id: `n${index}`, text: { en: "x" } }))))).toBe("ZEDU-SET-003");
      expect(await field("home")).toBeUndefined();
      await save("head", [widget("results"), widget("note", { text: { fr: "Bonjour" } })]);
      await save("owner", [widget("results")]);
      expect((await field("home")).widgets).toMatchObject([{ type: "results", roles: ["owner", "head"] }]);
      expect(await field("memberUids")).toHaveLength(4);
    });

    it("counts the teachers, also for a school opened before", async () => {
      expect(await field("teacherCount")).toBe(1);
      await call("owner", "saveStaff", { uid: "head", roles: ["head", "teacher"] });
      await call("owner", "saveStaff", { uid: "head", roles: ["head", "teacher"] });
      expect(await field("teacherCount")).toBe(2);
      await call("owner", "removeStaff", { uid: "teacher" });
      await call("owner", "saveStaff", { uid: "head", roles: ["head"] });
      expect(await field("teacherCount")).toBe(0);
      await school().update({ teacherCount: 9 });
      await call("head", "saveHome", { home: { widgets: [widget("numbers")] } });
      expect(await field("teacherCount")).toBe(0);
    });

    it("shows the motto and photo of the page About our school", async () => {
      const view = (motto: string) => ({ tabs: [{ sections: [{ id: "motto", content: { text: { en: motto, fr: "" } } }, { id: "photos", content: { photos: [{ file: "photos__1.jpeg" }] } }, { id: "schoolrules", kind: "list", rules: true, content: { text: { en: `${motto} hard\nBe on time`, fr: "" } } }] }] });
      await getFirestore().doc(`organizations/${ORG}/aboutViews/staff`).set(view("Work"));
      await call("head", "saveHome", { home: { widgets: [widget("welcome")] } });
      expect(await field("about")).toEqual({ motto: { en: "Work", fr: "" }, photo: "photos__1.jpeg", rules: { en: "Work hard\nBe on time", fr: "" }, rulesSection: "schoolrules" });
      // A school opened after the page was written has them at once.
      const { schoolId } = await call("owner", "createSchool", { requestId: "second", school: { name: "Second", town: "", language: "en", numberPrefix: "SEC" }, year: YEAR });
      expect((await school().parent.doc(schoolId).get()).get("about.rules.en")).toBe("Work hard\nBe on time");
      await school().parent.doc(schoolId).delete();
      await aboutChanged(ORG, view("Effort"));
      expect(await field("about")).toMatchObject({ motto: { en: "Effort" }, rules: { en: "Effort hard\nBe on time" } });
      await aboutChanged(ORG, { tabs: [] });
      expect(await field("about")).toEqual({ motto: { en: "", fr: "" }, photo: "", rules: { en: "", fr: "" }, rulesSection: "" });
      // An organization without a school, or that does not exist, is no error.
      await aboutChanged(OTHER, view("x"));
      await aboutChanged("nobody", view("x"));
    });

    it("adds up the fees for those who see them, once an hour at most", async () => {
      const yearId = await field("currentYearId");
      const sum = () => read(`summaries/fees_${yearId}`);
      for (const uid of ["registrar", "teacher", "admin"]) expect(await refusal(call(uid, "sumFees")), uid).toBe("ZEDU-ACC-002");
      await call("bursar", "saveFees", { classIds: [a], lines: [{ en: "All", fr: "", amount: 50000, dueOn: "2026-09-10" }] });
      for (const [id, classId] of [["p1", a], ["p2", a], ["p3", b], ["p4", a]]) await call("registrar", "savePupil", { requestId: id, classId, pupil: pupil(id) });
      await call("registrar", "leavePupil", { pupilId: "p4", leftOn: "2026-12-01", reason: "other" });
      await call("bursar", "recordPayment", { requestId: "r1", pupilId: "p1", yearId, payment: { amount: 20000, method: "cash", reference: "" } });
      await call("bursar", "sumFees");
      const first = await sum();
      expect(first).toMatchObject({ due: 100000, paid: 20000, left: 80000, late: 80000, pupils: 2, owing: 2, withoutList: 1 });
      await call("bursar", "recordPayment", { requestId: "r2", pupilId: "p2", yearId, payment: { amount: 50000, method: "cash", reference: "" } });
      await call("head", "sumFees");
      expect(await sum()).toEqual(first);
      await school().collection("summaries").doc(`fees_${yearId}`).update({ at: Timestamp.fromMillis(Date.now() - 3_700_000) });
      await call("owner", "sumFees");
      expect(await sum()).toMatchObject({ paid: 70000, left: 30000, owing: 1 });
    });
  });

  describe("marks", () => {
    let term = "";
    let yearId = "";
    const marksId = (subjectId: string, classId = a) => `marks/${classId}_${term}_${subjectId}`;
    const save = (uid: string, subjectId: string, marks: Record<string, Record<string, unknown>>, classId = a) => call(uid, "saveMarks", { classId, termId: term, subjectId, marks });
    const close = (uid = "head", extra: Record<string, unknown> = {}) => call(uid, "closeTerm", { classId: a, termId: term, ...extra });
    beforeEach(async () => {
      yearId = (await school().get()).get("currentYearId");
      term = (await read(`years/${yearId}`)).terms[0].id;
      for (const [id, name] of [["p1", "Secretname"], ["p2", "Second"]]) await call("registrar", "savePupil", { requestId: id, classId: a, pupil: pupil(name) });
    });

    it("are entered by the owner, the head, and a teacher in their own subjects", async () => {
      const row = { p1: { tests: 12 } };
      for (const uid of ["owner", "head", "teacher"]) await save(uid, "start-1", row);
      for (const uid of ["bursar", "registrar", "admin"]) expect(await refusal(save(uid, "start-1", row)), uid).toBe("ZEDU-ACC-002");
      expect(await refusal(save("teacher", "start-2", row))).toBe("ZEDU-ACC-002");
      expect(await refusal(save("teacher", "start-1", row, b))).toBe("ZEDU-ACC-002");
      // Not a subject of that class.
      expect(await refusal(save("head", "start-2", row, b))).toBe("ZEDU-SET-002");
      for (const op of ["closeTerm", "reopenTerm"]) for (const uid of ["teacher", "bursar", "registrar"]) expect(await refusal(call(uid, op, { classId: a, termId: term, reason: "x" })), `${uid} ${op}`).toBe("ZEDU-ACC-002");
      expect(await refusal(call("teacher", "saveParts", { parts: [{ en: "All", weight: 1 }] }))).toBe("ZEDU-ACC-002");
    });

    it("keep the work of two people at the same moment, and take a mark away", async () => {
      await Promise.all([save("teacher", "start-1", { p1: { tests: 12.5 } }), save("head", "start-1", { p2: { tests: "abs" } }), save("owner", "start-1", { p1: { exam: 0 } })]);
      expect(await read(marksId("start-1"))).toMatchObject({ key: `${a}_start-1`, termId: term, marks: { p1: { tests: 12.5, exam: 0 }, p2: { tests: "abs" } } });
      await save("teacher", "start-1", { p1: { tests: null } });
      expect((await read(marksId("start-1"))).marks).toEqual({ p1: { exam: 0 }, p2: { tests: "abs" } });
    });

    it("refuse what cannot be a mark, an unknown part, and a pupil of another class", async () => {
      for (const mark of [-1, 20.5, "12", "x", {}, true]) expect(await refusal(save("teacher", "start-1", { p1: { tests: mark } })), String(mark)).toBe("ZEDU-MRK-001");
      expect(await refusal(save("teacher", "start-1", {}))).toBe("ZEDU-MRK-001");
      expect(await refusal(save("teacher", "start-1", { p1: { other: 5 } }))).toBe("ZEDU-MRK-007");
      await call("registrar", "movePupil", { pupilId: "p2", classId: b });
      expect(await refusal(save("teacher", "start-1", { p1: { tests: 5 }, p2: { tests: 5 } }))).toBe("ZEDU-MRK-005");
      expect(await read(marksId("start-1"))).toBeUndefined();
    });

    it("are final when the term is closed, and open again with a reason", async () => {
      expect(await refusal(close())).toBe("ZEDU-MRK-004");
      await save("head", "start-1", { p1: { tests: 10, exam: 15 }, p2: { tests: 8, exam: 8 } });
      await save("head", "start-2", { p1: { tests: 12, exam: 12 }, p2: { tests: 14 } });
      expect(await refusal(close())).toBe("ZEDU-MRK-003");
      await close("head", { anyway: true });
      const results = await read(`classResults/${a}_${term}`);
      expect(results).toMatchObject({ className: "6e A", missing: 1, scale: { max: 20 } });
      // 6e A: maths counts 5, French 4. p1: maths 3 + 10.5 = 13.5, French 12, so (67.5 + 48) / 9 = 12.83.
      expect(results.pupils.find((item: Result) => item.id === "p1").average).toBe(12.83);
      expect(await read(`classTerms/${a}_${term}`)).toMatchObject({ closed: true, classId: a });
      expect(await refusal(save("owner", "start-1", { p1: { tests: 20 } }))).toBe("ZEDU-MRK-002");
      expect(await refusal(close())).toBe("ZEDU-MRK-002");

      // A coefficient changed later does not change what was closed.
      await call("head", "saveClass", { classId: a, class: { name: "6e A", subjects: [{ ...MATHS, coefficient: 1 }, FRENCH] } });
      expect((await read(`classResults/${a}_${term}`)).pupils.find((item: Result) => item.id === "p1").average).toBe(12.83);

      const again = (reason: string) => call("head", "reopenTerm", { classId: a, termId: term, reason });
      expect(await refusal(again(" "))).toBe("ZEDU-MRK-001");
      await again("A mark was wrong");
      expect(await refusal(again("Twice"))).toBe("ZEDU-MRK-006");
      expect(await read(`classResults/${a}_${term}`)).toBeUndefined();
      await save("teacher", "start-1", { p1: { tests: 11 } });
    });

    it("are summed up for the school home with every closing and opening", async () => {
      const sums = () => read(`summaries/results_${yearId}_${term}`);
      await call("registrar", "savePupil", { requestId: "q1", classId: b, pupil: pupil("Other") });
      await save("head", "start-1", { p1: { tests: 10, exam: 10 }, p2: { tests: 8, exam: 8 } });
      await save("head", "start-1", { q1: { tests: 20, exam: 20 } }, b);
      await close("head", { anyway: true });
      expect((await sums()).classes).toEqual({ [a]: { average: 9, highest: 10, lowest: 8, ranked: 2, passed: 1, points: 1800 } });
      // A term closed before there were sums: the next closing takes both classes.
      await school().collection("summaries").doc(`results_${yearId}_${term}`).delete();
      await call("head", "closeTerm", { classId: b, termId: term });
      expect(Object.keys((await sums()).classes).sort()).toEqual([a, b].sort());
      const both = await sums();
      await school().collection("summaries").doc(`results_${yearId}_${term}`).delete();
      for (const uid of ["bursar", "registrar", "teacher"]) expect(await refusal(call(uid, "sumResults", { yearId, termId: term })), uid).toBe("ZEDU-ACC-002");
      await call("owner", "sumResults", { yearId, termId: term });
      expect((await sums()).classes).toEqual(both.classes);
      await call("head", "reopenTerm", { classId: a, termId: term, reason: "A mark was wrong" });
      expect(Object.keys((await sums()).classes)).toEqual([b]);
    });

    it("never slip in while the term is being closed", async () => {
      for (const subject of ["start-1", "start-2"]) await save("head", subject, { p1: { tests: 10, exam: 10 }, p2: { tests: 10, exam: 10 } });
      const [saved] = await Promise.allSettled([save("teacher", "start-1", { p1: { tests: 20, exam: 20 } }), close()]);
      const kept = (await read(`classResults/${a}_${term}`)).pupils.find((item: Result) => item.id === "p1").subjects[0].average;
      const stored = (await read(marksId("start-1"))).marks.p1.tests;
      expect([kept, stored]).toEqual(saved.status === "fulfilled" ? [20, 20] : [10, 10]);
    });

    it("protect the term, the highest mark and what a part is", async () => {
      const parts = [{ id: "tests", en: "Sequence 1", fr: "Séquence 1", weight: 1 }, { en: "", fr: "Séquence 2", weight: 1 }];
      await call("head", "saveParts", { parts });
      expect((await school().get()).get("markParts")).toMatchObject([{ id: "tests", weight: 1 }, { fr: "Séquence 2" }]);
      expect(await refusal(call("head", "saveParts", { parts: [] }))).toBe("ZEDU-SET-001");
      expect(await refusal(call("head", "saveParts", { parts: [{ en: "A", weight: 0 }] }))).toBe("ZEDU-SET-001");
      const scale = (await school().get()).get("scale");
      const wider = { ...scale, max: 100, pass: 50 };
      await call("head", "saveScale", { scale: wider });
      await call("head", "saveScale", { scale });
      await save("teacher", "start-1", { p1: { tests: 10 } });
      expect(await refusal(call("head", "saveScale", { scale: wider }))).toBe("ZEDU-SET-007");
      await call("head", "saveScale", { scale: { ...scale, pass: 12 } });
      expect(await refusal(call("head", "saveYear", { yearId, year: { ...YEAR, terms: [{ en: "New", fr: "", startsOn: "2026-09-07", endsOn: "2026-12-18" }] } }))).toBe("ZEDU-SET-006");
      await call("head", "saveYear", { yearId, year: { ...YEAR, terms: [{ ...YEAR.terms[0], id: term, en: "Term one" }] } });
    });

    it("are open to a teacher for exactly the subjects they teach now", async () => {
      const keys = async () => [...(await read("staff/teacher")).markKeys].sort();
      const of = (...pairs: string[][]) => pairs.map(([classId, subject]) => `${classId}_${subject}`).sort();
      expect(await keys()).toEqual(of([a, "start-1"]));
      // The whole class (primary school), then a subject more in that class.
      await call("head", "saveStaff", { uid: "teacher", roles: ["teacher"], teaching: [{ classId: a, subjectIds: [] }, { classId: b, subjectIds: ["start-1"] }] });
      expect(await keys()).toEqual(of([a, "start-1"], [a, "start-2"], [b, "start-1"]));
      await call("head", "saveClass", { classId: a, class: { name: "6e A", subjects: [FRENCH, { subjectId: "start-3", coefficient: 3 }] } });
      expect(await keys()).toEqual(of([a, "start-2"], [a, "start-3"], [b, "start-1"]));
      await call("owner", "deleteClass", { classId: b });
      expect(await keys()).toEqual(of([a, "start-2"], [a, "start-3"]));
      await save("teacher", "start-3", { p1: { tests: 9 } });
      await call("head", "saveStaff", { uid: "teacher", roles: ["registrar"] });
      expect(await keys()).toEqual([]);
    });

    describe("and report cards", () => {
      const place = () => ({ classId: a, termId: term });
      const card = (pupilId: string, version: number) => read(`reportCards/${a}_${term}_${pupilId}_${version}`);
      const publish = (uid = "head", extra: Record<string, unknown> = {}) => call(uid, "publishCards", { ...place(), ...extra });
      const comment = (comments: Record<string, unknown>, uid = "head") => call(uid, "saveComments", { ...place(), comments });
      beforeEach(async () => {
        await save("head", "start-1", { p1: { tests: 10, exam: 15 }, p2: { tests: 8, exam: 8 } });
        await save("head", "start-2", { p1: { tests: 12, exam: 12 }, p2: { tests: "abs" } });
      });

      it("take a teacher's remark with or without marks, and never lose a mark for it", async () => {
        const remark = (remarks: Record<string, unknown>, uid = "teacher", subjectId = "start-1") => call(uid, "saveMarks", { ...place(), subjectId, remarks });
        await remark({ p1: "  Good   work ", p2: "x".repeat(90) });
        const saved = await read(marksId("start-1"));
        expect(saved.marks).toEqual({ p1: { tests: 10, exam: 15 }, p2: { tests: 8, exam: 8 } });
        expect(saved.remarks).toEqual({ p1: "Good work", p2: "x".repeat(60) });
        await remark({ p2: "" });
        expect((await read(marksId("start-1"))).remarks).toEqual({ p1: "Good work" });
        await save("teacher", "start-1", { p1: { tests: 11 } });
        expect(await read(marksId("start-1"))).toMatchObject({ marks: { p1: { tests: 11, exam: 15 } }, remarks: { p1: "Good work" } });
        expect(await refusal(remark({ p1: "x" }, "teacher", "start-2"))).toBe("ZEDU-ACC-002");
        expect(await refusal(remark({ nobody: "x" }))).toBe("ZEDU-MRK-005");
        await close("head", { anyway: true });
        expect(await refusal(remark({ p1: "Later" }))).toBe("ZEDU-MRK-002");
      });

      it("are for the owner and the head, once the term is closed", async () => {
        expect(await refusal(publish())).toBe("ZEDU-MRK-006");
        expect(await refusal(comment({ p1: "x" }))).toBe("ZEDU-MRK-006");
        await close("head", { anyway: true });
        for (const uid of ["teacher", "bursar", "registrar", "admin"]) {
          for (const run of [() => publish(uid), () => publish(uid, { preview: true }), () => comment({ p1: "x" }, uid)]) expect(await refusal(run()), uid).toBe("ZEDU-ACC-002");
        }
        expect(await refusal(comment({}))).toBe("ZEDU-CRD-001");
        expect(await refusal(comment({ nobody: "x" }))).toBe("ZEDU-CRD-001");
      });

      it("hold all they print, and a preview keeps nothing", async () => {
        await call("registrar", "savePupil", { pupilId: "p1", pupil: pupil("Secretname", { number: (await read("pupils/p1")).number, birthDate: "2014-05-02", sex: "F" }) });
        await call("teacher", "saveMarks", { ...place(), subjectId: "start-1", remarks: { p1: "Good work" } });
        await close("head", { anyway: true });
        await comment({ p1: "Well done", p2: "Must work" });
        const { cards } = await publish("head", { preview: true });
        expect(cards).toHaveLength(2);
        expect((await school().collection("reportCards").get()).size).toBe(0);
        expect((await publish()).version).toBe(1);
        const saved = await card("p1", 1);
        expect(saved).toMatchObject({
          key: `${a}_${term}_1`, version: 1, replaces: null, className: "6e A", school: { name: "Collège Test", language: "fr" }, term: { fr: "1er trimestre" },
          pupil: { name: "Secretname Test", birthDate: "2014-05-02", sex: "F" }, average: 12.83, rank: 1, ranked: 2, comment: "Well done",
        });
        expect(saved.subjects[0]).toMatchObject({ marks: [10, 15], average: 13.5, coefficient: 5, remark: "Good work" });
        expect((await card("p2", 1)).subjects[1]).toMatchObject({ marks: ["abs", null], average: null, rank: 0 });
        const { at: _at, ...kept } = saved;
        expect(cards.find((item: Result) => item.pupilId === "p1")).toEqual(kept);
      });

      it("never change once published: a correction makes a new version", async () => {
        await close("head", { anyway: true });
        await publish();
        const first = await card("p1", 1);
        expect(await refusal(publish())).toBe("ZEDU-CRD-002");

        await call("head", "reopenTerm", { ...place(), reason: "A mark was wrong" });
        expect(await refusal(publish())).toBe("ZEDU-MRK-006");
        await save("head", "start-1", { p1: { exam: 20 } });
        await call("head", "saveSchool", { school: { ...DETAILS.school, name: "Another name" } });
        await close("head", { anyway: true });
        expect((await read(`classTerms/${a}_${term}`)).cards.version).toBe(1);
        expect((await publish("owner")).version).toBe(2);
        expect(await card("p1", 1)).toEqual(first);
        expect(await card("p1", 2)).toMatchObject({ replaces: { version: 1, on: first.publishedOn }, school: { name: "Another name" }, subjects: [{ average: 17 }, {}] });

        // A comment changed later is a correction too.
        await comment({ p1: "Better" });
        await Promise.allSettled([publish(), publish("owner")]);
        expect((await read(`classTerms/${a}_${term}`)).cards.version).toBe(3);
        expect((await card("p1", 2)).comment).toBe("");
        expect((await school().collection("reportCards").get()).size).toBe(6);
      });

      it("are named in the audit log by class and version only", async () => {
        await call("teacher", "saveMarks", { ...place(), subjectId: "start-1", remarks: { p1: "Private remark" } });
        await close("head", { anyway: true });
        await comment({ p1: "Private comment" });
        await publish();
        const log = JSON.stringify((await getFirestore().collection(`organizations/${ORG}/auditLogs`).get()).docs.map((item) => item.data()));
        expect(log).not.toMatch(/Secretname|Private/);
      });
    });

    it("write no pupil's name and no mark in the organization's audit log", async () => {
      await save("teacher", "start-1", { p1: { tests: 13.37 } });
      await save("teacher", "start-1", { p1: { tests: 14.41 } });
      await close("head", { anyway: true });
      await call("head", "reopenTerm", { classId: a, termId: term, reason: "Private reason" });
      const text = JSON.stringify((await getFirestore().collection(`organizations/${ORG}/auditLogs`).get()).docs.map((item) => item.data()));
      expect(text).not.toMatch(/Secretname|Private reason|13\.37|14\.41/);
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
