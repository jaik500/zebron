/* eslint-disable max-len */
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {DEMO_NOT_SENT, isDemoOrganization} from "./demo/demo-core";
import {loadOrganizationCaller, recordOrganizationEvent} from "./organization-caller";
import {
  MAX_LISTED_COMPANY_JOBS,
  MAX_OPEN_COMPANY_JOBS,
  companyJobExpiresAt,
  companyMayManage,
  readCompanyJob,
} from "./company-jobs-policy";

const REGION = "us-central1";
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const REFUSAL = "Only the organization's owners and administrators can manage its jobs.";

type Data = Record<string, unknown>;

const millis = (value: unknown): number | null => (value instanceof Timestamp ? value.toMillis() : null);

/**
 * A job as the Manage jobs page and the job form need it.
 *
 * @param {string} id The job id.
 * @param {Data} job The stored job.
 * @param {string} organizationId The company's organization.
 * @return {Data} Plain values (dates in milliseconds).
 */
function toManagedJob(id: string, job: Data, organizationId: string): Data {
  const location = (job.location ?? {}) as Data;
  const pay = (job.compensation ?? {}) as Data;
  return {
    id,
    title: job.title ?? "",
    description: job.description ?? "",
    employmentType: job.employmentType ?? "",
    workArrangement: job.workArrangement ?? "",
    categoryName: job.categoryName ?? "",
    country: location.country ?? "",
    city: location.city ?? "",
    state: location.state ?? "",
    payMin: typeof pay.min === "number" ? pay.min : null,
    payMax: typeof pay.max === "number" ? pay.max : null,
    payPeriod: pay.period ?? "",
    skills: Array.isArray(job.skills) ? job.skills : [],
    applicationUrl: job.applicationUrl ?? "",
    applyOnZebron: job.applyOnZebron === true,
    deadline: millis(job.applicationDeadline),
    status: job.status ?? "draft",
    closedReason: job.closedReason ?? null,
    expiresAt: millis(job.expiresAt),
    postedAt: millis(job.postedAt) ?? millis(job.createdAt),
    updatedAt: millis(job.updatedAt) ?? millis(job.createdAt),
    /** False for copies imported from other sites: shown, not editable. */
    editable: companyMayManage(job, organizationId),
  };
}

/**
 * companyJobAction (network plan 2e): an organization's owners and
 * administrators (and Zebron platform administrators) list, post, edit,
 * close, reopen and delete the organization's jobs. Jobs are written here,
 * never by the browser (firestore.rules keeps jobs to platform admins).
 */
