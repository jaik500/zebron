/**
 * Extracts the organization from a partner Community URL.
 *
 *   /partner/org/abc/community            -> "abc"
 *   /partner/org/abc/community/post/123   -> "abc"
 *   /community, /community/post/123       -> null (public Community)
 *
 * Kept free of Angular imports so it can be unit-tested directly.
 */
export function communityOrganizationIdFromUrl(url: string | null | undefined): string | null {
  const match = /^\/partner\/org\/([^/?#]+)\/community(?:[/?#]|$)/.exec(url ?? '');
  if (!match) return null;

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/**
 * Extracts a joinable community (network plan 1d) or a member-made group
 * from a public Community URL.
 *
 *   /community/communities/cameroon-entrepreneurs  -> "cameroon-entrepreneurs"
 *   /community/groups/douala-alumni?invite=…       -> "douala-alumni"
 *   /community/communities, /community/groups      -> null
 */
export function communityGroupIdFromUrl(url: string | null | undefined): string | null {
  const match = /^\/community\/(?:communities|groups)\/([a-z0-9-]{1,64})(?:[/?#]|$)/.exec(url ?? '');
  return match ? match[1] : null;
}
