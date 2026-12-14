import { Injectable, inject, signal } from '@angular/core';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';

import { firestore } from '../../core/services/firebase-config';
import { CompanyFollowService } from '../companies/company-page.service';
import { CommunityFollowService } from '../community/services/community-follow.service';

/** Who the member follows, as Market uses it: member ids and company page slugs. */
export interface FollowedSellers {
  members: ReadonlySet<string>;
  companies: ReadonlySet<string>;
}

const NONE: FollowedSellers = { members: new Set(), companies: new Set() };

/**
 * Following sellers in Market. It reuses RondConnect's follows
 * (userFollows, so the seller gets the usual "started following you"
 * notification) and company follows (companyFollows), so a follow made in
 * Market also counts in RondConnect and on the company page, and the other
 * way round. The lists are read once per visit (two queries), then kept.
 */
@Injectable({ providedIn: 'root' })
export class MarketFollowService {
  private readonly members = inject(CommunityFollowService);
  private readonly companies = inject(CompanyFollowService);

  /** The signed-in member's follows; null until loaded. */
  readonly followed = signal<FollowedSellers | null>(null);
  private loadedFor = '';
  private loading: Promise<FollowedSellers> | null = null;

  load(userId: string): Promise<FollowedSellers> {
    if (!userId) return Promise.resolve(NONE);
    if (this.loadedFor !== userId) {
      this.loadedFor = userId;
      this.followed.set(null);
      this.loading = Promise.all([
        getDocs(query(collection(firestore, 'userFollows'), where('followerId', '==', userId), limit(500))).catch(() => null),
        getDocs(query(collection(firestore, 'companyFollows'), where('userId', '==', userId), limit(500))).catch(() => null),
      ]).then(([people, pages]) => {
        const value: FollowedSellers = {
          members: new Set((people?.docs ?? []).map((d) => String(d.get('followingId') ?? '')).filter(Boolean)),
          companies: new Set((pages?.docs ?? []).map((d) => String(d.get('slug') ?? '')).filter(Boolean)),
        };
        if (this.loadedFor === userId) this.followed.set(value);
        return value;
      });
    }
    return this.loading ?? Promise.resolve(NONE);
  }

  /** Follow or unfollow a member (kind member) or a company page (kind company, key = slug). */
  async set(userId: string, kind: 'member' | 'company', key: string, follow: boolean): Promise<void> {
    if (kind === 'member') {
      if (follow) await this.members.followUser(userId, key);
      else await this.members.unfollowUser(userId, key);
    } else {
      await this.companies.setFollowing(userId, key, follow);
    }
    const current = this.followed() ?? NONE;
    const next = new Set(kind === 'member' ? current.members : current.companies);
    if (follow) next.add(key);
    else next.delete(key);
    this.followed.set(kind === 'member' ? { ...current, members: next } : { ...current, companies: next });
  }

  isFollowing(kind: 'member' | 'company', key: string): boolean {
    const f = this.followed();
    return !!f && (kind === 'member' ? f.members.has(key) : f.companies.has(key));
  }
}
