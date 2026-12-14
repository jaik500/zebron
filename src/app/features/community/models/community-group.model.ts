/**
 * Joinable communities (network plan 1d, docs/PROFESSIONAL-NETWORK-PLAN.md).
 * Firestore: communities/{id} and communityMembers/{communityId}_{userId},
 * read by the browser and changed only by Zebron's server
 * (functions/src/communities.ts).
 *
 * Named "group" in code so it is not confused with the Community (the
 * public RondConnect or an organization's private one) it lives in.
 *
 * Member-made Groups (functions/src/member-groups.ts) live in the same
 * collection with kind "group" (a missing kind means "community"). Their
 * visibility is "public" or "private"; communities use "public" or
 * "approval".
 */
export type CommunityGroupVisibility = 'public' | 'approval' | 'private';
export type CommunityKind = 'community' | 'group';

export interface CommunityGroup {
  id: string;
  /** 'group' for a member-made group, 'community' for an official one. */
  kind: CommunityKind;
  /** Groups: a small photo (Storage communityGroups/{id}/), or ''. */
  photoUrl: string;
  /** Groups: hidden after reports until Zebron reviews it. */
  hidden: boolean;
  /** Groups: open reports (Admin → Groups). */
  reportCount: number;
  createdBy: string;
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
    kind: data['kind'] === 'group' ? 'group' : 'community',
    photoUrl: text(data['photoUrl']),
    hidden: data['hidden'] === true,
    reportCount: typeof data['reportCount'] === 'number' ? Math.max(0, data['reportCount']) : 0,
    createdBy: text(data['createdBy']),
    name: text(data['name']) || id,
    description: text(data['description']),
    country: text(data['country']),
    city: text(data['city']),
    rules: text(data['rules']),
    visibility: data['visibility'] === 'approval' || data['visibility'] === 'private' ? data['visibility'] : 'public',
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

/** A private member-made group: only members see its posts and members. */
export function isPrivateGroup(group: Pick<CommunityGroup, 'kind' | 'visibility'> | null | undefined): boolean {
  return group?.kind === 'group' && group.visibility === 'private';
}

/**
 * The post scope (communityPosts.organizationId) of posts in this group:
 * "group:<id>" for a private group, null (public) otherwise. Matches
 * groupScope in functions/src/member-groups-policy.ts and firestore.rules.
 */
export function postScopeFor(group: Pick<CommunityGroup, 'id' | 'kind' | 'visibility'> | null | undefined): string | null {
  return group && isPrivateGroup(group) ? `group:${group.id}` : null;
}

/** The page of a community or group. */
export function groupRoute(group: Pick<CommunityGroup, 'id' | 'kind'>): string[] {
  return [group.kind === 'group' ? '/community/groups' : '/community/communities', group.id];
}

/**
 * Suggested groups: those in the member's city first, then by members,
 * then by name.
 */
export function sortSuggestedGroups(groups: readonly CommunityGroup[], city: string): CommunityGroup[] {
  const home = city.trim().toLocaleLowerCase();
  const inCity = (group: CommunityGroup) => (home && group.city.trim().toLocaleLowerCase() === home ? 0 : 1);
  return [...groups].sort((a, b) => inCity(a) - inCity(b) || b.memberCount - a.memberCount || a.name.localeCompare(b.name));
}

/** The link to share: a private group's carries its invite code. */
export function groupInviteLink(origin: string, groupId: string, code: string): string {
  return `${origin}/community/groups/${groupId}${code ? `?invite=${encodeURIComponent(code)}` : ''}`;
}

/** What the Create group / Edit group form sends to saveGroup. */
export interface GroupInput {
  name: string;
  description: string;
  country: string;
  city: string;
  rules: string;
}

/** Reasons offered by Report this group (functions/src/member-groups-policy.ts). */
export const GROUP_REPORT_REASONS = [
  { value: 'scam', label: 'Scam or fraud' },
  { value: 'hate', label: 'Hate or harassment' },
  { value: 'inappropriate', label: 'Sexual or violent content' },
  { value: 'minor-safety', label: "A young person's safety" },
  { value: 'spam', label: 'Spam' },
  { value: 'other', label: 'Something else' },
] as const;

/** Whether a community matches the search words (name, description, city). */
export function matchesCommunityGroup(group: CommunityGroup, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = `${group.name} ${group.description} ${group.city}`.toLowerCase();
  return words.every((word) => haystack.includes(word));
}
