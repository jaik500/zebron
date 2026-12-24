/**
 * The help desk of Zebron Assets & Inventory (ZEB-INV-ARC-001 section 15.9):
 * the real inventoryAction and support ticket functions, against the
 * Firestore emulator. No email leaves: the sender is replaced.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/inventory-service-desk.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../functions/src/environment", async (original) => ({ ...(await original<object>()), resendFetch: async () => new Response("{}", { status: 200 }) }));
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/auth/index.js", () => ({
  getAuth: () => ({
    getUser: async (uid: string) => ({ uid, email: `${uid}@example.test` }),
    getUserByEmail: async () => { throw new Error("not found"); },
  }),
}));

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { inventoryAction } from "../../functions/src/inventory/inventory-action";
import { knownOf, remindOrganization } from "../../functions/src/inventory/inventory-reminders";
import { dataHome } from "../../functions/src/inventory/inventory-store";
import { syncPosTenant } from "../../functions/src/pos-tenants";
import { addSupportTicketMessage, createSupportTicket, updateSupportTicket } from "../../functions/src/support-tickets";

const ORG = "org_desk";
type Result = Record<string, any>;
const HOUR = 3_600_000;

const run = (fn: unknown, uid: string, data: Record<string, unknown>) =>
  (fn as any).run({ auth: { uid, token: { name: uid, email: `${uid}@example.test`, email_verified: true } }, data, rawRequest: { headers: {} } }) as Promise<Result>;
const call = (uid: string, op: string, data: Record<string, unknown> = {}) => run(inventoryAction, uid, { organizationId: ORG, op, ...data });
const report = async (uid: string, extra: Record<string, unknown> = {}) => (await run(createSupportTicket, uid, {
  subject: "The internet stops", description: "It stops every afternoon at three.", category: "technical_issue", priority: "urgent", organizationId: ORG, handledBy: "organization", ...extra,
})).ticketId as string;
const reply = (uid: string, ticketId: string, extra: object = {}) => run(addSupportTicketMessage, uid, { ticketId, body: "We are looking.", ...extra });
const change = (uid: string, ticketId: string, data: object) => run(updateSupportTicket, uid, { ticketId, ...data });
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
const read = async (path: string) => (await tenant().collection(path.split("/")[0]).doc(path.split("/")[1]).get()).data() as Result;
const notified = async (uid: string) => (await getFirestore().collection(`users/${uid}/notifications`).get()).docs.map((item) => String(item.get("title")));
const year = new Date().getFullYear();

/** Always open, so the tests do not depend on the hour they run. */
const DESK = {
  on: true, hours: { days: [1, 2, 3, 4, 5, 6, 7], from: 0, to: 1440 }, services: {},
  targets: { urgent: { answer: 1, solve: 4 }, high: { answer: 4, solve: 8 }, normal: { answer: 8, solve: 24 }, low: { answer: 16, solve: 80 } },
  changes: { nothing: "manager", some: "admin", many: "owner", manyFrom: 20 },
};
const plan = (extra: object = {}) => ({ title: "New router", reason: "Slow", plan: "Swap it", fallback: "Put the old one back", startAt: Date.now() + HOUR, endAt: Date.now() + 2 * HOUR, ...extra });
const add = async (requestId: string, name = "Router") => (await call("manager", "createCi", { requestId, ci: { typeId: "laptop", name, serial: requestId, storeId: "akwa" } })).items[0].ciId as string;
const offer = (extra: object = {}) => ({ name: "New laptop", description: "With a bag", questions: ["For whom?"], cost: 0, approval: true, days: 5, active: true, ...extra });

