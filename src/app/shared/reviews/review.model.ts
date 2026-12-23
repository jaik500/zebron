/**
 * Shared reviews and feedback (ZEB-PLT-ARC-006). The checks are on the
 * server (functions/src/reviews-policy.ts); this is the client's copy of the
 * tags, reasons and limits.
 */

/** Kept on the reviewed item itself, so lists need no extra read. */
export interface Rating {
  average: number;
  count: number;
}

/** An average is shown from this many reviews; before that, "New". */
export const RATING_SHOWN_FROM = 3;
/** Percent of the lessons done before a public review. */
export const COURSE_REVIEW_PERCENT = 50;
export const REVIEW_LIMITS = { textMin: 20, text: 800, note: 800, reply: 500, tags: 3, details: 1000, decisionNote: 300 } as const;

export type ReviewStatus = 'published' | 'held' | 'hidden' | 'rejected';
export type ReviewReason = 'insult' | 'private' | 'young-person' | 'not-customer' | 'spam' | 'other';

/** Labels are translation keys. */
export const COURSE_TAGS: Readonly<Record<string, string>> = {
  clear: 'Clear explanations',
  exercises: 'Useful exercises',
  pace: 'Right pace',
  'too-fast': 'Too fast',
  'too-hard': 'Too hard',
  'too-easy': 'Too easy',
};

export const REVIEW_REASONS: Readonly<Record<ReviewReason, string>> = {
  insult: 'Insults, threats or hate',
  private: 'Shows private details',
  'young-person': 'About a young person’s safety',
  'not-customer': 'The author did not take this course',
  spam: 'Advertising or not about the course',
  other: 'Something else',
};
export const REVIEW_REASON_KEYS = Object.keys(REVIEW_REASONS) as ReviewReason[];

export interface ReviewReply {
  text: string;
  name: string;
  /** Written before the author last changed the review. */
  beforeEdit: boolean;
}

export interface Review {
  id: string;
  authorId: string;
  authorName: string;
  rating: number;
  tags: string[];
  text: string;
  language: 'en' | 'fr';
  evidence: 'finished' | 'halfway';
  status: ReviewStatus;
  edited: boolean;
  reply: ReviewReply | null;
  updatedAt: Date | null;
}

export interface ReviewTotals extends Rating {
  /** Reviews per number of stars, "1" to "5". */
  stars: Record<string, number>;
  tags: Record<string, number>;
}

export interface ReviewDecision {
  action: string;
  reason: ReviewReason | null;
  note: string;
  side: 'zebron' | 'organization';
}

/** A review in the organization's inbox or on Admin → Reviews. */
export interface ListedReview extends Omit<Review, 'authorId' | 'updatedAt'> {
  itemId: string;
  itemTitle: string;
  organizationId: string | null;
  updatedAt: number | null;
  authorId?: string;
  held?: string | null;
  reports?: number;
  reportReasons?: ReviewReason[];
  decision?: ReviewDecision | null;
}

/** Private feedback: no author, on purpose. */
export interface ListedNote {
  id: string;
  itemId: string;
  itemTitle: string;
  organizationId: string | null;
  note: string;
  percent: number | null;
  at: number | null;
  done: boolean;
}

/** The course's totals and reviews: the original of a bilingual pair holds them. */
export function courseReviewKey(course: { id: string; organizationId: string | null; translationOf?: string }): string {
  const id = course.translationOf || course.id;
  return course.organizationId ? `${course.organizationId}__${id}` : id;
}

/** The stored copy on a course, or undefined when it has no reviews. */
export function toRating(value: unknown): Rating | undefined {
  const data = (value ?? {}) as Partial<Rating>;
  return typeof data.count === 'number' && data.count > 0 && typeof data.average === 'number' ? { average: data.average, count: data.count } : undefined;
}
