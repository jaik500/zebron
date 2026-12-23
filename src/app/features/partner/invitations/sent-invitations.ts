import type { OrganizationInvitation } from '../../../core/models/organization-invitation.model';

export interface SentInvitation extends OrganizationInvitation {
  expired: boolean;
}

/** Expired invitations stay in the list this long, so they can be sent again. */
const KEEP_EXPIRED_MS = 60 * 24 * 60 * 60 * 1000;

/**
 * The invitations still waiting for an answer, newest first, then those that
 * expired in the last 60 days. An expired one is left out when the same
 * person was invited again or accepted later. `expired` follows the date: the
 * stored status is only changed by a scheduled job.
 */
export function openInvitations(invitations: readonly OrganizationInvitation[], now: number): SentInvitation[] {
  const newest = new Map<string, OrganizationInvitation>();
  for (const invitation of invitations) {
    const seen = newest.get(invitation.normalizedEmail);
    if (!seen || (invitation.createdAtMillis ?? 0) > (seen.createdAtMillis ?? 0)) newest.set(invitation.normalizedEmail, invitation);
  }
  return invitations
    .filter((invitation) => invitation.status === 'pending' || invitation.status === 'expired')
    .map((invitation) => ({ ...invitation, expired: invitation.status === 'expired' || (invitation.expiresAtMillis ?? 0) <= now }))
    .filter((invitation) => !invitation.expired || (newest.get(invitation.normalizedEmail)?.id === invitation.id && now - (invitation.expiresAtMillis ?? 0) < KEEP_EXPIRED_MS))
    .sort((a, b) => Number(a.expired) - Number(b.expired) || (b.createdAtMillis ?? 0) - (a.createdAtMillis ?? 0));
}
