import { describe, expect, it } from 'vitest';

import { canHandleInvitation } from '../../functions/src/organization-invitation-roles';
import type { OrganizationInvitation } from '../../src/app/core/models/organization-invitation.model';
import { openInvitations } from '../../src/app/features/partner/invitations/sent-invitations';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 23);
const invitation = (id: string, changes: Partial<OrganizationInvitation> = {}): OrganizationInvitation => ({
  id, organizationId: 'o', email: `${id}@example.com`, normalizedEmail: `${id}@example.com`, role: 'org_member',
  status: 'pending', createdAtMillis: NOW - DAY, expiresAtMillis: NOW + 6 * DAY, canManage: true, ...changes,
});
const ids = (list: OrganizationInvitation[]) => openInvitations(list, NOW).map((item) => [item.id, item.expired]);

describe('who may resend or cancel an invitation', () => {
  it('follows the invite rule: roles below their own, managers and above', () => {
    expect(canHandleInvitation('org_owner', 'org_admin')).toBe(true);
    expect(canHandleInvitation('org_admin', 'org_admin')).toBe(false);
    expect(canHandleInvitation('org_manager', 'org_staff')).toBe(true);
    expect(canHandleInvitation('org_manager', 'org_admin')).toBe(false);
    expect(canHandleInvitation('org_staff', 'org_member')).toBe(false);
    expect(canHandleInvitation(null, 'org_member')).toBe(false);
    expect(canHandleInvitation(undefined, undefined)).toBe(false);
  });
});

describe('sent invitations list', () => {
  it('shows waiting ones first, then expired ones, never accepted or cancelled ones', () => {
    expect(ids([
      invitation('old', { status: 'expired', expiresAtMillis: NOW - DAY }),
      invitation('accepted', { status: 'accepted' }),
      invitation('cancelled', { status: 'cancelled' }),
      invitation('waiting'),
    ])).toEqual([['waiting', false], ['old', true]]);
  });

  it('goes by the date when the scheduled job has not marked it expired yet', () => {
    expect(ids([invitation('late', { expiresAtMillis: NOW - 1 })])).toEqual([['late', true]]);
  });

  it('drops an expired one after 60 days or once the person was invited again', () => {
    const again = { normalizedEmail: 'same@example.com' };
    expect(ids([
      invitation('ancient', { status: 'expired', expiresAtMillis: NOW - 61 * DAY }),
      invitation('first', { ...again, status: 'expired', createdAtMillis: NOW - 20 * DAY, expiresAtMillis: NOW - 13 * DAY }),
      invitation('second', { ...again, status: 'accepted', createdAtMillis: NOW - 5 * DAY }),
    ])).toEqual([]);
  });
});
