/**
 * Zebron EduCore (ZEB-EDU-ARC-002 phases B, C, E and part of F): the calendar,
 * announcements, clubs and library, and what parents and pupils can read, with
 * the real functions against the Firestore emulator. Invented pupils only.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/educore-portal.test.ts"
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const files = new Map<string, Buffer>();
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/storage/index.js", () => ({
  getStorage: () => ({
    bucket: () => ({
      file: (path: string) => ({ save: async (bytes: Buffer) => void files.set(path, bytes), delete: async () => void files.delete(path), download: async () => [files.get(path)] }),
      deleteFiles: async () => undefined, getFiles: async () => [[]],
    }),
  }),
}));

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { educoreAction } from "../../functions/src/educore/educore-action";
import { educorePortal } from "../../functions/src/educore/educore-portal";
import { addDays } from "../../functions/src/educore/educore-portal-core";
import { today } from "../../functions/src/educore/educore-store";
import { syncPosTenant } from "../../functions/src/pos-tenants";

const ORG = "org_portal";
const SCHOOL = "school1";
type Result = Record<string, any>;
const call = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (educoreAction as any).run({ auth: { uid, token: { name: uid } }, data: { organizationId: ORG, schoolId: SCHOOL, op, ...data }, rawRequest: {} }) as Promise<Result>;
const portal = (uid: string, op: string, data: Record<string, unknown> = {}) =>
  (educorePortal as any).run({ auth: { uid, token: { name: `Name ${uid}`, email: `${uid}@example.test` } }, data: { op, ...data }, rawRequest: {} }) as Promise<Result>;
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.details?.id ?? error?.code ?? error);
  }
  throw new Error("Expected a refusal");
}
const home = () => getFirestore("zebron-pos");
const school = () => home().doc(`tenants/${ORG}/schools/${SCHOOL}`);
const day = today();
const MATHS = { subjectId: "start-1", coefficient: 5 };
const text = (en: string, fr = "") => ({ en, fr });
const PORTALS = { parents: true, pupils: true, rank: false, extremes: false, contact: text("Office, 8 h"), pay: text("At the office"), care: text("Speak to the head") };
let yearId = "";
let term = "";
let a = "";
let b = "";

/** An invitation for a new parent of a pupil. */
async function invite(pupilId: string, kind = "parent", requestId = `g_${Math.random().toString(36).slice(2)}`): Promise<{ guardianId: string; code: string; number: string }> {
  const { guardianId } = await call("registrar", "saveGuardian", { requestId, pupilId, guardian: { kind, name: "Invented Parent", relation: "mother", phone: "600000000" } });
  return { guardianId, ...(await call("registrar", "inviteGuardian", { guardianId })) } as any;
}
/** A parent whose link works. */
async function linked(uid: string, pupilId: string, kind = "parent"): Promise<{ key: string; guardianId: string }> {
  const { guardianId, code, number } = await invite(pupilId, kind);
  const { key } = await portal(uid, "link", { code, number });
  expect((await call("registrar", "confirmLinks", { guardianIds: [guardianId] })).confirmed).toBe(1);
  return { key, guardianId };
}

