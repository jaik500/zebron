/* eslint-disable max-len */
/**
 * Employee management phase 2 (ZEB-PLT-ARC-004 §7): documents, onboarding
 * checklists and the employee's own view. Called from employeeAction
 * (employees.ts); checks in employees-core.ts.
 *
 *   Documents   organizations/{org}/employees/{employee}/documents/{docId}
 *               (type, name, date, expiresAt, storagePath, size, contentType,
 *               uploadedBy). The browser uploads the file first, into
 *               organizations/{org}/employees/{employee}/documents/{type}/{file}
 *               (storage.rules, EMPLOYEE DOCUMENTS: owners and
 *               administrators), then calls addDocument, which checks the
 *               file and records it. Files are opened in the browser through
 *               Storage, so storage.rules decide who opens what: owners and
 *               administrators everything, managers all but pay and ID, the
 *               employee their own contract.
 *   Checklist   on the employee record (`checklist`, a list), copied from
 *               organizations/{org}/settings/onboarding (or the default) when
 *               the record is created.
 *   Own view    'mine': records whose userId is the caller, plus records
 *               with the caller's verified email and no account yet (those
 *               are linked to the caller).
 */
import { DocumentData, DocumentReference, FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { CallableRequest, HttpsError } from "firebase-functions/v2/https";
import { ORGANIZATION_ROLE_RANK, OrganizationCaller, recordOrganizationEvent } from "./organization-caller";
import { linkEquipmentAccount } from "./inventory/inventory-employees";
import {
  ChecklistItem,
  DEFAULT_ONBOARDING_STEPS,
  MAX_DOCUMENTS_PER_EMPLOYEE,
  OnboardingStep,
  PAY_RANK,
  canSeeDocumentType,
  checkDocumentInput,
  checkOnboardingTemplate,
  checkUploadedFile,
  checklistFromTemplate,
  employeeDocumentFolder,
  employeeStatus,
  readChecklist,
  tickChecklist,
} from "./employees-core";

type Data = Record<string, unknown>;
const ID = /^[A-Za-z0-9_-]{1,200}$/;
const millis = (value: unknown): number | null => (value instanceof Timestamp ? value.toMillis() : null);

export function callerRank(caller: OrganizationCaller): number {
  return caller.isPlatformAdmin ? 5 : (ORGANIZATION_ROLE_RANK[caller.role] ?? 0);
}

function audit(organizationId: string, caller: OrganizationCaller | null, employeeId: string, label: string, verb: string, summary: string, severity: "info" | "notice" | "critical" = "info") {
  return recordOrganizationEvent(organizationId, caller, {
    id: `employee_${employeeId}_${verb}_${Date.now()}`,
    action: verb,
    entityType: "employee",
    entityId: employeeId,
    entityPath: `organizations/${organizationId}/employees/${employeeId}`,
    entityLabel: label,
    summary,
    severity,
  }).catch(() => undefined);
}

function toDocument(id: string, data: DocumentData): Data {
  return {
    id,
    type: data.type ?? "other",
    name: data.name ?? "",
    fileName: data.fileName ?? "",
    date: millis(data.date),
    expiresAt: millis(data.expiresAt),
    storagePath: data.storagePath ?? "",
    size: typeof data.size === "number" ? data.size : 0,
    contentType: data.contentType ?? "",
    uploadedByName: data.uploadedByName ?? "",
    uploadedAt: millis(data.uploadedAt),
  };
}

// ---------------------------------------------------------------- template

function settingsRef(organizationId: string) {
  return getFirestore().collection("organizations").doc(organizationId).collection("settings").doc("onboarding");
}

/** The organization's checklist template, or the default when it has none. */
export async function loadTemplate(organizationId: string): Promise<{ steps: OnboardingStep[]; isDefault: boolean }> {
  const saved = (await settingsRef(organizationId).get()).data();
  const check = saved ? checkOnboardingTemplate(saved.steps) : null;
  return check?.ok ? { steps: check.value, isDefault: false } : { steps: [...DEFAULT_ONBOARDING_STEPS], isDefault: true };
}

export async function saveTemplate(organizationId: string, caller: OrganizationCaller, steps: unknown): Promise<Data> {
  const check = checkOnboardingTemplate(steps);
  if (!check.ok) throw new HttpsError("invalid-argument", check.error);
  await settingsRef(organizationId).set({ steps: check.value, updatedBy: caller.uid, updatedAt: FieldValue.serverTimestamp() });
  await recordOrganizationEvent(organizationId, caller, {
    id: `onboarding_template_${Date.now()}`,
    action: "updated",
    entityType: "onboarding_template",
    entityId: "onboarding",
    entityPath: `organizations/${organizationId}/settings/onboarding`,
    entityLabel: "Onboarding checklist",
    summary: `Onboarding checklist template saved (${check.value.length} steps)`,
    severity: "info",
  }).catch(() => undefined);
  return { steps: check.value, isDefault: false };
}

// ---------------------------------------------------------------- checklist

/** Copies the template onto a record that has no checklist yet (records from before phase 2). */
export async function applyTemplate(organizationId: string, caller: OrganizationCaller, ref: DocumentReference, existing: DocumentData): Promise<Data> {
  if (readChecklist(existing.checklist).length) throw new HttpsError("failed-precondition", "This employee already has a checklist.");
  const { steps } = await loadTemplate(organizationId);
  const checklist = checklistFromTemplate(steps);
  await ref.update({ checklist, updatedAt: FieldValue.serverTimestamp() });
  await audit(organizationId, caller, ref.id, String(existing.name ?? ""), "checklist_added", `Onboarding checklist added: ${existing.name ?? ""}`);
  return { checklist };
}

/** Ticks one step, in a transaction so two people ticking at once both count. */
export async function tickStep(
  ref: DocumentReference,
  stepId: unknown,
  done: unknown,
  actor: { uid: string; name: string; isEmployee: boolean },
): Promise<{ checklist: ChecklistItem[]; label: string; stepText: string }> {
  if (typeof stepId !== "string" || typeof done !== "boolean") throw new HttpsError("invalid-argument", "Choose the step.");
  return getFirestore().runTransaction(async (transaction) => {
    const data = (await transaction.get(ref)).data();
    if (!data) throw new HttpsError("not-found", "This employee record no longer exists.");
    if (actor.isEmployee && data.userId !== actor.uid) throw new HttpsError("permission-denied", "This is not your employee record.");
    const result = tickChecklist(readChecklist(data.checklist), stepId, done, actor);
    if (!result.ok) throw new HttpsError("failed-precondition", result.error);
    transaction.update(ref, { checklist: result.value, updatedAt: FieldValue.serverTimestamp() });
    return { checklist: result.value, label: String(data.name ?? ""), stepText: result.value.find((item) => item.id === stepId)?.text ?? "" };
  });
}

// ---------------------------------------------------------------- documents

export async function listDocuments(ref: DocumentReference, rank: number, isEmployee = false): Promise<Data[]> {
  const snapshot = await ref.collection("documents").limit(MAX_DOCUMENTS_PER_EMPLOYEE).get();
  return snapshot.docs
    .filter((doc) => canSeeDocumentType(String(doc.get("type") ?? ""), rank, isEmployee))
    .map((doc) => toDocument(doc.id, doc.data()))
    .sort((a, b) => Number(b.date ?? 0) - Number(a.date ?? 0));
}

/** Records a file the browser has just uploaded; with replacesId, the old document goes. */
export async function addDocument(organizationId: string, caller: OrganizationCaller, ref: DocumentReference, existing: DocumentData, data: Data): Promise<Data> {
  if (callerRank(caller) < PAY_RANK) throw new HttpsError("permission-denied", "Only owners and administrators can add or remove employee documents.");
  const check = checkDocumentInput(data.document, organizationId, ref.id);
  if (!check.ok) throw new HttpsError("invalid-argument", check.error);
  const input = check.value;
  const file = getStorage().bucket().file(input.storagePath);
  const [exists] = await file.exists();
  if (!exists) throw new HttpsError("failed-precondition", "The file didn't finish uploading. Choose it again (ZPLT-EMP-001).");
  const [metadata] = await file.getMetadata();
  const size = Number(metadata.size ?? 0);
  const problem = checkUploadedFile(size, String(metadata.contentType ?? ""));
  if (problem) {
    await file.delete({ ignoreNotFound: true }).catch(() => undefined);
    throw new HttpsError("invalid-argument", problem);
  }
  const documents = ref.collection("documents");
  const replacesId = typeof data.replacesId === "string" && ID.test(data.replacesId) ? data.replacesId : "";
  const old = replacesId ? (await documents.doc(replacesId).get()).data() : undefined;
  if (!old) {
    const count = (await documents.count().get()).data().count;
    if (count >= MAX_DOCUMENTS_PER_EMPLOYEE) {
      await file.delete({ ignoreNotFound: true }).catch(() => undefined);
      throw new HttpsError("resource-exhausted", `An employee can have up to ${MAX_DOCUMENTS_PER_EMPLOYEE} documents. Remove one first.`);
    }
  }
  const documentRef = documents.doc();
  const record = {
    type: input.type,
    name: input.name,
    fileName: input.fileName,
    date: Timestamp.fromMillis(input.date),
    expiresAt: input.expiresAt === null ? null : Timestamp.fromMillis(input.expiresAt),
    storagePath: input.storagePath,
    size,
    contentType: String(metadata.contentType),
    uploadedBy: caller.uid,
    uploadedByName: caller.name,
    uploadedAt: FieldValue.serverTimestamp(),
  };
  await documentRef.set(record);
  if (old && replacesId) {
    await documents.doc(replacesId).delete();
    if (typeof old.storagePath === "string" && old.storagePath !== input.storagePath) {
      await getStorage().bucket().file(old.storagePath).delete({ ignoreNotFound: true }).catch(() => undefined);
    }
  }
  const label = String(existing.name ?? "");
  await audit(organizationId, caller, ref.id, label, old ? "document_replaced" : "document_added", `${old ? "Document replaced" : "Document added"} for ${label}: ${input.name} (${input.type})`);
  return { document: toDocument(documentRef.id, { ...record, uploadedAt: Timestamp.now() }) };
}

export async function removeDocument(organizationId: string, caller: OrganizationCaller, ref: DocumentReference, existing: DocumentData, documentId: unknown): Promise<Data> {
  if (callerRank(caller) < PAY_RANK) throw new HttpsError("permission-denied", "Only owners and administrators can add or remove employee documents.");
  if (typeof documentId !== "string" || !ID.test(documentId)) throw new HttpsError("invalid-argument", "This document no longer exists.");
  const documentRef = ref.collection("documents").doc(documentId);
  const document = (await documentRef.get()).data();
  if (!document) throw new HttpsError("not-found", "This document no longer exists.");
  await documentRef.delete();
  if (typeof document.storagePath === "string" && document.storagePath.startsWith(employeeDocumentFolder(organizationId, ref.id))) {
    await getStorage().bucket().file(document.storagePath).delete({ ignoreNotFound: true }).catch(() => undefined);
  }
  const label = String(existing.name ?? "");
  await audit(organizationId, caller, ref.id, label, "document_removed", `Document removed for ${label}: ${document.name ?? ""}`, "notice");
  return { ok: true };
}

// ---------------------------------------------------------------- own view

/** The caller's own employee records ("My employment"): no pay, checklist and contract only. */
export async function myEmployment(request: CallableRequest<unknown>): Promise<Data> {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "You must be signed in.");
  const db = getFirestore();
  const employees = db.collectionGroup("employees");
  const token = (request.auth?.token ?? {}) as { email?: unknown; email_verified?: unknown };
  const email = token.email_verified === true && typeof token.email === "string" ? token.email.toLowerCase() : "";
  const [linked, byEmail] = await Promise.all([
    employees.where("userId", "==", uid).limit(20).get(),
    email ? employees.where("email", "==", email).limit(20).get() : Promise.resolve(null),
  ]);
  const records = new Map<string, FirebaseFirestore.QueryDocumentSnapshot>();
  for (const doc of linked.docs) records.set(doc.ref.path, doc);
  for (const doc of byEmail?.docs ?? []) {
    if (records.has(doc.ref.path) || doc.get("userId")) continue;
    // A record made by hand with this person's verified email: link it to their account.
    await doc.ref.update({ userId: uid }).catch(() => undefined);
    await linkEquipmentAccount(doc.ref.parent.parent?.id ?? "", doc.id, uid);
    records.set(doc.ref.path, doc);
  }
  const result: Data[] = [];
  for (const doc of records.values()) {
    const data = doc.data();
    const organizationId = doc.ref.parent.parent?.id ?? "";
    if (!organizationId) continue;
    const [organization, contracts] = await Promise.all([
      db.collection("organizations").doc(organizationId).get(),
      doc.ref.collection("documents").where("type", "==", "contract").limit(10).get(),
    ]);
    const startDate = millis(data.startDate) ?? 0;
    const endDate = millis(data.endDate);
    result.push({
      organizationId,
      employeeId: doc.id,
      organizationName: String(organization.get("name") ?? organization.get("displayName") ?? ""),
      jobTitle: data.jobTitle ?? "",
      type: data.type ?? "employee",
      startDate,
      endDate,
      status: employeeStatus(startDate, endDate),
      manager: data.manager ?? "",
      checklist: readChecklist(data.checklist),
      documents: contracts.docs.map((contract) => toDocument(contract.id, contract.data())),
    });
  }
  result.sort((a, b) => Number(b.startDate) - Number(a.startDate));
  return { records: result };
}

export function ownRecordRef(data: Data, uid: string): DocumentReference {
  const organizationId = typeof data.organizationId === "string" ? data.organizationId : "";
  const employeeId = typeof data.employeeId === "string" ? data.employeeId : "";
  if (!uid) throw new HttpsError("unauthenticated", "You must be signed in.");
  if (!ID.test(organizationId) || !ID.test(employeeId)) throw new HttpsError("invalid-argument", "This employee record no longer exists.");
  return getFirestore().collection("organizations").doc(organizationId).collection("employees").doc(employeeId);
}

export { audit as employeeAudit };
