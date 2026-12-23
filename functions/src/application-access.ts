/* eslint-disable max-len */
import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {ACCESS_LEVELS, AccessRefusal, accessOf, checkAccess} from "./application-access-core";
import {ORGANIZATION_ROLE_RANK, loadOrganizationCaller, recordOrganizationEvent} from "./organization-caller";

/**
 * Saves who may see, open, edit and delete in one application of an
 * organization (ZEB-PLT-ARC-005 section 4.1). The levels live on the
 * application's own record, organizations/{id}/applications/{appId}.access:
 * the partner screens already load it, and pos-tenants.ts copies it to the
 * database of Zebron POS and Assets & Inventory, whose rules enforce it.
 */

const ID = /^[A-Za-z0-9_-]{1,128}$/;
const ROLE_NAMES = ["", "Member", "Staff", "Manager", "Administrator", "Owner"];

const REFUSALS: Record<AccessRefusal, string> = {
  unknown_application: "Access can't be changed for this application yet. (ZPLT-ACC-001)",
  invalid_role: "Choose a role for each line. (ZPLT-ACC-002)",
  wider_than_role: "You can make access stricter than Zebron's role rules, not wider. (ZPLT-ACC-003)",
  wrong_order: "Each line needs the same role as the line above it, or a higher one. (ZPLT-ACC-004)",
};

/**
 * Checks and saves the levels.
 *
 * @param {CallableRequest<unknown>} request organizationId, applicationId, access.
 * @return {Promise<object>} The levels now in force.
 */
export async function runUpdateApplicationAccess(request: CallableRequest<unknown>) {
  const data = (request.data ?? {}) as Record<string, unknown>;
  const organizationId = typeof data.organizationId === "string" && ID.test(data.organizationId) ? data.organizationId : "";
  const applicationId = typeof data.applicationId === "string" && ID.test(data.applicationId) ? data.applicationId : "";
  if (!organizationId || !applicationId) throw new HttpsError("invalid-argument", "Unknown application.");

  const refusal = "Only owners and administrators can change who may use an application. (ZPLT-ACC-005)";
  const caller = await loadOrganizationCaller(request, organizationId, ORGANIZATION_ROLE_RANK.org_admin, refusal);
  const checked = checkAccess(applicationId, data.access);
  if ("refusal" in checked) throw new HttpsError("invalid-argument", REFUSALS[checked.refusal]);
  // An administrator can't shut administrators out, themselves included: only the owner can.
  const rank = caller.isPlatformAdmin ? 5 : ORGANIZATION_ROLE_RANK[caller.role] ?? 0;
  if (ACCESS_LEVELS.some((level) => checked.access[level] > rank)) {
    throw new HttpsError("permission-denied", "Only the owner can keep an application for the owner alone. (ZPLT-ACC-006)");
  }

  const db = getFirestore();
  const ref = db.doc(`organizations/${organizationId}/applications/${applicationId}`);
  const label = await db.runTransaction(async (transaction) => {
    const application = await transaction.get(ref);
    if (!application.exists || application.get("status") !== "active") {
      throw new HttpsError("failed-precondition", "This application is not switched on for your organization. (ZPLT-ACC-007)");
    }
    const before = accessOf(applicationId, application.get("access"));
    // What only the owner may use, only the owner can open up again.
    if (ACCESS_LEVELS.some((level) => before[level] > rank && checked.access[level] !== before[level])) {
      throw new HttpsError("permission-denied", "Only the owner can change what is kept for the owner. (ZPLT-ACC-008)");
    }
    transaction.update(ref, {
      access: checked.access, accessUpdatedBy: caller.uid, accessUpdatedAt: FieldValue.serverTimestamp(),
    });
    return ACCESS_LEVELS.filter((level) => before[level] !== checked.access[level])
      .map((level) => `${level}: ${ROLE_NAMES[before[level]]} to ${ROLE_NAMES[checked.access[level]]}`).join(", ");
  });
  if (label) {
    await recordOrganizationEvent(organizationId, caller, {
      id: `application_access_${applicationId}_${Date.now()}`,
      action: "application_access_changed", entityType: "application", entityId: applicationId, entityPath: ref.path,
      entityLabel: applicationId, summary: `Lowest role changed (${label})`, severity: "notice",
    });
  }
  return {access: checked.access};
}

export const updateApplicationAccess = onCall({region: "us-central1"}, runUpdateApplicationAccess);
