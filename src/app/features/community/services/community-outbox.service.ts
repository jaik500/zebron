import { Injectable, inject, signal } from '@angular/core';

import { OFFLINE_OUTBOX_DATABASE } from '../../../core/services/firebase-config';
import { LoggerService } from '../../../core/services/logger.service';
import { NotificationService } from '../../../core/services/notification.service';
import { isDeviceOffline } from '../../../core/services/pending-writes.service';
import { CommunityPostAuthor, CommunityPostResource } from '../models/community-post.model';
import { CommunityPostImageService } from '../components/post-attachments/community-post-image.service';
import { CommunityPostService } from './community-post.service';

/**
 * Posts with photos made with no connection.
 *
 * Firestore can queue a post offline, but photos go to Storage, which needs
 * a connection. So a post with photos is kept whole on this device (an
 * IndexedDB database, OFFLINE_OUTBOX_DATABASE) and sent when the connection
 * returns: photos uploaded first, then the post. The feed lists these posts
 * under "Waiting to send" (CommunityOutboxComponent). The database is
 * deleted at sign-out together with the Firestore cache (firebase-config.ts).
 */

export interface OutboxPhoto {
  blob: Blob;
  width: number;
  height: number;
  alt: string;
}

export interface OutboxPost {
  /** The post id, chosen when it was queued. */
  id: string;
  /** Who wrote it (only their own posts are sent or shown). */
  uid: string;
  queuedAt: number;
  title: string;
  content: string;
  topicId: string;
  topicName?: string;
  tags: string[];
  authorId: string;
  author: CommunityPostAuthor;
  pollId?: string;
  resource?: CommunityPostResource;
  photos: OutboxPhoto[];
  /** Set when the server refused it (not a connection problem): it waits for the person. */
  failed?: string;
}

const STORE = 'posts';

/** Storage errors that mean "no connection", so the post stays queued. */
export function isConnectionError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code ?? '';
  return (
    isDeviceOffline() ||
    code === 'storage/retry-limit-exceeded' ||
    code === 'storage/unknown' ||
    code === 'unavailable' ||
    code === 'deadline-exceeded'
  );
}

function openOutbox(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(OFFLINE_OUTBOX_DATABASE, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openOutbox();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

@Injectable({ providedIn: 'root' })
export class CommunityOutboxService {
  private readonly logger = inject(LoggerService);
  private readonly notifications = inject(NotificationService);
  private readonly images = inject(CommunityPostImageService);
  private readonly posts = inject(CommunityPostService);

  private readonly itemsState = signal<OutboxPost[]>([]);
  private readonly sentState = signal(0);
  private sending = false;
  private uid: string | null = null;
  private listening = false;

  /** This person's posts waiting to be sent, oldest first. */
  readonly items = this.itemsState.asReadonly();

  /** Goes up each time a queued post is sent (the feed reloads on it). */
  readonly sent = this.sentState.asReadonly();

  /** True when this browser can keep posts (IndexedDB available). */
  get available(): boolean {
    return typeof indexedDB !== 'undefined';
  }

  /**
   * Shows this person's queued posts and sends them if there is a
   * connection; sends again whenever the connection returns.
   */
  async start(uid: string): Promise<void> {
    if (!this.available) return;
    this.uid = uid;
    if (!this.listening && typeof window !== 'undefined') {
      this.listening = true;
      window.addEventListener('online', () => void this.flush());
    }
    await this.reload();
    void this.flush();
  }

  /** Keeps a post with photos on the device until it can be sent. */
  async queue(post: Omit<OutboxPost, 'queuedAt'>): Promise<void> {
    const entry: OutboxPost = { ...post, queuedAt: Date.now() };
    await run('readwrite', (store) => store.put(entry));
    this.uid = post.uid;
    await this.reload();
  }

  /** Removes a queued post (Remove in the feed). */
  async discard(id: string): Promise<void> {
    await run('readwrite', (store) => store.delete(id));
    await this.reload();
  }

  /** Tries to send a refused post again. */
  async retry(id: string): Promise<void> {
    const entry = this.itemsState().find((item) => item.id === id);
    if (!entry) return;
    const { failed: _failed, ...rest } = entry;
    await run('readwrite', (store) => store.put(rest));
    await this.reload();
    await this.flush();
  }

  /** Sends every queued post that can be sent now. */
  async flush(): Promise<void> {
    if (this.sending || !this.uid || isDeviceOffline()) return;
    this.sending = true;
    try {
      for (const entry of this.itemsState()) {
        if (entry.failed) continue;
        const outcome = await this.send(entry);
        if (outcome === 'offline') break;
      }
    } finally {
      this.sending = false;
      await this.reload();
    }
  }

  private async send(entry: OutboxPost): Promise<'sent' | 'offline' | 'failed'> {
    try {
      const images = await this.images.upload(entry.uid, entry.id, entry.photos);
      try {
        await this.posts.createPost({
          id: entry.id,
          title: entry.title,
          content: entry.content,
          topicId: entry.topicId,
          ...(entry.topicName ? { topicName: entry.topicName } : {}),
          tags: entry.tags,
          authorId: entry.authorId,
          author: entry.author,
          ...(entry.pollId ? { pollId: entry.pollId } : {}),
          ...(entry.resource ? { resource: entry.resource } : {}),
          images,
        });
      } catch (error) {
        await this.images.remove(images);
        throw error;
      }
      await run('readwrite', (store) => store.delete(entry.id));
      this.sentState.update((count) => count + 1);
      this.notifications.success('Your post with photos has been sent.');
      return 'sent';
    } catch (error) {
      if (isConnectionError(error)) return 'offline';
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error('CommunityOutboxService', 'A queued post could not be sent.', { postId: entry.id, error: message });
      await run('readwrite', (store) => store.put({ ...entry, failed: message }));
      this.notifications.error('A post saved on this device could not be sent. Open Community to try again or remove it.');
      return 'failed';
    }
  }

  private async reload(): Promise<void> {
    if (!this.available || !this.uid) {
      this.itemsState.set([]);
      return;
    }
    try {
      const all = await run<OutboxPost[]>('readonly', (store) => store.getAll() as IDBRequest<OutboxPost[]>);
      this.itemsState.set(all.filter((item) => item.uid === this.uid).sort((a, b) => a.queuedAt - b.queuedAt));
    } catch (error) {
      this.logger.error('CommunityOutboxService', 'Could not read posts waiting to be sent.', { error: String(error) });
    }
  }
}
