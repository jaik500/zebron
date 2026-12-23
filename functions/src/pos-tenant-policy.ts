import {
  resolveOrganizationLifecycleStatus,
} from "./organization-lifecycle-policy";
import {
  DeletionRecord, deletionBlocksApplication,
} from "./organization-data-deletion-policy";

export const POS_ORGANIZATION_STATUSES = new Set(["active", "onboarding"]);

/**
 * Whether an organization may use Zebron POS (or, with its entitlement and
 * no deletion record, Assets & Inventory).
 *
 * @param {Record<string, unknown> | undefined} organization Organization data.
 * @param {Record<string, unknown> | undefined} entitlement The pos
 *   entitlement (applications/pos).
 * @param {DeletionRecord | undefined} deletion The POS data deletion
 *   (dataDeletions/pos), if any: the POS is off while one is pending.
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

