import { Injectable } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';

import { firebaseAuth, firestore } from '../../../../../core/services/firebase-config';

/**
 * Email drafts saved from the admin Mailbox's writing window.
 *
 * mailDrafts/{id}: ownerId, mailboxId, mode (new, reply, forward),
 * replyToMessageId, to, subject, message (text), html, updatedAt.
 * Only the person who saved a draft can read or change it (firestore.rules).
 * Attached files are not kept in drafts.
 */
export interface MailDraftRecord {
  id: string;
  ownerId: string;
  mailboxId: string;
  mode: 'new' | 'reply' | 'forward';
  replyToMessageId?: string;
  to: string;
  subject: string;
  message: string;
  html: string;
  updatedAt: Timestamp | null;
}

export type MailDraftInput = Omit<MailDraftRecord, 'id' | 'ownerId' | 'updatedAt'>;

/** Longest draft text kept (the rules check the same). */
const MAX_DRAFT_LENGTH = 100_000;

@Injectable({ providedIn: 'root' })
export class MailDraftService {
  private readonly drafts = collection(firestore, 'mailDrafts');

  /** The signed-in person's drafts, newest first. */
  async listMine(): Promise<MailDraftRecord[]> {
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return [];
    const snapshot = await getDocs(query(this.drafts, where('ownerId', '==', uid)));
    return snapshot.docs
      .map((document) => ({ id: document.id, ...(document.data() as Omit<MailDraftRecord, 'id'>) }))
      .sort((a, b) => (b.updatedAt?.toMillis() ?? Date.now()) - (a.updatedAt?.toMillis() ?? Date.now()));
  }

  /** Saves a draft (a new one when id is empty) and returns its id. */
  async save(draft: MailDraftInput, id?: string | null): Promise<string> {
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('Sign in to save drafts.');
    const data = {
      ownerId: uid,
      mailboxId: draft.mailboxId,
      mode: draft.mode,
      replyToMessageId: draft.replyToMessageId ?? '',
      to: draft.to.slice(0, 1000),
      subject: draft.subject.slice(0, 300),
      message: draft.message.slice(0, MAX_DRAFT_LENGTH),
      html: draft.html.length > MAX_DRAFT_LENGTH ? '' : draft.html,
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await setDoc(doc(this.drafts, id), data);
      return id;
    }
    return (await addDoc(this.drafts, data)).id;
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.drafts, id));
  }
}
