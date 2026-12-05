import {
  resolveOrganizationLifecycleStatus,
} from "./organization-lifecycle-policy";

export const POS_ORGANIZATION_STATUSES = new Set(["active", "onboarding"]);

/**
 * Whether an organization may use Zebron POS.
 *
 * @param {Record<string, unknown> | undefined} organization Organization data.
 * @param {Record<string, unknown> | undefined} entitlement The pos
 *   entitlement (applications/pos).
 * @return {boolean} True when the POS is switched on for it.
 */
export function isPosTenantActive(
  organization: Record<string, unknown> | undefined,
  entitlement: Record<string, unknown> | undefined,
): boolean {
  if (!organization || !entitlement) return false;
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

