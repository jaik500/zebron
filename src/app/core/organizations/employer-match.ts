import { Organization } from '../models/organization.model';

/**
 * The employer record a job without a company number belongs to, among the
 * organizations with the same slug (so capitals and punctuation don't matter).
 *
 * Only records made for jobs count: an organization with an owner is a Zebron
 * customer, whose managers would then see the applications. Records that are
 * archived or switched off are left alone.
 */
export function matchingEmployer(sameSlug: Organization[]): Organization | null {
  return (
    sameSlug.find((item) => {
      const { ownerUserId, approvedAt, status } = item as Partial<Record<'ownerUserId' | 'approvedAt' | 'status', unknown>>;
      return item.active === true && !ownerUserId && !approvedAt && status !== 'archived';
    }) ?? null
  );
}
