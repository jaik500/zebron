/**
 * Written recommendations on RondConnect profiles:
 * communityProfiles/{userId}/recommendations/{authorId}, one per author,
 * written by a connection, shown only once the member accepts it. Changes go
 * through recommendationAction (functions/src/recommendations.ts; checks in
 * recommendations-policy.ts, which these values must match).
 */

export type RecommendationStatus = 'pending' | 'shown' | 'hidden';
export type RecommendationAction = 'write' | 'accept' | 'hide' | 'show' | 'delete';

export const MIN_RECOMMENDATION = 20;
export const MAX_RECOMMENDATION = 1000;

/** How the author knows the member: the choice in the form and the line on the profile. */
export const RELATIONSHIP_OPTIONS = [
  { value: 'colleague', choice: 'We worked together', shown: 'Worked with {name}' },
  { value: 'managed', choice: 'I managed them', shown: 'Managed {name}' },
  { value: 'reported', choice: 'They managed me', shown: 'Reported to {name}' },
  { value: 'client', choice: 'I was their client', shown: 'Client of {name}' },
  { value: 'teacher', choice: 'I taught them', shown: 'Taught {name}' },
  { value: 'studied', choice: 'We studied together', shown: 'Studied with {name}' },
  { value: 'other', choice: 'Other', shown: '' },
] as const;

export type Relationship = (typeof RELATIONSHIP_OPTIONS)[number]['value'];

export interface Recommendation {
  authorId: string;
  authorName: string;
  authorPhotoUrl: string;
  authorHeadline: string;
  relationship: Relationship;
  text: string;
  status: RecommendationStatus;
  updatedAt: Date | null;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

export function readRecommendation(authorId: string, data: Record<string, unknown>): Recommendation {
  const relationship = RELATIONSHIP_OPTIONS.find((o) => o.value === data['relationship'])?.value ?? 'other';
  const status = data['status'] === 'shown' || data['status'] === 'hidden' ? data['status'] : 'pending';
  const stamp = data['updatedAt'] as { toDate?: () => Date } | undefined;
  return {
    authorId,
    authorName: text(data['authorName']) || 'Member',
    authorPhotoUrl: text(data['authorPhotoUrl']),
    authorHeadline: text(data['authorHeadline']),
    relationship,
    text: text(data['text']),
    status,
    updatedAt: typeof stamp?.toDate === 'function' ? stamp.toDate() : null,
  };
}

/** The profile line for a relationship ('' for Other). */
export function relationshipLine(relationship: Relationship): string {
  return RELATIONSHIP_OPTIONS.find((o) => o.value === relationship)?.shown ?? '';
}

/** Newest first; the member's own lists grouped by status. */
export function groupRecommendations(list: readonly Recommendation[]): Record<RecommendationStatus, Recommendation[]> {
  const sorted = [...list].sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  return {
    pending: sorted.filter((r) => r.status === 'pending'),
    shown: sorted.filter((r) => r.status === 'shown'),
    hidden: sorted.filter((r) => r.status === 'hidden'),
  };
}
