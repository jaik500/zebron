/**
 * Reviewing Apply on Zebron applications (jobApplications/{jobId}_{uid}).
 *
 * jobApplicationAction is used by:
 * - Organizations: owners, administrators and managers of the organization
 *   that posted the job (`organizationId` on the application) list, update,
 *   open files and schedule interviews (/companies/:key/jobs/applications).
 * - Zebron platform administrators: every application (Admin → Jobs →
 *   Applications).
 *
 * Staff notes are kept in jobApplicationReviews/{applicationId}, which no
 * browser can read (no rule), so candidates never see them; the candidate
 * can read their own jobApplications document (My applications).
 *
 * Offer letters (ZEB-PLT-ARC-004 phase 3, offer-letters.ts): actions
 * offerLetter, saveOfferLetter (owners and administrators), markOfferSent and
 * clearOfferSent (managers too). None of these emails anybody; "Send by email"
 * is its own function (offer-letter-email.ts; owner, 1 January 2027); the letter is in jobOfferLetters, a summary on jobApplicationReviews.
 *
 * Owner decisions (22 December 2026): no emails to candidates on status
 * changes; scheduling or changing an interview sends ONE email (with a
 * Google Calendar link) and a phone notification; cancelling sends none.
 */
import { randomUUID } from "node:crypto";
import { DocumentData, FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import { CallableRequest, HttpsError, onCall } from "firebase-functions/v2/https";
import { loadOrganizationCaller, recordOrganizationEvent, OrganizationCaller } from "./organization-caller";
import { isPlatformAdministrator } from "./platform-admin-authorization";
import { sendPush } from "./push-notifications";
import {
  APPLICATION_STATUSES,
  ApplicationStatus,
  checkInterviewInput,
  interviewEmail,
  interviewWhen,
} from "./job-applications-core";
import { getOfferLetter, letterCaller, markOfferSent, saveOfferLetter } from "./offer-letters";

const SITE_URL = "https://zebron.org";
const ID = /^[A-Za-z0-9_-]{1,200}$/;
const REFUSAL = "Only the organization's owners, administrators and managers can see its job applications.";

type Data = Record<string, unknown>;

function millis(value: unknown): number | null {
  return value instanceof Timestamp ? value.toMillis() : null;
}

/** An application as the review pages get it (dates in milliseconds). */
function toReviewed(id: string, data: DocumentData, notes: string, offerLetter: unknown = null): Data {
  const interview = data.interview as Data | null | undefined;
  return {
    id,
    jobId: data.jobId ?? "",
    jobTitle: data.jobTitle ?? "",
    organizationId: data.organizationId ?? null,
    organizationName: data.organizationName ?? "",
    userId: data.userId ?? "",
    name: data.name ?? "",
    email: data.email ?? "",
    phone: data.phone ?? "",
    city: data.city ?? "",
    coverLetter: data.coverLetter ?? "",
    cv: data.cv ? { name: (data.cv as Data).name ?? "" } : null,
    coverLetterFile: data.coverLetterFile ? { name: (data.coverLetterFile as Data).name ?? "" } : null,
    status: data.status ?? "new",
    employeeId: data.employeeId ?? null,
    employerOrganizationId: data.employerOrganizationId ?? null,
    notes,
    offerLetter: offerLetter ?? null,
    interview: interview ? { ...interview, startsAt: millis(interview.startsAt), scheduledAt: millis(interview.scheduledAt) } : null,
    createdAt: millis(data.createdAt),
    updatedAt: millis(data.updatedAt),
  };
}

/** Who may act on this application: the posting organization's staff, or a platform administrator. */
export async function authorizeApplication(request: CallableRequest<unknown>, application: DocumentData): Promise<OrganizationCaller | null> {
  const organizationId = typeof application.organizationId === "string" ? application.organizationId : "";
  if (organizationId) {
    return loadOrganizationCaller(request, organizationId, 3, REFUSAL);
  }
  if (!(await isPlatformAdministrator(request))) {
    throw new HttpsError("permission-denied", "Only Zebron administrators can see these applications.");
  }
  return null;
}

/** The Firebase download address of a stored file (its download token; one is added if missing). */
async function downloadUrl(path: string): Promise<string> {
  const bucket = getStorage().bucket();
  const file = bucket.file(path);
  const [exists] = await file.exists();
  if (!exists) throw new HttpsError("not-found", "This file is no longer available.");
  const [metadata] = await file.getMetadata();
  let token = String(metadata.metadata?.firebaseStorageDownloadTokens ?? "").split(",")[0];
  if (!token) {
    token = randomUUID();
    await file.setMetadata({ metadata: { firebaseStorageDownloadTokens: token } });
  }
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

function audit(organizationId: string, caller: OrganizationCaller | null, applicationId: string, label: string, verb: string, summary: string) {
  if (!organizationId) return Promise.resolve();
  return recordOrganizationEvent(organizationId, caller, {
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

export const jobApplicationAction = onCall({ region: "us-central1" }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  const data = (request.data ?? {}) as Data;
  const action = typeof data.action === "string" ? data.action : "";
  const db = getFirestore();

  if (action === "list") {
    const organizationId = typeof data.organizationId === "string" ? data.organizationId : "";
    const jobId = typeof data.jobId === "string" && ID.test(data.jobId) ? data.jobId : "";
    let found;
    if (organizationId) {
      if (!ID.test(organizationId)) throw new HttpsError("invalid-argument", "Choose the organization.");
      await loadOrganizationCaller(request, organizationId, 3, REFUSAL);
      found = await db.collection("jobApplications").where("organizationId", "==", organizationId).limit(500).get();
    } else {
      if (!(await isPlatformAdministrator(request))) {
        throw new HttpsError("permission-denied", "Only Zebron administrators can see these applications.");
      }
      const all = db.collection("jobApplications");
      found = await (jobId ? all.where("jobId", "==", jobId).limit(500) : all.orderBy("createdAt", "desc").limit(500)).get();
    }
    const reviews = found.empty ? [] : await db.getAll(...found.docs.map((doc) => db.collection("jobApplicationReviews").doc(doc.id)));
    const notesById = new Map(reviews.map((review) => [review.id, review.exists && review.get("notes") !== undefined ? String(review.get("notes") ?? "") : null]));
    const lettersById = new Map(reviews.map((review) => [review.id, review.exists ? review.get("offerLetter") ?? null : null]));
    const applications = found.docs
      // Applications from before December 2026 kept their notes on the application itself.
      .map((doc) => toReviewed(doc.id, doc.data(), notesById.get(doc.id) ?? String(doc.get("notes") ?? ""), lettersById.get(doc.id)))
      .sort((a, b) => Number(b.createdAt ?? 0) - Number(a.createdAt ?? 0));
    return { applications };
  }

  const applicationId = typeof data.applicationId === "string" ? data.applicationId : "";
  if (!ID.test(applicationId)) throw new HttpsError("invalid-argument", "This application no longer exists.");
  const ref = db.collection("jobApplications").doc(applicationId);
  const snap = await ref.get();
  const application = snap.data();
  if (!application) throw new HttpsError("not-found", "This application no longer exists.");
  const caller = await authorizeApplication(request, application);
  const organizationId = typeof application.organizationId === "string" ? application.organizationId : "";
  const label = `${application.name ?? ""} · ${application.jobTitle ?? ""}`;

  if (action === "file") {
    const which = data.which === "coverLetterFile" ? "coverLetterFile" : "cv";
    const stored = application[which] as Data | null | undefined;
    const path = typeof stored?.path === "string" ? stored.path : "";
    if (!path) throw new HttpsError("not-found", "This file is no longer available.");
    return { url: await downloadUrl(path) };
  }

  if (action === "update") {
    const status = String(data.status ?? "") as ApplicationStatus;
    if (!APPLICATION_STATUSES.includes(status)) throw new HttpsError("invalid-argument", "Choose a status.");
    const notes = typeof data.notes === "string" ? data.notes.slice(0, 4000) : "";
    const batch = db.batch();
    batch.update(ref, { status, notes: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
    batch.set(db.collection("jobApplicationReviews").doc(applicationId), {
      notes,
      organizationId: organizationId || null,
      jobId: application.jobId ?? "",
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: request.auth.uid,
    }, { merge: true });
    await batch.commit();
    if (status !== application.status) {
      await audit(organizationId, caller, applicationId, label, "status_changed", `Application ${label}: ${application.status} → ${status}`);
    }
    return { ok: true };
  }

  if (action === "offerLetter" || action === "saveOfferLetter" || action === "markOfferSent" || action === "clearOfferSent") {
    const who = letterCaller(caller, request.auth.uid, String(request.auth.token.name ?? request.auth.token.email ?? ""));
    const reviewRef = db.collection("jobApplicationReviews").doc(applicationId);
    if (action === "offerLetter") return getOfferLetter(applicationId, application, who);
    if (action === "saveOfferLetter") return saveOfferLetter(applicationId, application, reviewRef, who, data.letter);
    return markOfferSent(applicationId, application, reviewRef, who, data, action === "clearOfferSent");
  }

  if (action === "cancelInterview") {
    await ref.update({
      interview: null,
      status: application.status === "interview" ? "shortlisted" : application.status,
      updatedAt: FieldValue.serverTimestamp(),
    });
    await audit(organizationId, caller, applicationId, label, "interview_cancelled", `Interview cancelled: ${label}`);
    return { ok: true };
  }

  if (action === "interview") {
    const checked = checkInterviewInput(data.interview);
    if (!checked.ok) throw new HttpsError("invalid-argument", checked.error);
    const interview = checked.value;
    const changed = Boolean(application.interview);
    await ref.update({
      interview: {
        ...interview,
        startsAt: Timestamp.fromMillis(interview.startsAt),
        scheduledAt: FieldValue.serverTimestamp(),
        scheduledBy: request.auth.uid,
      },
      status: "interview",
      updatedAt: FieldValue.serverTimestamp(),
    });

    const title = String(application.jobTitle ?? "the job");
    const employer = String(application.organizationName ?? "Zebron");
    const message = interviewEmail(String(application.name ?? ""), title, employer, interview, changed, SITE_URL);
    const at = FieldValue.serverTimestamp();
    await db.collection("organizationEmailOutbox").add({
      type: "job_interview",
      recipientEmail: String(application.email ?? ""),
      userId: application.userId ?? null,
      subject: message.subject,
      text: message.text,
      status: "pending",
      attemptCount: 0,
      createdAt: at,
      updatedAt: at,
      sentAt: null,
      lastAttemptAt: null,
      nextAttemptAt: at,
      leaseExpiresAt: null,
      lastError: null,
    }).catch((error) => logger.error("Queuing the interview email failed.", { error, applicationId }));
    if (typeof application.userId === "string") {
      await sendPush([application.userId], {
        category: "jobs",
        title: changed ? "Interview changed" : "Interview invitation",
        body: `${title}: ${interviewWhen(interview.startsAt, interview.timeZone)}`,
        url: "/jobs/applications",
        tag: `interview-${applicationId}`,
      });
    }
    await audit(organizationId, caller, applicationId, label, changed ? "interview_changed" : "interview_scheduled",
      `Interview ${changed ? "changed" : "scheduled"}: ${label}`);
    return { ok: true };
  }

  throw new HttpsError("invalid-argument", "Unknown action.");
});
