import { Injectable, inject } from '@angular/core';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';

import { firebaseAuth, firestore } from '../../core/services/firebase-config';
import { Job, isJobOpen } from '../../core/models/job.model';
import { CommunityPost, PostCompany } from '../community/models/community-post.model';
import { CommunityPostService } from '../community/services/community-post.service';
import { Rating, toRating } from '../../shared/reviews/review.model';
import { administeredOrganizations } from './company-posters';

/**
 * A company page (/companies/:slug): the public copy of an organization,
 * companyPages/{organizationId}, written only by
 * functions/src/company-pages.ts (company-page-policy.ts).
 */
export interface CompanyPage {
  id: string;
  name: string;
  slug: string;
  description: string;
  website: string;
  logoUrl: string;
  /** Country code ("CM", "US"), or "". */
  country: string;
  verified: boolean;
  listed: boolean;
  /**
   * Every organization with this slug (the same company entered more than
   * once): its open jobs come from all of them. At most 10.
   */
  organizationIds: string[];
}

type StoredPage = Omit<CompanyPage, 'id' | 'organizationIds'>;

/** How complete a page is, to pick which of several with one slug to show. */
const score = (page: StoredPage): number =>
  (page.verified ? 8 : 0) + (page.logoUrl ? 4 : 0) + (page.description ? 2 : 0) + (page.website ? 1 : 0);

/**
 * Pages that share a slug are one company: the most complete one shows,
 * with every organization id (so their jobs are listed together).
 */
export function mergeBySlug(pages: { id: string; data: StoredPage }[]): CompanyPage[] {
  const bySlug = new Map<string, { best: { id: string; data: StoredPage }; ids: string[] }>();
  for (const page of pages) {
    const entry = bySlug.get(page.data.slug);
    if (!entry) {
      bySlug.set(page.data.slug, { best: page, ids: [page.id] });
      continue;
    }
    entry.ids.push(page.id);
    if (score(page.data) > score(entry.best.data)) entry.best = page;
  }
  return [...bySlug.values()].map(({ best, ids }) => ({ ...best.data, id: best.id, organizationIds: ids.slice(0, 10) }));
}

/** Companies listed on /companies (sorted by name in the app). */
const COMPANIES_SHOWN = 200;
/** Open jobs shown on a company page. */
const JOBS_SHOWN = 50;
/** How long a visit keeps the /companies list. */
const LIST_KEPT_MS = 5 * 60 * 1000;

const millis = (value: unknown): number =>
  value && typeof (value as { toMillis?: unknown }).toMillis === 'function' ? (value as { toMillis(): number }).toMillis() : 0;

@Injectable({ providedIn: 'root' })
export class CompanyPageService {
  private readonly pages = collection(firestore, 'companyPages');

  /**
   * The page for a slug or an organization id (job pages link by id). One
   * query; one more read only when the key is not a slug.
   */
  async find(key: string): Promise<CompanyPage | null> {
    const clean = key.trim();
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(clean)) return null;
    // Opened from /companies: the list already has it (no query).
    const listed = this.listedBySlug.get(clean.toLowerCase());
    if (listed) return listed;
    const bySlug = await this.withSlug(clean.toLowerCase());
    if (bySlug) return bySlug;
    try {
      const byId = await getDoc(doc(this.pages, clean));
      const data = byId.data() as StoredPage | undefined;
      // By id (a job's link): show the company it belongs to, with its twins.
      return data?.listed ? await this.withSlug(data.slug) : null;
    } catch {
      // Not readable: no page, or not listed.
      return null;
    }
  }

  private async withSlug(slug: string): Promise<CompanyPage | null> {
    const snapshot = await getDocs(query(this.pages, where('slug', '==', slug), where('listed', '==', true), limit(10)));
    return mergeBySlug(snapshot.docs.map((page) => ({ id: page.id, data: page.data() as StoredPage })))[0] ?? null;
  }

  /** The /companies list for this visit; see list(). */
  private listRead: { at: number; companies: Promise<CompanyPage[]> } | null = null;

  /** Companies from a complete list read this visit, by slug (for find()). */
  private readonly listedBySlug = new Map<string, CompanyPage>();

  /**
   * Every listed company, by name. Kept for 5 minutes of a visit, so Back
   * to /companies reads nothing; when the list is complete (under the
   * limit) a company opened from it needs no query of its own.
   */
  list(): Promise<CompanyPage[]> {
    if (!this.listRead || Date.now() - this.listRead.at > LIST_KEPT_MS) {
      const companies = this.readList();
      this.listRead = { at: Date.now(), companies };
      companies.catch(() => (this.listRead = null));
    }
    return this.listRead.companies;
  }

  private async readList(): Promise<CompanyPage[]> {
    const snapshot = await getDocs(query(this.pages, where('listed', '==', true), limit(COMPANIES_SHOWN)));
    const companies = mergeBySlug(snapshot.docs.map((page) => ({ id: page.id, data: page.data() as StoredPage }))).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    this.listedBySlug.clear();
    // Only a complete list has every organization id of each company.
    if (snapshot.size < COMPANIES_SHOWN) {
      companies.forEach((company) => this.listedBySlug.set(company.slug, company));
    }
    return companies;
  }

  /** The company's open jobs (from all its organization ids), newest first. */
  async openJobs(organizationIds: string[]): Promise<Job[]> {
    if (!organizationIds.length) return [];
    const snapshot = await getDocs(
      query(
        collection(firestore, 'jobs'),
        where('organizationId', 'in', organizationIds.slice(0, 10)),
        where('status', '==', 'active'),
        limit(JOBS_SHOWN),
      ),
    );
    return snapshot.docs
      .map((job) => ({ ...(job.data() as Job), id: job.id }))
      .filter((job) => isJobOpen(job))
      .sort((a, b) => millis(b.postedAt ?? b.createdAt) - millis(a.postedAt ?? a.createdAt));
  }
}