describe("EduCore: school life and portals", () => {
  beforeAll(async () => {
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
    const db = getFirestore();
    for (const database of [db, home()]) await Promise.all((await database.listCollections()).map((collection) => database.recursiveDelete(collection)));
    const member = (uid: string, role: string) => Promise.all([
      db.doc(`organizationMemberships/${uid}_${ORG}`).set({ userId: uid, organizationId: ORG, role, active: true }), db.doc(`users/${uid}`).set({ displayName: `Name ${uid}` }),
    ]);
    await Promise.all([
      db.doc(`organizations/${ORG}`).set({ name: ORG, status: "active", active: true, country: "CM" }), db.doc(`organizations/${ORG}/applications/educore`).set({ status: "active" }),
      member("owner", "org_owner"), ...["head", "bursar", "registrar", "teacher", "coach"].map((uid) => member(uid, "org_member")),
    ]);
    await syncPosTenant(ORG);
    const year = { name: "This year", startsOn: addDays(day, -100), endsOn: addDays(day, 200), terms: [{ en: "First term", fr: "1er trimestre", startsOn: addDays(day, -100), endsOn: addDays(day, 50) }] };
    await call("owner", "createSchool", { requestId: SCHOOL, year, school: { name: "Collège Test", town: "Douala", language: "fr", numberPrefix: "ct" } });
    yearId = (await school().get()).get("currentYearId");
    term = (await school().collection("years").doc(yearId).get()).get("terms")[0].id;
    a = (await call("owner", "saveClass", { yearId, class: { name: "1ère A", subjects: [MATHS] } })).classId;
    b = (await call("owner", "saveClass", { yearId, class: { name: "1ère B", subjects: [MATHS] } })).classId;
    for (const role of ["head", "bursar", "registrar"]) await call("owner", "saveStaff", { uid: role, roles: [role] });
    for (const uid of ["teacher", "coach"]) await call("head", "saveStaff", { uid, roles: ["teacher"], teaching: [{ classId: a, subjectIds: [] }] });
    const old = addDays(day, -17 * 366);
    for (const [pupilId, classId, birthDate] of [["ada", a, old], ["ben", a, addDays(day, -12 * 366)], ["cleo", b, old]]) {
      await call("registrar", "savePupil", { requestId: pupilId, classId, pupil: { lastName: pupilId.toUpperCase(), firstName: "Invented", birthDate } });
    }
  }, 60_000);
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  it("only the office writes the calendar, announcements, clubs and library", async () => {
    const event = { en: "Sports day", fr: "", from: addDays(day, 3), kind: "sport", start: "08:00", end: "12:00", families: true };
    for (const [op, data] of [
      ["saveHours", { yearId, week: [null, null, null, null, null, { open: "08:00", close: "12:00" }, null] }], ["saveDate", { yearId, requestId: "e1", item: event }],
      ["saveAnnouncement", { requestId: "n1", announcement: { title: text("Hello"), until: day } }], ["saveClub", { requestId: "k1", club: text("Chess") }], ["saveBook", { requestId: "b1", book: text("Book") }],
    ] as const) for (const uid of ["bursar", "teacher"]) expect(await refusal(call(uid, op, data)), `${uid} ${op}`).toBe("ZEDU-ACC-002");
    await call("registrar", "saveDate", { yearId, requestId: "e1", item: event });
    await call("registrar", "saveDate", { yearId, requestId: "e2", item: { ...event, en: "Staff meeting", families: false } });
    await call("registrar", "saveDate", { yearId, itemId: "e1", item: { ...event, en: "Big sports day" } });
    expect(await refusal(call("head", "saveDate", { yearId, requestId: "e3", item: { ...event, from: addDays(day, 900) } }))).toBe("ZEDU-NEW-001");
    const off = [{ en: "Holiday", fr: "Férié", from: addDays(day, 5) }, { en: "Too late", fr: "", from: addDays(day, 400) }];
    expect(await call("head", "addDaysOff", { yearId, items: off })).toEqual({ added: 1 });
    expect(await call("head", "addDaysOff", { yearId, items: off })).toEqual({ added: 0 });
    const calendar = (await school().collection("calendar").doc(yearId).get()).data() as Result;
    expect(calendar["events"].map((item: Result) => item["en"]).sort()).toEqual(["Big sports day", "Staff meeting"]);
    await call("head", "saveDate", { yearId, list: "daysOff", itemId: calendar["daysOff"][0].id, remove: true });
    expect((await school().collection("calendar").doc(yearId).get()).get("daysOff")).toEqual([]);
  });

  it("keeps a club to its places, and lets the person in charge keep the list", async () => {
    const { clubId } = await call("head", "saveClub", { requestId: "chess", club: { ...text("Chess"), kind: "other", places: 1 }, leaderUid: "coach" });
    const number = async (pupilId: string) => (await school().collection("pupils").doc(pupilId).get()).get("number");
    expect((await call("coach", "changeMember", { clubId, number: String(await number("ada")).toLowerCase() })).members).toMatchObject([{ id: "ada", className: "1ère A" }]);
    expect(await refusal(call("coach", "changeMember", { clubId, number: await number("ben") }))).toBe("ZEDU-NEW-003");
    expect(await refusal(call("coach", "changeMember", { clubId, number: "CT999" }))).toBe("ZEDU-NEW-002");
    expect(await refusal(call("teacher", "clubMembers", { clubId }))).toBe("ZEDU-ACC-002");
    expect((await school().collection("clubs").doc(clubId).get()).get("memberCount")).toBe(1);
  });

  it("opens nothing before the school has switched the portal on and confirmed the link", async () => {
    const { guardianId, code, number } = await invite("ada");
    expect(JSON.stringify((await school().collection("guardians").doc(guardianId).get()).data())).not.toContain(code);
    expect(await refusal(portal("mum", "link", { code, number: "CT000" }))).toBe("ZEDU-POR-002");
    const { key } = await portal("mum", "link", { code: code.toLowerCase().replace(/-/g, " "), number });
    expect(await refusal(portal("dad", "link", { code, number }))).toBe("ZEDU-POR-002");
    expect(await refusal(portal("mum", "home", { key }))).toBe("ZEDU-POR-005");
    const [waiting] = (await portal("mum", "people"))["people"];
    expect(waiting).toMatchObject({ key, name: "", className: "", problem: { id: "ZEDU-POR-005" } });
    expect((await call("registrar", "waitingLinks"))["links"]).toMatchObject([{ id: guardianId, accountEmail: "mum@example.test", pupilName: "ADA Invented" }]);
    for (const uid of ["bursar", "teacher"]) expect(await refusal(call(uid, "confirmLinks", { guardianIds: [guardianId] }))).toBe("ZEDU-ACC-002");
    await call("registrar", "confirmLinks", { guardianIds: [guardianId] });
    expect(await refusal(portal("mum", "home", { key }))).toBe("ZEDU-POR-006");
    expect(await refusal(call("registrar", "savePortals", { portals: PORTALS }))).toBe("ZEDU-ACC-002");
    expect(await refusal(call("head", "savePortals", { portals: { ...PORTALS, contact: text("") } }))).toBe("ZEDU-POR-001");
    await call("head", "savePortals", { portals: PORTALS });
    const page = await portal("mum", "home", { key });
    expect(page).toMatchObject({ kind: "parent", name: "ADA Invented", className: "1ère A", card: null, fees: null, newsCount: 0 });
    expect(page["dates"].map((item: Result) => item["en"])).toEqual(["Big sports day", "First term ends"]);
    expect(JSON.stringify(page).length).toBeLessThan(10_000);
  });

  it("gives a parent nothing of another child, and another account nothing at all", async () => {
    const { key, guardianId } = await linked("dad", "ben");
    expect((await portal("dad", "home", { key }))["name"]).toBe("BEN Invented");
    const parts = key.split("/");
    for (const uid of ["mum", "stranger"]) expect(await refusal(portal(uid, "home", { key }))).toBe("ZEDU-SET-002");
    for (const guess of ["", "x", `${parts[0]}/${parts[1]}/nobody`, `other/${parts[1]}/${guardianId}`, `${parts[0]}/${parts[1]}/../ben`]) expect(await refusal(portal("dad", "home", { key: guess })), guess).toBe("ZEDU-SET-002");
    expect(await refusal(portal("dad", "toString", { key }))).toBe("invalid-argument");
    // Nobody in the portal learns who else is linked.
    const other = await linked("aunt", "ben");
    expect(JSON.stringify(await portal("aunt", "home", { key: other.key }))).not.toMatch(/dad|Invented Parent|600000000/);
  });

  it("stops after five wrong codes in an hour", async () => {
    for (let index = 0; index < 5; index++) expect(await refusal(portal("guesser", "link", { code: `AAAA-BBBB-CCC${index + 2}`, number: "CT001" }))).toBe("ZEDU-POR-002");
    const { code, number } = await invite("cleo");
    expect(await refusal(portal("guesser", "link", { code, number }))).toBe("ZEDU-POR-003");
    await portal("carer", "link", { code, number });
  });

  it("shows marks only on published cards, and only after Show to parents", async () => {
    const { key } = (await portal("mum", "people"))["people"][0];
    await call("teacher", "saveMarks", { classId: a, termId: term, subjectId: "start-1", marks: { ada: { tests: 15, exam: 12 }, ben: { tests: 9, exam: 8 } } });
    const none = async () => expect((await portal("mum", "cards", { key }))["cards"]).toEqual([]);
    await none();
    await call("head", "closeTerm", { classId: a, termId: term });
    expect(await refusal(call("head", "showCards", { classId: a, termId: term, show: true }))).toBe("ZEDU-POR-009");
    await call("head", "publishCards", { classId: a, termId: term });
    await none();
    expect(await refusal(call("registrar", "showCards", { classId: a, termId: term, show: true }))).toBe("ZEDU-ACC-002");
    await call("head", "showCards", { classId: a, termId: term, show: true });
    const [card, ...more] = (await portal("mum", "cards", { key }))["cards"];
    expect(more).toEqual([]);
    expect(card).toMatchObject({ average: 12.9, rank: 0, ranked: 0, highest: null, lowest: null, classAverage: null, pupil: { name: "ADA Invented" } });
    expect(card["subjects"][0]).toMatchObject({ rank: 0, classAverage: null });
    expect(JSON.stringify(card)).not.toMatch(/BEN|ben/);
    await call("head", "savePortals", { portals: { ...PORTALS, rank: true } });
    expect((await portal("mum", "home", { key }))["card"]).toMatchObject({ average: 12.9, rank: 1, ranked: 2, classAverage: null });
    // A correction waits until the head shows it: parents keep the version they know.
    await call("head", "saveComments", { classId: a, termId: term, comments: { ada: "Very good" } });
    await call("head", "publishCards", { classId: a, termId: term });
    expect((await portal("mum", "cards", { key }))["cards"]).toMatchObject([{ version: 1, comment: "" }]);
    await call("head", "showCards", { classId: a, termId: term, show: true });
    expect((await portal("mum", "cards", { key }))["cards"]).toMatchObject([{ version: 2, comment: "Very good" }]);
  });

  it("shows a parent what is owed, and never who paid", async () => {
    const { key, } = (await portal("mum", "people"))["people"][0];
    await call("bursar", "saveFees", { classIds: [a], lines: [{ en: "First", fr: "", amount: 40000, dueOn: addDays(day, -10) }, { en: "Second", fr: "", amount: 60000, dueOn: addDays(day, 30) }] });
    await call("bursar", "recordPayment", { requestId: "pay1", pupilId: "ada", yearId, payment: { amount: 15000, method: "cash", reference: "Uncle Secret" } });
    const page = await portal("mum", "fees", { key });
    expect(page["fees"]).toMatchObject({ due: 100000, paid: 15000, left: 85000, late: 25000, lateSince: addDays(day, -10) });
    expect(page["fees"]["lines"].map((line: Result) => line["left"])).toEqual([25000, 60000]);
    expect(page["receipts"]).toMatchObject([{ amount: 15000, day, method: "cash", cancelled: false }]);
    expect(JSON.stringify(page)).not.toMatch(/Secret|bursar/i);
  });

  it("keeps announcements to their classes and days, and library files to their readers", async () => {
    const { key } = (await portal("mum", "people"))["people"][0];
    const say = (id: string, extra: Result) => call("registrar", "saveAnnouncement", { requestId: id, announcement: { title: text(id), until: addDays(day, 5), parents: true, ...extra } });
    await Promise.all([say("everyone", { important: true }), say("classA", { classIds: [a] }), say("classB", { classIds: [b] }), say("staffOnly", { parents: false, roles: ["teacher"] }), say("later", { from: addDays(day, 2) })]);
    expect((await portal("mum", "news", { key }))["news"].map((item: Result) => item["id"]).sort()).toEqual(["classA", "everyone"]);
    expect((await school().collection("announcements").doc("staffOnly").get()).get("audience")).toEqual(["owner", "head", "teacher"]);
    const pdf = `data:application/pdf;base64,${Buffer.from("%PDF-1.7 invented").toString("base64")}`;
    expect(await refusal(call("head", "saveBook", { requestId: "bad", book: text("Bad"), file: pdf.replace("JVBER", "AAAAA") }))).toBe("ZEDU-NEW-004");
    await call("head", "saveBook", { requestId: "open", book: { ...text("Past paper"), shelf: "past_paper", families: true, classIds: [a] }, file: pdf });
    await call("head", "saveBook", { requestId: "other", book: { ...text("Of class B"), families: true, classIds: [b] }, file: pdf });
    await call("head", "saveBook", { requestId: "staff", book: text("For staff"), file: pdf });
    expect((await portal("mum", "library", { key }))["books"]).toMatchObject([{ id: "open", file: true }]);
    expect(Buffer.from((await portal("mum", "file", { key, bookId: "open" }))["pdf"], "base64").toString()).toContain("invented");
    for (const bookId of ["other", "staff", "none"]) expect(await refusal(portal("mum", "file", { key, bookId })), bookId).toBe("ZEDU-SET-002");
    expect((await portal("mum", "clubs", { key }))["clubs"]).toMatchObject([{ en: "Chess", mine: true, free: 0 }]);
  });

  it("gives a pupil an account from 16 years, with the agreement of a guardian, and without fees", async () => {
    expect(await refusal(call("registrar", "saveGuardian", { requestId: "young", pupilId: "ben", guardian: { kind: "pupil" } }))).toBe("ZEDU-POR-007");
    const { key, guardianId } = await linked("ada_self", "ada", "pupil");
    expect(await refusal(portal("ada_self", "home", { key }))).toBe("ZEDU-POR-008");
    const parent = (await portal("mum", "people"))["people"][0].key;
    expect((await portal("mum", "home", { key: parent }))["pupilAccount"]).toEqual({ agreed: false });
    expect(await refusal(portal("ada_self", "agree", { key, agreed: true }))).toBe("ZEDU-POR-008");
    await portal("mum", "agree", { key: parent, agreed: true });
    expect(await portal("ada_self", "home", { key })).toMatchObject({ kind: "pupil", fees: null, card: { average: 12.9 } });
    expect(await refusal(portal("ada_self", "fees", { key }))).toBe("ZEDU-POR-011");
    await portal("mum", "agree", { key: parent, agreed: false });
    expect(await refusal(portal("ada_self", "home", { key }))).toBe("ZEDU-POR-008");
    await call("registrar", "recordAgreement", { guardianId, agreed: true });
    expect((await portal("ada_self", "home", { key }))["name"]).toBe("ADA Invented");
    await call("head", "savePortals", { portals: { ...PORTALS, pupils: false } });
    expect(await refusal(portal("ada_self", "home", { key }))).toBe("ZEDU-POR-006");
    await call("head", "savePortals", { portals: PORTALS });
  });

  it("limits and stops a link at once: only the owner and the head", async () => {
    const key = (await portal("mum", "people"))["people"][0].key;
    const guardianId = key.split("/")[2];
    for (const change of [{ stop: true }, { rights: { cards: true, fees: false } }]) expect(await refusal(call("registrar", "limitLink", { guardianId, ...change }))).toBe("ZEDU-ACC-002");
    await call("head", "limitLink", { guardianId, rights: { cards: false, fees: false }, documentSeen: true });
    expect(await portal("mum", "home", { key })).toMatchObject({ card: null, fees: null });
    for (const page of ["cards", "fees"]) expect(await refusal(portal("mum", page, { key }))).toBe("ZEDU-POR-011");
    await call("head", "limitLink", { guardianId, stop: true });
    expect(await refusal(portal("mum", "home", { key }))).toMatch(/^ZEDU-POR-004$/);
    expect((await portal("mum", "people"))["people"]).toEqual([]);
    expect(await refusal(call("registrar", "inviteGuardian", { guardianId }))).toBe("ZEDU-ACC-002");
  });

  it("ends 90 days after the pupil left, and takes them out of the clubs", async () => {
    const { key } = await linked("gran", "ada");
    await call("registrar", "leavePupil", { pupilId: "ada", leftOn: addDays(day, -1), reason: "finished" });
    expect((await school().collection("clubs").doc("chess").get()).get("memberCount")).toBe(0);
    expect(await portal("gran", "home", { key })).toMatchObject({ left: true, className: "1ère A" });
    expect((await portal("gran", "cards", { key }))["cards"]).toHaveLength(1);
    await school().collection("pupils").doc("ada").update({ leftOn: addDays(day, -91) });
    expect(await refusal(portal("gran", "home", { key }))).toBe("ZEDU-POR-004");
  });

  it("lets the head look at a portal, which is logged, and changes nothing", async () => {
    expect(await call("head", "previewPortal", { pupilId: "ben", page: "home" })).toMatchObject({ kind: "parent", name: "BEN Invented" });
    for (const uid of ["registrar", "teacher", "bursar"]) expect(await refusal(call(uid, "previewPortal", { pupilId: "ben", page: "home" }))).toBe("ZEDU-ACC-002");
    expect(await refusal(call("head", "previewPortal", { pupilId: "ben", page: "agree", agreed: true }))).toBe("ZEDU-SET-002");
    const log = (await getFirestore().collectionGroup("auditLogs").get()).docs.map((item) => JSON.stringify(item.data()));
    expect(log.some((line) => line.includes("looked at as parent"))).toBe(true);
    expect(log.filter((line) => /portal/.test(line)).some((line) => /ADA|BEN|CLEO|Invented Parent|example\.test/.test(line))).toBe(false);
  });

  it("in production opens for nobody but Zebron's administrators", async () => {
    const project = process.env.GCLOUD_PROJECT;
    try {
      process.env.GCLOUD_PROJECT = "zebron-2b49f";
      for (const op of ["people", "link", "home"]) expect(await refusal(portal("dad", op))).toBe("ZEDU-ACC-005");
    } finally {
      if (project === undefined) delete process.env.GCLOUD_PROJECT;
      else process.env.GCLOUD_PROJECT = project;
    }
    expect(await refusal((educorePortal as any).run({ data: { op: "people" }, rawRequest: {} }))).toBe("unauthenticated");
  });
});
