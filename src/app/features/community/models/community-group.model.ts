/**
 * Joinable communities (network plan 1d, docs/PROFESSIONAL-NETWORK-PLAN.md).
 * Firestore: communities/{id} and communityMembers/{communityId}_{userId},
 * read by the browser and changed only by Zebron's server
 * (functions/src/communities.ts).
 *
 * Named "group" in code so it is not confused with the Community (the
 * public RondConnect or an organization's private one) it lives in.
 */
export type CommunityGroupVisibility = 'public' | 'approval';

export interface CommunityGroup {
  id: string;
  name: string;
  description: string;
  /** ISO code, or '' for every country. */
  country: string;
  city: string;
  rules: string;
  visibility: CommunityGroupVisibility;
  moderatorIds: string[];
  memberCount: number;
  pendingCount: number;
  active: boolean;
}

export type CommunityMemberStatus = 'member' | 'pending';

export interface CommunityGroupMember {
  communityId: string;
  userId: string;
  status: CommunityMemberStatus;
  role: 'moderator' | 'member';
  displayName: string;
  photoUrl: string;
}

/** What the form sends to saveCommunity. */
export interface CommunityGroupInput {
  name: string;
  description: string;
  country: string;
  city: string;
  rules: string;
  visibility: CommunityGroupVisibility;
  active: boolean;
}

export const COMMUNITY_GROUP_LIMITS = { name: 80, description: 600, city: 60, rules: 3000 };

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function readCommunityGroup(id: string, data: Record<string, unknown>): CommunityGroup {
  return {
    id,
    name: text(data['name']) || id,
    description: text(data['description']),
    country: text(data['country']),
    city: text(data['city']),
    rules: text(data['rules']),
    visibility: data['visibility'] === 'approval' ? 'approval' : 'public',
    moderatorIds: Array.isArray(data['moderatorIds']) ? data['moderatorIds'].filter((v): v is string => typeof v === 'string') : [],
    memberCount: typeof data['memberCount'] === 'number' ? Math.max(0, data['memberCount']) : 0,
    pendingCount: typeof data['pendingCount'] === 'number' ? Math.max(0, data['pendingCount']) : 0,
    active: data['active'] !== false,
  };
}

export function readCommunityGroupMember(data: Record<string, unknown>): CommunityGroupMember {
  return {
    communityId: text(data['communityId']),
    userId: text(data['userId']),
    status: data['status'] === 'pending' ? 'pending' : 'member',
    role: data['role'] === 'moderator' ? 'moderator' : 'member',
    displayName: text(data['displayName']) || 'Member',
    photoUrl: text(data['photoUrl']),
  };
}

/**
 * Communities in the order the list shows them: the viewer's country (and
 * then every-country ones) first, then the rest, each by name.
 */
export function sortCommunityGroups(groups: readonly CommunityGroup[], viewerCountry: string): CommunityGroup[] {
  const rank = (group: CommunityGroup): number =>
    group.country && group.country === viewerCountry ? 0 : group.country === '' ? 1 : 2;
  return [...groups].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

/** Whether a community matches the search words (name, description, city). */
export function matchesCommunityGroup(group: CommunityGroup, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = `${group.name} ${group.description} ${group.city}`.toLowerCase();
  return words.every((word) => haystack.includes(word));
}
