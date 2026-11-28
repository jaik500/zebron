import { Injectable, signal } from '@angular/core';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { firebaseAuth, firestore } from '../../../../core/services/firebase-config';

/**
 * Who can start a chat with you, and who you blocked.
 *
 *   chatSettings/{uid} = { allowFrom, blocked, updatedAt }
 *
 * allowFrom:  everyone (default) · following (people you follow) · nobody (no new chats)
 * blocked:    user ids that can't start a chat with you or send you messages,
 *             even in an existing conversation.
 *
 * Only you read and change your own settings; firestore.rules reads them
 * when someone starts a conversation or sends a message.
 */
export type ChatAllowFrom = 'everyone' | 'following' | 'nobody';

export interface ChatPrivacySettings {
  allowFrom: ChatAllowFrom;
  blocked: string[];
}

/** firestore.rules checks the same limit. */
export const MAX_BLOCKED = 500;

export const ALLOW_FROM_LABELS: Record<ChatAllowFrom, { label: string; hint: string }> = {
  everyone: { label: 'Everyone', hint: 'Any signed-in community member can start a chat with you.' },
  following: { label: 'People I follow', hint: 'Only people you follow can start a new chat with you.' },
  nobody: { label: 'Nobody new', hint: 'No one can start a new chat. Existing conversations stay open.' },
};

const DEFAULTS: ChatPrivacySettings = { allowFrom: 'everyone', blocked: [] };

@Injectable({ providedIn: 'root' })
export class ChatPrivacyService {
  readonly settings = signal<ChatPrivacySettings>(DEFAULTS);
  private loadedFor: string | null = null;

  private uid(): string {
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('You must be signed in.');
    return uid;
  }

  /** Reads your settings once per session (again after sign-in changes). */
  async load(): Promise<ChatPrivacySettings> {
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return DEFAULTS;
    if (this.loadedFor === uid) return this.settings();
    try {
      const snapshot = await getDoc(doc(firestore, 'chatSettings', uid));
      const data = snapshot.data() ?? {};
      const allowFrom: ChatAllowFrom = ['everyone', 'following', 'nobody'].includes(data['allowFrom'])
        ? data['allowFrom']
        : 'everyone';
      const blocked = Array.isArray(data['blocked']) ? data['blocked'].filter((id: unknown) => typeof id === 'string') : [];
      this.settings.set({ allowFrom, blocked });
      this.loadedFor = uid;
    } catch {
      this.settings.set(DEFAULTS);
    }
    return this.settings();
  }

  isBlocked(userId: string): boolean {
    return this.settings().blocked.includes(userId);
  }

  async setAllowFrom(allowFrom: ChatAllowFrom): Promise<void> {
    await this.save({ ...this.settings(), allowFrom });
  }

  async block(userId: string): Promise<void> {
    const blocked = this.settings().blocked;
    if (blocked.includes(userId)) return;
    if (blocked.length >= MAX_BLOCKED) throw new Error(`You can block up to ${MAX_BLOCKED} people.`);
    await this.save({ ...this.settings(), blocked: [...blocked, userId] });
  }

  async unblock(userId: string): Promise<void> {
    await this.save({ ...this.settings(), blocked: this.settings().blocked.filter((id) => id !== userId) });
  }

  private async save(next: ChatPrivacySettings): Promise<void> {
    const uid = this.uid();
    await setDoc(doc(firestore, 'chatSettings', uid), {
      allowFrom: next.allowFrom,
      blocked: next.blocked,
      updatedAt: serverTimestamp(),
    });
    this.settings.set(next);
    this.loadedFor = uid;
  }
}
