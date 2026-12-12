import { Injectable, inject, signal } from '@angular/core';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions, firestore } from '../../../core/services/firebase-config';
import { AuthService } from '../../../core/services/auth.service';
import {
  CommunityGroup,
  CommunityGroupInput,
  CommunityGroupMember,
  CommunityMemberStatus,
  readCommunityGroup,
  readCommunityGroupMember,
} from '../models/community-group.model';
import { CommunityUserService } from './community-user.service';

/** The community page being viewed, with the viewer's membership. */
export interface CurrentCommunityGroup {
  group: CommunityGroup;
  /** 'none' when the viewer has neither joined nor asked to. */
  status: CommunityMemberStatus | 'none';
  /** The viewer moderates it (or is a platform administrator). */
  moderator: boolean;
}

/**
 * Joinable communities (network plan 1d): reads communities and
 * communityMembers; every change goes through Zebron's server
 * (functions/src/communities.ts).
 */
@Injectable({ providedIn: 'root' })
export class CommunityGroupService {
  private readonly auth = inject(AuthService);
  private readonly users = inject(CommunityUserService);

  /** Set by the community page (/community/communities/:id) while it is open. */
  readonly current = signal<CurrentCommunityGroup | null>(null);

  async list(): Promise<CommunityGroup[]> {
    const snapshot = await getDocs(collection(firestore, 'communities'));
    return snapshot.docs.map((d) => readCommunityGroup(d.id, d.data()));
  }

  async get(communityId: string): Promise<CommunityGroup | null> {
    const snapshot = await getDoc(doc(firestore, 'communities', communityId));
    return snapshot.exists() ? readCommunityGroup(snapshot.id, snapshot.data()) : null;
  }

  /** The signed-in member's memberships and requests, by community id. */
  async myStatuses(): Promise<Map<string, CommunityMemberStatus>> {
    const uid = this.auth.user()?.id;
    if (!uid) return new Map();
    const snapshot = await getDocs(query(collection(firestore, 'communityMembers'), where('userId', '==', uid)));
    return new Map(snapshot.docs.map((d) => {
      const member = readCommunityGroupMember(d.data());
      return [member.communityId, member.status] as const;
    }));
  }

  async myStatus(communityId: string): Promise<CommunityMemberStatus | 'none'> {
    const uid = this.auth.user()?.id;
    if (!uid) return 'none';
    const snapshot = await getDoc(doc(firestore, 'communityMembers', `${communityId}_${uid}`));
    return snapshot.exists() ? readCommunityGroupMember(snapshot.data()).status : 'none';
  }

  /**
   * Members and requests, moderators first, then by name. Restricted Network:
   * a restricted viewer does not see other restricted members.
   */
  async members(communityId: string): Promise<CommunityGroupMember[]> {
    const snapshot = await getDocs(query(collection(firestore, 'communityMembers'), where('communityId', '==', communityId)));
    const members = snapshot.docs.map((d) => readCommunityGroupMember(d.data()));
    const unreachable = await this.users.unreachableIds(members.map((m) => m.userId)).catch(() => new Set<string>());
    return members
      .filter((m) => !unreachable.has(m.userId))
      .sort((a, b) => (a.role === b.role ? 0 : a.role === 'moderator' ? -1 : 1) || a.displayName.localeCompare(b.displayName));
  }

  isModerator(group: CommunityGroup): boolean {
    const uid = this.auth.user()?.id;
    return (!!uid && group.moderatorIds.includes(uid)) || this.auth.isPlatformAdmin;
  }

  /** Loads the community page's community (null when it does not exist). */
  async open(communityId: string): Promise<CurrentCommunityGroup | null> {
    const [group, status] = await Promise.all([this.get(communityId), this.myStatus(communityId)]);
    const current = group ? { group, status, moderator: this.isModerator(group) } : null;
    this.current.set(current);
    return current;
  }

  async save(input: CommunityGroupInput, communityId?: string): Promise<string> {
    const result = await httpsCallable<unknown, { communityId: string }>(firebaseFunctions, 'saveCommunity')(
      communityId ? { ...input, communityId } : input,
    );
    return result.data.communityId;
  }

  async seed(): Promise<number> {
    const result = await httpsCallable<unknown, { added: number }>(firebaseFunctions, 'seedCommunities')({});
    return result.data.added;
  }

  async join(communityId: string): Promise<CommunityMemberStatus> {
    const result = await httpsCallable<unknown, { status: CommunityMemberStatus }>(firebaseFunctions, 'joinCommunity')({ communityId });
    return result.data.status;
  }

  async leave(communityId: string): Promise<void> {
    await httpsCallable(firebaseFunctions, 'leaveCommunity')({ communityId });
  }

  async manage(
    communityId: string,
    userId: string,
    action: 'approve' | 'decline' | 'remove' | 'moderator' | 'member',
  ): Promise<void> {
    await httpsCallable(firebaseFunctions, 'manageCommunityMember')({ communityId, userId, action });
  }

  async moderatePost(postId: string, hidden: boolean): Promise<void> {
    await httpsCallable(firebaseFunctions, 'moderateCommunityGroupPost')({ postId, hidden });
  }
}
