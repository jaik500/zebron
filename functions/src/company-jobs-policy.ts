/* eslint-disable max-len */
/**
 * Company jobs (network plan 2e): checks for the jobs an organization's
 * owners and administrators post from its company page. Pure, so they are
 * unit tested (tests/unit/company-jobs-policy.test.ts). The callable is
 * companyJobAction in company-jobs.ts.
 */

export const JOB_EMPLOYMENT_TYPES = ["full-time", "part-time", "contract", "internship", "temporary"] as const;
export const JOB_WORK_ARRANGEMENTS = ["on-site", "hybrid", "remote"] as const;
/** The categories of Admin → Jobs (job-form.component.ts). */
export const JOB_CATEGORIES = [
  "Technology & IT", "Healthcare", "Business & Finance", "Skilled Trades",
  "Administrative", "Customer Service", "Other",
] as const;
export const JOB_PAY_PERIODS = ["hour", "month", "year"] as const;
/** Countries with a job board, by code, and the name stored on the job. */
export const JOB_COUNTRIES: Readonly<Record<string, string>> = {US: "United States", CM: "Cameroon"};

/** Open (active) jobs one organization may have at once. */
export const MAX_OPEN_COMPANY_JOBS = 50;
/** Jobs listed on the company's Manage jobs page. */
export const MAX_LISTED_COMPANY_JOBS = 100;
export const MAX_JOB_SKILLS = 15;
/** Days a listing stays up after its deadline, or without one (job.model.ts). */
export const DAYS_AFTER_DEADLINE = 5;
export const DAYS_WITHOUT_DEADLINE = 60;
/** The furthest deadline accepted. */
export const MAX_DEADLINE_DAYS = 365;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface CompanyJobFields {
  title: string;
  description: string;
  employmentType: string;
  workArrangement: string;
  categoryName: string;
  /** Country name as stored on jobs ("United States", "Cameroon"). */
  country: string;
  city: string;
  state: string;
  pay: {min?: number; max?: number; period: string; currency?: string} | null;
  skills: string[];
  /** https link, or mailto: for an email address; may be empty when applyOnZebron. */
  applicationUrl: string;
  /** Apply on Zebron: candidates send a CV on Zebron (jobApplications). */
  applyOnZebron: boolean;
  /** Midnight UTC of the deadline day, or null. */
  deadlineMillis: number | null;
  status: "active" | "draft";
}

export type JobCheck = {ok: true; job: CompanyJobFields} | {ok: false; error: string};

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const oneOf = (value: unknown, options: readonly string[]): string => {
  const chosen = text(value);
  return options.includes(chosen) ? chosen : "";
};

/** A pay amount: a whole, non-negative number, or undefined when empty. */
function amount(value: unknown): number | undefined | null {
  if (value === null || value === undefined || value === "") return undefined;
  const number = typeof value === "number" ? value : Number(String(value).replace(/[\s,]/g, ""));
  if (!Number.isFinite(number) || number < 0 || number > 1_000_000_000) return null;
  return Math.round(number);
}

/**
 * Where people apply: an http(s) link, or an email address (stored as
 * mailto:). Empty when neither.
 *
 * @param {unknown} value What the company typed.
 * @return {string} The link, or "".
 */
export function applyLink(value: unknown): string {
  const raw = text(value);
  if (!raw || raw.length > 500) return "";
  const email = raw.replace(/^mailto:/i, "");
  if (/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(email)) return `mailto:${email}`;
  const url = /^https?:\/\//i.test(raw) ? raw : /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(raw) ? `https://${raw}` : "";
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : "";
  } catch {
    return "";
  }
}

/**
 * Skills: from a list or comma-separated text, trimmed, no repeats, at most 15 of up to 40 characters.
 *
 * @param {unknown} value The skills.
 * @return {string[]} The cleaned list.
 */
export function readSkills(value: unknown): string[] {
  const items = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const item of items) {
    const skill = text(item).slice(0, 40);
    if (!skill || seen.has(skill.toLowerCase())) continue;
    seen.add(skill.toLowerCase());
    skills.push(skill);
    if (skills.length === MAX_JOB_SKILLS) break;
  }
  return skills;
}

