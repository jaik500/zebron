/* eslint-disable max-len */
/**
 * Send by email for offer letters (ZEB-PLT-ARC-004 §12).
 *
 * Callable offerLetterEmail, for the people who may open the letter (the
 * organization's owners, administrators and managers; platform
 * administrators for Zebron's own jobs):
 *
 *   options  who it can come from, who it goes to, and what is left today
 *   pdf      the PDF: of the saved letter, or the exact copy of a past email
 *   send     emails the saved revision to the candidate
 *
 * Only on a person's press and confirmation: nothing here runs by itself.
 * The recipient is always the address on the application; the browser
 * sends the address it showed only so that a change is noticed.
 *
 * Every email is kept in jobOfferLetters/{applicationId}/emails/{requestId}
 * exactly as sent, PDF included (server-only, like the letter). It is not
 * put in the mailbox's Sent list, whose staff may not see pay. The browser
 * chooses requestId once per confirmation, so a double press or a retry
 * after a lost connection never sends twice (Resend gets it as the
 * Idempotency-Key, with the very same content).
 *
 * recordDeliveryProblem is called by the Resend webhook (inbound-email.ts)
 * when an email could not be delivered.
 */
import { DocumentData, FieldValue, getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import { CallableRequest, HttpsError, onCall } from "firebase-functions/v2/https";
import { EMAIL_FREE_DAILY_LIMIT, recordEmailUsage } from "./email-usage";
import { isProduction, mayEmail, resendFetch } from "./environment";
import { departmentInboundAddress, organizationInboundAddress } from "./inbound-email";
import { emailDocument } from "./mail-content";
import { authorizeApplication } from "./job-application-review";
import {
  MAX_EMAILS_LISTED,
  MAX_LETTERS_PER_ORGANIZATION_PER_DAY,
  MAX_SENDS_PER_LETTER_PER_DAY,
  NOT_SENT_ID,
  OfferEmailEntry,
  OfferEmailSender,
  SENDING_TIMEOUT_MS,
  allowanceLeft,
  defaultSenderId,
  displayName,
  isEmailAddress,
  offerEmail,
  offerPdfName,
} from "./offer-letter-email-core";
import { loadLogo, offerLetterPdf } from "./offer-letter-pdf";
import { OfferLetterText } from "./offer-letter-text";
import { LetterCaller, auditLetter, letterCaller, letterRef, toLetter } from "./offer-letters";
import { offerLetterAllowed, offerLetterSummary } from "./offer-letters-core";
import { sendPush } from "./push-notifications";

const ID = /^[A-Za-z0-9_-]{1,200}$/;
const FROM_ADDRESS = "noreply@zebron.org";
const NO_LETTER = "There is no offer letter for this application yet (ZPLT-OFR-003).";

type Data = Record<string, unknown>;

const day = () => new Date().toISOString().slice(0, 10);
const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** Who the letter can come from, for this person. */
async function sendersFor(request: CallableRequest<unknown>, application: DocumentData, who: LetterCaller): Promise<OfferEmailSender[]> {
  const organizationId = text(application.organizationId);
  if (!organizationId) return [{ id: "zebron", name: "Zebron", replyTo: "contact@zebron.org" }];

  const organizationRef = getFirestore().collection("organizations").doc(organizationId);
  const [organization, entitlement] = await Promise.all([organizationRef.get(), organizationRef.collection("applications").doc("mailbox").get()]);
  if (!organization.exists || (text(organization.get("status")) || "active") !== "active") {
    throw new HttpsError("failed-precondition", "The organization must be active to send email (ZPLT-OFR-005).");
  }
  const name = displayName(text(organization.get("name")) || text(application.organizationName)) || "Zebron";
  const slug = text(organization.get("slug")).toLowerCase();

  if (entitlement.get("status") === "active" && /^[a-z0-9][a-z0-9-]{0,99}$/.test(slug)) {
    const mailboxes = await organizationRef.collection("mailboxes").limit(50).get();
    const everyMailbox = ["org_owner", "org_admin"].includes(who.caller?.role ?? "");
    return [
      { id: "main", name, replyTo: organizationInboundAddress(slug) },
      ...mailboxes.docs
        .filter((mailbox) => mailbox.get("active") !== false && (everyMailbox || (Array.isArray(mailbox.get("memberIds")) && mailbox.get("memberIds").includes(who.uid))))
        .map((mailbox) => ({ id: mailbox.id, name: displayName(`${name} ${text(mailbox.get("name")) || mailbox.id}`), replyTo: departmentInboundAddress(slug, mailbox.id) })),
    ];
  }

  // No Mailbox: replies go to the person's own, confirmed, sign-in address.
  const own = text(request.auth?.token.email).toLowerCase();
  return own && request.auth?.token.email_verified === true ? [{ id: "self", name, replyTo: own }] : [];
}

/** How many letters may still go today, and why not when none may. */
async function roomToday(organizationId: string, letter: DocumentData): Promise<{ left: number; reason: string }> {
  const db = getFirestore();
  const [platform, organization] = await Promise.all([
    db.collection("platformEmailUsage").doc(`day-${day()}`).get(),
    organizationId ? db.collection("organizations").doc(organizationId).collection("mailboxUsage").doc(day()).get() : Promise.resolve(null),
  ]);
  const forLetter = MAX_SENDS_PER_LETTER_PER_DAY - (letter.emailDay === day() ? Number(letter.emailCount ?? 0) : 0);
  if (forLetter <= 0) return { left: 0, reason: `This letter was already emailed ${MAX_SENDS_PER_LETTER_PER_DAY} times today. Try again tomorrow, or send it yourself (ZPLT-OFR-005).` };
  const forOrganization = MAX_LETTERS_PER_ORGANIZATION_PER_DAY - Number(organization?.get("offerLetters") ?? 0);
  if (forOrganization <= 0) return { left: 0, reason: `Your organization already emailed ${MAX_LETTERS_PER_ORGANIZATION_PER_DAY} offer letters today. Try again tomorrow, or send it yourself (ZPLT-OFR-005).` };
  const forPlatform = allowanceLeft(EMAIL_FREE_DAILY_LIMIT, Number(platform.get("sent") ?? 0), Number(platform.get("received") ?? 0));
  if (forPlatform <= 0) return { left: 0, reason: "Zebron's emails for today are used up. Try again tomorrow, or send the letter yourself (ZPLT-OFR-005)." };
  return { left: Math.min(forLetter, forOrganization, forPlatform), reason: "" };
}

const pdfOf = async (letter: DocumentData, at: number) =>
  offerLetterPdf(letter as OfferLetterText, at, await loadLogo(text(letter.employerLogoUrl), getStorage().bucket().name));

/** The review list's summary, with whether the last email came back. */
const summary = (letter: DocumentData, sent: Data | null) =>
  offerLetterSummary({ revision: letter.revision ?? 1, language: letter.language ?? "en", sentAt: (sent?.at as number | undefined) ?? null, sentByName: String(sent?.byName ?? ""), notDelivered: sent?.notDelivered === true });

export const offerLetterEmail = onCall({ region: "us-central1", memory: "512MiB", secrets: ["RESEND_API_KEY"] }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  const data = (request.data ?? {}) as Data;
  const applicationId = text(data.applicationId);
  if (!ID.test(applicationId)) throw new HttpsError("invalid-argument", "This application no longer exists.");
  const db = getFirestore();
  const application = (await db.collection("jobApplications").doc(applicationId).get()).data();
  if (!application) throw new HttpsError("not-found", "This application no longer exists.");
  const who = letterCaller(await authorizeApplication(request, application), request.auth.uid, String(request.auth.token.name ?? request.auth.token.email ?? ""));
  const organizationId = text(application.organizationId);
  const ref = letterRef(applicationId);
  const letter = (await ref.get()).data();
  if (!letter) throw new HttpsError("failed-precondition", NO_LETTER);
  const to = text(application.email).toLowerCase();

  if (data.action === "pdf") {
    const emailId = text(data.emailId);
    if (!emailId) return { pdf: (await pdfOf(letter, Date.now())).toString("base64"), name: offerPdfName(letter as OfferLetterText, letter.revision ?? 1) };
    const kept = ID.test(emailId) ? (await ref.collection("emails").doc(emailId).get()).data() : null;
    if (!kept) throw new HttpsError("not-found", "This email is no longer available.");
    return { pdf: Buffer.from(kept.pdf).toString("base64"), name: kept.pdfName };
  }

  if (data.action === "options") {
    const [senders, room] = await Promise.all([sendersFor(request, application, who), roomToday(organizationId, letter)]);
    const email = offerEmail(letter as OfferLetterText);
    return { to, senders, defaultSender: defaultSenderId(senders), left: room.left, reason: room.reason, subject: email.subject, message: email.text, testOnly: !isProduction() && !mayEmail(to) };
  }

  if (data.action !== "send") throw new HttpsError("invalid-argument", "Unknown action.");

  // ---------- Send ----------
  const requestId = text(data.requestId);
  if (!/^[A-Za-z0-9-]{16,64}$/.test(requestId)) throw new HttpsError("invalid-argument", "Reload the page and try again.");
  const emailRef = ref.collection("emails").doc(requestId);
  let email = (await emailRef.get()).data() ?? null;
  if (email?.status === "sent" || email?.status === "test" || email?.status === "not_delivered") return { letter: toLetter(letter) };
  if (email?.status === "sending" && Date.now() - Number(email.startedAt) < SENDING_TIMEOUT_MS) {
    throw new HttpsError("aborted", "This letter is being sent. Wait a moment, then open it again (ZPLT-OFR-007).");
  }

  if (!offerLetterAllowed(application.status)) throw new HttpsError("failed-precondition", "Set the application to Offer first (ZPLT-OFR-003).");
  if (!isEmailAddress(to)) throw new HttpsError("failed-precondition", "The email address on the application is not valid. Send the letter another way (ZPLT-OFR-005).");
  if (Number(data.revision) !== letter.revision || text(data.to).toLowerCase() !== to) {
    throw new HttpsError("aborted", "The letter or the address changed meanwhile. Close this window, open the letter again and check it (ZPLT-OFR-007).");
  }

  if (!email) {
    const [senders, room] = await Promise.all([sendersFor(request, application, who), roomToday(organizationId, letter)]);
    const sender = senders.find((option) => option.id === text(data.senderId));
    if (!sender) throw new HttpsError("permission-denied", "You can't send from this mailbox. Choose another sender (ZPLT-OFR-005).");
    if (room.left <= 0) throw new HttpsError("resource-exhausted", room.reason);
    const at = Date.now();
    const pdf = await pdfOf(letter, at);
    const created = {
      requestId, applicationId, organizationId: organizationId || null, revision: letter.revision, at, startedAt: at, status: "sending",
      byUid: who.uid, byName: who.name, to, senderId: sender.id, senderName: sender.name, replyTo: sender.replyTo,
      from: sender.name === "Zebron" ? `Zebron <${FROM_ADDRESS}>` : `"${sender.name} via Zebron" <${FROM_ADDRESS}>`,
      ...offerEmail(letter as OfferLetterText), pdf, pdfName: offerPdfName(letter as OfferLetterText, letter.revision ?? 1),
    };
    const usageRef = organizationId ? db.collection("organizations").doc(organizationId).collection("mailboxUsage").doc(day()) : null;
    await db.runTransaction(async (transaction) => {
      const [current, twin, usage] = await Promise.all([transaction.get(ref), transaction.get(emailRef), usageRef ? transaction.get(usageRef) : Promise.resolve(null)]);
      const count = current.get("emailDay") === day() ? Number(current.get("emailCount") ?? 0) : 0;
      if (twin.exists || current.get("revision") !== letter.revision) {
        throw new HttpsError("aborted", "The letter or the address changed meanwhile. Close this window, open the letter again and check it (ZPLT-OFR-007).");
      }
      if (count >= MAX_SENDS_PER_LETTER_PER_DAY || Number(usage?.get("offerLetters") ?? 0) >= MAX_LETTERS_PER_ORGANIZATION_PER_DAY) {
        throw new HttpsError("resource-exhausted", "Too many offer letters were emailed today. Try again tomorrow, or send it yourself (ZPLT-OFR-005).");
      }
      transaction.create(emailRef, created);
      transaction.update(ref, { emailDay: day(), emailCount: count + 1 });
      if (usageRef) transaction.set(usageRef, { offerLetters: FieldValue.increment(1), sent: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    });
    email = created;
  } else {
    // The same confirmation again, after an interruption: the kept copy goes out unchanged.
    if (email.byUid !== who.uid || email.revision !== letter.revision || email.to !== to) {
      throw new HttpsError("aborted", "The letter or the address changed meanwhile. Close this window, open the letter again and check it (ZPLT-OFR-007).");
    }
    await emailRef.update({ status: "sending", startedAt: Date.now() });
  }

  let providerId = "";
  try {
    const response = await resendFetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${process.env.RESEND_API_KEY ?? ""}`, "Content-Type": "application/json", "Idempotency-Key": `zebron-offer-${requestId}` },
      body: JSON.stringify({
        from: email.from,
        to: [email.to],
        reply_to: email.replyTo,
        subject: email.subject,
        text: email.text,
        html: emailDocument(email.html),
        attachments: [{ filename: email.pdfName, content: Buffer.from(email.pdf).toString("base64") }],
      }),
    });
    const result = (await response.json().catch(() => ({}))) as { id?: unknown; name?: unknown };
    if (!response.ok || typeof result.id !== "string") {
      logger.error("Resend refused an offer letter.", { applicationId, status: response.status, name: result.name });
      throw new Error(`HTTP ${response.status}`);
    }
    providerId = result.id;
  } catch (error) {
    logger.error("An offer letter could not be emailed.", { applicationId, error });
    await emailRef.update({ status: "failed" }).catch(() => undefined);
    throw new HttpsError("unavailable", "The email could not be sent. Press Send again, or send the letter yourself (ZPLT-OFR-007).");
  }

  // ---------- Record ----------
  const test = providerId === NOT_SENT_ID;
  const entry: OfferEmailEntry = {
    id: requestId, revision: email.revision, at: email.at, byUid: who.uid, byName: who.name, to, senderName: email.senderName, replyTo: email.replyTo, status: test ? "test" : "sent",
  };
  const saved = await db.runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data() ?? letter;
    // Saved again while the email left: the new revision stays "not sent".
    const sent = current.revision === entry.revision ? { at: entry.at, byUid: who.uid, byName: who.name, note: "", emailId: requestId } : current.sent ?? null;
    const emails = [entry, ...(Array.isArray(current.emails) ? current.emails : [])].slice(0, MAX_EMAILS_LISTED);
    transaction.update(ref, { sent, emails, sentUpdatedAt: FieldValue.serverTimestamp() });
    transaction.update(emailRef, { status: entry.status, providerId });
    if (!test) transaction.set(db.collection("offerLetterDeliveries").doc(providerId), { applicationId, emailId: requestId, at: FieldValue.serverTimestamp() });
    transaction.set(db.collection("jobApplicationReviews").doc(applicationId), { offerLetter: summary(current, sent) }, { merge: true });
    return { ...current, sent, emails };
  });
  await Promise.all([
    test ? Promise.resolve() : recordEmailUsage("sent", "offer_letter", 1, organizationId || null, "offer_letter"),
    auditLetter(organizationId, who, applicationId, `${application.name ?? ""} · ${application.jobTitle ?? ""}`, "offer_letter_emailed",
      `Offer letter revision ${entry.revision} emailed by ${who.name} from ${entry.senderName}: ${application.name ?? ""} · ${application.jobTitle ?? ""}`),
  ]);
  return { letter: toLetter(saved) };
});

/**
 * An email Resend could not deliver. Does nothing unless it is an offer
 * letter; then the letter shows "Not delivered" and the person who sent it
 * gets a notification. Safe to run twice (Resend repeats its calls).
 */
export async function recordDeliveryProblem(providerId: string): Promise<boolean> {
  if (!ID.test(providerId)) return false;
  const db = getFirestore();
  const delivery = (await db.collection("offerLetterDeliveries").doc(providerId).get()).data();
  if (!delivery) return false;
  const applicationId = String(delivery.applicationId);
  const ref = letterRef(applicationId);
  const application = (await db.collection("jobApplications").doc(applicationId).get()).data() ?? {};
  const told = await db.runTransaction(async (transaction) => {
    const letter = (await transaction.get(ref)).data();
    const emails = (letter?.emails ?? []) as OfferEmailEntry[];
    const entry = emails.find((item) => item.id === delivery.emailId);
    if (!letter || !entry || entry.status === "not_delivered") return null;
    const sent = letter.sent?.emailId === entry.id ? { ...letter.sent, notDelivered: true } : letter.sent ?? null;
    transaction.update(ref, { sent, emails: emails.map((item) => (item.id === entry.id ? { ...item, status: "not_delivered" } : item)) });
    transaction.update(ref.collection("emails").doc(entry.id), { status: "not_delivered" });
    transaction.set(db.collection("jobApplicationReviews").doc(applicationId), { offerLetter: summary(letter, sent) }, { merge: true });
    return entry;
  });
  if (!told) return true;
  const organizationId = text(application.organizationId);
  await sendPush([told.byUid], {
    category: "jobs",
    title: "Offer letter not delivered",
    body: `The email to ${application.name ?? "the candidate"} did not arrive. Check the address and send the letter another way.`,
    url: organizationId ? `/companies/${encodeURIComponent(organizationId)}/jobs/applications?job=${encodeURIComponent(String(application.jobId ?? ""))}` : `/admin/jobs/applications?job=${encodeURIComponent(String(application.jobId ?? ""))}`,
    tag: `offer-letter-${applicationId}`,
    listId: `offer-letter-${told.id}`,
  }).catch((error) => logger.warn("The not-delivered notification failed.", { error }));
  return true;
}
