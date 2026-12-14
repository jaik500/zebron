import { Injectable, inject, signal } from '@angular/core';
import { collection, doc, documentId, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions, firestore } from '../../../core/services/firebase-config';
import { AuthService } from '../../../core/services/auth.service';
import {
  CommunityGroup,
  CommunityGroupInput,
  CommunityGroupMember,
  CommunityMemberStatus,
  GroupInput,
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

/** Whether the signed-in member may create a group (getGroupAllowance). */
export interface GroupAllowance {
  canCreate: boolean;
  reason: '' | 'profile' | 'birth-date' | 'age' | 'limit';
  message: string;
  limit: number;
  created: number;
  missing: string[];
}

/** A member's group limit (Admin → Groups). */
export interface MemberGroupLimit {
  uid: string;
  email: string;
  displayName: string;
  limit: number;
  customLimit: number | null;
  verified: boolean;
  created: number;
}

export interface GroupReport {
  reporterId: string;
  reason: string;
  details: string;
  status: string;
  createdAt: number | null;
}

/** Groups listed (open, not hidden after reports): Suggested and search. */
const LISTED = [where('kind', '==', 'group'), where('active', '==', true), where('hidden', '==', false)];

/**
 * Joinable communities (network plan 1d) and member-made groups: reads
 * communities and communityMembers; every change goes through Zebron's
 * server (functions/src/communities.ts, functions/src/member-groups.ts).
 */
@Injectable({ providedIn: 'root' })
export class CommunityGroupService {
  private readonly auth = inject(AuthService);
  private readonly users = inject(CommunityUserService);

  /** Set by the community or group page while it is open. */
  readonly current = signal<CurrentCommunityGroup | null>(null);

  /**
   * The official communities (not member-made groups). Communities made
   * before groups existed have no kind until seedCommunities or
   * scripts/backfill-community-kind.mjs tags them; until then the whole
   * collection is read once and groups are left out.
   */
  async list(): Promise<CommunityGroup[]> {
    const tagged = await getDocs(query(collection(firestore, 'communities'), where('kind', '==', 'community')));
    if (!tagged.empty) return tagged.docs.map((d) => readCommunityGroup(d.id, d.data()));
    const all = await getDocs(collection(firestore, 'communities'));
    return all.docs.map((d) => readCommunityGroup(d.id, d.data())).filter((g) => g.kind === 'community');
  }

  async get(communityId: string): Promise<CommunityGroup | null> {
    const snapshot = await getDoc(doc(firestore, 'communities', communityId));
    return snapshot.exists() ? readCommunityGroup(snapshot.id, snapshot.data()) : null;
  }

  /** Communities and groups by id (30 per query), in no order. */
  async getMany(ids: readonly string[]): Promise<CommunityGroup[]> {
    const unique = [...new Set(ids)];
    const chunks: string[][] = [];
    for (let i = 0; i < unique.length; i += 30) chunks.push(unique.slice(i, i + 30));
    const snapshots = await Promise.all(chunks.map((chunk) =>
      getDocs(query(collection(firestore, 'communities'), where(documentId(), 'in', chunk)))));
    return snapshots.flatMap((s) => s.docs.map((d) => readCommunityGroup(d.id, d.data())));
  }

  /** Open groups in a country (or everywhere), most members first. */
  async suggestedGroups(country: string): Promise<CommunityGroup[]> {
    const snapshot = await getDocs(query(
      collection(firestore, 'communities'),
      ...LISTED,
      ...(country ? [where('country', '==', country)] : []),
      orderBy('memberCount', 'desc'),
      limit(30),
    ));
    return snapshot.docs.map((d) => readCommunityGroup(d.id, d.data()));
  }

  /** Open groups whose name starts with the words typed. */
  async searchGroups(text: string): Promise<CommunityGroup[]> {
    const start = text.trim().toLowerCase();
    if (!start) return [];
    const snapshot = await getDocs(query(
      collection(firestore, 'communities'),
      ...LISTED,
      where('nameLower', '>=', start),
      where('nameLower', '<=', `${start}`),
      orderBy('nameLower'),
      limit(20),
    ));
    return snapshot.docs.map((d) => readCommunityGroup(d.id, d.data()));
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
   * a restricted viewer does not see other restricted members. A private
   * group's list is refused to non-members (firestore.rules).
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

  /** Join (or ask to join); a private group's invite code joins at once. */
  async join(communityId: string, invite = ''): Promise<CommunityMemberStatus> {
    const result = await httpsCallable<unknown, { status: CommunityMemberStatus }>(firebaseFunctions, 'joinCommunity')(
      invite ? { communityId, invite } : { communityId },
    );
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

  // ---------------------------------------------------------------
  // Member-made groups (functions/src/member-groups.ts)
  // ---------------------------------------------------------------

  async allowance(): Promise<GroupAllowance> {
    const result = await httpsCallable<unknown, GroupAllowance>(firebaseFunctions, 'getGroupAllowance')({});
    return result.data;
  }

  /**
   * Create a group (visibility, and the date of birth when asked) or edit
   * one (groupId). photo: a data URL to set, null to remove, undefined to keep.
   */
  async saveGroup(
    input: GroupInput,
    options: { groupId?: string; visibility?: 'public' | 'private'; photo?: string | null; birthDate?: string },
  ): Promise<string> {
    const result = await httpsCallable<unknown, { groupId: string }>(firebaseFunctions, 'saveGroup')({
      ...input,
      ...(options.groupId ? { groupId: options.groupId } : { visibility: options.visibility }),
      ...(options.photo !== undefined ? { photo: options.photo } : {}),
      ...(options.birthDate ? { birthDate: options.birthDate } : {}),
    });
    return result.data.groupId;
  }

  /** A private group's invite code (moderators); '' for a public group. */
  async inviteCode(groupId: string, reset = false): Promise<string> {
    const result = await httpsCallable<unknown, { code: string }>(firebaseFunctions, 'groupInvite')({
      groupId, action: reset ? 'reset' : 'link',
    });
    return result.data.code;
  }

  async inviteConnections(groupId: string, userIds: string[]): Promise<{ invited: number; skipped: number }> {
    const result = await httpsCallable<unknown, { invited: number; skipped: number }>(firebaseFunctions, 'groupInvite')({
      groupId, action: 'connections', userIds,
    });
    return result.data;
  }

  async report(groupId: string, reason: string, details: string): Promise<{ hidden: boolean }> {
    const result = await httpsCallable<unknown, { hidden: boolean }>(firebaseFunctions, 'reportGroup')({ groupId, reason, details });
    return result.data;
  }

  // ---------------------------------------------------------------
  // Admin → Groups (platform administrators)
  // ---------------------------------------------------------------

  /** Newest groups, or the most reported. */
  async adminGroups(view: 'newest' | 'reported'): Promise<CommunityGroup[]> {
    const snapshot = await getDocs(query(
      collection(firestore, 'communities'),
      where('kind', '==', 'group'),
      ...(view === 'reported' ? [where('reportCount', '>', 0), orderBy('reportCount', 'desc')] : [orderBy('createdAt', 'desc')]),
      limit(100),
    ));
    return snapshot.docs.map((d) => readCommunityGroup(d.id, d.data()));
  }

  async adminAction(action: 'close' | 'reopen', groupId: string): Promise<void> {
    await httpsCallable(firebaseFunctions, 'adminGroupAction')({ action, groupId });
  }

  async adminReports(groupId: string): Promise<GroupReport[]> {
    const result = await httpsCallable<unknown, { reports: GroupReport[] }>(firebaseFunctions, 'adminGroupAction')({ action: 'reports', groupId });
    return result.data.reports;
  }

  async memberLimit(user: string): Promise<MemberGroupLimit> {
    const result = await httpsCallable<unknown, MemberGroupLimit>(firebaseFunctions, 'adminGroupAction')({ action: 'getLimit', user });
    return result.data;
  }

  async setMemberLimit(user: string, limitValue: number | null, verified: boolean): Promise<MemberGroupLimit> {
    const result = await httpsCallable<unknown, MemberGroupLimit>(firebaseFunctions, 'adminGroupAction')({
      action: 'setLimit', user, limit: limitValue, verified,
    });
    return result.data;
  }
}