/**
 * Checks what an owner or administrator typed for a job.
 *
 * @param {unknown} data The job from the app.
 * @param {number} now The time now, in milliseconds.
 * @return {JobCheck} The cleaned job, or the message to show.
 */
export function readCompanyJob(data: unknown, now = Date.now()): JobCheck {
  const input = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const title = text(input.title);
  if (title.length < 3 || title.length > 120) return {ok: false, error: "Give the job a title of 3 to 120 characters."};
  const description = text(input.description);
  if (description.length < 30 || description.length > 8000) {
    return {ok: false, error: "Describe the job in 30 to 8,000 characters."};
  }
  const employmentType = oneOf(input.employmentType, JOB_EMPLOYMENT_TYPES);
  if (!employmentType) return {ok: false, error: "Choose the job type."};
  const workArrangement = oneOf(input.workArrangement, JOB_WORK_ARRANGEMENTS);
  if (!workArrangement) return {ok: false, error: "Choose where the work is done."};
  const categoryName = oneOf(input.categoryName, JOB_CATEGORIES);
  if (!categoryName) return {ok: false, error: "Choose a category."};
  const countryCode = text(input.country).toUpperCase();
  const country = JOB_COUNTRIES[countryCode];
  if (!country) return {ok: false, error: "Choose the country."};
  const city = text(input.city);
  if (city.length > 60 || (workArrangement !== "remote" && city.length < 2)) {
    return {ok: false, error: "Give the city (up to 60 characters)."};
  }
  const state = text(input.state).slice(0, 60);

  const min = amount(input.payMin);
  const max = amount(input.payMax);
  if (min === null || max === null) return {ok: false, error: "Pay must be a number."};
  if (min !== undefined && max !== undefined && max < min) {
    return {ok: false, error: "The highest pay cannot be less than the lowest."};
  }
  const period = oneOf(input.payPeriod, JOB_PAY_PERIODS) || (countryCode === "CM" ? "month" : "year");
  const pay = min === undefined && max === undefined ? null : {
    ...(min !== undefined ? {min} : {}),
    ...(max !== undefined ? {max} : {}),
    period,
    ...(countryCode === "CM" ? {currency: "XAF"} : {}),
  };

  const applyOnZebron = input.applyOnZebron === true;
  const applicationUrl = text(input.applyTo) ? applyLink(input.applyTo) : "";
  if (text(input.applyTo) && !applicationUrl) return {ok: false, error: "Give a link or an email address where people apply."};
  if (!applicationUrl && !applyOnZebron) return {ok: false, error: "Give a link or an email address where people apply."};

  let deadlineMillis: number | null = null;
  const deadline = text(input.deadline);
  if (deadline) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline);
    const day = match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : NaN;
    const today = Math.floor(now / DAY_MS) * DAY_MS;
    if (!Number.isFinite(day) || day < today || day > today + MAX_DEADLINE_DAYS * DAY_MS) {
      return {ok: false, error: "The deadline must be between today and one year from now."};
    }
    deadlineMillis = day;
  }

  const status = text(input.status) === "draft" ? "draft" : "active";
  return {
    ok: true,
    job: {
      title, description, employmentType, workArrangement, categoryName, country, city, state,
      pay, skills: readSkills(input.skills), applicationUrl, applyOnZebron, deadlineMillis, status,
    },
  };
}

/**
 * When a listing closes on its own: 5 days after the deadline, else 60 days after it was posted.
 *
 * @param {number | null} deadlineMillis The deadline, or null.
 * @param {number} postedMillis When it was posted.
 * @return {number} The expiry, in milliseconds.
 */
export function companyJobExpiresAt(deadlineMillis: number | null, postedMillis: number): number {
  return deadlineMillis !== null ? deadlineMillis + DAYS_AFTER_DEADLINE * DAY_MS : postedMillis + DAYS_WITHOUT_DEADLINE * DAY_MS;
}

/**
 * Whether the company may change this job: it must be theirs, and not a
 * copy imported from another site (those follow their source).
 *
 * @param {Record<string, unknown> | undefined} job The stored job.
 * @param {string} organizationId The company's organization.
 * @return {boolean} True when they may change it.
 */
export function companyMayManage(job: Record<string, unknown> | undefined, organizationId: string): boolean {
  if (!job || job.organizationId !== organizationId) return false;
  return job.jobOrigin !== "external" && !job.source;
}
