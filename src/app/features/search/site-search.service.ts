import { Injectable, inject } from '@angular/core';

import { CountryService } from '../../core/country/country.service';
import { shownInCountry } from '../../core/country/country';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { FeatureConfigService } from '../../core/services/feature-config.service';
import { LocalizationService } from '../../core/services/localization.service';
import { LoggerService } from '../../core/services/logger.service';
import { ResourceService } from '../../core/services/resource.service';
import { SiteStatusService } from '../../core/site-status/site-status.service';
import { PUBLIC_APPS, isListed } from '../apps/pages/public-apps';
import { BlogService } from '../blog/blog.service';
import { CourseService } from '../courses/course.service';
import { kidsLanguage } from '../kids/kids-games';
import { PublicKnowledgeService } from '../knowledge/public-knowledge.service';
import { resourceKind } from '../resources/resource-kinds';
import { storySearchItems } from '../stories/stories-search';

export type SiteSearchKind = 'tool' | 'story' | 'resource' | 'bootcamp' | 'course' | 'blog' | 'help';

/** One thing on the public side of Zebron that a search can find. */
export interface SiteSearchItem {
  kind: SiteSearchKind;
  title: string;
  /** Short text shown under the title. */
  summary: string;
  /** Where it opens. */
  route: string;
  /** Extra words (topic, tags, category) that also match. */
  keywords: string;
  /** Full text (post or article body), searched but not shown whole. */
  body: string;
  /** Shown as a note, e.g. "Sign in to use". */
  note?: string;
  /** Found only while prices are published (Admin → Prices). */
  needsPrices?: boolean;
}

export interface SiteSearchResult extends SiteSearchItem {
  /** Text around the first match in the body, when the title and summary don't match. */
  snippet: string;
  score: number;
}

/**
 * Site-wide search for the home page and /search: everything on the public
 * side of Zebron the visitor may see.
 *
 * - Free tools and pages from /apps (switched-off apps left out)
 * - The stories for children, by title and teaser, in the visitor's language
 * - Published resources, with bootcamps marked
 * - Published Zebron courses
 * - Published public blog posts shown in the visitor's country, searched in
 *   full (a name mentioned anywhere in a post finds it)
 * - Knowledge Center articles for the visitor's audience: "all" for guests,
 *   "all" and "user" when signed in (the same rule as /knowledge)
 *
 * Everything is loaded once per visit (and again when the visitor signs in
 * or out) and searched in the browser. A source that fails is left out.
 */
@Injectable({ providedIn: 'root' })
export class SiteSearchService {
  private readonly auth = inject(AuthService);
  private readonly country = inject(CountryService);
  private readonly features = inject(FeatureConfigService);
  private readonly resources = inject(ResourceService);
  private readonly categories = inject(CategoryService);
  private readonly blog = inject(BlogService);
  private readonly courses = inject(CourseService);
  private readonly knowledge = inject(PublicKnowledgeService);
  private readonly siteStatus = inject(SiteStatusService);
  private readonly logger = inject(LoggerService);
  private readonly localization = inject(LocalizationService);

  private cache: { key: string; items: Promise<SiteSearchItem[]> } | null = null;

  /** Everything searchable for this visitor. */
  items(): Promise<SiteSearchItem[]> {
    const signedIn = this.auth.firebaseUser() !== null;
    const key = `${signedIn}|${this.country.country()}|${kidsLanguage(this.localization.language())}`;
    if (!this.cache || this.cache.key !== key) {
      this.cache = { key, items: this.load(signedIn) };
    }
    return this.cache.items;
  }

  async search(query: string): Promise<SiteSearchResult[]> {
    const words = searchWords(query);
    if (!words.length) {
      return [];
    }
    const items = await this.items();
    // Checked at each search: the site status can arrive after the items were loaded.
    const pricesPublished = this.siteStatus.pricesPublished();
    return items
      .filter((item) => !item.needsPrices || pricesPublished)
      .map((item) => scoreItem(item, words))
      .filter((result): result is SiteSearchResult => result !== null)
      .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  }

