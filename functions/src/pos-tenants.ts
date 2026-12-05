import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onDocumentWritten} from "firebase-functions/v2/firestore";

import {isPosTenantActive} from "./pos-tenant-policy";

/**
 * Zebron POS keeps its data in its own Firestore database, "zebron-pos"
 * (europe-west9), with its own rules (in the zebron-pos repository). Those
 * rules cannot read the platform database, so this copies what they need:
 *
 *   zebron-pos database: tenants/{organizationId}
 *     = { active, name, updatedAt }
 *
 * active is true only while the organization is active (or onboarding)
 * and its applications/pos entitlement is active. Roles are not copied:
 * the POS rules read them from the sign-in token (zorg).
 */

export const POS_DATABASE_ID = "zebron-pos";

/**
 * Writes tenants/{organizationId} in the pos database from the current
 * platform documents. Safe to call repeatedly.
 *
 * @param {string} organizationId Organization ID.
 * @return {Promise<void>} Resolves when written (or nothing to do).
 */
export async function syncPosTenant(organizationId: string): Promise<void> {
  const platform = getFirestore();
  const pos = getFirestore(POS_DATABASE_ID);
  const [organization, entitlement] = await Promise.all([
    platform.doc(`organizations/${organizationId}`).get(),
    platform.doc(`organizations/${organizationId}/applications/pos`).get(),
  ]);
  const tenantRef = pos.doc(`tenants/${organizationId}`);

  if (!entitlement.exists) {
    // Never had the POS: nothing to copy. Had it and lost it: switch off.
    const tenant = await tenantRef.get();
    if (!tenant.exists || tenant.get("active") === false) return;
  }

  const active = isPosTenantActive(organization.data(), entitlement.data());
  await tenantRef.set({
    active,
    name: String(organization.get("name") ?? ""),
    updatedAt: FieldValue.serverTimestamp(),
  }, {merge: true});
  logger.info("POS tenant synced", {organizationId, active});
}

/** The POS entitlement changed (provisioned, suspended, removed). */
export const syncPosTenantOnEntitlementWrite = onDocumentWritten(
  "organizations/{organizationId}/applications/pos",
  async (event) => {
    await syncPosTenant(event.params.organizationId);
  },
);

/** The organization's status or name changed. */
export const syncPosTenantOnOrganizationWrite = onDocumentWritten(
  "organizations/{organizationId}",
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    const unchanged = before && after &&
      before["status"] === after["status"] &&
      before["active"] === after["active"] &&
      before["name"] === after["name"];
    if (unchanged) return;
    await syncPosTenant(event.params.organizationId);
  },
);
