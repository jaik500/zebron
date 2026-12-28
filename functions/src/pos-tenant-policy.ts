import {
  resolveOrganizationLifecycleStatus,
} from "./organization-lifecycle-policy";
import {
  DeletionRecord, deletionBlocksApplication,
} from "./organization-data-deletion-policy";

export const POS_ORGANIZATION_STATUSES = new Set(["active", "onboarding"]);

/**
 * What the POS database keeps for one membership: true, may use the till;
 * false, could before (their late sales still arrive, for review); null,
 * nothing. Managers and above always may, from their role alone.
 *
 * @param {Record<string, unknown> | undefined} membership The membership.
 * @return {boolean | null} The value in tenants/{id}.tillStaff.
 */
export function tillStaffValue(
  membership: Record<string, unknown> | undefined,
): boolean | null {
  if (membership?.["role"] !== "org_staff") return null;
  if (membership["canUseTill"] === true) return membership["active"] === true;
  return membership["canUseTill"] === false ? false : null;
}

/**
 * Whether an organization may use Zebron POS (or, with its own entitlement
 * and deletion record, Assets & Inventory).
 *
 * @param {Record<string, unknown> | undefined} organization Organization data.
 * @param {Record<string, unknown> | undefined} entitlement The pos
 *   entitlement (applications/pos).
 * @param {DeletionRecord | undefined} deletion The deletion of its
 *   data (dataDeletions/{application}), if any: it is off while one is pending.
 * @return {boolean} True when the POS is switched on for it.
 */
export function isPosTenantActive(
  organization: Record<string, unknown> | undefined,
  entitlement: Record<string, unknown> | undefined,
  deletion?: DeletionRecord,
): boolean {
  if (!organization || !entitlement) return false;
  if (deletionBlocksApplication(deletion)) return false;
  if (entitlement["status"] !== "active") return false;
  let status: string;
  try {
    status = resolveOrganizationLifecycleStatus(
      organization["status"],
      organization["active"] as boolean | undefined,
    );
  } catch {
    return false;
  }
  return POS_ORGANIZATION_STATUSES.has(status);
}

