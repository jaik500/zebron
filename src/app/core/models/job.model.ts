import { Timestamp } from 'firebase/firestore';

export type JobStatus = 'draft' | 'active' | 'closed';

export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship' | 'temporary';

export type WorkArrangement = 'on-site' | 'hybrid' | 'remote';

export interface JobCompensation {
  min?: number;
  max?: number;
  currency?: string;
  /** 'month' is offered for jobs in Cameroon, where pay is usually monthly. */
  period?: 'hour' | 'month' | 'year';
}

export interface Job {
  id?: string;

  title: string;
  companyId?: string;
  organizationId?: string;
  organizationName: string;

  description: string;

  employmentType: EmploymentType;
  workArrangement: WorkArrangement;

  categoryId?: string;
  categoryName?: string;

  /**
   * USAJOBS imports: the sectors the listing is in (functions/src/job-aggregation/usajobs-sectors.ts).
   * 'it' | 'healthcare' | 'armed-forces' | 'finance'; a listing can be in several.
   */
  sectors?: string[];

  location?: {
    city?: string;
    state?: string;
    country?: string;
  };

  compensation?: JobCompensation;

  skills: string[];
  tags: string[];

  applicationUrl: string;
  /**
   * Apply on Zebron: Apply Now opens /jobs/{id}/apply, where signed-in people
   * send a CV and cover letter (jobApplications, functions/src/job-applications.ts).
   * applicationUrl stays as the fallback shown in the description.
   */
  applyOnZebron?: boolean;

  applicationDeadline?: Timestamp | null;

  /** Site the listing was copied from, for example "Indeed" or "USAJOBS". */
  sourceName?: string;

  /** When the employer posted it on the source site. */
  postedAt?: Timestamp | null;

  /**
   * When the listing closes on its own (see jobExpiresAt): 5 days after
   * the application deadline, or 60 days after it was posted when there
   * is no deadline. expireJobListings (functions/src/job-board.ts) closes
   * it on the day; the board also hides it as soon as this passes.
   */
  expiresAt?: Timestamp | null;

  /** Why a closed listing was closed ('category': a USAJOBS listing outside the imported sectors). */
  closedReason?: 'expired' | 'manual' | 'category' | null;

  status: JobStatus;

  featured: boolean;

  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;

  jobOrigin?: JobOrigin;

source?: JobSource;

importedAt?: Timestamp | null;

/**
 * Controls whether a newly imported listing should
 * trigger job-alert emails.
 */
alertEligibleAt?: Timestamp | null;
}

// ============================================================
// Expiry (keep in step with functions/src/job-board.ts)
// ============================================================

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days a listing stays up after its application deadline. */
export const JOB_DAYS_AFTER_DEADLINE = 5;

/** Days a listing with no deadline stays up after it was posted. */
export const JOB_DAYS_WITHOUT_DEADLINE = 60;

