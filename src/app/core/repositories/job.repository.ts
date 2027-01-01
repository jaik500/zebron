import { InjectionToken } from '@angular/core';
import { CountryCode } from '../country/country';
import { Job } from '../models/job.model';

export interface JobRepository {
  getJob(id: string): Promise<Job | null>;

  getJobs(): Promise<Job[]>;

  /** The open jobs of one country, without their descriptions. */
  getActiveJobs(country: CountryCode): Promise<Job[]>;

  /** The start of each description, by job id, for keyword search. */
  getJobExcerpts(country: CountryCode): Promise<Record<string, string>>;

  createJob(
    job: Omit<Job, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<string>;

  updateJob(
    id: string,
    changes: Partial<
      Omit<Job, 'id' | 'createdAt' | 'updatedAt'>
    >,
  ): Promise<void>;

  deleteJob(id: string): Promise<void>;
}

/**
 * Dependency-injection token for the job repository.
 *
 * Application services depend on this abstraction rather
 * than directly depending on Firestore.
 */
export const JOB_REPOSITORY =
  new InjectionToken<JobRepository>(
    'JOB_REPOSITORY',
  );