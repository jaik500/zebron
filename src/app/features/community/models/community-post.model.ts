
import { Timestamp } from 'firebase/firestore';


// ============================================================
// POST STATUS
// ============================================================

export type CommunityPostStatus =
  | 'published'
  | 'draft'
  | 'hidden'
  | 'deleted';


// ============================================================
// MODERATION STATUS
// ============================================================

export type CommunityModerationStatus =
  | 'pending'
  | 'approved'
  | 'flagged'
  | 'rejected';


// ============================================================
// COMMUNITY POST
// ============================================================

export interface CommunityPost {

  id: string;


  // ==========================================================
  // AUTHOR
  // ==========================================================

  /**
   * User who created the post.
   */
  authorId: string;

  /**
   * Small denormalized snapshot used to render
   * the feed without repeatedly loading the user.
   */
  author: CommunityPostAuthor;


  // ==========================================================
  // TOPIC
  // ==========================================================

  /**
   * Topic associated with the post.
   */
  topicId: string;

  /**
   * Topic name is denormalized for convenient display.
   */
  topicName?: string;


  // ==========================================================
  // CONTENT
  // ==========================================================

  title: string;

  content: string;


  // ==========================================================
  // MEDIA
  // ==========================================================

  /**
   * Optional uploaded media.
   */
  mediaUrls?: string[];

  /** Photos in the post (at most 4), shown under the text. */
  images?: CommunityPostImage[];

  /** A shared resource: a Zebron resource or course, or a web link. */
  resource?: CommunityPostResource;

  /**
   * Big text: a short post (up to 150 characters, no photos) shown as large
   * text on a coloured or occasion card. A key of BIG_TEXT_STYLES
   * (components/post-attachments/big-text-styles.ts).
   */
  textStyle?: string;

  /**
   * The text uses formatting marks or links (post-text.ts). Posts without it
   * show exactly as typed, so older posts never change.
   */
  formatted?: boolean;


  // ==========================================================
  // TAGS
  // ==========================================================

  /**
   * Optional hashtags/tags.
   */
  tags?: string[];


  // ==========================================================
  // STATUS
  // ==========================================================

  status: CommunityPostStatus;

  moderationStatus: CommunityModerationStatus;


  // ==========================================================
  // ENGAGEMENT
  // ==========================================================

  /**
   * Aggregated reaction counts.
   *
   * Example:
   *
   * {
   *   like: 12,
   *   love: 4
   * }
   */
  reactionCounts: Record<string, number>;

  /**
   * Number of comments associated with the post.
   */
  commentCount: number;

  /**
   * Number of times the post has been viewed.
   */
  viewCount: number;

/**
 * Denormalized score used to rank posts in the Trending feed.
 *
 * Optional during migration because existing Firestore
 * posts may not have this field yet.
 */
trendingScore?: number;

  // ==========================================================
  // CURRENT USER STATE
  // ==========================================================

  /**
   * Indicates whether the current user has bookmarked
   * the post.
   */
  bookmarkedByCurrentUser?: boolean;

  /**
   * Reaction selected by the current user, if any.
   */
  currentUserReaction?: string | null;


  // ==========================================================
  // SCOPE AND MODERATION
  // ==========================================================

  /**
   * null (or missing on older posts): public Zebron Community.
   * Otherwise the organization's private community.
   */
  organizationId?: string | null;

  /**
   * Public posts: the Zebron country the post belongs to ('CM', 'US'),
   * from the author (postCountry). The feed shows the visitor's country
   * first. Missing on organization posts and on posts made before 1b
   * until scripts/backfill-post-country.mjs runs.
   */
  country?: string;

  /**
   * Posted in a joinable community (network plan 1d): communities/{id} and
   * its name when posted. Such posts also show in the public feed.
   */
  communityId?: string;
  communityName?: string;

  /**
   * Posted as a company (network plan 2b) by one of its administrators:
   * the feed shows the company, not the person. firestore.rules checks
   * the fields against companyPages/{id}. Public posts only.
   */
  company?: PostCompany;

  /** A poll attached to the post (polls/{pollId}). */
  pollId?: string;

  /** Set when the author edits the post. */
  editedAt?: Timestamp;

  moderatedBy?: string;

  moderatedAt?: Timestamp;

  moderationReason?: string;


  // ==========================================================
  // TIMESTAMPS
  // ==========================================================

  createdAt?: Timestamp;

  updatedAt?: Timestamp;
}


// ============================================================
// COMMUNITY POST AUTHOR
// ============================================================

/** The company a post was made as (companyPages/{id}). */
export interface PostCompany {
  /** The organization id (companyPages/{id}). */
  id: string;
  name: string;
  slug: string;
  logoUrl: string;
}

export interface CommunityPostAuthor {

  id: string;

  displayName: string;

  photoUrl?: string;


  // ----------------------------------------------------------
  // NAME
  // ----------------------------------------------------------

  firstName?: string;

  lastName?: string;

  preferredName?: string;


  // ----------------------------------------------------------
  // PROFILE
  // ----------------------------------------------------------

  bio?: string;


  // ----------------------------------------------------------
  // LOCATION
  // ----------------------------------------------------------

  countryOfOrigin?: string;

  currentCountry?: string;

  city?: string;

  state?: string;


  // ----------------------------------------------------------
  // WEBSITE
  // ----------------------------------------------------------

  website?: string;
}

// ============================================================
// ATTACHMENTS: PHOTOS AND A SHARED RESOURCE
// ============================================================

/**
 * A photo in a post. Stored in Cloud Storage at
 * communityPosts/{authorId}/{postId}/{file}; shrunk in the browser to at
 * most 1280 px a side (which also drops camera data such as location).
 */
export interface CommunityPostImage {
  url: string;
  path: string;
  width: number;
  height: number;
  /** Describes the photo for screen readers. */
  alt?: string;
}

/**
 * resource: from Zebron's Resource directory (/resources/{slug})
 * course:   a Zebron or organization course
 * link:     any https web page
 */
export type CommunityPostResourceKind = 'resource' | 'course' | 'link';

export interface CommunityPostResource {
  kind: CommunityPostResourceKind;
  title: string;
  /** A Zebron path (/resources/…, /courses/…, /partner/org/…/courses/…) or an https address. */
  url: string;
  description?: string;
  /** Id of the Zebron resource or course. */
  refId?: string;
}
