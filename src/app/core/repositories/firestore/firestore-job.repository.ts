import { Injectable, REQUEST_CONTEXT, inject } from '@angular/core';

import {
  addDoc,
  deleteField,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

import { CountryCode, ZebronRequestContext } from '../../country/country';
import { firebaseAuth, firestore } from '../../services/firebase-config';

import {
  Job,
} from '../../models/job.model';

import {
  JobRepository,
} from '../job.repository';

/** Every job in compact form for Admin → Jobs (server.ts, platform admins). */
export const ADMIN_JOBS_URL = '/api/admin/jobs';

/** One country's open jobs without descriptions, and the start of each description (src/server/job-lists.ts). */
export const JOB_LIST_URL = '/api/jobs/list';
export const JOB_EXCERPTS_URL = '/api/jobs/excerpts';

/** Jobs read from Firestore when the compact list can't be used. */
export const ACTIVE_JOBS_FALLBACK_LIMIT = 100;

/** A job as /api/jobs/list and /api/admin/jobs send it: dates in milliseconds; the list leaves out empty fields. */
type CompactJob = Omit<
  Job,
  'applicationDeadline' | 'postedAt' | 'expiresAt' | 'createdAt' | 'updatedAt' | 'createdBy' | 'description' | 'organizationName' | 'applicationUrl' | 'skills' | 'tags' | 'featured'
> & Partial<Pick<Job, 'description' | 'organizationName' | 'applicationUrl' | 'skills' | 'tags' | 'featured'>> & {
  applicationDeadline?: number | null;
  postedAt?: number | null;
  expiresAt?: number | null;
  createdAt?: number | null;
  updatedAt?: number | null;
};

/**
 * Firestore refuses undefined values ("Unsupported field value: undefined"),
 * and the job form leaves optional fields such as compensation (no salary
 * given) or categoryName undefined. New jobs simply leave them out.
 */
function withoutUndefined<T extends object>(data: T): Partial<T> {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) as Partial<T>;
}

/** Edits: a field cleared in the form (undefined) is removed from the job. */
function undefinedAsDeleted<T extends object>(data: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value === undefined ? deleteField() : value]));
}

function timestampOrNull(value: number | null | undefined): Timestamp | null {
  return typeof value === 'number' ? Timestamp.fromMillis(value) : null;
}

/** A compact job as a Job (dates back to Timestamps). */
export function fromCompactJob(job: CompactJob): Job {
  return {
    description: '',
    organizationName: '',
    applicationUrl: '',
    skills: [],
    tags: [],
    featured: false,
    ...job,
    createdBy: '',
    applicationDeadline: timestampOrNull(job.applicationDeadline),
    postedAt: timestampOrNull(job.postedAt),
    expiresAt: timestampOrNull(job.expiresAt),
    createdAt: timestampOrNull(job.createdAt) ?? undefined,
    updatedAt: timestampOrNull(job.updatedAt) ?? undefined,
  };
}

