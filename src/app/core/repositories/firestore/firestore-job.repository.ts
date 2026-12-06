import { Injectable } from '@angular/core';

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

import { firebaseAuth, firestore } from '../../services/firebase-config';

import {
  Job,
} from '../../models/job.model';

import {
  JobRepository,
} from '../job.repository';

/** Every job in compact form for Admin → Jobs (server.ts, platform admins). */
export const ADMIN_JOBS_URL = '/api/admin/jobs';

/** Compact open jobs, built by server.ts (cached 5 minutes). */
export const OPEN_JOBS_URL = '/api/jobs/open';

/** Jobs read from Firestore when the compact list can't be used. */
export const ACTIVE_JOBS_FALLBACK_LIMIT = 100;

/** A job as /api/jobs/open sends it: dates in milliseconds. */
type CompactJob = Omit<
  Job,
  'applicationDeadline' | 'postedAt' | 'expiresAt' | 'createdAt' | 'updatedAt' | 'createdBy'
> & {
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
   * The description is a 300-character excerpt; the job form reads the full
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
   * Open jobs for the job board.
   *
   * In the browser: the compact list from /api/jobs/open (server.ts), about
   * 300 bytes a job instead of about 10 KB, cached for 5 minutes and kept by
   * the service worker for offline use. The description is a short
   * plain-text excerpt; the job page reads the full job (getJob).
   *
   * On the server (SSR), or when that list can't be reached: the newest
   * ACTIVE_JOBS_FALLBACK_LIMIT jobs from Firestore (never all of them).
   */
  async getActiveJobs(): Promise<Job[]> {

    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      try {
        const response =
          await fetch(OPEN_JOBS_URL, { headers: { accept: 'application/json' } });

        if (response.ok) {
          const body =
            (await response.json()) as { jobs?: CompactJob[] };

          if (Array.isArray(body.jobs)) {
            return body.jobs.map(fromCompactJob);
          }
        }
      } catch {
        // Offline with nothing saved, or the endpoint is missing (ng serve):
        // use Firestore below.
      }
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