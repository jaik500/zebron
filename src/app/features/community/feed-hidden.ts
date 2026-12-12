/**
 * What a member chose to hide from RondConnect's Home (For you phase 2),
 * kept on their own profile (users/{uid}): `feedHiddenPeople` (Hide posts
 * from …: For you, Latest and Trending) and `feedHiddenTopics` (Not
 * interested in …: For you only). Each list keeps the name to show in
 * the "Hidden" list, newest first, at most MAX_HIDDEN entries.
 */
export interface HiddenEntry {
  id: string;
  name: string;
}

export const MAX_HIDDEN = 100;

/** A stored list, cleaned: entries with an id, names trimmed, no duplicates. */
export function cleanHidden(value: unknown): HiddenEntry[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const list: HiddenEntry[] = [];
  for (const item of value) {
    const id = typeof item?.id === 'string' ? item.id.trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    list.push({ id, name: typeof item?.name === 'string' ? item.name.trim().slice(0, 120) : '' });
  }
  return list.slice(0, MAX_HIDDEN);
}

/** The list with this entry first (moved there if already in it). */
export function withHidden(list: readonly HiddenEntry[], entry: HiddenEntry): HiddenEntry[] {
  return cleanHidden([entry, ...list.filter((item) => item.id !== entry.id)]);
}

/** The list without this id. */
export function withoutHidden(list: readonly HiddenEntry[], id: string): HiddenEntry[] {
  return list.filter((item) => item.id !== id);
}

/** Posts without those of hidden people, nor (when given) hidden topics. */
export function filterHidden<T extends { authorId?: string | null; topicId?: string | null }>(
  posts: readonly T[],
  people: ReadonlySet<string>,
  topics: ReadonlySet<string> = new Set(),
): T[] {
  return posts.filter(
    (post) => !(post.authorId && people.has(post.authorId)) && !(post.topicId && topics.has(post.topicId)),
  );
}
