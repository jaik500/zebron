import "./firebase-admin";

import {FieldPath, FieldValue, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onDocumentWritten} from "firebase-functions/v2/firestore";

import {
  applicationDatabaseFor, dataRegionFor, isApplicationDatabase, savedDataRegion,
} from "./organization-data-home";
import {accessOf} from "./application-access-core";
import {isDemoOrganization} from "./demo/demo-core";
import {isPosTenantActive, tillStaffValue} from "./pos-tenant-policy";

/**
 * Zebron POS keeps its data in its own Firestore database, "zebron-pos"
 * (europe-west9), with its own rules (in the zebron-pos repository). Those
 * rules cannot read the platform database, so this copies what they need:
 *
 *   zebron-pos database: tenants/{organizationId}
 *     = { active, inventory, educore, access, name, dataRegion, dataHome,
 *         tillStaff, tillCheckOff, updatedAt }
 *
 * access holds, for each application, the lowest role rank that may see,
 * open, edit and delete (application-access-core.ts); the rules and
 * inventoryAction enforce it.
 *
 * tillStaff says which people with the Staff role may use the till ("Can use
 * the till", organizationMemberships.canUseTill): { uid: true }, or false for
 * one who could before, whose late sales still arrive for review. The rules
 * check it at every sale. tillCheckOff lists the stores whose devices are not
 * checked (inventory/till-devices.ts). Both are made with a new organization;
 * one from before them gets them from scripts/migrate-till-security.mjs, and
 * until then everything works as it did.
 *
 * dataHome is the database holding the organization's POS data: the shared
 * "zebron-pos", or its own database on a dedicated plan
 * (organization-data-home.ts). The till reads it here, in the shared
 * database, then opens that database. An organization created before
 * dataRegion existed gets it here, once, from its country.
 *
 * inventory is true while the organization is active, its
 * applications/assets-inventory entitlement is active and no deletion of its
 * data is pending (dataDeletions/assets-inventory) (Zebron Assets &
 * Inventory keeps its data in the same database, ZEB-INV-ARC-001). The
 * document exists when one of these applications is or was on.
 *
 * educore is the same for the school application (applications/educore,
 * ZEB-EDU-ARC-001); its roles are its own, so it has no access levels here.
 *
 * active (the POS) is true only while the organization is active (or onboarding),
 * its applications/pos entitlement is active, and no deletion of its
 * POS data is pending (dataDeletions/pos,
 * organization-data-deletion.ts). Roles are not copied:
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
  const [
    organization, entitlement, inventoryEntitlement, educoreEntitlement,
    deletion, inventoryDeletion,
  ] = await Promise.all([
    platform.doc(`organizations/${organizationId}`).get(),
    platform.doc(`organizations/${organizationId}/applications/pos`).get(),
    platform.doc(`organizations/${organizationId}/applications/assets-inventory`).get(),
    platform.doc(`organizations/${organizationId}/applications/educore`).get(),
    platform.doc(`organizations/${organizationId}/dataDeletions/pos`).get(),
    platform.doc(`organizations/${organizationId}/dataDeletions/assets-inventory`).get(),
  ]);
  const tenantRef = pos.doc(`tenants/${organizationId}`);

  if (isDemoOrganization(organizationId) && !organization.exists) {
    // A deleted demo leaves nothing behind (demo/demo-space.ts).
    await tenantRef.delete();
    return;
  }

  if (!entitlement.exists && !inventoryEntitlement.exists &&
    !educoreEntitlement.exists) {
    // Never had any: nothing to copy. Had one and lost it: switch off.
    const tenant = await tenantRef.get();
    if (!tenant.exists ||
      (tenant.get("active") !== true && tenant.get("inventory") !== true &&
        tenant.get("educore") !== true)) return;
  }

  const active = isPosTenantActive(organization.data(), entitlement.data(),
    {status: deletion.get("status")});
  const inventory = isPosTenantActive(organization.data(),
    inventoryEntitlement.data(), {status: inventoryDeletion.get("status")});
  const educore = isPosTenantActive(organization.data(),
    educoreEntitlement.data());
  let dataRegion = savedDataRegion(organization.get("dataRegion"));
  if (organization.exists && !dataRegion) {
    // Older organization: set its region once (the write trigger below
    // ignores it, since status and name do not change).
    dataRegion = dataRegionFor(organization.get("country"));
    await organization.ref.set({dataRegion}, {merge: true});
  }
  const dataHome = applicationDatabaseFor("pos", organization.data());
  const before = await tenantRef.get();
  const tillStaff = !before.exists || before.get("tillStaff") ?
    await tillStaffOf(organizationId) : null;
  const tenant = {
    active,
    inventory,
    educore,
    access: {
      "pos": accessOf("pos", entitlement.get("access")),
      "assets-inventory": accessOf("assets-inventory",
        inventoryEntitlement.get("access")),
    },
    name: String(organization.get("name") ?? ""),
    dataRegion: dataRegion ?? dataRegionFor(null),
    dataHome,
    ...(before.exists ? {} : {tillCheckOff: []}),
    updatedAt: FieldValue.serverTimestamp(),
  };
  await tenantRef.set(tenant, {merge: true});
  // Written whole: someone who left must not stay in the list.
  if (tillStaff) await tenantRef.update({tillStaff});
  if (dataHome !== POS_DATABASE_ID) {
    // A dedicated database: its rules check tenants/{org}.active there too.
    await getFirestore(dataHome).doc(`tenants/${organizationId}`)
      .set({...tenant, ...(tillStaff ? {tillStaff} : {})},
        {mergeFields: [...Object.keys(tenant), ...(tillStaff ? ["tillStaff"] : [])]});
  }
  logger.info("POS tenant synced",
    {organizationId, active, inventory, educore, dataRegion, dataHome});
}

/**
 * The people with the Staff role and whether they may use the till.
 *
 * @param {string} organizationId Organization ID.
 * @return {Promise<Record<string, boolean>>} By user ID.
 */
