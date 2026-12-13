import { Injectable } from '@angular/core';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';

import { firestore } from '../../core/services/firebase-config';
import { Job, isJobOpen } from '../../core/models/job.model';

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

  /** Every listed company, by name. */
  async list(): Promise<CompanyPage[]> {
    const snapshot = await getDocs(query(this.pages, where('listed', '==', true), limit(COMPANIES_SHOWN)));
    return mergeBySlug(snapshot.docs.map((page) => ({ id: page.id, data: page.data() as StoredPage }))).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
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

/** Two letters for a company without a logo. */
export function companyInitials(name: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}