@Injectable({
  providedIn: 'root',
})
export class FirestoreJobRepository
  implements JobRepository {

  private readonly context = inject(REQUEST_CONTEXT, { optional: true }) as ZebronRequestContext | null;

  private readonly jobsCollection =
    collection(
      firestore,
      'jobs',
    );


  async getJob(
    id: string,
  ): Promise<Job | null> {

    const jobRef =
      doc(
        firestore,
        'jobs',
        id,
      );

    const snapshot =
      await getDoc(jobRef);


    if (!snapshot.exists()) {
      return null;
    }


    return {
      id: snapshot.id,
      ...(snapshot.data() as Omit<Job, 'id'>),
    };

  }


  /**
   * Every job, for Admin → Jobs.
   *
   * In the browser: the compact list from /api/admin/jobs (server.ts), sent
   * with the admin's ID token; about 1 MB instead of every full job document.
   * The description is left out (empty); the job form reads the full
   * job (getJob) before editing. Otherwise (SSR, ng serve, or the endpoint
   * refuses): every job document from Firestore, as before.
   */
  async getJobs(): Promise<Job[]> {

    const user = firebaseAuth.currentUser;

    if (typeof window !== 'undefined' && typeof fetch === 'function' && user) {
      try {
        const response =
          await fetch(ADMIN_JOBS_URL, {
            headers: {
              accept: 'application/json',
              authorization: `Bearer ${await user.getIdToken()}`,
            },
          });

        if (response.ok) {
          const body =
            (await response.json()) as { jobs?: CompactJob[] };

          if (Array.isArray(body.jobs)) {
            return body.jobs.map(fromCompactJob);
          }
        }
      } catch {
        // No endpoint (ng serve) or offline: read Firestore below.
      }
    }

    const jobsQuery =
      query(
        this.jobsCollection,
        orderBy(
          'createdAt',
          'desc',
        ),
      );


    const snapshot =
      await getDocs(
        jobsQuery,
      );


    return snapshot.docs.map(
      (item) => ({
        id: item.id,
        ...(item.data() as Omit<Job, 'id'>),
      }),
    );

  }


  /**
   * Open jobs of one country for the job board.
   *
   * The compact list from /api/jobs/list (src/server/job-lists.ts; on the
   * server the same text from the request context), kept 5 minutes and, by
   * the service worker, for offline use. Without descriptions: the job page
   * reads the full job (getJob), keyword search asks for getJobExcerpts.
   *
   * When that list can't be reached: the newest ACTIVE_JOBS_FALLBACK_LIMIT
   * jobs from Firestore (never all of them).
   */
  async getActiveJobs(country: CountryCode): Promise<Job[]> {

    try {
      const text = this.context?.jobListJson
        ? await this.context.jobListJson(country)
        : typeof window === 'undefined' ? null : await this.read(`${JOB_LIST_URL}/${country}`);
      const jobs = text ? (JSON.parse(text) as { jobs?: CompactJob[] }).jobs : null;
      if (Array.isArray(jobs)) return jobs.map(fromCompactJob);
    } catch {
      // Offline with nothing saved, or the endpoint is missing (ng serve):
      // use Firestore below.
    }

    const snapshot =
      await getDocs(
        query(
          this.jobsCollection,
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc'),
          limit(ACTIVE_JOBS_FALLBACK_LIMIT),
        ),
      );

    return snapshot.docs.map(
      (item) => ({
        id: item.id,
        ...(item.data() as Omit<Job, 'id'>),
      }),
    );

  }



  /** Nothing when it can't be read: the search then uses the titles, employers and places. */
  async getJobExcerpts(country: CountryCode): Promise<Record<string, string>> {
    const text = await this.read(`${JOB_EXCERPTS_URL}/${country}`);
    return text ? ((JSON.parse(text) as { excerpts?: Record<string, string> }).excerpts ?? {}) : {};
  }

  private async read(url: string): Promise<string | null> {
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    return response.ok ? response.text() : null;
  }

  async createJob(
    job: Omit<
      Job,
      'id' | 'createdAt' | 'updatedAt'
    >,
  ): Promise<string> {

    const document =
      await addDoc(
        this.jobsCollection,
        {
          ...withoutUndefined(job),

          createdAt:
            serverTimestamp(),

          updatedAt:
            serverTimestamp(),
        },
      );


    return document.id;

  }


  async updateJob(
    id: string,

    changes: Partial<
      Omit<
        Job,
        'id' | 'createdAt' | 'updatedAt'
      >
    >,
  ): Promise<void> {

    const jobRef =
      doc(
        firestore,
        'jobs',
        id,
      );


    await updateDoc(
      jobRef,
      {
        ...undefinedAsDeleted(changes),

        updatedAt:
          serverTimestamp(),
      },
    );

  }


  async deleteJob(
    id: string,
  ): Promise<void> {

    const jobRef =
      doc(
        firestore,
        'jobs',
        id,
      );


    await deleteDoc(
      jobRef,
    );

  }

}