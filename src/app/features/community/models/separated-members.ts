/**
 * Separated members (token claim networkRestricted): what a separated
 * member's app leaves out of feeds and comment threads. The ids out of
 * reach come from CommunityUserService.unreachableIds (empty for everyone
 * else). Organization communities are not affected.
 */

/** Whether a post belongs to public RondConnect (its groups included), not an organization's community. */
export function isPublicScope(organizationId: string | null | undefined): boolean {
  return !organizationId || organizationId.startsWith('group:');
}

/** The posts a member may see, given the authors out of reach. */
export function reachablePosts<T extends { authorId: string; organizationId?: string | null }>(
  posts: readonly T[],
  unreachable: ReadonlySet<string>,
): T[] {
  return posts.filter((post) => !unreachable.has(post.authorId) || !isPublicScope(post.organizationId));
}

/**
 * Comments without those of authors out of reach. One with replies that
 * stay is kept as an empty "unavailable" comment, so the replies keep their
 * place; its text and author are removed.
 */
export function reachableComments<
  T extends { id: string; parentCommentId: string | null; authorId: string },
>(comments: readonly T[], unreachable: ReadonlySet<string>, blank: (comment: T) => T): T[] {
  if (!unreachable.size) return [...comments];
  const byId = new Map(comments.map((comment) => [comment.id, comment]));
  const keep = new Set<string>();
  for (const comment of comments) {
    if (unreachable.has(comment.authorId)) continue;
    let current: T | undefined = comment;
    while (current && !keep.has(current.id)) {
      keep.add(current.id);
      current = current.parentCommentId ? byId.get(current.parentCommentId) : undefined;
    }
  }
  return comments
    .filter((comment) => keep.has(comment.id))
    .map((comment) => (unreachable.has(comment.authorId) ? blank(comment) : comment));
}
