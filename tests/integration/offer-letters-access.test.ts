/**
 * Offer letters (ZEB-PLT-ARC-004 phase 3) through the real jobApplicationAction
 * callable, against the Firestore emulator: who may read, write and mark a
 * letter as sent, and that Zebron sends the candidate no email or notification.
 *
 * Run: npx firebase emulators:exec --only firestore --project demo-zebron
 *        "npx vitest run tests/integration/offer-letters-access.test.ts"
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../functions/src/push-notifications", () => ({ sendPush: vi.fn(async () => undefined) }));

import { deleteApp, getApps, initializeApp } from "../../functions/node_modules/firebase-admin/lib/app";
import { getFirestore } from "../../functions/node_modules/firebase-admin/lib/firestore";
import { sendPush } from "../../functions/src/push-notifications";
import { jobApplicationAction } from "../../functions/src/job-application-review";

const ORG = "org_letters_test";
const OTHER_ORG = "org_letters_other";
const APP = "application_letters_1";
const ZEBRON_APP = "application_letters_zebron";

type Result = Record<string, any>;

function call(uid: string, data: Record<string, unknown>): Promise<Result> {
  return (jobApplicationAction as any).run({ auth: { uid, token: { name: uid } }, data, rawRequest: {} }) as Promise<Result>;
}

async function refusal(promise: Promise<unknown>): Promise<{ code: string; message: string }> {
  try {
    await promise;
  } catch (error: any) {
    return { code: String(error?.code ?? ""), message: String(error?.message ?? "") };
  }
  throw new Error("Expected a refusal");
}

describe("Offer letters through jobApplicationAction", () => {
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
    const member = (uid: string, organizationId: string, role: string) =>
      db.collection("organizationMemberships").doc(`${uid}_${organizationId}`).set({ userId: uid, organizationId, role, active: true });
    await Promise.all([
      db.collection("organizations").doc(ORG).set({ name: "Letters Test Shop", city: "Douala", country: "Cameroon", defaultLanguage: "fr" }),
      db.collection("users").doc("owner").set({ displayName: "Olive Owner" }),
      db.collection("users").doc("admin").set({ displayName: "Ada Admin" }),
      db.collection("users").doc("manager").set({ displayName: "Max Manager" }),
      db.collection("users").doc("member").set({ displayName: "Mo Member" }),
      db.collection("users").doc("other").set({ displayName: "Otto Other" }),
      db.collection("users").doc("candidate").set({ displayName: "Cara Candidate" }),
      db.collection("users").doc("zadmin").set({ displayName: "Zed Platform", platformRole: "platform-admin" }),
      member("owner", ORG, "org_owner"),
      member("admin", ORG, "org_admin"),
      member("manager", ORG, "org_manager"),
      member("member", ORG, "org_member"),
      member("other", OTHER_ORG, "org_owner"),
      db.collection("jobs").doc("job1").set({
        title: "Cashier", employmentType: "full-time", workArrangement: "on-site",
        location: { city: "Douala", state: "Littoral", country: "Cameroon" },
        compensation: { min: 150000, max: 200000, currency: "XAF", period: "month" },
      }),
      db.collection("jobApplications").doc(APP).set({
        organizationId: ORG, organizationName: "Letters Test Shop", jobId: "job1", jobTitle: "Cashier",
        name: "Cara Candidate", email: "cara@example.test", userId: "candidate", status: "offer",
      }),
      db.collection("jobApplications").doc(ZEBRON_APP).set({
        jobId: "job1", jobTitle: "Cashier", name: "Cara Candidate", email: "cara@example.test", userId: "candidate", status: "offer",
      }),
    ]);
  });

  it("lets an owner or administrator write English and French letters, and a manager open and mark them sent", async () => {
    const draft = await call("owner", { action: "offerLetter", applicationId: APP });
    expect(draft.isDraft).toBe(true);
    expect(draft.canEdit).toBe(true);
    expect(draft.letter.language).toBe("fr");
    expect(draft.letter.placeOfWork).toBe("Douala, Littoral, Cameroon");
    expect(draft.letter.pay).toEqual({ amount: 200000, currency: "XAF", period: "month" });

    const english = await call("admin", { action: "saveOfferLetter", applicationId: APP, letter: { ...draft.letter, language: "en", manager: "Max Manager" } });
    expect(english.letter.revision).toBe(1);
    const french = await call("owner", { action: "saveOfferLetter", applicationId: APP, letter: { ...draft.letter, language: "fr", manager: "Max Manager" } });
    expect(french.letter.revision).toBe(2);
    expect(french.letter.language).toBe("fr");

    const seen = await call("manager", { action: "offerLetter", applicationId: APP });
    expect(seen.canEdit).toBe(false);
    expect(seen.letter.revision).toBe(2);
    expect(seen.letter.pay.amount).toBe(200000);

    const sent = await call("manager", { action: "markOfferSent", applicationId: APP, sentAt: Date.now(), note: "by hand" });
    expect(sent.letter.sent.byName).toBe("Max Manager");
    const review = (await getFirestore().collection("jobApplicationReviews").doc(APP).get()).data();
    expect(review?.offerLetter).toMatchObject({ revision: 2, language: "fr", sentByName: "Max Manager" });
    const undone = await call("manager", { action: "clearOfferSent", applicationId: APP });
    expect(undone.letter.sent).toBeNull();

    // Saving again clears the sent mark.
    await call("manager", { action: "markOfferSent", applicationId: APP, sentAt: Date.now(), note: "" });
    const third = await call("owner", { action: "saveOfferLetter", applicationId: APP, letter: { ...draft.letter } });
    expect(third.letter.revision).toBe(3);
    expect(third.letter.sent).toBeNull();
  });

  it("refuses a manager who tries to write or change a letter, and gives a manager no draft", async () => {
    const before = await call("manager", { action: "offerLetter", applicationId: APP });
    expect(before.letter).toBeNull();
    const draft = await call("owner", { action: "offerLetter", applicationId: APP });
    const refused = await refusal(call("manager", { action: "saveOfferLetter", applicationId: APP, letter: draft.letter }));
    expect(refused.code).toMatch(/permission-denied/);
    expect(refused.message).toContain("ZPLT-OFR-002");
    expect((await getFirestore().collection("jobOfferLetters").doc(APP).get()).exists).toBe(false);
  });

  it("refuses a plain member, another organization's owner and the candidate", async () => {
    await call("owner", { action: "saveOfferLetter", applicationId: APP, letter: (await call("owner", { action: "offerLetter", applicationId: APP })).letter });
    for (const uid of ["member", "other", "candidate"]) {
      for (const action of ["offerLetter", "saveOfferLetter", "markOfferSent", "clearOfferSent"]) {
        const refused = await refusal(call(uid, { action, applicationId: APP, letter: {}, sentAt: Date.now() }));
        expect(refused.code, `${uid} ${action}`).toMatch(/permission-denied/);
      }
    }
  });

  it("needs the Offer or Hired status, and a saved letter before Mark as sent", async () => {
    const draft = await call("owner", { action: "offerLetter", applicationId: APP });
    const noLetter = await refusal(call("manager", { action: "markOfferSent", applicationId: APP, sentAt: Date.now() }));
    expect(noLetter.message).toContain("ZPLT-OFR-003");
    await getFirestore().collection("jobApplications").doc(APP).update({ status: "interview" });
    const wrongStatus = await refusal(call("owner", { action: "saveOfferLetter", applicationId: APP, letter: draft.letter }));
    expect(wrongStatus.message).toContain("ZPLT-OFR-003");
  });

  it("lets only platform administrators write letters for Zebron's own jobs", async () => {
    const refused = await refusal(call("owner", { action: "offerLetter", applicationId: ZEBRON_APP }));
    expect(refused.code).toMatch(/permission-denied/);
    const draft = await call("zadmin", { action: "offerLetter", applicationId: ZEBRON_APP });
    const saved = await call("zadmin", { action: "saveOfferLetter", applicationId: ZEBRON_APP, letter: draft.letter });
    expect(saved.letter.revision).toBe(1);
  });

  it("sends the candidate no email and no notification about the letter", async () => {
    const draft = await call("owner", { action: "offerLetter", applicationId: APP });
    await call("owner", { action: "saveOfferLetter", applicationId: APP, letter: draft.letter });
    await call("manager", { action: "markOfferSent", applicationId: APP, sentAt: Date.now() });
    const db = getFirestore();
    expect((await db.collection("organizationEmailOutbox").get()).size).toBe(0);
    expect((await db.collection("mail").get()).size).toBe(0);
    expect((await db.collection("notifications").get()).size).toBe(0);
    expect((await db.collection("users").doc("candidate").collection("notifications").get()).size).toBe(0);
    expect(sendPush).not.toHaveBeenCalled();
    // The application the candidate can read carries nothing about the letter.
    const application = (await db.collection("jobApplications").doc(APP).get()).data() ?? {};
    expect(Object.keys(application).filter((key) => /offer|letter/i.test(key))).toEqual([]);
  });
});
