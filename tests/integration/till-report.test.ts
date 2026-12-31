/**
 * "Report a problem" from Zebron POS (ZEB-POS-ARC-004): the real ticket
 * functions against the Firestore emulator. No email leaves: the sender is
 * replaced.
 *
 * Run: npx firebase emulators:exec --only firestore --project zebron-test
 *        "npx vitest run tests/integration/till-report.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mail = vi.hoisted(() => ({ to: [] as string[] }));
vi.mock("../../functions/src/environment", async (original) => ({
  ...(await original<object>()),
  resendFetch: async (_url: string, init: { body: string }) => {
    mail.to.push(...[JSON.parse(init.body).to].flat());
    return new Response("{}", { status: 200 });
  },
}));
vi.mock("../../functions/node_modules/firebase-admin/lib/esm/auth/index.js", () => ({
  getAuth: () => ({ getUser: async (uid: string) => ({ uid, email: `${uid}@example.test` }) }),
}));

import { deleteApp, getApps } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore, Timestamp } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { createSupportTicket, getSupportTicket, updateSupportTicket } from "../../functions/src/support-tickets";

const ORG = "org_till";
type Result = Record<string, any>;

const run = (fn: unknown, uid: string, data: Record<string, unknown>) =>
  (fn as any).run({ auth: { uid, token: { name: uid, email: `${uid}@example.test`, email_verified: true } }, data, rawRequest: { headers: {} } }) as Promise<Result>;
const till = (extra: Record<string, unknown> = {}) => ({ storeId: "akwa", register: "C1", version: "test", language: "fr", online: true, unsent: 2, refused: 0, ...extra });
const report = (uid: string, requestId: string, extra: Record<string, unknown> = {}) => run(createSupportTicket, uid, {
  subject: "Till C1, Akwa shop: printer", description: "Printer. Can still sell: yes.", category: "technical_issue", priority: "normal",
  organizationId: ORG, handledBy: "organization", requestId, till: till(), ...extra,
});
const id = () => crypto.randomUUID();
const all = async () => (await getFirestore().collection("supportTickets").get()).docs;

async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return String(error?.code ?? error);
  }
  throw new Error("Expected a refusal");
}

describe("reports from the till", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
    process.env.RESEND_API_KEY ||= "test";
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    mail.to.length = 0;
    const db = getFirestore();
    await Promise.all(["supportTickets", "formSubmissionLimits"].map((name) => db.recursiveDelete(db.collection(name))));
    const batch = db.batch();
    batch.set(db.doc(`organizations/${ORG}`), { name: "Till Test Shop" });
    const people: [string, string, boolean][] = [["cashier", "org_staff", true], ["cashier2", "org_staff", true], ["manager", "org_manager", true], ["owner", "org_owner", true], ["left", "org_staff", false]];
    for (const [uid, role, active] of people) {
      batch.set(db.doc(`organizationMemberships/${uid}_${ORG}`), { userId: uid, organizationId: ORG, role, active });
    }
    await batch.commit();
  });

  it("makes one ticket with what the till added, and tells the managers", async () => {
    const made = await report("cashier", id());
    expect(made.ticketNumber).toMatch(/^ZB-/);
    const [ticket] = await all();
    expect(ticket.data()).toMatchObject({ handledBy: "organization", requesterUid: "cashier", till: { storeId: "akwa", register: "C1", unsent: 2, writtenBy: null } });
    expect(mail.to.sort()).toEqual(["cashier@example.test", "manager@example.test", "owner@example.test"]);
  });

  it("gives the first ticket back when the same report comes again, also from a colleague", async () => {
    const same = id();
    const first = await report("cashier", same);
    const mails = mail.to.length;
    expect(await report("cashier", same)).toEqual(first);
    expect(await report("cashier2", same)).toEqual(first);
    expect(await all()).toHaveLength(1);
    expect(mail.to).toHaveLength(mails);
  });

  it("makes one ticket when the same report is sent several times at the same moment", async () => {
    const same = id();
    const answers = await Promise.all(["cashier", "cashier2", "cashier", "manager"].map((uid) => report(uid, same)));
    expect(new Set(answers.map((answer) => answer.ticketNumber)).size).toBe(1);
    expect(await all()).toHaveLength(1);
  });

  it("stops at 10 reports an hour for a shop, but still answers for one already sent", async () => {
    const first = id();
    const made = await report("cashier", first);
    for (let n = 1; n < 10; n++) await report(n % 2 ? "cashier" : "cashier2", id());
    expect(await refusal(report("manager", id()))).toBe("resource-exhausted");
    expect(await report("cashier", first)).toEqual(made);
    // Another shop is not stopped.
    expect((await report("manager", id(), { till: till({ storeId: "bonanjo" }) })).ticketNumber).toMatch(/^ZB-/);
  });

  it("answers for a report already sent when the person is at the day's limit", async () => {
    const first = id();
    const made = await report("cashier", first);
    const db = getFirestore();
    const batch = db.batch();
    for (let n = 0; n < 20; n++) batch.set(db.collection("supportTickets").doc(), { requesterUid: "cashier", createdAt: Timestamp.now() });
    await batch.commit();
    expect(await refusal(report("cashier", id()))).toBe("resource-exhausted");
    expect(await report("cashier", first)).toEqual(made);
  });

  it("refuses outsiders and people who left, also for a report that exists", async () => {
    const same = id();
    await report("cashier", same);
    expect(await refusal(report("stranger", same))).toBe("permission-denied");
    expect(await refusal(report("left", same))).toBe("permission-denied");
  });

  it("lets a manager send to Zebron, never a cashier", async () => {
    expect(await refusal(report("cashier", id(), { handledBy: "zebron" }))).toBe("permission-denied");
    await report("manager", id(), { handledBy: "zebron" });
    expect((await all())[0].get("handledBy")).toBe("zebron");
  });

  it("refuses a broken report", async () => {
    expect(await refusal(report("cashier", "not-an-id"))).toBe("invalid-argument");
    expect(await refusal(report("cashier", id(), { till: { register: "C1" } }))).toBe("invalid-argument");
    expect(await refusal(report("cashier", id(), { organizationId: "", handledBy: "zebron" }))).toBe("invalid-argument");
  });

  it("lets a manager pass on their own request, not a cashier theirs", async () => {
    const mine = await report("manager", id());
    expect((await run(getSupportTicket, "manager", { ticketId: mine.ticketId })).canEscalate).toBe(true);
    await run(updateSupportTicket, "manager", { ticketId: mine.ticketId, escalate: true });
    expect((await getFirestore().doc(`supportTickets/${mine.ticketId}`).get()).get("handledBy")).toBe("zebron");
    expect((await run(getSupportTicket, "manager", { ticketId: mine.ticketId })).canEscalate).toBe(false);

    const theirs = await report("cashier", id());
    expect((await run(getSupportTicket, "cashier", { ticketId: theirs.ticketId })).canEscalate).toBe(false);
    expect(await refusal(run(updateSupportTicket, "cashier", { ticketId: theirs.ticketId, escalate: true }))).toBe("failed-precondition");
    expect((await run(getSupportTicket, "owner", { ticketId: theirs.ticketId })).canEscalate).toBe(true);
  });

  it("leaves today's ticket forms as they are", async () => {
    const form = { subject: "Opening hours", description: "The page shows the wrong hours.", category: "content" };
    const made = await run(createSupportTicket, "cashier", { ...form, organizationId: ORG, handledBy: "organization" });
    expect(made.ticketId).not.toMatch(/^till_/);
    expect((await run(createSupportTicket, "stranger", form)).ticketNumber).toMatch(/^ZB-/);
    expect((await all()).every((ticket) => ticket.get("till") === undefined)).toBe(true);
  });
});
