export type OrganizationInvitationStatus =
  | 'pending'
  | 'accepted'
  | 'cancelled'
  | 'expired';

export type OrganizationInvitationRole =
  | 'org_admin'
  | 'org_manager'
  | 'org_staff'
  | 'org_member';

/** An invitation as `getOrganizationInvitations` sends it. */
export interface OrganizationInvitation {
  id: string;

  organizationId: string;

  email: string;
  normalizedEmail: string;

  role: OrganizationInvitationRole;

  status: OrganizationInvitationStatus;

  createdAtMillis: number | null;
  expiresAtMillis: number | null;

  /** Whether the person asking may send it again or cancel it. */
  canManage: boolean;
}