/* eslint-disable max-len */
/**
 * employeeAction (ZEB-PLT-ARC-004, phase 1): an organization's employee
 * records, organizations/{orgId}/employees/{employeeId}.
 *
 * No browser reads or writes these documents (no Firestore rule): every
 * action comes through this callable, so pay can be left out for managers.
 *
 *   list    managers and above (pay only for owners and administrators)
 *   create  managers and above; from a Hired application (applicationId) or by hand
 *   update  managers and above (pay only owners and administrators)
 *   end     owners and administrators: records the end date; the record is
 *           kept 5 years (deleteAfter), owner decision 22 December 2026
 *
 * Zebron's own jobs (no organizationId) hire into the Zebron (internal)
 * organization named in platformConfig/employer.organizationId
 * (scripts/set-zebron-employer.mjs). Every change goes to the
 * organization's audit log.
 */
import { DocumentData, FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { CallableRequest, HttpsError, onCall } from "firebase-functions/v2/https";
import { ORGANIZATION_ROLE_RANK, OrganizationCaller, loadOrganizationCaller, recordOrganizationEvent } from "./organization-caller";
import { isPlatformAdministrator } from "./platform-admin-authorization";
import { MANAGE_RANK, PAY_RANK, checkEmployeeInput, deleteAfter, employeeStatus } from "./employees-core";

const REGION = "us-central1";
const ID = /^[A-Za-z0-9_-]{1,200}$/;
const REFUSAL = "Only the organization's owners, administrators and managers can see its employees.";
const MAX_LISTED = 500;
type Data = Record<string, unknown>;

const millis = (value: unknown): number | null => (value instanceof Timestamp ? value.toMillis() : null);

function canSeePay(caller: OrganizationCaller): boolean {
  return caller.isPlatformAdmin || (ORGANIZATION_ROLE_RANK[caller.role] ?? 0) >= PAY_RANK;
}

/** A record as the Employees page gets it (dates in milliseconds; pay only when allowed). */
function toEmployee(id: string, data: DocumentData, withPay: boolean): Data {
  const startDate = millis(data.startDate) ?? 0;
  const endDate = millis(data.endDate);
  return {
    id,
    name: data.name ?? "",
    email: data.email ?? "",
    phone: data.phone ?? "",
    city: data.city ?? "",
    jobTitle: data.jobTitle ?? "",
    type: data.type ?? "employee",
    startDate,
    endDate,
    endReason: data.endReason ?? "",
    status: employeeStatus(startDate, endDate),
    manager: data.manager ?? "",
    pay: withPay ? (data.pay ?? null) : undefined,
    applicationId: data.applicationId ?? null,
    jobTitleApplied: data.jobTitleApplied ?? "",
    userId: data.userId ?? null,
    createdAt: millis(data.createdAt),
    updatedAt: millis(data.updatedAt),
  };
}

/** The organization Zebron hires into (Zebron (internal)). */
async function zebronEmployer(): Promise<string> {
  const config = await getFirestore().collection("platformConfig").doc("employer").get();
  const id = String(config.get("organizationId") ?? "");
  if (!ID.test(id)) {
    throw new HttpsError(
      "failed-precondition",
      "Zebron's own organization (Zebron (internal)) isn't set up yet, so hires for Zebron's jobs can't be recorded. Ask a Zebron platform administrator.",
    );
  }
  return id;
}

function audit(organizationId: string, caller: OrganizationCaller, employeeId: string, label: string, verb: string, summary: string) {
  return recordOrganizationEvent(organizationId, caller, {
    id: `employee_${employeeId}_${verb}_${Date.now()}`,
    action: verb,
    entityType: "employee",
    entityId: employeeId,
    entityPath: `organizations/${organizationId}/employees/${employeeId}`,
    entityLabel: label,
    summary,
    severity: verb === "ended" ? "notice" : "info",
  }).catch(() => undefined);
}

async function caller(request: CallableRequest<unknown>, organizationId: string): Promise<OrganizationCaller> {
  if (!ID.test(organizationId)) throw new HttpsError("invalid-argument", "Choose the organization.");
  return loadOrganizationCaller(request, organizationId, MANAGE_RANK, REFUSAL);
}

export const employeeAction = onCall({ region: REGION }, async (request) => {
  const data = (request.data ?? {}) as Data;
  const action = typeof data.action === "string" ? data.action : "";
  const db = getFirestore();

  if (action === "create") {
    const applicationId = typeof data.applicationId === "string" ? data.applicationId : "";
    let organizationId = typeof data.organizationId === "string" ? data.organizationId : "";
    let application: DocumentData | undefined;
    const applicationRef = applicationId ? db.collection("jobApplications").doc(applicationId) : null;
    if (applicationRef) {
      if (!ID.test(applicationId)) throw new HttpsError("invalid-argument", "This application no longer exists.");
      application = (await applicationRef.get()).data();
      if (!application) throw new HttpsError("not-found", "This application no longer exists.");
      if (application.status !== "hired") throw new HttpsError("failed-precondition", "Mark the application Hired first.");
      if (application.employeeId) throw new HttpsError("already-exists", "An employee record already exists for this application.");
      const jobOrganization = typeof application.organizationId === "string" ? application.organizationId : "";
      if (jobOrganization) {
        organizationId = jobOrganization;
      } else {
        if (!(await isPlatformAdministrator(request))) {
          throw new HttpsError("permission-denied", "Only Zebron administrators can hire for Zebron's own jobs.");
        }
        organizationId = await zebronEmployer();
      }
    }
    const who = await caller(request, organizationId);
    const check = checkEmployeeInput(data.employee, canSeePay(who));
    if (!check.ok) throw new HttpsError("invalid-argument", check.error);
    const employee = check.value;
    const ref = db.collection("organizations").doc(organizationId).collection("employees").doc();
    const record: Data = {
      organizationId,
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      city: employee.city,
      jobTitle: employee.jobTitle,
      type: employee.type,
      startDate: Timestamp.fromMillis(employee.startDate),
      endDate: null,
      endReason: "",
      deleteAfter: null,
      manager: employee.manager,
      pay: employee.pay ?? null,
      applicationId: applicationId || null,
      jobId: application?.jobId ?? null,
      jobTitleApplied: application?.jobTitle ?? "",
      userId: typeof application?.userId === "string" ? application.userId : null,
      createdBy: who.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (applicationRef) {
      // One record per application, even if two people press at once.
      await db.runTransaction(async (transaction) => {
        const fresh = (await transaction.get(applicationRef)).data();
        if (fresh?.employeeId) throw new HttpsError("already-exists", "An employee record already exists for this application.");
        transaction.set(ref, record);
        transaction.update(applicationRef, { employeeId: ref.id, employerOrganizationId: organizationId });
      });
    } else {
      await ref.set(record);
    }
    await audit(organizationId, who, ref.id, employee.name, "created", `Employee record created: ${employee.name} (${employee.jobTitle})`);
    return { employeeId: ref.id, organizationId };
  }

  const organizationId = typeof data.organizationId === "string" ? data.organizationId : "";
  const who = await caller(request, organizationId);
  const employees = db.collection("organizations").doc(organizationId).collection("employees");
  const withPay = canSeePay(who);

  if (action === "list") {
    const snapshot = await employees.limit(MAX_LISTED).get();
    const list = snapshot.docs.map((doc) => toEmployee(doc.id, doc.data(), withPay))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return { employees: list, canSeePay: withPay, canEnd: withPay };
  }

  const employeeId = typeof data.employeeId === "string" ? data.employeeId : "";
  if (!ID.test(employeeId)) throw new HttpsError("invalid-argument", "This employee record no longer exists.");
  const ref = employees.doc(employeeId);
  const existing = (await ref.get()).data();
  if (!existing) throw new HttpsError("not-found", "This employee record no longer exists.");

  if (action === "update") {
    const check = checkEmployeeInput(data.employee, withPay);
    if (!check.ok) throw new HttpsError("invalid-argument", check.error);
    const employee = check.value;
    const changes: Data = {
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      city: employee.city,
      jobTitle: employee.jobTitle,
      type: employee.type,
      startDate: Timestamp.fromMillis(employee.startDate),
      manager: employee.manager,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (withPay) changes.pay = employee.pay ?? null;
    await ref.update(changes);
    await audit(organizationId, who, employeeId, employee.name, "updated", `Employee record updated: ${employee.name}`);
    return { employee: toEmployee(employeeId, { ...existing, ...changes, startDate: changes.startDate }, withPay) };
  }

  if (action === "end" || action === "reopen") {
    if (!withPay) throw new HttpsError("permission-denied", "Only owners and administrators can end or restore employment.");
    if (action === "reopen") {
      await ref.update({ endDate: null, endReason: "", deleteAfter: null, updatedAt: FieldValue.serverTimestamp() });
      await audit(organizationId, who, employeeId, String(existing.name ?? ""), "reopened", `Employment restored: ${existing.name ?? ""}`);
      return { ok: true };
    }
    const endDate = typeof data.endDate === "number" ? Math.round(data.endDate) : NaN;
    const startDate = millis(existing.startDate) ?? 0;
    if (!Number.isFinite(endDate) || endDate < startDate || endDate > Date.now() + 366 * 86400000) {
      throw new HttpsError("invalid-argument", "Choose an end date on or after the start date.");
    }
    const endReason = typeof data.endReason === "string" ? data.endReason.trim().slice(0, 300) : "";
    await ref.update({
      endDate: Timestamp.fromMillis(endDate),
      endReason,
      deleteAfter: Timestamp.fromMillis(deleteAfter(endDate)),
      updatedAt: FieldValue.serverTimestamp(),
    });
    await audit(organizationId, who, employeeId, String(existing.name ?? ""), "ended", `Employment ended: ${existing.name ?? ""}`);
    return { ok: true };
  }

  throw new HttpsError("invalid-argument", "Unknown action.");
});
