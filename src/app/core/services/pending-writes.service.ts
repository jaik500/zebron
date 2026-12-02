import { Injectable, computed, inject, signal } from '@angular/core';
import {
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QuerySnapshot,
  getDoc,
  getDocFromCache,
  getDocs,
  getDocsFromCache,
  waitForPendingWrites,
} from 'firebase/firestore';

import { firestore } from './firebase-config';
import { isDeviceOffline, settleWrite, withCacheFallback, type WriteOutcome } from './offline-timing';

export {
  OFFLINE_WRITE_WAIT_MS,
  READ_WAIT_MS,
  WRITE_WAIT_MS,
  isDeviceOffline,
  settleWrite,
  type WriteOutcome,
} from './offline-timing';
import { NotificationService } from './notification.service';

/**
 * Writes that work with no connection.
 *
 * Firestore keeps data on the device (firebase-config.ts): a write made
 * offline is saved there at once, shown in queries straight away, and sent
 * when the connection returns, even after a reload. Its promise only
 * settles when the server answers, so awaiting it would keep a screen
 * waiting. settleWrite() waits a few seconds at most, then lets the write
 * finish in the background; PendingWritesService remembers what is still
 * waiting to be sent, so pages can say so ("Waiting to send").
 */

@Injectable({ providedIn: 'root' })
export class PendingWritesService {
  private readonly notifications = inject(NotificationService);
  private readonly keys = signal<ReadonlySet<string>>(new Set());

  /** How many things are waiting to be sent. */
  readonly count = computed(() => this.keys().size);

  /** True while the thing with this key (for example a post id) is waiting to be sent. */
  isPending(key: string): boolean {
    return this.keys().has(key);
  }

  /** Marks a key as waiting until the write settles. */
  track(key: string, write: Promise<unknown>): void {
    this.add(key);
    write.then(
      () => this.remove(key),
      () => this.remove(key),
    );
  }

  /**
   * A document read with pending writes (saved offline, perhaps before a
   * reload): waiting until Firestore has sent everything it holds.
   */
  trackLoaded(key: string): void {
    if (this.isPending(key)) return;
    this.track(key, waitForPendingWrites(firestore));
  }

  /**
   * Waits for a write (settleWrite) and tracks it when it is queued; a later
   * refusal shows `failureMessage` and is passed to onLateError.
   */
  async write(
    key: string,
    write: Promise<unknown>,
    failureMessage: string,
    onLateError?: (error: unknown) => void,
  ): Promise<WriteOutcome> {
    const outcome = await settleWrite(write, (error) => {
      this.notifications.error(failureMessage);
      onLateError?.(error);
    });
    if (outcome === 'queued') this.track(key, write);
    return outcome;
  }

  private add(key: string): void {
    this.keys.update((keys) => new Set(keys).add(key));
  }

  private remove(key: string): void {
    this.keys.update((keys) => {
      const next = new Set(keys);
      next.delete(key);
      return next;
    });
  }
}

// ------------------------------------------------------------------
// READS THAT DON'T HANG
// ------------------------------------------------------------------

/**
 * Reads with no long wait: with no connection, straight from the data
 * saved on the device; on a weak connection, from the server for up to
 * READ_WAIT_MS, then the saved data. Online and fast, exactly getDocs.
 */
export async function readDocs<T = DocumentData>(query: Query<T>): Promise<QuerySnapshot<T>> {
  if (isDeviceOffline()) return getDocsFromCache(query);
  return withCacheFallback(getDocs(query), async () => {
    const saved = await getDocsFromCache(query);
    // Nothing saved for this query: keep waiting for the server.
    if (saved.empty) throw new Error('Nothing saved.');
    return saved;
  });
}

/** Like readDocs, for one document. */
export async function readDoc<T = DocumentData>(reference: DocumentReference<T>): Promise<DocumentSnapshot<T>> {
  if (isDeviceOffline()) return getDocFromCache(reference).catch(() => getDoc(reference));
  return withCacheFallback(getDoc(reference), () => getDocFromCache(reference));
}
