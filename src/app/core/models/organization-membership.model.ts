export type OrganizationMembershipRole =
  | 'org_owner'
  | 'org_admin'
  | 'org_manager'
  | 'org_staff'
  | 'org_member';

export interface OrganizationMembership {
  id: string;
  userId: string;
  organizationId: string;
  role: OrganizationMembershipRole;
  active: boolean;
  /** Zebron POS: this person with the Staff role may use the till. Managers and above always may. */
  canUseTill?: boolean;
}