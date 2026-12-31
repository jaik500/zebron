import { Injectable } from '@angular/core';

import {
  QueryDocumentSnapshot,
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions, firestore } from '../../core/services/firebase-config';

import {
  ListedNote,
  ListedReview,
  Review,
  ReviewDecision,
  ReviewEvidence,
  ReviewReason,
  ReviewReply,
  ReviewStatus,
  ReviewSubject,
  ReviewTotals,
} from './review.model';

export interface ReviewInput {
  /** 0: private feedback only. */
  rating: number;
  tags: string[];
  text: string;
  note: string;
  language: string;
}

type ItemRef = Pick<ReviewSubject, 'type' | 'key'>;

/** What only the author sees: their private note, a text Zebron has still to read, the last decision. */
export interface OwnPrivate {
  note: string;
  text?: string;
  decision: ReviewDecision | null;
}

export interface ReviewPage {
  reviews: Review[];
  last: QueryDocumentSnapshot | null;
  more: boolean;
}

/** Codes whose message is written for the person (functions/src/reviews.ts). */
const EXPLAINED = [
  'invalid-argument',
  'failed-precondition',
  'permission-denied',
  'not-found',
  'already-exists',
  'resource-exhausted',
  'unauthenticated',
];

/**
 * Reading and writing shared reviews (ZEB-PLT-ARC-006). Reads come straight
 * from Firestore; every write goes through the functions reviewAction and
 * moderateReview.
 */
@Injectable({ providedIn: 'root' })
export class SharedReviewsService {
  private readonly action = httpsCallable<Record<string, unknown>, unknown>(firebaseFunctions, 'reviewAction');
  private readonly moderation = httpsCallable<Record<string, unknown>, unknown>(firebaseFunctions, 'moderateReview');

  /** One read. */
  async totals({ type, key }: ItemRef): Promise<ReviewTotals | null> {
    const snapshot = await getDoc(doc(firestore, 'reviewStats', `${type}_${key}`));
    const data = snapshot.data();
    const count = Number(data?.['count']) || 0;
    if (!count) return null;
    return {
      count,
      average: Number(data?.['sum']) / count,
      stars: (data?.['stars'] ?? {}) as Record<string, number>,
      tags: (data?.['tags'] ?? {}) as Record<string, number>,
    };
  }

  /** Published reviews, latest first. */
  async list({ key, visibleTo }: ReviewSubject, size: number, after: QueryDocumentSnapshot | null = null): Promise<ReviewPage> {
    const snapshot = await getDocs(
      query(
        collection(firestore, 'reviews'),
        where('itemKey', '==', key),
        // The rules need it: null for public courses, or the organization whose members see it.
        where('visibleTo', '==', visibleTo),
        where('status', '==', 'published'),
        orderBy('updatedAt', 'desc'),
        ...(after ? [startAfter(after)] : []),
        limit(size),
      ),
    );
    return {
      reviews: snapshot.docs.map((document) => toReview(document.id, document.data())),
      last: snapshot.docs[snapshot.docs.length - 1] ?? after,
      more: snapshot.size === size,
    };
  }

  /** The person's own review, whatever its status. */
  async own(item: ItemRef, uid: string): Promise<Review | null> {
    const snapshot = await getDoc(doc(firestore, 'reviews', ownReviewId(item, uid)));
    return snapshot.exists() ? toReview(snapshot.id, snapshot.data()) : null;
  }

  /** The person's private note, and the last decision about their review. */
  async mine(item: ItemRef, uid: string): Promise<OwnPrivate> {
    return (await this.action({ action: 'mine', id: ownReviewId(item, uid) })).data as OwnPrivate;
  }

  async save(item: ReviewSubject, input: ReviewInput): Promise<{ status: ReviewStatus | null; held: string | null }> {
    return (await this.action({
        action: 'save',
        type: item.type,
        ...(item.course ? { courseId: item.course.id, organizationId: item.course.organizationId } : { itemKey: item.key }),
        ...input,
      })).data as { status: ReviewStatus | null; held: string | null };
  }

  /** Whether the person may review a seller or service (refused with the reason). */
  async may({ type, key }: ItemRef): Promise<ReviewEvidence> {
    return ((await this.action({ action: 'may', type, itemKey: key })).data as { evidence: ReviewEvidence }).evidence;
  }

  async deleteOwn(item: ItemRef, uid: string): Promise<void> {
    await this.action({ action: 'delete', id: ownReviewId(item, uid) });
  }

  async report(id: string, reason: ReviewReason, details: string): Promise<{ hidden: boolean }> {
    return (await this.action({ action: 'report', id, reason, details })).data as { hidden: boolean };
  }

  /** Answers a review in public; "" removes the answer. Returns the name shown. */
  async reply(id: string, text: string): Promise<string> {
    return ((await this.action({ action: 'reply', id, text })).data as { name: string }).name;
  }

  async inbox(organizationId: string): Promise<{ reviews: ListedReview[]; notes: ListedNote[] }> {
    return (await this.action({ action: 'inbox', organizationId })).data as { reviews: ListedReview[]; notes: ListedNote[] };
  }

  /** Platform administrators: what waits for a person, the latest reviews, and private feedback on Zebron's courses. */
  async adminList(): Promise<{ queue: ListedReview[]; recent: ListedReview[]; notes: ListedNote[] }> {
    return (await this.moderation({ action: 'list' })).data as { queue: ListedReview[]; recent: ListedReview[]; notes: ListedNote[] };
  }

  async decide(id: string, action: 'publish' | 'clean' | 'hide' | 'reject', reason: ReviewReason | null, note: string): Promise<{ status: ReviewStatus; text: string }> {
    return (await this.moderation({ action, id, reason, note })).data as { status: ReviewStatus; text: string };
  }

  async recount(id: string): Promise<{ average: number; count: number }> {
    return (await this.moderation({ action: 'recount', id })).data as { average: number; count: number };
  }

  async noteDone(note: ListedNote, done: boolean): Promise<void> {
    await this.moderation({ action: 'note', id: note.id, at: note.at, organizationId: note.organizationId, done });
  }
}

export function ownReviewId({ type, key }: ItemRef, uid: string): string {
  return `${type}_${key}_${uid}`;
}

/** What to tell the person: the server's own words when it explained, or the fallback (a translation key). */
export function reviewErrorMessage(error: unknown, fallback: string): string {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  return code && EXPLAINED.includes(code.replace(/^functions\//, '')) && message ? message : fallback;
}

function toReview(id: string, data: Record<string, unknown>): Review {
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const reply = data['reply'] as Partial<ReviewReply> | null | undefined;
  return {
    id,
    authorId: text(data['authorId']),
    authorName: text(data['authorName']) || 'Zebron member',
    rating: Math.min(5, Math.max(1, Number(data['rating']) || 1)),
    tags: Array.isArray(data['tags']) ? (data['tags'] as string[]) : [],
    text: text(data['text']),
    language: data['language'] === 'fr' ? 'fr' : 'en',
    evidence: (text(data['evidence']) as ReviewEvidence) || 'halfway',
    about: text(data['about']),
    textPending: data['textPending'] === true,
    status: (text(data['status']) as ReviewStatus) || 'held',
    edited: data['edited'] === true,
    reply: reply?.text ? { text: reply.text, name: text(reply.name), beforeEdit: reply.beforeEdit === true } : null,
    updatedAt: data['updatedAt'] instanceof Timestamp ? data['updatedAt'].toDate() : null,
  };
}
