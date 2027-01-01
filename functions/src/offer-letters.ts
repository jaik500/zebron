/* eslint-disable max-len */
/**
 * Offer letters (ZEB-PLT-ARC-004 phase 3), actions of jobApplicationAction
 * (job-application-review.ts):
 *
 *   offerLetter      the current letter (owners, administrators, managers),
 *                    or for editors a draft prefilled from the job, the
 *                    application and the organization
 *   saveOfferLetter  owners and administrators (and Zebron platform
 *                    administrators): saves the letter as the next revision;
 *                    replaces the previous one and clears "sent"
 *   markOfferSent    owners, administrators, managers: date, who, note
 *   clearOfferSent   the same people: undo "Mark as sent"
 *
 * Stored in jobOfferLetters/{applicationId}: no Firestore rule, so no
 * browser (candidate, other organizations, or the organization's own staff)
 * reads it directly; a short summary goes on jobApplicationReviews (also
 * server-only) for the review list. Nothing here emails the candidate: only
 * "Send by email" does, when a person presses it (offer-letter-email.ts;
 * owner decision 1 January 2027).
 */
import { DocumentData, DocumentReference, FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { HttpsError } from "firebase-functions/v2/https";
import { ORGANIZATION_ROLE_RANK, OrganizationCaller, recordOrganizationEvent } from "./organization-caller";
import { OfferEmailEntry } from "./offer-letter-email-core";
import {
  OfferLetterInput,
  canEditOfferLetter,
  checkOfferLetterInput,
  employeeTypeFromJob,
  offerLetterAllowed,
  offerLetterSummary,
  payFromJob,
} from "./offer-letters-core";

type Data = Record<string, unknown>;

/** The caller as the letter needs: null means a platform administrator on a Zebron job. */
export interface LetterCaller {
  uid: string;
  name: string;
  canEdit: boolean;
  /** For the audit log. */
  caller: OrganizationCaller | null;
}

export function letterCaller(caller: OrganizationCaller | null, uid: string, tokenName: string): LetterCaller {
  if (!caller) return { uid, name: tokenName, canEdit: true, caller: null };
  const rank = ORGANIZATION_ROLE_RANK[caller.role] ?? 0;
  return { uid, name: caller.name || tokenName, canEdit: canEditOfferLetter(rank, caller.isPlatformAdmin), caller };
}

const millis = (value: unknown): number | null => (value instanceof Timestamp ? value.toMillis() : typeof value === "number" ? value : null);

export function toLetter(data: DocumentData): Data {
  const sent = (data.sent ?? null) as Data | null;
  const emails = (Array.isArray(data.emails) ? data.emails : []) as OfferEmailEntry[];
  return {
    language: data.language,
    candidateName: data.candidateName,
    jobTitle: data.jobTitle,
    type: data.type,
    startDate: data.startDate,
    pay: data.pay ?? null,
    placeOfWork: data.placeOfWork ?? "",
    manager: data.manager ?? "",
    replyBy: data.replyBy,
    extraTerms: data.extraTerms ?? "",
    signatoryName: data.signatoryName ?? "",
    signatoryTitle: data.signatoryTitle ?? "",
    employerName: data.employerName ?? "",
    employerAddress: data.employerAddress ?? "",
    employerLogoUrl: data.employerLogoUrl ?? "",
    revision: data.revision ?? 1,
    updatedAt: millis(data.updatedAt),
    updatedByName: data.updatedByName ?? "",
    sent: sent ? { at: millis(sent.at), byName: sent.byName ?? "", note: sent.note ?? "", emailId: sent.emailId ?? "", notDelivered: sent.notDelivered === true } : null,
    emails: emails.map(({ id, revision, at, byName, to, senderName, replyTo, status }) => ({ id, revision, at, byName, to, senderName, replyTo, status })),
  };
}

export function letterRef(applicationId: string) {
  return getFirestore().collection("jobOfferLetters").doc(applicationId);
}

export function auditLetter(organizationId: string, who: LetterCaller, applicationId: string, label: string, verb: string, summary: string) {
  if (!organizationId) return Promise.resolve();
  return recordOrganizationEvent(organizationId, who.caller, {
    id: `jobApplication_${applicationId}_${verb}_${Date.now()}`,
    action: verb,
    entityType: "jobApplication",
    entityId: applicationId,
    entityPath: `jobApplications/${applicationId}`,
    entityLabel: label,
    summary,
    severity: "info",
  }).catch(() => undefined);
}

/** A draft for a new letter, from the job, the application and the employer. */
async function prefill(application: DocumentData, who: LetterCaller): Promise<Data> {
  const db = getFirestore();
  const organizationId = typeof application.organizationId === "string" ? application.organizationId : "";
  const [job, organization, page] = await Promise.all([
    typeof application.jobId === "string" && application.jobId ? db.collection("jobs").doc(application.jobId).get() : Promise.resolve(null),
    organizationId ? db.collection("organizations").doc(organizationId).get() : Promise.resolve(null),
    organizationId ? db.collection("companyPages").doc(organizationId).get() : Promise.resolve(null),
  ]);
  const jobData = job?.data() ?? {};
  const org = organization?.data() ?? {};
  const logo = String(page?.get("logoUrl") ?? org.logoUrl ?? "");
  // Jobs keep their place under location {city, state, country}.
  const where = (jobData.location ?? {}) as Record<string, unknown>;
  const place = [where.city, where.state, where.country].filter((part) => typeof part === "string" && part).join(", ");
  const day = 86400000;
  return {
    language: org.defaultLanguage === "fr" ? "fr" : "en",
    candidateName: application.name ?? "",
    jobTitle: application.jobTitle ?? jobData.title ?? "",
    type: employeeTypeFromJob(jobData.employmentType),
    startDate: Date.now() + 14 * day,
    pay: payFromJob(jobData.compensation, where.country ?? org.country),
    placeOfWork: jobData.workArrangement === "remote" ? "Remote" : place,
    manager: "",
    replyBy: Date.now() + 7 * day,
    extraTerms: "",
    signatoryName: who.name,
    signatoryTitle: "",
    employerName: String(org.name ?? application.organizationName ?? "Zebron"),
    employerAddress: [org.address, org.city, org.country].filter((part) => typeof part === "string" && part).join(", "),
    employerLogoUrl: /^https:\/\//.test(logo) ? logo : "",
    revision: 0,
    updatedAt: null,
    updatedByName: "",
    sent: null,
  };
}

export async function getOfferLetter(applicationId: string, application: DocumentData, who: LetterCaller): Promise<Data> {
  const stored = (await letterRef(applicationId).get()).data();
  if (stored) return { letter: toLetter(stored), isDraft: false, canEdit: who.canEdit };
  // Managers see a letter only once it exists (they don't see pay otherwise).
  if (!who.canEdit) return { letter: null, isDraft: false, canEdit: false };
  return { letter: await prefill(application, who), isDraft: true, canEdit: true };
}

export async function saveOfferLetter(applicationId: string, application: DocumentData, reviewRef: DocumentReference, who: LetterCaller, data: unknown): Promise<Data> {
  if (!who.canEdit) throw new HttpsError("permission-denied", "Only the organization's owners and administrators can write offer letters (ZPLT-OFR-002).");
  if (!offerLetterAllowed(application.status)) throw new HttpsError("failed-precondition", "Set the application to Offer first (ZPLT-OFR-003).");
  const check = checkOfferLetterInput(data);
  if (!check.ok) throw new HttpsError("invalid-argument", check.error);
  const input: OfferLetterInput = check.value;
  const organizationId = typeof application.organizationId === "string" ? application.organizationId : "";
  const ref = letterRef(applicationId);
  const { next: revision, emails } = await getFirestore().runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    const next = (typeof current?.revision === "number" ? current.revision : 0) + 1;
    transaction.set(ref, {
      ...input,
      applicationId,
      organizationId: organizationId || null,
      jobId: application.jobId ?? "",
      revision: next,
      createdBy: current?.createdBy ?? who.uid,
      updatedBy: who.uid,
      updatedByName: who.name,
      updatedAt: FieldValue.serverTimestamp(),
      sent: null,
      // What was emailed before, and today's count, outlive the revision.
      emails: current?.emails ?? [],
      emailDay: current?.emailDay ?? "",
      emailCount: current?.emailCount ?? 0,
    });
    transaction.set(reviewRef, {
      organizationId: organizationId || null,
      jobId: application.jobId ?? "",
      offerLetter: offerLetterSummary({ revision: next, language: input.language, sentAt: null, sentByName: "" }),
    }, { merge: true });
    return { next, emails: current?.emails ?? [] };
  });
  const label = `${application.name ?? ""} · ${application.jobTitle ?? ""}`;
  await auditLetter(organizationId, who, applicationId, label, "offer_letter_saved", `Offer letter revision ${revision} saved (${input.language}): ${label}`);
  return { letter: toLetter({ ...input, revision, updatedAt: Date.now(), updatedByName: who.name, sent: null, emails }) };
}

