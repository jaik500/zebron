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
    const bySlug = await getDocs(
      query(this.pages, where('slug', '==', clean.toLowerCase()), where('listed', '==', true), limit(1)),
    );
    if (!bySlug.empty) return { ...(bySlug.docs[0].data() as Omit<CompanyPage, 'id'>), id: bySlug.docs[0].id };
    try {
      const byId = await getDoc(doc(this.pages, clean));
      const data = byId.data() as Omit<CompanyPage, 'id'> | undefined;
      return data?.listed ? { ...data, id: byId.id } : null;
    } catch {
      // Not readable: no page, or not listed.
      return null;
    }
  }

  /** Every listed company, by name. */
  async list(): Promise<CompanyPage[]> {
    const snapshot = await getDocs(query(this.pages, where('listed', '==', true), limit(COMPANIES_SHOWN)));
    return snapshot.docs
      .map((page) => ({ ...(page.data() as Omit<CompanyPage, 'id'>), id: page.id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** The company's open jobs, newest first. */
  async openJobs(organizationId: string): Promise<Job[]> {
    const snapshot = await getDocs(
      query(
        collection(firestore, 'jobs'),
        where('organizationId', '==', organizationId),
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
