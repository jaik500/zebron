import { describe, expect, it } from 'vitest';

import { isPublicScope, reachableComments, reachablePosts } from '../../src/app/features/community/models/separated-members';

const hidden = new Set(['b']);

describe('separated members', () => {
  it('leaves out posts of members out of reach, except in an organization community', () => {
    const posts = [
      { id: '1', authorId: 'a', organizationId: null },
      { id: '2', authorId: 'b', organizationId: null },
      { id: '3', authorId: 'b', organizationId: 'group:g1' },
      { id: '4', authorId: 'b', organizationId: 'org1' },
    ];
    expect(reachablePosts(posts, hidden).map((post) => post.id)).toEqual(['1', '4']);
    expect(reachablePosts(posts, new Set())).toHaveLength(4);
    expect([isPublicScope(undefined), isPublicScope('group:x'), isPublicScope('org1')]).toEqual([true, true, false]);
  });

  it('drops hidden comments, and blanks one whose replies stay', () => {
    const comment = (id: string, authorId: string, parentCommentId: string | null = null) => ({ id, authorId, parentCommentId, content: id });
    const comments = [
      comment('1', 'b'), // a reply stays: blanked
      comment('2', 'a', '1'),
      comment('3', 'b', '2'), // nobody below: dropped
      comment('4', 'b'),
      comment('5', 'b', '4'),
      comment('6', 'a'),
    ];
    const result = reachableComments(comments, hidden, (c) => ({ ...c, authorId: '', content: '' }));
    expect(result.map((c) => [c.id, c.authorId, c.content])).toEqual([['1', '', ''], ['2', 'a', '2'], ['6', 'a', '6']]);
    expect(reachableComments(comments, new Set(), (c) => c)).toEqual(comments);
  });
});
