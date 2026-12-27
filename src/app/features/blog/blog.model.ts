import { Timestamp } from 'firebase/firestore';

import { RelatedLink } from './related-links';

/**
 * Zebron Blog
 *
 *   public        blogPosts/{postId}                              everyone
 *   internal      blogPosts/{postId}                              Zebron staff (platform admins)
 *   organization  organizations/{organizationId}/blogPosts/{id}   that organization's members
 *
 * Each post has comments/{commentId} and reactions/{userId} beneath it.
 */
export type BlogSection = 'public' | 'organization' | 'internal';

/**
 * draft → in_review → published (or scheduled → published by the
 * publishScheduledBlogPosts function). A reviewer can send a post back
 * with changes_requested.
 */
export type BlogPostStatus =
  | 'draft'
  | 'in_review'
  | 'changes_requested'
  | 'scheduled'
  | 'published';

/** Cover styles: Zebron-palette gradients, no uploads needed. */
export type BlogCover = 'teal' | 'navy' | 'sunrise' | 'violet' | 'sky' | 'slate';

export const BLOG_COVERS: Record<BlogCover, string> = {
  teal: 'linear-gradient(135deg, #007979, #2a835f)',
  navy: 'linear-gradient(135deg, #032d42, #007979)',
  sunrise: 'linear-gradient(135deg, #f59e0b, #ef4444)',
  violet: 'linear-gradient(135deg, #5b3fb3, #007979)',
  sky: 'linear-gradient(135deg, #0ea5e9, #2a835f)',
  slate: 'linear-gradient(135deg, #334155, #0f766e)',
};

export const BLOG_TOPICS: Record<BlogSection, string[]> = {
  public: ['Careers', 'Tech skills', 'Employers', 'Education', 'Health', 'Housing', 'Food', 'Immigration', 'Sports', 'Infrastructure', 'AI', 'Zebron news', 'Stories'],
  organization: ['Announcements', 'Study tips', 'Community', 'Careers', 'Events'],
  internal: ['Release notes', 'Runbooks', 'Support', 'Announcements', 'Product'],
};

export interface BlogPost {
  id: string;
  section: BlogSection;
  organizationId: string | null;

  title: string;
  excerpt: string;
  /** Light Markdown, rendered with renderKnowledgeContent(). */
  content: string;
  topic: string;
  cover: BlogCover;
  /** Cover photo (https URL or /images/... path). The gradient shows when empty. */
  coverImage: string | null;
  /** Describes the cover photo for screen readers. */
  coverImageAlt: string;
  pinned: boolean;
  readingMinutes: number;

  status: BlogPostStatus;
  reviewNote: string | null;

  authorId: string;
  authorName: string;

  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  publishedAt: Timestamp | null;
  /** When a scheduled post goes live. */
  publishAt: Timestamp | null;

  /** "Continue on Zebron" links shown at the end (see related-links.ts). */
  related: RelatedLink[];
  /** Public posts: the countries it is shown in (core/country codes, e.g. CM). Empty: every country. */
  countries: string[];
  /** The language it is written in; empty: not set (shown in every language). */
  language: BlogLanguage;
  /** The id of the same article in another language (set on one of the two), or null. */
  translationOf: string | null;
}

export type BlogPostDraft = Pick<
  BlogPost,
  'title' | 'excerpt' | 'content' | 'topic' | 'cover' | 'coverImage' | 'coverImageAlt' | 'pinned' | 'related' | 'countries' | 'language' | 'translationOf'
>;

export interface BlogComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: Timestamp | null;
}

export type BlogReactionType = 'helpful' | 'insightful';

export const BLOG_REACTIONS: { type: BlogReactionType; label: string; icon: string }[] = [
  { type: 'helpful', label: 'Helpful', icon: 'thumb_up' },
  { type: 'insightful', label: 'Learned something', icon: 'lightbulb' },
];

/** Where the blog is being viewed, read from the route. */
export interface BlogContext {
  section: BlogSection;
  organizationId: string | null;
  /** '/blog', '/partner/org/<id>/blog' or '/admin/blog'. */
  basePath: string;
}

export function sameBlogContext(a: BlogContext | null, b: BlogContext | null): boolean {
  return !!a && !!b && a.section === b.section && a.organizationId === b.organizationId;
}

