import { Injectable, inject } from '@angular/core';
import { Timestamp, doc, getDoc } from 'firebase/firestore';

import { firestore } from '../../../core/services/firebase-config';
import { AuthService } from '../../../core/services/auth.service';
import { LoggerService } from '../../../core/services/logger.service';
import { ForYouContext, fadeTopicWeights } from '../for-you-ranking';
import { CommunityGroupService } from './community-group.service';

const SEEN_KEY = 'zb-community-seen';
const SEEN_MAX = 300;

/**
 * What RondConnect's For you feed knows about the signed-in member. Each
 * part is read once per session and per member (cost: about 2 reads, plus
 * one per joined community), then kept in memory; posts opened on this
 * device are kept in the browser only.
 */
@Injectable({ providedIn: 'root' })
export class ForYouService {
  private readonly auth = inject(AuthService);
  private readonly groups = inject(CommunityGroupService);
  private readonly logger = inject(LoggerService);

  private cache: { userId: string; loaded: Promise<Omit<ForYouContext, 'followingIds' | 'seenPostIds' | 'nowMs'>> } | null = null;

  /** The member's context for ranking; followingIds comes from the store, which already reads it. */
  async context(followingIds: readonly string[]): Promise<ForYouContext> {
    const user = this.auth.user();
    const userId = user?.id ?? null;
    if (!userId) {
      return { userId: null, topicWeights: {}, followingIds: new Set(), communityIds: new Set(), seenPostIds: new Set(), nowMs: Date.now() };
    }
    if (this.cache?.userId !== userId) {
      this.cache = { userId, loaded: this.load(userId, user?.city ?? null) };
    }
    const loaded = await this.cache.loaded;
    return { ...loaded, followingIds: new Set(followingIds), seenPostIds: this.seen(), nowMs: Date.now() };
  }

  /** Remembers that the member opened a post, so For you shows it lower next time. */
  markSeen(postId: string | undefined): void {
    if (!postId || typeof localStorage === 'undefined') return;
    try {
      const ids = [postId, ...[...this.seen()].filter((id) => id !== postId)].slice(0, SEEN_MAX);
      localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
    } catch {
      // Private browsing or a full storage: For you just doesn't demote it.
    }
  }

  private seen(): Set<string> {
    if (typeof localStorage === 'undefined') return new Set();
    try {
      const ids = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]');
      return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : []);
    } catch {
      return new Set();
    }
  }

  private async load(userId: string, city: string | null) {
    const [profile, statuses] = await Promise.all([
      getDoc(doc(firestore, 'users', userId, 'feedProfile', 'main')).catch((error) => {
        this.logger.warn('ForYouService', 'Interest profile not read.', { error: String(error) });
        return null;
      }),
      this.groups.myStatuses().catch(() => new Map<string, string>()),
    ]);
    const data = profile?.exists() ? profile.data() : null;
    const updatedAt = data?.['updatedAt'];
    const now = Date.now();
    const topicWeights = data
      ? fadeTopicWeights((data['topics'] ?? {}) as Record<string, unknown>, updatedAt instanceof Timestamp ? updatedAt.toMillis() : now, now)
      : {};
    const communityIds = new Set([...statuses].filter(([, status]) => status === 'member').map(([id]) => id));
    return { userId, topicWeights, communityIds, city };
  }
}
