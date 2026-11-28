import { Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../../core/services/firebase-config';

/**
 * An organization's Messages (functions/src/organization-messages.ts).
 *
 * mode: everyone · staff (staff and managers start chats; members reply) · off
 */
export type OrganizationMessagingMode = 'everyone' | 'staff' | 'off';

export interface OrganizationChatPerson {
  userId: string;
  displayName: string;
  photoUrl: string | null;
  role: string;
}

export interface OrganizationMessaging {
  organizationId: string;
  mode: OrganizationMessagingMode;
  /** The caller may start new chats. */
  canStart: boolean;
  /** The caller may change the mode (organization admins and owners). */
  canManage: boolean;
  /** People the caller may start a chat with (empty when canStart is false). */
  people: OrganizationChatPerson[];
}

export const ORGANIZATION_MESSAGING_MODES: { value: OrganizationMessagingMode; label: string; hint: string }[] = [
  { value: 'everyone', label: 'Everyone', hint: 'Any member can find and message any other member (names and photos only).' },
  { value: 'staff', label: 'Staff and managers start chats', hint: 'Staff, managers and admins start conversations; members can reply. (Default)' },
  { value: 'off', label: 'Off', hint: 'No new conversations. Existing ones stay open.' },
];

@Injectable({ providedIn: 'root' })
export class OrganizationMessagingService {
  async get(organizationId: string): Promise<OrganizationMessaging> {
    const call = httpsCallable<{ organizationId: string }, OrganizationMessaging>(firebaseFunctions, 'getOrganizationMessaging');
    return (await call({ organizationId })).data;
  }

  async start(organizationId: string, otherUserId: string): Promise<string> {
    const call = httpsCallable<{ organizationId: string; otherUserId: string }, { conversationId: string }>(
      firebaseFunctions,
      'startOrganizationConversation',
    );
    return (await call({ organizationId, otherUserId })).data.conversationId;
  }

  async setMode(organizationId: string, mode: OrganizationMessagingMode): Promise<void> {
    const call = httpsCallable<{ organizationId: string; mode: OrganizationMessagingMode }, { mode: string }>(
      firebaseFunctions,
      'setOrganizationMessagingMode',
    );
    await call({ organizationId, mode });
  }
}

/** The readable part of a callable error ("permission-denied: …" → "…"). */
export function callableMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : '';
  return message.replace(/^[a-z-]+:\s*/i, '') || fallback;
}