export function readingMinutes(text: string): number {
  const words = (text ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function initialsOf(name: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? 'Z') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Readable, unique document ID used in links: "landing-your-first-it-job-k3f9". */
export function blogPostId(title: string): string {
  const slug = (title ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

  return `${slug || 'post'}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Label, icon and badge colours for each section. */
export const BLOG_SECTION_META: Record<
  BlogSection,
  { badge: string; icon: string; badgeClass: string; hint: string }
> = {
  public: {
    badge: 'Public',
    icon: 'public',
    badgeClass: 'bg-brand-soft text-brand',
    hint: 'Open to everyone: graduates, professionals, employers and visitors.',
  },
  organization: {
    badge: 'Members only',
    icon: 'lock',
    badgeClass: 'bg-amber-50 text-amber-700',
    hint: 'Only members of this organization can read these posts.',
  },
  internal: {
    badge: 'Zebron staff',
    icon: 'admin_panel_settings',
    badgeClass: 'bg-violet-50 text-violet-700',
    hint: 'Zebron staff and platform administrators only.',
  },
};

export const BLOG_STATUS_META: Record<BlogPostStatus, { label: string; badgeClass: string }> = {
  draft: { label: 'Draft', badgeClass: 'border border-slate-200 bg-slate-50 text-slate-600' },
  in_review: { label: 'In review', badgeClass: 'bg-amber-50 text-amber-700' },
  changes_requested: { label: 'Changes requested', badgeClass: 'bg-rose-50 text-rose-700' },
  scheduled: { label: 'Scheduled', badgeClass: 'bg-violet-50 text-violet-700' },
  published: { label: 'Published', badgeClass: 'bg-brand-soft text-brand' },
};

export function blogDate(value: { toDate(): Date } | null | undefined, locale = 'en-US'): string {
  const date = value?.toDate?.();
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })
    : '';
}

/** Largest image the editor uploads (matches storage.rules). */
export const BLOG_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/** Largest video the editor uploads (matches storage.rules). Keep clips short. */
export const BLOG_VIDEO_MAX_BYTES = 50 * 1024 * 1024;

/** A cover or inline image source the app will show: https or the site's /images/ folder. */
export function isBlogImageSource(value: string | null | undefined): value is string {
  return !!value && /^(https:\/\/|\/images\/)\S+$/.test(value.trim());
}

// ---------------------------------------------------------------
// Languages: one article, a French and an English post
// ---------------------------------------------------------------

export type BlogLanguage = 'en' | 'fr' | '';

export const BLOG_LANGUAGES: { code: BlogLanguage; label: string }[] = [
  { code: '', label: 'Not set' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'French' },
];

/** A language read from Firestore ('en', 'fr' or ''). */
export function blogLanguage(value: unknown): BlogLanguage {
  return value === 'en' || value === 'fr' ? value : '';
}

/** Posts that are the same article: the id of the original (translationOf), or the post's own id. */
export function translationGroup(post: Pick<BlogPost, 'id' | 'translationOf'>): string {
  return post.translationOf || post.id;
}

/**
 * Each article once, in the reader's language: a post in another language
 * is left out when the same article exists in the reader's language. Posts
 * without a language, and articles that have no version in the reader's
 * language, stay. The order is kept.
 */
export function inReaderLanguage<T extends Pick<BlogPost, 'id' | 'translationOf' | 'language'>>(posts: readonly T[], language: string): T[] {
  const available = new Set(posts.filter((post) => post.language === language).map(translationGroup));
  return posts.filter((post) => !post.language || post.language === language || !available.has(translationGroup(post)));
}

/** Which front door lists the posts: the standard home page (/) or the Cameroon front door (/cm). */
export type BlogFrontDoor = 'home' | 'cm';

/** Set for Cameroon alone: its Show in list names Cameroon and not the United States. */
export function forCameroonOnly(post: Pick<BlogPost, 'countries'>): boolean {
  const countries = post.countries ?? [];
  return countries.includes('CM') && !countries.includes('US');
}

/**
 * The posts a front door lists, in its order. A post's country is its
 * "Show in" list (`countries`, core/country codes US and CM; empty: every
 * country). Posts carry no other region, so "United States, Canada or
 * Europe" means every post that is not set for Cameroon alone.
 *
 * - `home`: posts for the United States or every country first; posts set
 *   for Cameroon alone (Show in: Cameroon) last.
 * - `cm`: only posts shown in Cameroon; those set for Cameroon first, then
 *   the posts for every country (posts for the United States alone are left out).
 *
 * Within each group pinned posts come first, then the order given (newest
 * first, as loaded).
 */
export function orderForFrontDoor<T extends Pick<BlogPost, 'countries' | 'pinned'>>(posts: readonly T[], door: BlogFrontDoor): T[] {
  const countries = (post: T) => post.countries ?? [];
  const listed = door === 'cm' ? posts.filter((post) => !countries(post).length || countries(post).includes('CM')) : [...posts];
  const group = (post: T) => (door === 'cm' ? (countries(post).includes('CM') ? 0 : 1) : forCameroonOnly(post) ? 1 : 0);
  return listed
    .map((post, index) => ({ post, index }))
    .sort((a, b) => group(a.post) - group(b.post) || Number(!!b.post.pinned) - Number(!!a.post.pinned) || a.index - b.index)
    .map(({ post }) => post);
}

/** The same article in another language among these posts, or null. */
export function translationIn<T extends Pick<BlogPost, 'id' | 'translationOf' | 'language'>>(
  post: Pick<BlogPost, 'id' | 'translationOf' | 'language'>,
  posts: readonly T[],
  language: string,
): T | null {
  if (!language || post.language === language) return null;
  const group = translationGroup(post);
  return posts.find((other) => other.id !== post.id && other.language === language && translationGroup(other) === group) ?? null;
}
