/**
 * RondConnect "For you" feed: a member's topic interests (pure helpers,
 * tested in tests/unit/feed-profile.test.ts).
 *
 * Each reaction, comment or save on a public post adds weight to the
 * post's topic. Weights halve every FEED_HALF_LIFE_DAYS, so the feed
 * follows what the member engages with now. Kept in
 * users/{uid}/feedProfile/main, written only by functions/src/feed-profile.ts.
 */

export const FEED_HALF_LIFE_DAYS = 21;

/** How much one action says about a member's interest. */
export const FEED_SIGNAL_WEIGHTS = {reaction: 1, comment: 2, save: 3} as const;

export type FeedSignal = keyof typeof FEED_SIGNAL_WEIGHTS;

/** Most topics kept; weights below FEED_MIN_WEIGHT are dropped. */
export const FEED_MAX_TOPICS = 30;
export const FEED_MIN_WEIGHT = 0.05;

export interface FeedProfileData {
  /** Topic ID → weight, as of updatedAtMs. */
  topics: Record<string, number>;
  updatedAtMs: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * How much a weight keeps after some time (1 now, 0.5 after a half-life).
 * @param {number} fromMs When the weight was last written.
 * @param {number} toMs Now.
 * @return {number} The factor.
 */
export function feedDecay(fromMs: number, toMs: number): number {
  const days = Math.max(0, toMs - fromMs) / DAY_MS;
  return Math.pow(0.5, days / FEED_HALF_LIFE_DAYS);
}

/**
 * The profile after one more action on a topic: older weights faded,
 * the new one added, small and extra topics dropped.
 * @param {FeedProfileData | null} profile The stored profile, if any.
 * @param {string} topicId The post's topic.
 * @param {FeedSignal} signal What the member did.
 * @param {number} nowMs Now.
 * @return {FeedProfileData} The new profile.
 */
export function addFeedSignal(
  profile: FeedProfileData | null,
  topicId: string,
  signal: FeedSignal,
  nowMs: number,
): FeedProfileData {
  const decay = profile ? feedDecay(profile.updatedAtMs, nowMs) : 1;
  const topics: Record<string, number> = {};
  for (const [id, weight] of Object.entries(profile?.topics ?? {})) {
    if (typeof weight === "number" && Number.isFinite(weight)) topics[id] = weight * decay;
  }
  topics[topicId] = (topics[topicId] ?? 0) + FEED_SIGNAL_WEIGHTS[signal];
  const kept = Object.entries(topics)
    .filter(([, weight]) => weight >= FEED_MIN_WEIGHT)
    .sort((a, b) => b[1] - a[1])
    .slice(0, FEED_MAX_TOPICS)
    .map(([id, weight]) => [id, Math.round(weight * 1000) / 1000] as const);
  return {topics: Object.fromEntries(kept), updatedAtMs: nowMs};
}