export async function markOfferSent(applicationId: string, application: DocumentData, reviewRef: DocumentReference, who: LetterCaller, data: Data, undo: boolean): Promise<Data> {
  const ref = letterRef(applicationId);
  const note = typeof data.note === "string" ? data.note.trim().slice(0, 500) : "";
  const sentAt = typeof data.sentAt === "number" && Number.isFinite(data.sentAt) ? Math.round(data.sentAt) : Date.now();
  if (!undo && (sentAt > Date.now() + 86400000 || sentAt < Date.now() - 366 * 86400000)) {
    throw new HttpsError("invalid-argument", "Choose the date the letter was sent (ZPLT-OFR-001).");
  }
  const sent = undo ? null : { at: sentAt, byUid: who.uid, byName: who.name, note };
  const letter = await getFirestore().runTransaction(async (transaction) => {
    const current = (await transaction.get(ref)).data();
    if (!current) throw new HttpsError("failed-precondition", "There is no offer letter for this application yet (ZPLT-OFR-003).");
    if (undo && current.sent?.emailId && current.sent.notDelivered !== true) {
      throw new HttpsError("failed-precondition", "Zebron emailed this letter, so it stays marked as sent (ZPLT-OFR-005).");
    }
    transaction.update(ref, { sent, sentUpdatedAt: FieldValue.serverTimestamp() });
    transaction.set(reviewRef, {
      offerLetter: offerLetterSummary({ revision: current.revision ?? 1, language: current.language ?? "en", sentAt: sent?.at ?? null, sentByName: sent?.byName ?? "" }),
    }, { merge: true });
    return { ...current, sent };
  });
  const organizationId = typeof application.organizationId === "string" ? application.organizationId : "";
  const label = `${application.name ?? ""} · ${application.jobTitle ?? ""}`;
  await auditLetter(organizationId, who, applicationId, label, undo ? "offer_letter_unsent" : "offer_letter_sent",
    undo ? `Offer letter no longer marked as sent: ${label}` : `Offer letter marked as sent by ${who.name}: ${label}${note ? ` (${note})` : ""}`);
  return { letter: toLetter(letter) };
}