/** Company posts shown on a company page. */
const POSTS_SHOWN = 10;

/**
 * Following companies and posting as one (network plan 2b).
 * companyFollows/{uid}_{slug} is written by the member; the count is
 * companyStats/{slug}.followers, kept by functions/src/company-follows.ts.
 */
@Injectable({ providedIn: 'root' })
export class CompanyFollowService {
  private readonly postService = inject(CommunityPostService);
  private readonly posters = new Map<string, Promise<PostCompany[]>>();

  /** Followers, and the stars buyers gave the company on Market: one document. */
  async stats(slug: string): Promise<{ followers: number; rating?: Rating }> {
    const stats = await getDoc(doc(firestore, 'companyStats', slug));
    const count = stats.data()?.['followers'];
    return { followers: typeof count === 'number' ? count : 0, rating: toRating(stats.data()?.['rating']) };
  }

  async isFollowing(userId: string, slug: string): Promise<boolean> {
    try {
      return (await getDoc(doc(firestore, 'companyFollows', `${userId}_${slug}`))).exists();
    } catch {
      // Not readable: not following.
      return false;
    }
  }

  async setFollowing(userId: string, slug: string, follow: boolean): Promise<void> {
    const ref = doc(firestore, 'companyFollows', `${userId}_${slug}`);
    if (follow) await setDoc(ref, { userId, slug, createdAt: serverTimestamp() });
    else await deleteDoc(ref);
  }

  /** The company's public posts, newest first (signed-in members). */
  async posts(slug: string): Promise<CommunityPost[]> {
    const snapshot = await getDocs(
      query(
        collection(firestore, 'communityPosts'),
        where('company.slug', '==', slug),
        where('organizationId', '==', null),
        where('status', '==', 'published'),
        where('moderationStatus', '==', 'approved'),
        orderBy('createdAt', 'desc'),
        limit(POSTS_SHOWN),
      ),
    );
    return this.postService.visiblePosts(snapshot.docs.map((post) => ({ ...(post.data() as CommunityPost), id: post.id })));
  }

  /**
   * Companies the signed-in person may post as: organizations they
   * administer (from the sign-in token) that have a listed page. Read once
   * per visit, and only for administrators.
   */
  /**
   * The organization of this company that the signed-in person administers
   * (owner or administrator, from the zorg claim; no extra reads after the
   * first call of the visit), or null.
   */
  async managedOrganization(company: Pick<CompanyPage, 'organizationIds'>): Promise<string | null> {
    const mine = await this.companiesToPostAs();
    return company.organizationIds.find((id) => mine.some((page) => page.id === id)) ?? null;
  }

  companiesToPostAs(): Promise<PostCompany[]> {
    const user = firebaseAuth.currentUser;
    if (!user) return Promise.resolve([]);
    let found = this.posters.get(user.uid);
    if (!found) {
      found = this.loadPosters(user).catch(() => {
        this.posters.delete(user.uid);
        return [];
      });
      this.posters.set(user.uid, found);
    }
    return found;
  }

  private async loadPosters(user: User): Promise<PostCompany[]> {
    const ids = administeredOrganizations((await user.getIdTokenResult()).claims);
    const pages = await Promise.all(
      ids.map((id) =>
        getDoc(doc(firestore, 'companyPages', id))
          .then((page) => ({ id, data: page.data() as StoredPage | undefined }))
          .catch(() => ({ id, data: undefined })),
      ),
    );
    return pages
      .filter((page) => page.data?.listed)
      .map(({ id, data }) => ({ id, name: data!.name, slug: data!.slug, logoUrl: data!.logoUrl ?? '' }));
  }
}

/** Two letters for a company without a logo. */
export function companyInitials(name: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}
