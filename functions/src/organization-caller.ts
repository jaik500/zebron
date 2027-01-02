/* eslint-disable max-len */
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {CallableRequest, HttpsError} from "firebase-functions/v2/https";
import {isDemoOrganization} from "./demo/demo-core";
import {isPlatformAdministrator} from "./platform-admin-authorization";

/** Organization roles, lowest to highest (as in storage.rules). */
export const ORGANIZATION_ROLE_RANK: Record<string, number> = {
  org_member: 1,
  org_staff: 2,
  org_manager: 3,
  org_admin: 4,
  org_owner: 5,
};

/** The signed-in person calling a function about an organization. */
export interface OrganizationCaller {
  uid: string;
  name: string;
  email: string;
  /** Their active role in the organization, or "" (platform administrators). */
  role: string;
  isPlatformAdmin: boolean;
}

/**
 * The caller, refused unless their active role in the organization has at
 * least the given rank, or they are a Zebron platform administrator.
 *
 * @param {CallableRequest<unknown>} request The call.
 * @param {string} organizationId The organization.
 * @param {number} minimumRank The lowest rank allowed (4 admin, 5 owner).
 * @param {string} refusal The message when refused.
 * @return {Promise<OrganizationCaller>} The caller.
 */
export async function loadOrganizationCaller(
  request: CallableRequest<unknown>,
  organizationId: string,
  minimumRank: number,
  refusal: string,
): Promise<OrganizationCaller> {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "You must be signed in.");
  const db = getFirestore();
  const [isPlatformAdmin, profile, membership] = await Promise.all([
    isPlatformAdministrator(request),
    db.collection("users").doc(uid).get(),
    db.collection("organizationMemberships").doc(`${uid}_${organizationId}`).get(),
  ]);
  const member = membership.data();
  const role = membership.exists && member?.active === true && typeof member.role === "string" ? member.role : "";
  if (!isPlatformAdmin && (ORGANIZATION_ROLE_RANK[role] ?? 0) < minimumRank) {
    throw new HttpsError("permission-denied", refusal);
  }
  const data = profile.data() ?? {};
  const name = [data.displayName, [data.firstName, data.lastName].filter(Boolean).join(" ")]
    .find((value) => typeof value === "string" && value.trim()) as string | undefined;
  return {
    uid,
    name: name?.trim() || String(request.auth?.token.name ?? ""),
    email: String(data.email ?? request.auth?.token.email ?? "").toLowerCase(),
    role,
    isPlatformAdmin,
  };
}

const AUDIT_RETENTION_DAYS = 730;

/** An event a function records in the organization's audit log. */
export interface OrganizationEvent {
  /** Document id in auditLogs (stable, so a retry writes the same entry). */
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  entityPath: string;
  entityLabel: string;
  summary: string;
  severity: "info" | "notice" | "critical";
}

/**
 * Records an event in organizations/{id}/auditLogs, in the same shape as
 * the audit triggers (organization-audit.ts). A null caller is the system.
 *
 * @param {string} organizationId The organization.
 * @param {OrganizationCaller | null} caller Who did it (null: the system).
 * @param {OrganizationEvent} event What happened.
 * @return {Promise<void>} Resolves when written.
 */
export async function recordOrganizationEvent(
  organizationId: string,
  caller: OrganizationCaller | null,
  event: OrganizationEvent,
): Promise<void> {
  // A demo keeps no history (organization-audit.ts).
  if (isDemoOrganization(organizationId)) return;
  const now = Date.now();
  await getFirestore().collection("organizations").doc(organizationId)
    .collection("auditLogs").doc(event.id).set({
      organizationId,
      eventId: event.id,
      occurredAt: Timestamp.fromMillis(now),
      recordedAt: FieldValue.serverTimestamp(),
      expireAt: Timestamp.fromMillis(now + AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000),
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      entityPath: event.entityPath,
      entityLabel: event.entityLabel,
      summary: event.summary,
      source: !caller ? "system" : caller.isPlatformAdmin && !caller.role ? "platform" : "organization",
      actorType: caller ? "user" : "system",
      actorId: caller?.uid ?? "system",
      actorName: caller?.name ?? "Zebron system",
      actorEmail: caller?.email ?? "",
      actorRole: caller ? caller.role || (caller.isPlatformAdmin ? "platform_admin" : "") : "",
      changedFields: [],
      changes: [],
      severity: event.severity,
    });
}
