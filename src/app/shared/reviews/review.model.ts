/**
 * Shared reviews and feedback (ZEB-PLT-ARC-006). The checks are on the
 * server (functions/src/reviews-policy.ts); this is the client's copy of the
 * tags, reasons and limits.
 */

export type ReviewType = 'course' | 'market-seller' | 'service';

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

/** The words that differ by what is reviewed. Labels are translation keys. */
export interface ReviewKind {
  tags: Readonly<Record<string, string>>;
  title: string;
  /** Above the form, before the person has written. */
  ask: string;
  why: string;
  /** Under the list, for people who are not signed in. */
  who: string;
  placeholder: string;
  notCustomer: string;
  spam: string;
}

export const REVIEW_KINDS: Readonly<Record<ReviewType, ReviewKind>> = {
  course: {
    tags: COURSE_TAGS,
    title: 'Reviews from learners',
    ask: 'How was this course?',
    why: 'Your review helps the next learner choose, and tells the authors what to improve.',
    who: 'Learners who have done at least half of the lessons can write a review.',
    placeholder: 'What did you learn? What should others know before they start?',
    notCustomer: 'The author did not take this course',
    spam: 'Advertising or not about the course',
  },
  'market-seller': {
    tags: {
      'as-described': 'Item as described',
      'quick-replies': 'Quick replies',
      'fair-price': 'Fair price',
      friendly: 'Friendly',
      'slow-replies': 'Slow replies',
      'not-as-described': 'Item not as described',
    },
    title: 'Reviews of this seller',
    ask: 'How was this seller?',
    why: 'Your review helps the next buyer choose.',
    who: 'People who bought from this seller, or wrote about an item and got an answer, can write a review.',
    placeholder: 'Was the item as described? How did the meeting or the delivery go?',
    notCustomer: 'The author did not deal with this seller',
    spam: 'Advertising or not about the seller',
  },
  service: {
    tags: {
      'good-work': 'Good work',
      'on-time': 'On time',
      'quick-replies': 'Quick replies',
      'fair-price': 'Fair price',
      late: 'Late',
      'not-as-agreed': 'Not as agreed',
    },
    title: 'Reviews of this service',
    ask: 'How was this service?',
    why: 'Your review helps the next client choose.',
    who: 'People who wrote to the provider from this page and got an answer can write a review.',
    placeholder: 'How was the work? Was it done as agreed?',
    notCustomer: 'The author did not deal with this provider',
    spam: 'Advertising or not about the service',
  },
};

export function kindOf(type: string | undefined): ReviewKind {
  return REVIEW_KINDS[(type ?? 'course') as ReviewType] ?? REVIEW_KINDS.course;
}

export type ReviewEvidence = 'finished' | 'halfway' | 'purchase' | 'contacted';

/** What the label beside the author's name says: only what is known. */
export function evidenceLabel(type: string | undefined, evidence: ReviewEvidence): string {
  switch (evidence) {
    case 'finished':
      return 'Finished the course';
    case 'purchase':
      return 'Confirmed purchase';
    case 'contacted':
      return type === 'service' ? 'Contacted the provider' : 'Contacted the seller';
    default:
      return 'Did half of the course or more';
  }
}

export function reasonText(type: string | undefined, reason: ReviewReason): string {
  return reason === 'not-customer' ? kindOf(type).notCustomer : reason === 'spam' ? kindOf(type).spam : (REVIEW_REASONS[reason] ?? reason);
}

/** What a list of reviews is about. */
export interface ReviewSubject {
  type: ReviewType;
  /** Course key, m-{uid} or c-{organizationId} for a Market seller, or the service's id. */
  key: string;
  /** The organization whose members alone see it, or null. */
  visibleTo: string | null;
  /** The copy on the item. null: not known here, so the totals are read. */
  rating: Rating | null | undefined;
  /** The course that is open. */
  course?: { id: string; organizationId: string | null };
  /** It is the person's own shop or service: they answer instead of reviewing. */
  own?: boolean;
}

/** Who sells a Market item, as sellerKeyOf in functions/src/reviews-policy.ts. */
export function sellerKeyOf(item: { sellerId: string; company?: { id: string } | null }): string {
  return item.company?.id ? `c-${item.company.id}` : `m-${item.sellerId}`;
}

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
  evidence: ReviewEvidence;
  /** The item bought, when the seller named the buyer. */
  about: string;
  /** The stars count; Zebron reads the text first (a seller under 18). */
  textPending: boolean;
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
export interface ListedReview extends Omit<Review, 'authorId' | 'updatedAt' | 'textPending'> {
  type?: ReviewType;
  /** The company page of a Market seller. */
  slug?: string | null;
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