async function tillStaffOf(
  organizationId: string,
): Promise<Record<string, boolean>> {
  const staff = await getFirestore().collection("organizationMemberships")
    .where("organizationId", "==", organizationId)
    .where("role", "==", "org_staff").get();
  const people: Record<string, boolean> = {};
  for (const member of staff.docs) {
    const may = tillStaffValue(member.data());
    if (may !== null) people[String(member.get("userId"))] = may;
  }
  return people;
}

/**
 * Copies one person's "Can use the till" after their membership changed
 * (called by syncClaimsOnMembershipWrite, so it costs no function run of its
 * own). Nothing to do for an organization without the list.
 *
 * @param {string} uid The person.
 * @param {string} organizationId The organization.
 * @return {Promise<void>} Resolves when written.
 */
export async function syncTillPerson(
  uid: string, organizationId: string,
): Promise<void> {
  const membership = getFirestore()
    .doc(`organizationMemberships/${uid}_${organizationId}`);
  const read = async () => tillStaffValue((await membership.get()).data());
  const path = `tenants/${organizationId}`;
  const directory = getFirestore(POS_DATABASE_ID).doc(path);
  const tenant = await directory.get();
  if (!tenant.get("tillStaff")) return;
  const home = tenant.get("dataHome");
  const targets = [directory];
  if (home !== POS_DATABASE_ID && isApplicationDatabase("pos", home)) {
    targets.push(getFirestore(home).doc(path));
  }
  // Two changes at once: the one that ends last writes the last value.
  for (let may = await read(), written = false; !written;) {
    const value = may === null ? FieldValue.delete() : may;
    for (const target of targets) {
      await target.update(new FieldPath("tillStaff", uid), value);
    }
    const now = await read();
    written = now === may;
    may = now;
  }
}

/** The POS entitlement changed (provisioned, suspended, removed). */
export const syncPosTenantOnEntitlementWrite = onDocumentWritten(
  "organizations/{organizationId}/applications/pos",
  async (event) => {
    await syncPosTenant(event.params.organizationId);
  },
);

/** The Assets & Inventory entitlement changed. */
export const syncInventoryTenantOnEntitlementWrite = onDocumentWritten(
  "organizations/{organizationId}/applications/assets-inventory",
  async (event) => {
    await syncPosTenant(event.params.organizationId);
  },
);

/** The EduCore entitlement changed. */
export const syncEducoreTenantOnEntitlementWrite = onDocumentWritten(
  "organizations/{organizationId}/applications/educore",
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
    const home = (data: Record<string, unknown> | undefined) =>
      JSON.stringify(data?.["dataHome"] ?? null);
    const sameHome = home(before) === home(after);
    const unchanged = before && after &&
      before["status"] === after["status"] &&
      before["active"] === after["active"] &&
      before["name"] === after["name"] &&
      sameHome;
    if (unchanged) return;
    await syncPosTenant(event.params.organizationId);
  },
);
