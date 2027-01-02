import { Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../core/services/firebase-config';
import { isDemoOrganization } from '../../core/demo/demo-page';

/** Why somebody cannot manage the jobs of this organization. A demo has no company page and posts nothing (ZEB-PLT-ARC-011). */
export const jobsRefusal = (key: string): string =>
  isDemoOrganization(key)
    ? 'This is the demo: nothing is sent from here. Open your own organization to do this (ZPLT-DEM-001).'
    : "Only the organization's owners and administrators can manage its jobs.";

/**
 * Company jobs (network plan 2e): an organization's owners and
 * administrators post and manage its jobs from its company page, through
 * the companyJobAction callable (functions/src/company-jobs.ts; checks in
 * company-jobs-policy.ts). Jobs are never written by the browser.
 */

/** A job as the Manage jobs page and the job form get it (dates in milliseconds). */
export interface ManagedJob {
  id: string;
  title: string;
  description: string;
  employmentType: string;
  workArrangement: string;
  categoryName: string;
  /** Country name as stored ("United States", "Cameroon"). */
  country: string;
  city: string;
  state: string;
  payMin: number | null;
  payMax: number | null;
  payPeriod: string;
  skills: string[];
  applicationUrl: string;
  applyOnZebron: boolean;
  deadline: number | null;
  status: 'draft' | 'active' | 'closed';
  closedReason: string | null;
  expiresAt: number | null;
  postedAt: number | null;
  updatedAt: number | null;
  /** False for copies imported from other sites: listed, not editable. */
  editable: boolean;
}

/** What the job form sends. */
export interface CompanyJobInput {
  title: string;
  description: string;
  employmentType: string;
  workArrangement: string;
  categoryName: string;
  /** Country code: "US" or "CM". */
  country: string;
  city: string;
  state: string;
  payMin: string;
  payMax: string;
  payPeriod: string;
  skills: string;
  applyTo: string;
  /** Apply on Zebron: candidates send a CV on Zebron; the link is then optional. */
  applyOnZebron: boolean;
  /** YYYY-MM-DD, or "". */
  deadline: string;
  status: 'active' | 'draft';
}

export const COMPANY_JOB_TYPES = [
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
  { value: 'temporary', label: 'Temporary' },
];
export const COMPANY_JOB_ARRANGEMENTS = [
  { value: 'on-site', label: 'On-site' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'remote', label: 'Remote' },
];
export const COMPANY_JOB_CATEGORIES = [
  'Technology & IT', 'Healthcare', 'Business & Finance', 'Skilled Trades', 'Administrative', 'Customer Service', 'Other',
];

/** A stored job's country name as the form's code. */
export function jobCountryCode(country: string): 'US' | 'CM' | '' {
  if (/^(cameroon|cameroun|cm)$/i.test(country.trim())) return 'CM';
  if (/^(united states|us|usa)$/i.test(country.trim())) return 'US';
  return '';
}

/** The form's values for a stored job (or an empty form in the company's country). */
export function jobToInput(job: ManagedJob | null, defaultCountry: string): CompanyJobInput {
  const date = (ms: number | null) => (ms === null ? '' : new Date(ms).toISOString().slice(0, 10));
  return {
    title: job?.title ?? '',
    description: job?.description ?? '',
    employmentType: job?.employmentType ?? 'full-time',
    workArrangement: job?.workArrangement ?? 'on-site',
    categoryName: job?.categoryName ?? '',
    country: (job ? jobCountryCode(job.country) : '') || (defaultCountry === 'CM' ? 'CM' : defaultCountry === 'US' ? 'US' : 'CM'),
    city: job?.city ?? '',
    state: job?.state ?? '',
    payMin: job?.payMin === null || job?.payMin === undefined ? '' : String(job.payMin),
    payMax: job?.payMax === null || job?.payMax === undefined ? '' : String(job.payMax),
    payPeriod: job?.payPeriod ?? '',
    skills: (job?.skills ?? []).join(', '),
    applyTo: (job?.applicationUrl ?? '').replace(/^mailto:/i, ''),
    applyOnZebron: job?.applyOnZebron === true,
    deadline: date(job?.deadline ?? null),
    status: job?.status === 'draft' ? 'draft' : 'active',
  };
}

@Injectable({ providedIn: 'root' })
export class CompanyJobsService {
  private call<T>(data: Record<string, unknown>): Promise<T> {
    return httpsCallable<unknown, T>(firebaseFunctions, 'companyJobAction')(data).then((result) => result.data);
  }

  list(organizationId: string): Promise<{ jobs: ManagedJob[]; maxOpen: number }> {
    return this.call({ action: 'list', organizationId });
  }

  get(organizationId: string, jobId: string): Promise<ManagedJob> {
    return this.call<{ job: ManagedJob }>({ action: 'get', organizationId, jobId }).then((result) => result.job);
  }

  save(organizationId: string, jobId: string | null, job: CompanyJobInput): Promise<string> {
    return this.call<{ id: string }>({ action: 'save', organizationId, ...(jobId ? { jobId } : {}), job }).then((result) => result.id);
  }

  act(organizationId: string, jobId: string, action: 'close' | 'reopen' | 'delete'): Promise<void> {
    return this.call({ action, organizationId, jobId }).then(() => undefined);
  }
}
