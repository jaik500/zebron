/**
 * RondConnect "For you" feed: orders a page of posts for one member.
 * Pure (no Angular, no Firebase), tested in tests/unit/for-you-ranking.test.ts.
 *
 * The posts are the Latest feed's page (already filtered by Posts from),
 * plus on the first page the newest posts from people the member follows.
 * Nothing is hidden: For you only changes the order.
 */

/** What the ranking reads from a post. */
export interface RankablePost {
  id?: string;
  authorId: string;
  topicId: string;
  communityId?: string;
  trendingScore?: number;
  /** Milliseconds since 1970; missing for posts still being sent. */
  createdAtMs?: number | null;
  author?: { city?: string };
}

/** What the ranking knows about the member. */
export interface ForYouContext {
  userId: string | null;
  /** Topic ID → interest weight (users/{uid}/feedProfile/main, faded to now). */
  topicWeights: Record<string, number>;
  followingIds: ReadonlySet<string>;
  communityIds: ReadonlySet<string>;
  /** Posts this member already opened on this device. */
  seenPostIds: ReadonlySet<string>;
  city?: string | null;
  nowMs: number;
}

/** Points for each signal (see the dev-community-for-you article). */
export const FOR_YOU_POINTS = {
  ownNewPost: 100,
  followed: 40,
  topicMax: 30,
  fresh: 30,
  community: 20,
  sameCity: 10,
  seen: -25,
} as const;

const HOUR_MS = 60 * 60 * 1000;

/** One post's score for this member; higher comes first. */
export function forYouScore(post: RankablePost, context: ForYouContext): number {
  const ageHours = post.createdAtMs ? Math.max(0, context.nowMs - post.createdAtMs) / HOUR_MS : 0;
  let score = 10 * Math.log10(1 + Math.max(0, post.trendingScore ?? 0));

  if (ageHours < 48) score += FOR_YOU_POINTS.fresh * (1 - ageHours / 48);
  if (context.userId && post.authorId === context.userId && ageHours < 24) score += FOR_YOU_POINTS.ownNewPost;
  // Followed people: full boost for new posts, fading to a quarter after 30 days.
  if (context.followingIds.has(post.authorId)) score += FOR_YOU_POINTS.followed * Math.max(0.25, 1 - ageHours / (30 * 24));
  if (post.communityId && context.communityIds.has(post.communityId)) score += FOR_YOU_POINTS.community;

  const strongest = Math.max(0, ...Object.values(context.topicWeights));
  const weight = context.topicWeights[post.topicId] ?? 0;
  if (strongest > 0 && weight > 0) score += FOR_YOU_POINTS.topicMax * (weight / strongest);

  const city = context.city?.trim().toLowerCase();
  if (city && post.author?.city?.trim().toLowerCase() === city) score += FOR_YOU_POINTS.sameCity;
  if (post.id && context.seenPostIds.has(post.id)) score += FOR_YOU_POINTS.seen;
  return score;
}

/** The posts in For you order (stable: equal scores keep newest first). */
export function rankForYou<T extends RankablePost>(posts: readonly T[], context: ForYouContext): T[] {
  return posts
    .map((post, index) => ({ post, index, score: forYouScore(post, context) }))
    .sort((a, b) => b.score - a.score || (b.post.createdAtMs ?? 0) - (a.post.createdAtMs ?? 0) || a.index - b.index)
    .map((entry) => entry.post);
}

/** Merges extra posts into a page without repeats (first one wins). */
export function mergePosts<T extends { id?: string }>(page: readonly T[], extra: readonly T[], exclude: ReadonlySet<string> = new Set()): T[] {
  const seen = new Set(exclude);
  const merged: T[] = [];
  for (const post of [...page, ...extra]) {
    if (post.id && seen.has(post.id)) continue;
    if (post.id) seen.add(post.id);
    merged.push(post);
  }
  return merged;
}

/** Interest weights faded to now (same half-life as functions/src/feed-profile-policy.ts). */
export function fadeTopicWeights(topics: Record<string, unknown>, updatedAtMs: number, nowMs: number): Record<string, number> {
  const factor = Math.pow(0.5, Math.max(0, nowMs - updatedAtMs) / (24 * HOUR_MS) / 21);
  const faded: Record<string, number> = {};
  for (const [id, weight] of Object.entries(topics)) {
    if (typeof weight === 'number' && Number.isFinite(weight) && weight > 0) faded[id] = weight * factor;
  }
  return faded;
}
