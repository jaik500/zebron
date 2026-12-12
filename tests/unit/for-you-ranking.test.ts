import { describe, expect, it } from 'vitest';

import { ForYouContext, fadeTopicWeights, forYouScore, mergePosts, rankForYou } from '../../src/app/features/community/for-you-ranking';
import { addFeedSignal, feedDecay } from '../../functions/src/feed-profile-policy';

const NOW = Date.UTC(2026, 11, 12, 12);
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const context = (extra: Partial<ForYouContext> = {}): ForYouContext => ({
  userId: 'me',
  topicWeights: {},
  followingIds: new Set(),
  communityIds: new Set(),
  seenPostIds: new Set(),
  nowMs: NOW,
  ...extra,
});

const post = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  authorId: 'someone',
  topicId: 'food',
  trendingScore: 0,
  createdAtMs: NOW - 3 * DAY,
  ...extra,
});

const order = (posts: ReturnType<typeof post>[], ctx: ForYouContext) => rankForYou(posts, ctx).map((p) => p.id);

/** RondConnect's For you feed. */
describe('rankForYou', () => {
  it('keeps newest first when nothing else differs', () => {
    expect(order([post('old', { createdAtMs: NOW - 5 * DAY }), post('new', { createdAtMs: NOW - 4 * DAY })], context())).toEqual(['new', 'old']);
  });

  it('puts people you follow first', () => {
    const ctx = context({ followingIds: new Set(['friend']) });
    expect(order([post('a', { trendingScore: 50 }), post('b', { authorId: 'friend' })], ctx)).toEqual(['b', 'a']);
  });

  it('lets an old post from someone you follow fall behind newer popular ones', () => {
    const ctx = context({ followingIds: new Set(['friend']) });
    const old = post('old', { authorId: 'friend', createdAtMs: NOW - 90 * DAY });
    expect(order([old, post('popular', { trendingScore: 200 })], ctx)).toEqual(['popular', 'old']);
  });

  it('puts topics you engage with higher', () => {
    const ctx = context({ topicWeights: { jobs: 6, food: 1 } });
    expect(order([post('food'), post('jobs', { topicId: 'jobs' })], ctx)).toEqual(['jobs', 'food']);
  });

  it('keeps your own new post on top and lowers posts you opened', () => {
    const ctx = context({ followingIds: new Set(['friend']), seenPostIds: new Set(['seen']) });
    const posts = [post('friend', { authorId: 'friend' }), post('mine', { authorId: 'me', createdAtMs: NOW - HOUR }), post('seen'), post('plain')];
    const ranked = order(posts, ctx);
    expect(ranked[0]).toBe('mine');
    expect(ranked.indexOf('seen')).toBeGreaterThan(ranked.indexOf('plain'));
  });

  it('gives fresh, joined-community and same-city posts a boost', () => {
    const base = forYouScore(post('x'), context());
    expect(forYouScore(post('x', { createdAtMs: NOW - HOUR }), context())).toBeGreaterThan(base);
    expect(forYouScore(post('x', { communityId: 'c1' }), context({ communityIds: new Set(['c1']) }))).toBeGreaterThan(base);
    expect(forYouScore(post('x', { author: { city: 'Douala' } }), context({ city: ' douala ' }))).toBeGreaterThan(base);
  });

  it('merges extra posts without repeats or excluded ones', () => {
    const merged = mergePosts([post('a'), post('b')], [post('b'), post('c'), post('d')], new Set(['d']));
    expect(merged.map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('interest profile', () => {
  it('adds weight by action and halves it every 21 days', () => {
    const first = addFeedSignal(null, 'food', 'comment', NOW);
    expect(first.topics).toEqual({ food: 2 });
    const later = addFeedSignal(first, 'jobs', 'save', NOW + 21 * DAY);
    expect(later.topics).toEqual({ jobs: 3, food: 1 });
    expect(feedDecay(NOW, NOW + 42 * DAY)).toBeCloseTo(0.25);
  });

  it('drops faded topics and keeps at most 30', () => {
    let profile = addFeedSignal(null, 'old', 'reaction', NOW);
    profile = addFeedSignal(profile, 'new', 'reaction', NOW + 200 * DAY);
    expect(Object.keys(profile.topics)).toEqual(['new']);
    for (let i = 0; i < 40; i++) profile = addFeedSignal(profile, `t${i}`, 'reaction', NOW + 200 * DAY);
    expect(Object.keys(profile.topics)).toHaveLength(30);
  });

  it('fades stored weights the same way in the app', () => {
    expect(fadeTopicWeights({ food: 4, bad: 'x' }, NOW, NOW + 21 * DAY)).toEqual({ food: 2 });
  });
});