  private async load(signedIn: boolean): Promise<SiteSearchItem[]> {
    const country = this.country.country();
    const stories = storySearchItems(kidsLanguage(this.localization.language()));
    const safe = <T>(label: string, promise: Promise<T[]>): Promise<T[]> =>
      promise.catch((error) => {
        this.logger.error('SiteSearchService', `Could not load ${label} for search.`, error);
        return [] as T[];
      });

    const [resources, categories, posts, courses, articles] = await Promise.all([
      safe('resources', this.resources.getPublishedResources()),
      safe('categories', this.categories.getActiveCategories()),
      safe('blog posts', this.blog.listPublished({ section: 'public', organizationId: null, basePath: '/blog' })),
      safe('courses', this.courses.listCatalog({ organizationId: null, basePath: '/courses' })),
      safe('help articles', this.knowledge.list(signedIn)),
    ]);

    const categoryById = new Map(categories.map((category) => [category.id, category]));

    const tools: SiteSearchItem[] = PUBLIC_APPS.filter((app) => isListed(app, (key) => this.features.isAvailable(key), true)).map((app) => ({
      kind: 'tool',
      title: app.title,
      summary: app.description,
      route: app.route,
      keywords: [app.audience, ...app.keywords].join(' '),
      body: '',
      note: app.requiresSignIn && !signedIn ? 'Sign in to use' : undefined,
      needsPrices: app.needsPrices,
    }));

    const resourceItems: SiteSearchItem[] = resources.map((resource) => {
      const category = categoryById.get(resource.categoryId);
      return {
        kind: resourceKind(category).kind === 'bootcamp' ? 'bootcamp' : 'resource',
        title: resource.name,
        summary: resource.description ?? '',
        route: `/resources/${encodeURIComponent(resource.slug)}`,
        keywords: [category?.name ?? '', ...(resource.tags ?? [])].join(' '),
        body: [resource.eligibility, resource.howToApply].filter(Boolean).join(' '),
      };
    });

    const courseItems: SiteSearchItem[] = courses
      .filter((course) => !course.organizationId)
      .map((course) => ({
        kind: 'course',
        title: course.title,
        summary: course.summary,
        route: `/courses/${encodeURIComponent(course.id)}`,
        keywords: [course.topic, course.program, ...(course.skills ?? []), ...(course.outcomes ?? [])].join(' '),
        body: course.description ?? '',
      }));

    const postItems: SiteSearchItem[] = posts
      .filter((post) => shownInCountry(post.countries, country))
      .map((post) => ({
        kind: 'blog',
        title: post.title,
        summary: post.excerpt,
        route: `/blog/${encodeURIComponent(post.id)}`,
        keywords: post.topic,
        body: post.content,
      }));

    const helpItems: SiteSearchItem[] = articles.map((article) => ({
      kind: 'help',
      title: article.title,
      summary: article.summary ?? '',
      route: `/knowledge/${encodeURIComponent(article.id)}`,
      keywords: [article.category, ...(article.tags ?? [])].join(' '),
      body: article.content,
    }));

    return [...tools, ...stories, ...resourceItems, ...courseItems, ...postItems, ...helpItems];
  }
}

// ============================================================
// Matching
// ============================================================

/** Lower case, accents removed ("Pelé" matches "pele"). */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Words that say little on their own ("rent help near me" searches for "rent"). */
const FILLER_WORDS = new Set([
  'a', 'an', 'and', 'the', 'of', 'to', 'in', 'on', 'for', 'with', 'about', 'my', 'me', 'i', 'is',
  'near', 'help', 'need', 'how', 'what', 'where', 'who', 'find', 'get',
]);

export function searchWords(query: string): string[] {
  const words = normalizeSearchText(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1 || /\d/.test(word));
  const meaningful = words.filter((word) => !FILLER_WORDS.has(word));
  // Only filler words ("help"): search for them as typed.
  return meaningful.length ? meaningful : words;
}

/** Light Markdown removed, for snippets. */
function plain(value: string): string {
  return value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Where a word starts in the text ("rent" finds "rent" and "renting", not "parent"), or -1. */
function wordIndex(text: string, word: string): number {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}`, 'u').exec(text);
  return match ? match.index + match[1].length : -1;
}

function hasWord(text: string, word: string): boolean {
  return wordIndex(text, word) >= 0;
}

/**
 * Every word must appear somewhere (title, summary, keywords or body).
 * Title matches count most, then summary and keywords, then the body.
 */
export function scoreItem(item: SiteSearchItem, words: string[]): SiteSearchResult | null {
  const title = normalizeSearchText(item.title);
  const summary = normalizeSearchText(item.summary);
  const keywords = normalizeSearchText(item.keywords);
  const bodyPlain = plain(item.body);
  const body = normalizeSearchText(bodyPlain);

  let score = 0;
  for (const word of words) {
    const inTitle = hasWord(title, word);
    const inSummary = hasWord(summary, word) || hasWord(keywords, word);
    const inBody = hasWord(body, word);
    if (!inTitle && !inSummary && !inBody) {
      return null;
    }
    score += inTitle ? 10 : inSummary ? 4 : 1;
  }
  if (title.startsWith(words.join(' '))) {
    score += 5;
  }
  // For the same match, services and tools come before reading.
  if (item.kind === 'resource' || item.kind === 'bootcamp' || item.kind === 'tool') {
    score += 2;
  }

  let snippet = '';
  const shownMatch = words.every((word) => hasWord(title, word) || hasWord(summary, word));
  if (!shownMatch && body) {
    const at = Math.max(0, wordIndex(body, words.find((word) => !hasWord(title, word) && !hasWord(summary, word)) ?? words[0]));
    const start = Math.max(0, at - 70);
    const end = Math.min(bodyPlain.length, at + 110);
    snippet = `${start > 0 ? '…' : ''}${bodyPlain.slice(start, end).trim()}${end < bodyPlain.length ? '…' : ''}`;
  }

  return { ...item, snippet, score };
}
