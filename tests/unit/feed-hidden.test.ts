import { describe, expect, it } from 'vitest';

import { MAX_HIDDEN, cleanHidden, filterHidden, withHidden, withoutHidden } from '../../src/app/features/community/feed-hidden';

/** RondConnect Home: Hide posts from … / Not interested in … (For you phase 2). */
describe('feed-hidden', () => {
  it('cleans a stored list: ids only, no duplicates, names trimmed', () => {
    expect(cleanHidden(undefined)).toEqual([]);
    expect(cleanHidden('x')).toEqual([]);
    expect(cleanHidden([{ id: 'a', name: ' Ana ' }, { id: 'a', name: 'Again' }, { name: 'no id' }, null, { id: 'b' }])).toEqual([
      { id: 'a', name: 'Ana' },
      { id: 'b', name: '' },
    ]);
  });

  it('adds newest first, moves a repeat to the front, keeps at most MAX_HIDDEN', () => {
    const list = withHidden([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], { id: 'b', name: 'B2' });
    expect(list).toEqual([{ id: 'b', name: 'B2' }, { id: 'a', name: 'A' }]);
    const full = Array.from({ length: MAX_HIDDEN }, (_, i) => ({ id: `p${i}`, name: '' }));
    const added = withHidden(full, { id: 'new', name: 'New' });
    expect(added).toHaveLength(MAX_HIDDEN);
    expect(added[0].id).toBe('new');
    expect(added.some((entry) => entry.id === `p${MAX_HIDDEN - 1}`)).toBe(false);
  });

  it('removes one entry', () => {
    expect(withoutHidden([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 'a')).toEqual([{ id: 'b', name: 'B' }]);
  });

  it('filters posts by hidden people and, when given, topics', () => {
    const posts = [
      { id: '1', authorId: 'ana', topicId: 'jobs' },
      { id: '2', authorId: 'bob', topicId: 'food' },
      { id: '3', authorId: 'cat', topicId: null },
    ];
    expect(filterHidden(posts, new Set(['ana'])).map((post) => post.id)).toEqual(['2', '3']);
    expect(filterHidden(posts, new Set(), new Set(['food'])).map((post) => post.id)).toEqual(['1', '3']);
    expect(filterHidden(posts, new Set()).map((post) => post.id)).toEqual(['1', '2', '3']);
  });
});