/** Milliseconds of a Firestore timestamp, a Date, or null. */
function millis(value: unknown): number | null {
  if (value && typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  return null;
}

/**
 * When a listing closes on its own, in milliseconds: 5 days after the
 * application deadline, else 60 days after it was posted (or created).
 * Null when none of those dates is known yet.
 */
export function jobExpiresAtMillis(job: Pick<Job, 'applicationDeadline' | 'postedAt' | 'createdAt'>): number | null {
  const deadline = millis(job.applicationDeadline);
  if (deadline !== null) {
    return deadline + JOB_DAYS_AFTER_DEADLINE * DAY_MS;
  }
  const posted = millis(job.postedAt) ?? millis(job.createdAt);
  return posted === null ? null : posted + JOB_DAYS_WITHOUT_DEADLINE * DAY_MS;
}

/** The expiry as a timestamp, for saving on the listing. */
export function jobExpiresAt(job: Pick<Job, 'applicationDeadline' | 'postedAt' | 'createdAt'>, now = Date.now()): Timestamp {
  return Timestamp.fromMillis(jobExpiresAtMillis(job) ?? now + JOB_DAYS_WITHOUT_DEADLINE * DAY_MS);
}

/** True when an active listing has passed its expiry and should not be shown. */
export function isJobExpired(job: Job, now = Date.now()): boolean {
  const expires = millis(job.expiresAt) ?? jobExpiresAtMillis(job);
  return expires !== null && now >= expires;
}

/** True when the listing is open to applicants right now. */
export function isJobOpen(job: Job, now = Date.now()): boolean {
  return job.status === 'active' && !isJobExpired(job, now);
}

// ============================================================
// Job seeker lists (users/{uid}/savedJobs, users/{uid}/jobAlerts)
// ============================================================

/** A job someone saved. A copy of the title and employer keeps the list readable after the job closes. */
export interface SavedJob {
  jobId: string;
  title: string;
  organizationName: string;
  savedAt?: Timestamp | null;
}

/** Alert ids are fixed, so each person has at most this many alerts. */
export const JOB_ALERT_IDS = ['alert-1', 'alert-2', 'alert-3', 'alert-4', 'alert-5'] as const;

/** A daily email of new listings matching these filters. Empty filters match everything. */
export interface JobAlert {
  id: string;
  keywords: string;
  state: string;
  workArrangement: WorkArrangement | '';
  employmentType: EmploymentType | '';
  active: boolean;
  createdAt?: Timestamp | null;
  lastSentAt?: Timestamp | null;
}

export type JobOrigin =
  | 'platform'
  | 'organization'
  | 'external';

export type JobSourceStatus =
  | 'active'
  | 'closed'
  | 'removed'
  | 'unverified';

export interface JobSource {
  provider: string;
  externalJobId: string;
  sourceUrl: string;
  importedAt: Timestamp;
  lastVerifiedAt?: Timestamp | null;
  status: JobSourceStatus;
}

// ============================================================
// Apply on Zebron (jobApplications/{jobId}_{uid})
// ============================================================

export const JOB_APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'offer', 'hired', 'rejected'] as const;
export type JobApplicationStatus = (typeof JOB_APPLICATION_STATUSES)[number];

export interface JobApplicationFile {
  path: string;
  name: string;
  contentType: string;
  size: number;
}

export const INTERVIEW_MODES = ['in-person', 'video', 'phone'] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];

/** An interview as stored on the application (jobApplicationAction). */
export interface JobInterview {
  startsAt: number;
  minutes: number;
  mode: InterviewMode;
  place: string;
  link: string;
  message: string;
  contact: string;
  timeZone: string;
}

/** The candidate's own application (jobApplications/{jobId}_{uid}). Staff notes are elsewhere. */
export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  organizationId?: string | null;
  organizationName: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  coverLetter: string;
  cv: JobApplicationFile;
  coverLetterFile: JobApplicationFile | null;
  status: JobApplicationStatus;
  interview?: (Omit<JobInterview, 'startsAt'> & { startsAt: Timestamp }) | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

/** An application as reviewers get it from jobApplicationAction (dates in milliseconds). */
export interface ReviewedApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  organizationId: string | null;
  organizationName: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  coverLetter: string;
  cv: { name: string } | null;
  coverLetterFile: { name: string } | null;
  status: JobApplicationStatus;
  notes: string;
  interview: JobInterview | null;
  /** Set once an employee record was created from this Hired application. */
  employeeId?: string | null;
  employerOrganizationId?: string | null;
  /** Offer letter summary (staff only): revision, language, when it was marked as sent. */
  offerLetter?: { revision: number; language: 'en' | 'fr'; sentAt: number | null; sentByName: string; notDelivered?: boolean } | null;
  createdAt: number | null;
  updatedAt: number | null;
}

/** PDF and Word, up to 5 MB (keep in step with storage.rules and job-applications-core.ts). */
export const APPLICATION_FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
};
export const MAX_APPLICATION_FILE_BYTES = 5 * 1024 * 1024;
