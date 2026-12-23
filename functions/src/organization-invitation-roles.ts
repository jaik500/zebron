/**
 * Who may handle an invitation: the same rule as creating one. People
 * manage invitations to roles below their own (owners: administrator and
 * below; administrators: manager and below; managers: staff and member).
 * Platform administrators are checked by the callers. No Firebase imports.
 */
const ROLE_RANK: Record<string, number> = {
  org_member: 1,
  org_staff: 2,
  org_manager: 3,
  org_admin: 4,
  org_owner: 5,
};

const MANAGER_RANK = 3;

export function canHandleInvitation(callerRole: unknown, invitationRole: unknown): boolean {
  const caller = ROLE_RANK[String(callerRole)] ?? 0;
  return caller >= MANAGER_RANK && (ROLE_RANK[String(invitationRole)] ?? 0) < caller;
}
