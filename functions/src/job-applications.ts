/**
 * Apply on Zebron: applications for jobs that take them on Zebron
 * (`jobs/{jobId}.applyOnZebron == true`, set in Admin → Jobs).
 *
 * The applicant signs in, uploads a CV (and optionally a cover letter) to
 * Storage under jobApplications/{uid}/{jobId}/, then calls
 * submitJobApplication. This function checks the job and the files, saves
 * jobApplications/{jobId}_{uid} (one application per person per job),
 * emails the applicant a confirmation and the hiring inbox the details,
 * and notifies platform administrators. Administrators review
 * applications in Admin → Jobs → Applications.
 */
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { pushToPlatformAdmins } from "./push-notifications";
import {
  APPLICATION_FILE_TYPES,
  MAX_APPLICATION_FILE_BYTES,
  checkApplicationInput,
  applicationFolder,
} from "./job-applications-core";

const SITE_URL = "https://zebron.org";
/** Where Zebron receives applications (the Zebron contact mailbox). */
const HIRING_INBOX = "contact@zebron.org";

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function outboxEmail(recipientEmail: string, subject: string, text: string, html: string) {
  const at = FieldValue.serverTimestamp();
  return {
    type: "job_application",
    recipientEmail,
    subject,
    text,
    html,
    status: "pending",
    attemptCount: 0,
    createdAt: at,
    updatedAt: at,
    sentAt: null,
    lastAttemptAt: null,
    nextAttemptAt: at,
    leaseExpiresAt: null,
    lastError: null,
  };
}

export const submitJobApplication = onCall(
  { region: "us-central1" },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Sign in to apply.");
    }

    const checked = checkApplicationInput(request.data, uid);
    if (!checked.ok) {
      throw new HttpsError("invalid-argument", checked.error);
    }
    const input = checked.value;

    const db = getFirestore();
    const jobSnap = await db.doc(`jobs/${input.jobId}`).get();
    const job = jobSnap.data();
    const expiresAt = job?.expiresAt?.toMillis?.() as number | undefined;
    if (!job || job.status !== "active" || (expiresAt && expiresAt <= Date.now())) {
      throw new HttpsError("failed-precondition", "This job is no longer open.");
    }
    if (job.applyOnZebron !== true) {
      throw new HttpsError("failed-precondition", "This job doesn't take applications on Zebron.");
    }

    // The files must be the applicant's own uploads for this job, of an
    // allowed type and size (the Storage rules check the same on upload).
    const bucket = getStorage().bucket();
    const folder = applicationFolder(uid, input.jobId);
    const files: Array<{ path: string; name: string; contentType: string; size: number }> = [];
    for (const file of [input.cv, input.coverLetterFile].filter((item) => item !== null)) {
      const [exists] = await bucket.file(file.path).exists();
      if (!exists || !file.path.startsWith(folder)) {
        throw new HttpsError("failed-precondition", "Your file didn't finish uploading. Please choose it again.");
      }
      const [metadata] = await bucket.file(file.path).getMetadata();
      const size = Number(metadata.size ?? 0);
      const contentType = String(metadata.contentType ?? "");
      if (!APPLICATION_FILE_TYPES.includes(contentType) || size <= 0 || size > MAX_APPLICATION_FILE_BYTES) {
        throw new HttpsError("invalid-argument", "Files must be PDF or Word documents up to 5 MB.");
      }
      files.push({ path: file.path, name: file.name, contentType, size });
    }

    const applicationRef = db.doc(`jobApplications/${input.jobId}_${uid}`);
    const application = {
      jobId: input.jobId,
      jobTitle: String(job.title ?? "").slice(0, 200),
      organizationName: String(job.organizationName ?? "").slice(0, 200),
      userId: uid,
      name: input.name,
      email: input.email,
      phone: input.phone,
      city: input.city,
      coverLetter: input.coverLetter,
      cv: files[0],
      coverLetterFile: files[1] ?? null,
      status: "new",
      notes: "",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    try {
      await applicationRef.create(application);
    } catch (error) {
      if ((error as { code?: number }).code === 6) {
        throw new HttpsError("already-exists", "You've already applied for this job.");
      }
      logger.error("Saving a job application failed.", { error, jobId: input.jobId });
      throw new HttpsError("internal", "Your application couldn't be sent. Please try again.");
    }

    const title = application.jobTitle;
    const reviewUrl = `${SITE_URL}/admin/jobs/applications?job=${encodeURIComponent(input.jobId)}`;
    const batch = db.batch();
    batch.create(db.collection("organizationEmailOutbox").doc(), outboxEmail(
      input.email,
      `We received your application: ${title}`,
      `Hello ${input.name},\n\nThank you for applying for ${title} at ${application.organizationName}. ` +
        `Your application and CV reached us. We'll contact you if your profile matches what we need.\n\n` +
        `You can see your application on the job page: ${SITE_URL}/jobs/${input.jobId}\n\nThe Zebron team`,
      `<p>Hello ${escapeHtml(input.name)},</p><p>Thank you for applying for <strong>${escapeHtml(title)}</strong> at ${escapeHtml(application.organizationName)}. ` +
        `Your application and CV reached us. We'll contact you if your profile matches what we need.</p>` +
        `<p><a href="${SITE_URL}/jobs/${encodeURIComponent(input.jobId)}" style="color:#007979">See the job</a></p><p>The Zebron team</p>`,
    ));
    const details = [
      `Name: ${input.name}`,
      `Email: ${input.email}`,
      input.phone ? `Phone: ${input.phone}` : "",
      input.city ? `City: ${input.city}` : "",
      `CV: ${files[0].name}`,
      files[1] ? `Cover letter file: ${files[1].name}` : "",
    ].filter(Boolean);
    batch.create(db.collection("organizationEmailOutbox").doc(), outboxEmail(
      HIRING_INBOX,
      `New application: ${title} (${input.name})`,
      `${details.join("\n")}\n\n${input.coverLetter ? `Cover letter:\n${input.coverLetter}\n\n` : ""}` +
        `Review it and open the CV: ${reviewUrl}\n`,
      `<p>${details.map(escapeHtml).join("<br>")}</p>` +
        (input.coverLetter ? `<p><strong>Cover letter</strong><br>${escapeHtml(input.coverLetter).replace(/\n/g, "<br>")}</p>` : "") +
        `<p><a href="${escapeHtml(reviewUrl)}" style="color:#007979">Review it and open the CV</a></p>`,
    ));
    await batch.commit().catch((error) => logger.error("Queuing application emails failed.", { error, jobId: input.jobId }));
    await pushToPlatformAdmins({ title: "New job application", body: `${title}: ${input.name}`, url: "/admin/jobs/applications", tag: `application-${input.jobId}` });

    logger.info("Job application received.", { jobId: input.jobId, uid });
    return { id: applicationRef.id };
  },
);