export const companyJobAction = onCall({region: REGION}, async (request) => {
  const data = (request.data ?? {}) as Data;
  const action = typeof data.action === "string" ? data.action : "";
  const organizationId = typeof data.organizationId === "string" ? data.organizationId : "";
  if (!ID.test(organizationId)) throw new HttpsError("invalid-argument", "Choose the organization.");
  const caller = await loadOrganizationCaller(request, organizationId, 4, REFUSAL);
  const db = getFirestore();
  const jobs = db.collection("jobs");

  if (action === "list") {
    const snapshot = await jobs.where("organizationId", "==", organizationId).limit(MAX_LISTED_COMPANY_JOBS).get();
    const list = snapshot.docs.map((doc) => toManagedJob(doc.id, doc.data(), organizationId))
      .sort((a, b) => Number(b.updatedAt ?? 0) - Number(a.updatedAt ?? 0));
    return {jobs: list, maxOpen: MAX_OPEN_COMPANY_JOBS};
  }

  const jobId = typeof data.jobId === "string" ? data.jobId : "";
  if (jobId && !ID.test(jobId)) throw new HttpsError("invalid-argument", "This job no longer exists.");
  const ref = jobId ? jobs.doc(jobId) : jobs.doc();
  const existing = jobId ? (await ref.get()).data() : undefined;
  if (jobId && !companyMayManage(existing, organizationId)) {
    throw new HttpsError("permission-denied", existing ? "This job cannot be changed here." : "This job no longer exists.");
  }

  const openCount = async (): Promise<number> =>
    (await jobs.where("organizationId", "==", organizationId).where("status", "==", "active").count().get()).data().count;
  const audit = (verb: string, title: string, severity: "info" | "notice" = "info") =>
    recordOrganizationEvent(organizationId, caller, {
      id: `job_${ref.id}_${verb}_${Date.now()}`,
      action: verb,
      entityType: "job",
      entityId: ref.id,
      entityPath: ref.path,
      entityLabel: title,
      summary: `Job ${verb}: ${title}`,
      severity,
    }).catch(() => undefined);

  if (action === "get") {
    return {job: toManagedJob(ref.id, existing ?? {}, organizationId)};
  }

  if (action === "save") {
    // The job board is public.
    if (isDemoOrganization(organizationId)) throw new HttpsError("failed-precondition", DEMO_NOT_SENT);
    const check = readCompanyJob(data.job);
    if (!check.ok) throw new HttpsError("invalid-argument", check.error);
    const job = check.job;
    const now = Date.now();
    const wasActive = existing?.status === "active";
    if (job.status === "active" && !wasActive && (await openCount()) >= MAX_OPEN_COMPANY_JOBS) {
      throw new HttpsError("resource-exhausted", "You have 50 open jobs, the most at once. Close one first.");
    }
    // The employer's name: the company page's, else the organization's.
    const [page, organization] = await Promise.all([
      db.collection("companyPages").doc(organizationId).get(),
      db.collection("organizations").doc(organizationId).get(),
    ]);
    const organizationName = String(page.get("name") ?? organization.get("name") ?? "").trim();
    if (!organizationName) throw new HttpsError("failed-precondition", "Your organization has no name yet. Add it in Settings first.");

    // A draft is "posted" when it first goes live; a live or closed job keeps its date.
    const postedMillis = (existing && existing.status !== "draft" ? millis(existing.postedAt) : null) ?? now;
    const expires = companyJobExpiresAt(job.deadlineMillis, postedMillis);
    if (job.status === "active" && expires <= now) {
      throw new HttpsError("failed-precondition", "This job would close at once. Set a later deadline.");
    }
    const fields: Data = {
      title: job.title,
      description: job.description,
      employmentType: job.employmentType,
      workArrangement: job.workArrangement,
      categoryName: job.categoryName,
      location: {city: job.city, state: job.state, country: job.country},
      compensation: job.pay ?? FieldValue.delete(),
      skills: job.skills,
      tags: [],
      applicationUrl: job.applicationUrl,
      applyOnZebron: job.applyOnZebron,
      applicationDeadline: job.deadlineMillis !== null ? Timestamp.fromMillis(job.deadlineMillis) : null,
      postedAt: Timestamp.fromMillis(postedMillis),
      expiresAt: Timestamp.fromMillis(expires),
      closedReason: null,
      status: job.status,
      organizationId,
      organizationName,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: caller.uid,
    };
    if (existing) {
      await ref.update(fields);
    } else {
      if (!job.pay) delete fields.compensation;
      await ref.set({
        ...fields,
        featured: false,
        jobOrigin: "organization",
        sourceName: "Zebron",
        createdBy: caller.uid,
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    await audit(existing ? "updated" : job.status === "active" ? "posted" : "drafted", job.title);
    return {id: ref.id};
  }

  if (!existing) throw new HttpsError("invalid-argument", "Choose a job.");
  const title = String(existing.title ?? "");

  if (action === "close") {
    await ref.update({status: "closed", closedReason: "manual", updatedAt: FieldValue.serverTimestamp(), updatedBy: caller.uid});
    await audit("closed", title);
    return {ok: true};
  }

  if (action === "reopen") {
    const now = Date.now();
    const expires = millis(existing.expiresAt) ?? companyJobExpiresAt(millis(existing.applicationDeadline), millis(existing.postedAt) ?? now);
    if (expires <= now) {
      throw new HttpsError("failed-precondition", "This job's closing date has passed. Edit it and set a new deadline.");
    }
    if (existing.status !== "active" && (await openCount()) >= MAX_OPEN_COMPANY_JOBS) {
      throw new HttpsError("resource-exhausted", "You have 50 open jobs, the most at once. Close one first.");
    }
    await ref.update({status: "active", closedReason: null, updatedAt: FieldValue.serverTimestamp(), updatedBy: caller.uid});
    await audit("reopened", title);
    return {ok: true};
  }

  if (action === "delete") {
    await ref.delete();
    await audit("deleted", title, "notice");
    return {ok: true};
  }

  throw new HttpsError("invalid-argument", "Unknown action.");
});
