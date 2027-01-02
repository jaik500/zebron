/**
 * Which organizations the Partner Portal (/partner) lists.
 *
 * Only organizations that joined through Zebron's process (application,
 * review and approval, provisioning: functions/src/organization-provisioning.ts)
 * are partner organizations. Provisioning gives them an approval date, an
 * owner and the status `onboarding` or `active`.
 *
 * Employer records that Zebron Jobs creates when a job is posted or imported
 * (Admin → Jobs) have none of these: they hold the company page and the jobs,
 * not a partner workspace, so the portal leaves them out. So does any archived,
 * suspended or deactivated organization. Platform administrators still reach
 * every organization from Admin → Organizations.
 */
import { demosLast } from '../demo/demo-page';

export interface PartnerOrganizationFields {
  /** Tells a demo space (ZEB-PLT-ARC-011): the pages do not receive its `demo` field. */
  id?: string;
  status?: string | null;
  active?: boolean | null;
  ownerUserId?: string | null;
  approvedAt?: unknown;
}

const PARTNER_STATUSES = new Set(['onboarding', 'active']);

export function isPartnerOrganization(
  organization: PartnerOrganizationFields | null | undefined,
): boolean {
  return (
    !!organization &&
    organization.active === true &&
    PARTNER_STATUSES.has(organization.status ?? '') &&
    !!organization.ownerUserId &&
    organization.approvedAt != null
  );
}

export function partnerOrganizations<T extends PartnerOrganizationFields>(
  organizations: readonly (T | null | undefined)[],
): T[] {
  const partners = organizations.filter((organization): organization is T =>
    isPartnerOrganization(organization),
  );
  // Demos last: the first organization is the one that opens by itself.
  return demosLast(partners, (organization) => organization.id);
}