describe("help desk", () => {
  beforeAll(() => {
    if (!process.env.FIREBASE_EMULATOR_HUB) throw new Error("Run this through firebase emulators:exec.");
    process.env.RESEND_API_KEY ||= "test";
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
    await call("admin", "setup", { tagPrefix: "zb", currency: "XAF" });
    await tenant().collection("stores").doc("akwa").set({ name: "Akwa office", kind: "office" });
  });

  it("measures nothing until an administrator switches it on, then the open tickets too", async () => {
    const early = await report("member");
    expect(await read(`ticketTimes/${early}`)).toBeUndefined();
    expect(await refusal(call("manager", "saveDesk", { desk: DESK }))).toBe("ZINV-ACC-003");
    await call("admin", "saveDesk", { desk: DESK });
    const time = await read(`ticketTimes/${early}`);
    expect(time).toMatchObject({ priority: "urgent", answeredAt: null, solvedAt: null, subject: "The internet stops", status: "open" });
    // Clocks count whole minutes.
    expect(Math.abs(time.nextDue - time.createdAt - HOUR)).toBeLessThan(60_000);
  });

  it("follows a ticket: answered, waiting, solved, opened again, passed on", async () => {
    await call("admin", "saveDesk", { desk: DESK });
    const ticketId = await report("member");
    await reply("manager", ticketId, { internal: true });
    expect((await read(`ticketTimes/${ticketId}`)).answeredAt).toBeNull();
    await reply("manager", ticketId);
    const answered = await read(`ticketTimes/${ticketId}`);
    expect(answered).toMatchObject({ status: "waiting_on_requester", answerLate: false, nextDue: null });
    expect(answered.answeredAt).toBeGreaterThan(0);
    await reply("member", ticketId);
    const again = await read(`ticketTimes/${ticketId}`);
    expect(again.nextDue - again.createdAt).toBeGreaterThan(4 * HOUR - 60_000);
    await change("manager", ticketId, { priority: "low" });
    expect((await read(`ticketTimes/${ticketId}`)).priority).toBe("low");
    await change("manager", ticketId, { status: "resolved" });
    expect(await read(`ticketTimes/${ticketId}`)).toMatchObject({ status: "resolved", nextDue: null, solveLate: false });
    await change("member", ticketId, { status: "open" });
    expect(await read(`ticketTimes/${ticketId}`)).toMatchObject({ status: "open", solvedAt: null });
    await change("manager", ticketId, { escalate: true });
    expect(await read(`ticketTimes/${ticketId}`)).toMatchObject({ status: "escalated", nextDue: null });
  });

  it("leaves nothing late when response times are switched off, and measures open tickets again when on", async () => {
    await call("admin", "saveDesk", { desk: DESK });
    const [solved, open] = [await report("member"), await report("member")];
    for (const ticketId of [solved, open]) await tenant().collection("ticketTimes").doc(ticketId).update({ nextDue: Date.now() - HOUR });
    await call("admin", "saveDesk", { desk: { ...DESK, on: false } });
    expect((await tenant().collection("ticketTimes").where("nextDue", ">", 0).get()).size).toBe(0);
    await change("manager", solved, { status: "resolved" });
    await call("admin", "saveDesk", { desk: DESK });
    expect((await read(`ticketTimes/${solved}`)).nextDue).toBeNull();
    expect((await read(`ticketTimes/${open}`)).nextDue).toBeGreaterThan(Date.now());
  });

  it("leaves tickets as they were where the application is off", async () => {
    await call("admin", "saveDesk", { desk: DESK });
    await getFirestore().doc(`organizations/${ORG}/applications/assets-inventory`).set({ status: "suspended" });
    await syncPosTenant(ORG);
    const ticketId = await report("member");
    await reply("manager", ticketId);
    await change("manager", ticketId, { status: "resolved" });
    expect((await getFirestore().doc(`supportTickets/${ticketId}`).get()).get("status")).toBe("resolved");
    expect((await tenant().collection("ticketTimes").get()).size).toBe(0);
  });

  it("tells managers in the morning what is late", async () => {
    await call("admin", "saveDesk", { desk: DESK });
    const ticketId = await report("member");
    await tenant().collection("ticketTimes").doc(ticketId).update({ nextDue: Date.now() - HOUR });
    await tenant().collection("changes").doc("late").set({ title: "Move the server", number: "CH-1", status: "started", dueAt: Date.now() - HOUR });
    const { home } = await dataHome(ORG);
    await remindOrganization(home, { open: "", edit: "", delete: "" } as never, await knownOf(home));
    expect((await read("daily/reminders")).counts).toMatchObject({ ticket: 1, change: 1 });
    expect((await read("daily/reminders")).lines).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "ticket", id: ticketId, name: "The internet stops" })]));
  });

  it("groups tickets into a problem", async () => {
    const router = await add("s1");
    const [one, two] = [await report("member"), await report("staff")];
    expect(await refusal(call("staff", "saveProblem", { problemId: "p1", problem: { title: "Internet stops" } }))).toBe("ZINV-ACC-003");
    expect(await call("manager", "saveProblem", { problemId: "p1", ticketId: one, ciId: router, problem: { title: "Internet stops" } })).toEqual({ problemId: "p1", number: `PB-${year}-0001` });
    await call("manager", "problemTicket", { problemId: "p1", ticketId: two });
    await call("manager", "problemTicket", { problemId: "p1", ticketId: two });
    expect(await read("problems/p1")).toMatchObject({ ticketIds: [one, two], ciId: router, status: "open" });
    expect((await call("manager", "problemTickets", { problemId: "p1" })).tickets).toHaveLength(2);
    await getFirestore().doc("supportTickets/foreign").set({ organizationId: "another", subject: "Private" });
    expect(await refusal(call("manager", "problemTicket", { problemId: "p1", ticketId: "foreign" }))).toBe("ZINV-PRB-003");
    expect(await refusal(call("manager", "saveProblem", { problemId: "p1", problem: { title: "Internet stops", status: "solved", cause: "Heat" } }))).toBe("ZINV-PRB-001");
    await call("manager", "saveProblem", { problemId: "p1", ciId: router, problem: { title: "Internet stops", status: "solved", cause: "Heat", solution: "A fan" } });
    expect(await read("problems/p1")).toMatchObject({ status: "solved", ticketIds: [one, two], number: `PB-${year}-0001` });
    await call("manager", "problemTicket", { problemId: "p1", ticketId: two, remove: true });
    expect((await read("problems/p1")).ticketIds).toEqual([one]);
    // The tickets themselves did not change.
    expect((await getFirestore().doc(`supportTickets/${one}`).get()).get("status")).toBe("open");
  });

  it("follows a planned change from the plan to the picture after", async () => {
    const [router, till] = [await add("s1"), await add("s2", "Till")];
    await call("staff", "link", { ciId: till, typeId: "depends_on", target: { kind: "ci", id: router } });
    const impact = await call("manager", "changeImpact", { ciIds: [router] });
    expect(impact).toMatchObject({ count: 1, items: [expect.objectContaining({ id: till })] });
    expect(await call("manager", "saveChange", { changeId: "c1", ciIds: [], change: { title: "New router" }, submit: false })).toMatchObject({ status: "draft", number: "" });
    expect(await refusal(call("manager", "saveChange", { changeId: "c1", ciIds: [router], change: plan({ plan: "" }), submit: true }))).toBe("ZINV-CHG-001");
    expect(await call("manager", "saveChange", { changeId: "c1", ciIds: [router], change: plan(), submit: true })).toMatchObject({ status: "submitted", number: `CH-${year}-0001` });
    const sent = await read("changes/c1");
    expect(sent.affected.count).toBe(impact.count);
    // Something else is affected: an administrator approves, not a manager.
    expect(sent.waitingFor.sort()).toEqual(["admin", "owner"]);
    expect(await notified("admin")).toContain("A planned change waits for your approval");

    expect(await refusal(call("manager", "decideChange", { changeId: "c1", decision: "approve", round: 1 }))).not.toBe("");
    expect(await refusal(call("admin", "decideChange", { changeId: "c1", decision: "change", round: 1 }))).toBe("ZINV-CHG-001");
    expect(await refusal(call("manager", "startChange", { changeId: "c1" }))).toBe("ZINV-CHG-002");
    await call("admin", "decideChange", { changeId: "c1", decision: "approve", round: 1 });
    expect(await read("changes/c1")).toMatchObject({ status: "approved", waitingFor: [], dueAt: sent.endAt });
    expect(await notified("manager")).toContain("Your planned change is approved");

    await call("manager", "startChange", { changeId: "c1" });
    expect(await refusal(call("manager", "finishChange", { changeId: "c1", result: "undone" }))).toBe("ZINV-CHG-001");
    await call("manager", "finishChange", { changeId: "c1", result: "done", note: "Went well" });
    const done = await read("changes/c1");
    expect(done).toMatchObject({ status: "done", dueAt: null, result: "Went well" });
    expect(done.pictures).toEqual([{ ciId: router, before: expect.any(String), after: expect.any(String) }]);
    expect(await call("manager", "compareBaseline", { baselineId: done.pictures[0].before, withId: done.pictures[0].after })).toMatchObject({ added: [], removed: [] });
    expect((await tenant().collection("cis").doc(router).collection("events").get()).docs.map((item) => item.get("type"))).toContain("change_done");
  });

  it("asks again when what a change affects has grown", async () => {
    const [router, till] = [await add("s1"), await add("s2", "Till")];
    await call("manager", "saveChange", { changeId: "c1", ciIds: [router], change: plan(), submit: true });
    await tenant().collection("changes").doc("c1").update({ "affected.count": 7 });
    expect(await refusal(call("owner", "decideChange", { changeId: "c1", decision: "approve", round: 1 }))).toBe("ZINV-CHG-004");
    expect((await read("changes/c1")).affected.count).toBe(0);
    await call("owner", "decideChange", { changeId: "c1", decision: "approve", round: 1 });
    expect(await call("admin", "cancelChange", { changeId: "c1" })).toEqual({ status: "cancelled" });
    expect(till).toBeTruthy();
    // A draft disappears; somebody else cannot take back what is not theirs.
    await call("manager", "saveChange", { changeId: "c2", ciIds: [], change: { title: "Another" }, submit: false });
    expect(await refusal(call("admin", "cancelChange", { changeId: "c2" }))).toBe("ZINV-CHG-002");
    expect(await call("manager", "cancelChange", { changeId: "c2" })).toEqual({ deleted: true });
  });

  it("an owner who works alone goes ahead", async () => {
    await Promise.all(["admin", "manager"].map((uid) => getFirestore().doc(`organizationMemberships/${uid}_${ORG}`).update({ active: false })));
    const router = (await call("owner", "createCi", { requestId: "s1", ci: { typeId: "laptop", name: "Router", serial: "s1", storeId: "akwa" } })).items[0].ciId;
    expect(await call("owner", "saveChange", { changeId: "c1", ciIds: [router], change: plan(), submit: true })).toMatchObject({ status: "approved" });
    expect(await read("changes/c1")).toMatchObject({ alone: true, step: null });
    await call("owner", "saveOffer", { offerId: "o1", offer: offer({ questions: [] }) });
    expect(await call("owner", "askService", { requestId: "r1", offerId: "o1", answers: [] })).toMatchObject({ status: "approved" });
  });

  it("gives a service: asked, approved, done", async () => {
    expect((await call("manager", "deskPeople")).people.map((person: Result) => person.uid)).toEqual(["admin", "manager", "owner", "staff"]);
    expect(await refusal(call("staff", "saveOffer", { offerId: "o1", offer: offer() }))).toBe("ZINV-ACC-003");
    expect(await refusal(call("manager", "saveOffer", { offerId: "o1", offer: offer(), doerUid: "member" }))).toBe("ZINV-SVC-002");
    await call("manager", "saveOffer", { offerId: "o1", offer: offer(), doerUid: "staff" });
    expect(await refusal(call("member", "askService", { requestId: "r1", offerId: "o1", answers: [] }))).toBe("ZINV-SVC-003");
    const asked = await call("member", "askService", { requestId: "r1", offerId: "o1", answers: ["Awa"], reason: "She starts Monday" });
    expect(asked).toEqual({ requestId: "r1", number: `REQ-${year}-0001`, status: "submitted" });
    expect(await call("member", "askService", { requestId: "r1", offerId: "o1", answers: ["Awa"] })).toEqual(asked);
    expect(await notified("manager")).toContain("A service request waits for your approval");
    // Its own form only, and not done before it is approved.
    expect(await refusal(call("member", "saveRequest", { requestId: "r1", submit: false, request: { lines: [{ name: "X", qty: 1, unitPrice: 1 }] } }))).not.toBe("");
    expect(await refusal(call("staff", "finishService", { requestId: "r1" }))).toBe("ZINV-REQ-010");
    await call("manager", "decideRequest", { requestId: "r1", decision: "approve", step: 0, round: 1 });
    expect(await notified("member")).toContain("Your service request is approved");
    expect(await notified("staff")).toContain("A service to provide");
    expect(await refusal(call("member", "finishService", { requestId: "r1" }))).toBe("ZINV-ACC-003");
    await call("staff", "finishService", { requestId: "r1", note: "On her desk" });
    expect(await read("requests/r1")).toMatchObject({ status: "done", doneNote: "On her desk", closedByName: "staff" });
    expect(await notified("member")).toContain("Your request is done");
  });

  it("a service without approval goes straight to who does it; one switched off cannot be asked for", async () => {
    await call("manager", "saveOffer", { offerId: "o1", offer: offer({ approval: false, questions: [] }) });
    expect(await call("member", "askService", { requestId: "r1", offerId: "o1" })).toMatchObject({ status: "approved" });
    expect(await notified("manager")).toContain("A service to provide");
    expect(await refusal(call("staff", "finishService", { requestId: "r1" }))).not.toBe("");
    await call("member", "withdrawRequest", { requestId: "r1" });
    expect((await read("requests/r1")).status).toBe("withdrawn");
    await call("manager", "saveOffer", { offerId: "o1", offer: offer({ active: false }) });
    expect(await refusal(call("member", "askService", { requestId: "r2", offerId: "o1", answers: ["x"] }))).toBe("ZINV-SVC-004");
  });

  it("a service that costs money can be ordered, and stays done when the order is cancelled", async () => {
    await call("manager", "saveSupplier", { supplierId: "tech", supplier: { name: "Tech" } });
    await call("manager", "saveOffer", { offerId: "o1", offer: offer({ cost: 20_000, questions: [] }) });
    await call("staff", "askService", { requestId: "r1", offerId: "o1" });
    const { poIds } = await call("admin", "decideRequest", { requestId: "r1", decision: "approve", step: 0, round: 1, createOrders: true, suppliers: ["tech"], storeId: "akwa" });
    expect(poIds).toHaveLength(1);
    await call("manager", "finishService", { requestId: "r1" });
    await call("manager", "cancelOrder", { poId: poIds[0] });
    expect((await read("requests/r1")).status).toBe("done");
  });
});
