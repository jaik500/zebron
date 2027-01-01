/**
 * Send by email for offer letters (ZEB-PLT-ARC-004 §12) through the real
 * offerLetterEmail callable, against the Firestore emulator. Resend is
 * replaced: no email leaves.
 *
 * Run: npx firebase emulators:exec --only firestore --project demo-zebron
 *        "npx vitest run tests/integration/offer-letter-email.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mail = vi.hoisted(() => ({ sent: [] as any[], keys: [] as string[], answer: "ok" as "ok" | "fail" | "staging" }));

vi.mock("../../functions/src/push-notifications", () => ({ sendPush: vi.fn(async () => undefined) }));
vi.mock("../../functions/src/environment", () => ({
  isProduction: () => true,
  mayEmail: () => true,
  resendFetch: vi.fn(async (_url: string, init: any) => {
    mail.sent.push(JSON.parse(init.body));
    mail.keys.push(init.headers["Idempotency-Key"]);
    if (mail.answer === "fail") return new Response("{}", { status: 500 });
    return new Response(JSON.stringify({ id: mail.answer === "staging" ? "not-sent-outside-production" : `re_${mail.sent.length}` }), { status: 200 });
  }),
}));
vi.mock("firebase-admin/storage", () => ({ getStorage: () => ({ bucket: () => ({ name: "demo" }) }) }));

import { deleteApp, getApps, initializeApp } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { jobApplicationAction } from "../../functions/src/job-application-review";
import { offerLetterEmail, recordDeliveryProblem } from "../../functions/src/offer-letter-email";
import { sendPush } from "../../functions/src/push-notifications";

const ORG = "org_email_test";
const APP = "application_email_1";
const ZEBRON_APP = "application_email_zebron";
const TO = "cara@example.test";
type Result = Record<string, any>;

const run = (fn: any, uid: string, data: Result, token: Result = {}) =>
  fn.run({ auth: { uid, token: { name: uid, email: `${uid}@example.test`, email_verified: true, ...token } }, data, rawRequest: {} }) as Promise<Result>;
const letters = (uid: string, data: Result) => run(jobApplicationAction, uid, { applicationId: APP, ...data });
const email = (uid: string, data: Result, token: Result = {}) => run(offerLetterEmail, uid, { applicationId: APP, ...data }, token);
let n = 0;
const send = (uid: string, data: Result = {}) => email(uid, { action: "send", requestId: `request-number-${++n}-abc`, senderId: "main", revision: 1, to: TO, ...data });
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: any) {
    return `${error?.code}: ${error?.message}`;
  }
  throw new Error("Expected a refusal");
}

describe("offerLetterEmail", () => {
  beforeAll(() => {
    process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
    process.env.GCLOUD_PROJECT = "demo-zebron";
    if (getApps().length === 0) initializeApp({ projectId: "demo-zebron" });
  });
  afterAll(async () => {
    await Promise.all(getApps().map((app) => deleteApp(app)));
  });

  beforeEach(async () => {
    const db = getFirestore();
    await Promise.all((await db.listCollections()).map((collection) => db.recursiveDelete(collection)));
    vi.mocked(sendPush).mockClear();
    Object.assign(mail, { sent: [], keys: [], answer: "ok" });
    const person = async (uid: string, role: string, organizationId = ORG) => {
      await db.doc(`users/${uid}`).set({ displayName: uid });
      await db.doc(`organizationMemberships/${uid}_${organizationId}`).set({ userId: uid, organizationId, role, active: true });
    };
    const org = db.doc(`organizations/${ORG}`);
    await Promise.all([
      org.set({ name: "Letters Shop", slug: "letters-shop", country: "Cameroon", status: "active" }),
      org.collection("applications").doc("mailbox").set({ status: "active" }),
      org.collection("mailboxes").doc("hr").set({ name: "HR", active: true, memberIds: ["hrmanager", "staff"] }),
      org.collection("mailboxes").doc("old").set({ name: "Old", active: false, memberIds: ["manager"] }),
      person("owner", "org_owner"), person("manager", "org_manager"), person("hrmanager", "org_manager"), person("staff", "org_staff"), person("other", "org_owner", "org_else"),
      db.doc("users/candidate").set({ displayName: "Cara" }),
      db.doc("users/zadmin").set({ displayName: "zadmin", platformRole: "platform-admin" }),
      db.doc("jobs/job1").set({ title: "Cashier", location: { country: "Cameroon" }, compensation: { max: 200000, currency: "XAF", period: "month" } }),
      ...[APP, ZEBRON_APP].map((id) => db.doc(`jobApplications/${id}`).set({
        ...(id === APP ? { organizationId: ORG, organizationName: "Letters Shop" } : {}), jobId: "job1", jobTitle: "Cashier", name: "Cara", email: TO, userId: "candidate", status: "offer",
      })),
    ]);
    await letters("owner", { action: "saveOfferLetter", letter: (await letters("owner", { action: "offerLetter" })).letter });
  });

  it("offers each person the mailboxes they may use, HR first, and sends nothing by opening it", async () => {
    const owner = await email("owner", { action: "options" });
    expect(owner.to).toBe(TO);
    expect(owner.senders.map((s: Result) => s.id)).toEqual(["main", "hr"]);
    expect(owner.defaultSender).toBe("hr");
    expect(owner.senders[1]).toMatchObject({ name: "Letters Shop HR", replyTo: "hr.letters-shop@zebron.org" });
    expect((await email("manager", { action: "options" })).senders.map((s: Result) => s.id)).toEqual(["main"]);
    expect((await email("hrmanager", { action: "options" })).defaultSender).toBe("hr");
    expect(mail.sent).toHaveLength(0);
  });

  it("emails the saved letter to the address on the application and keeps the exact copy", async () => {
    const result = await send("hrmanager", { senderId: "hr" });
    expect(mail.sent).toHaveLength(1);
    const [message] = mail.sent;
    expect(message).toMatchObject({ from: "\"Letters Shop HR via Zebron\" <noreply@zebron.org>", to: [TO], reply_to: "hr.letters-shop@zebron.org", subject: "Job offer: Cashier" });
    expect(message.text + message.html).not.toMatch(/200|FCFA/);
    expect(result.letter.sent).toMatchObject({ byName: "hrmanager", notDelivered: false });
    expect(result.letter.emails).toHaveLength(1);
    const copy = await email("owner", { action: "pdf", emailId: result.letter.emails[0].id });
    expect(copy.pdf).toBe(message.attachments[0].content);

    const db = getFirestore();
    expect((await db.doc(`jobApplicationReviews/${APP}`).get()).get("offerLetter")).toMatchObject({ revision: 1, sentByName: "hrmanager", notDelivered: false });
    expect((await db.collection(`organizations/${ORG}/auditLogs`).where("action", "==", "offer_letter_emailed").get()).size).toBe(1);
    // Not in the mailbox's Sent list, whose staff may not see pay.
    expect((await db.collection(`organizations/${ORG}/mailboxes/hr/sentMessages`).get()).size).toBe(0);
    expect(Object.keys((await db.doc(`jobApplications/${APP}`).get()).data() ?? {}).filter((key) => /offer|letter/i.test(key))).toEqual([]);

    // A new revision is "not sent", but what was sent stays.
    const again = await letters("owner", { action: "saveOfferLetter", letter: result.letter });
    expect(again.letter.sent).toBeNull();
    expect(again.letter.emails).toHaveLength(1);
    expect((await letters("owner", { action: "offerLetter" })).letter.emails).toHaveLength(1);
  });

  it("refuses everybody else, other mailboxes, another address and an old revision", async () => {
    for (const uid of ["staff", "other", "candidate"]) {
      for (const action of ["options", "pdf"]) expect(await refusal(email(uid, { action }))).toContain("permission-denied");
      expect(await refusal(send(uid))).toContain("permission-denied");
    }
    expect(await refusal(send("manager", { senderId: "hr" }))).toContain("ZPLT-OFR-005");
    expect(await refusal(send("manager", { senderId: "old" }))).toContain("ZPLT-OFR-005");
    expect(await refusal(send("manager", { senderId: "zebron" }))).toContain("ZPLT-OFR-005");
    expect(await refusal(send("manager", { to: "someone@else.test" }))).toContain("ZPLT-OFR-007");
    expect(await refusal(send("manager", { revision: 2 }))).toContain("ZPLT-OFR-007");
    await getFirestore().doc(`jobApplications/${APP}`).update({ status: "rejected" });
    expect(await refusal(send("manager"))).toContain("ZPLT-OFR-003");
    expect(mail.sent).toHaveLength(0);
  });

  it("never sends twice for one confirmation, also when pressed twice at once", async () => {
    const requestId = "one-confirmation-only";
    const both = await Promise.allSettled([send("owner", { requestId }), send("owner", { requestId })]);
    expect(both.some((result) => result.status === "fulfilled")).toBe(true);
    await send("owner", { requestId });
    expect(mail.sent).toHaveLength(1);
  });

  it("keeps the letter not sent when Resend fails, and retries with the same content and key", async () => {
    mail.answer = "fail";
    const requestId = "retry-after-failure-1";
    expect(await refusal(send("owner", { requestId }))).toContain("ZPLT-OFR-007");
    expect((await letters("owner", { action: "offerLetter" })).letter.sent).toBeNull();
    mail.answer = "ok";
    expect((await send("owner", { requestId })).letter.sent.byName).toBe("owner");
    expect(mail.sent[1]).toEqual(mail.sent[0]);
    expect(mail.keys[1]).toBe(mail.keys[0]);
  });

  it("stops at 3 a letter, 20 an organization and the day's allowance", async () => {
    for (let i = 0; i < 3; i++) await send("owner");
    expect(await refusal(send("owner"))).toContain("3 times today");
    expect((await email("owner", { action: "options" })).left).toBe(0);
    const db = getFirestore();
    const today = new Date().toISOString().slice(0, 10);
    await db.doc(`jobOfferLetters/${APP}`).update({ emailCount: 0 });
    await db.doc(`organizations/${ORG}/mailboxUsage/${today}`).set({ offerLetters: 20 }, { merge: true });
    expect(await refusal(send("owner"))).toContain("20 offer letters today");
    await db.doc(`organizations/${ORG}/mailboxUsage/${today}`).set({ offerLetters: 0 }, { merge: true });
    await db.doc(`platformEmailUsage/day-${today}`).set({ sent: 80, received: 12 });
    expect(await refusal(send("owner"))).toContain("used up");
    expect(mail.sent).toHaveLength(3);
  });

  it("without a Mailbox sends replies to the person, if their address is confirmed", async () => {
    await getFirestore().doc(`organizations/${ORG}/applications/mailbox`).delete();
    const options = await email("manager", { action: "options" });
    expect(options.senders).toEqual([{ id: "self", name: "Letters Shop", replyTo: "manager@example.test" }]);
    expect((await email("manager", { action: "options" }, { email_verified: false })).senders).toEqual([]);
    await send("manager", { senderId: "self" });
    expect(mail.sent[0].reply_to).toBe("manager@example.test");
  });

  it("sends Zebron's own letters as Zebron, by platform administrators only", async () => {
    const forZebron = { applicationId: ZEBRON_APP };
    await letters("zadmin", { action: "saveOfferLetter", ...forZebron, letter: (await letters("zadmin", { action: "offerLetter", ...forZebron })).letter });
    expect(await refusal(send("owner", { ...forZebron, senderId: "zebron" }))).toContain("permission-denied");
    await send("zadmin", { ...forZebron, senderId: "zebron" });
    expect(mail.sent[0]).toMatchObject({ from: "Zebron <noreply@zebron.org>", reply_to: "contact@zebron.org" });
  });

  it("marks a returned email Not delivered once, tells the sender, and allows Mark as sent after it", async () => {
    await send("manager");
    expect(await refusal(letters("owner", { action: "clearOfferSent" }))).toContain("ZPLT-OFR-005");
    expect(await recordDeliveryProblem("re_unknown")).toBe(false);
    expect(await recordDeliveryProblem("re_1")).toBe(true);
    expect(await recordDeliveryProblem("re_1")).toBe(true);
    const { letter } = await letters("owner", { action: "offerLetter" });
    expect(letter.sent.notDelivered).toBe(true);
    expect(letter.emails[0].status).toBe("not_delivered");
    expect(sendPush).toHaveBeenCalledTimes(1);
    expect(vi.mocked(sendPush).mock.calls[0][0]).toEqual(["manager"]);
    const review = () => getFirestore().doc(`jobApplicationReviews/${APP}`).get().then((snap) => snap.get("offerLetter"));
    expect((await review()).notDelivered).toBe(true);
    await letters("manager", { action: "markOfferSent", sentAt: Date.now(), note: "WhatsApp" });
    expect((await review()).notDelivered).toBe(false);
  });

  it("says it was a test when staging sends nothing", async () => {
    mail.answer = "staging";
    const { letter } = await send("owner");
    expect(letter.emails[0].status).toBe("test");
    expect((await getFirestore().collection("offerLetterDeliveries").get()).size).toBe(0);
    expect((await getFirestore().collection("platformEmailUsage").get()).size).toBe(0);
  });
});
