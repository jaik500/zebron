/**
 * The professional part of a member's profile (communityProfiles/{uid}):
 * headline, experience, education, skills, languages, portfolio, interests,
 * what they are open to, and the Zebron certificates they choose to show.
 *
 * Plan: docs/PROFESSIONAL-NETWORK-PLAN.md, step 1a. Firestore rules check
 * the field types and list sizes (they can't look inside list items), so
 * everything is cleaned here before it is saved and again when it is read:
 * a document written by another client is never trusted as is.
 *
 * Kept free of Angular and Firebase imports so it can be unit-tested.
 */

export const PROFILE_LIMITS = {
  headline: 120,
  experience: 20,
  education: 10,
  skills: 50,
  skill: 50,
  languages: 10,
  portfolio: 12,
  interests: 20,
  interest: 50,
  credentials: 20,
  shortText: 100,
  description: 1000,
  portfolioDescription: 300,
  url: 500,
} as const;

/** What a member is open to (shown as chips; later used by search, phase 1c). */
export const OPEN_TO = ['jobs', 'freelance', 'partnerships', 'mentoring'] as const;
export type OpenTo = (typeof OPEN_TO)[number];

export const OPEN_TO_LABELS: Record<OpenTo, string> = {
  jobs: 'Job offers',
  freelance: 'Freelance work',
  partnerships: 'Business partnerships',
  mentoring: 'Mentoring',
};

export const LANGUAGE_LEVELS = ['basic', 'conversational', 'professional', 'fluent', 'native'] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];

export const LANGUAGE_LEVEL_LABELS: Record<LanguageLevel, string> = {
  basic: 'Basic',
  conversational: 'Conversational',
  professional: 'Professional',
  fluent: 'Fluent',
  native: 'Native',
};

/** A job held. Dates are "YYYY-MM"; no end date means current. */
export interface ExperienceItem {
  title: string;
  organization: string;
  place: string;
  start: string;
  end: string;
  description: string;
  /** Kept, but shown only to the member (not to other members). */
  hidden: boolean;
}

/** A school or training. Years are "YYYY". */
export interface EducationItem {
  school: string;
  degree: string;
  field: string;
  startYear: string;
  endYear: string;
  description: string;
  /** Kept, but shown only to the member (not to other members). */
  hidden: boolean;
}

export interface LanguageItem {
  name: string;
  level: LanguageLevel;
}

/** A piece of work to show: a link (http or https) and a short description. */
export interface PortfolioItem {
  title: string;
  url: string;
  description: string;
}

export interface ProfessionalProfile {
  headline: string;
  openTo: OpenTo[];
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string[];
  languages: LanguageItem[];
  portfolio: PortfolioItem[];
  interests: string[];
  /** Codes of Zebron certificates (certificates/{code}) the member shows. */
  credentials: string[];
  /** Left out of the people directory (/community/people) when true. */
  hiddenFromPeople: boolean;
  /** City, region and country not shown to other members (nor searchable) when true. */
  hideLocation: boolean;
}

/** The Firestore fields this file owns (also listed in firestore.rules). */
export const PROFESSIONAL_FIELDS: (keyof ProfessionalProfile)[] = [
  'headline',
  'openTo',
  'experience',
  'education',
  'skills',
  'languages',
  'portfolio',
  'interests',
  'credentials',
  'hiddenFromPeople',
  'hideLocation',
];

export function emptyProfessionalProfile(): ProfessionalProfile {
  return {
    headline: '',
    openTo: [],
    experience: [],
    education: [],
    skills: [],
    languages: [],
    portfolio: [],
    interests: [],
    credentials: [],
    hiddenFromPeople: false,
    hideLocation: false,
  };
}

export function emptyExperience(): ExperienceItem {
  return { title: '', organization: '', place: '', start: '', end: '', description: '', hidden: false };
}

export function emptyEducation(): EducationItem {
  return { school: '', degree: '', field: '', startYear: '', endYear: '', description: '', hidden: false };
}

export function emptyPortfolioItem(): PortfolioItem {
  return { title: '', url: '', description: '' };
}

// ---------------------------------------------------------------
// Cleaning
// ---------------------------------------------------------------

/** One line of text: trimmed, inner whitespace collapsed, cut to max. */
function line(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

/** Several lines: trimmed, at most two blank lines in a row, cut to max. */
function paragraph(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** "YYYY-MM" or ''. */
export function cleanMonth(value: unknown): string {
  const text = line(value, 7);
  const match = /^(\d{4})-(\d{2})$/.exec(text);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  return year >= 1950 && year <= 2100 && month >= 1 && month <= 12 ? text : '';
}

/** "YYYY" or ''. */
export function cleanYear(value: unknown): string {
  const text = line(value, 4);
  return /^\d{4}$/.test(text) && Number(text) >= 1950 && Number(text) <= 2100 ? text : '';
}

/** An http(s) address, or '' (never javascript:, data: or a relative link). */
export function safeLink(value: unknown): string {
  let text = line(value, PROFILE_LIMITS.url);
  if (!text) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
}

/** Distinct (ignoring case), non-empty, in the order given. */
function distinct(values: string[], max: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const key = value.toLocaleLowerCase();
    if (!value || seen.has(key)) continue;
    seen.add(key);
    result.push(value);
    if (result.length >= max) break;
  }
  return result;
}

/** A certificate code as Zebron prints it (ZB-7Q4K-M2XP), upper case. */
export function cleanCertificateCode(value: unknown): string {
  const text = line(value, 40).toUpperCase();
  return /^[A-Z0-9][A-Z0-9-]{3,39}$/.test(text) ? text : '';
}

/**
 * The professional fields from anything (a form, or a Firestore document
 * written by any client): right types, trimmed, within the limits, empty
 * items dropped.
 */
export function cleanProfessionalProfile(input: unknown): ProfessionalProfile {
  const data = record(input);

  const experience = list(data['experience'])
    .map(record)
    .map((item) => {
      const start = cleanMonth(item['start']);
      const end = cleanMonth(item['end']);
      return {
        title: line(item['title'], PROFILE_LIMITS.shortText),
        organization: line(item['organization'], PROFILE_LIMITS.shortText),
        place: line(item['place'], PROFILE_LIMITS.shortText),
        start,
        // An end before the start is dropped (read as "current").
        end: end && start && end < start ? '' : end,
        description: paragraph(item['description'], PROFILE_LIMITS.description),
        hidden: item['hidden'] === true,
      };
    })
    .filter((item) => item.title || item.organization)
    .slice(0, PROFILE_LIMITS.experience);

  const education = list(data['education'])
    .map(record)
    .map((item) => {
      const startYear = cleanYear(item['startYear']);
      const endYear = cleanYear(item['endYear']);
      return {
        school: line(item['school'], PROFILE_LIMITS.shortText),
        degree: line(item['degree'], PROFILE_LIMITS.shortText),
        field: line(item['field'], PROFILE_LIMITS.shortText),
        startYear,
        endYear: endYear && startYear && endYear < startYear ? '' : endYear,
        description: paragraph(item['description'], PROFILE_LIMITS.description),
        hidden: item['hidden'] === true,
      };
    })
    .filter((item) => item.school || item.degree)
    .slice(0, PROFILE_LIMITS.education);

  const languageNames = new Set<string>();
  const languages = list(data['languages'])
    .map(record)
    .map((item) => ({
      name: line(item['name'], 40),
      level: (LANGUAGE_LEVELS as readonly string[]).includes(item['level'] as string)
        ? (item['level'] as LanguageLevel)
        : 'conversational',
    }))
    .filter((item) => {
      const key = item.name.toLocaleLowerCase();
      if (!item.name || languageNames.has(key)) return false;
      languageNames.add(key);
      return true;
    })
    .slice(0, PROFILE_LIMITS.languages);

  const portfolio = list(data['portfolio'])
    .map(record)
    .map((item) => ({
      title: line(item['title'], PROFILE_LIMITS.shortText),
      url: safeLink(item['url']),
      description: paragraph(item['description'], PROFILE_LIMITS.portfolioDescription),
    }))
    .filter((item) => item.title && item.url)
    .slice(0, PROFILE_LIMITS.portfolio);

  return {
    headline: line(data['headline'], PROFILE_LIMITS.headline),
    openTo: OPEN_TO.filter((value) => list(data['openTo']).includes(value)),
    experience,
    education,
    skills: distinct(list(data['skills']).map((value) => line(value, PROFILE_LIMITS.skill)), PROFILE_LIMITS.skills),
    languages,
    portfolio,
    interests: distinct(list(data['interests']).map((value) => line(value, PROFILE_LIMITS.interest)), PROFILE_LIMITS.interests),
    credentials: distinct(list(data['credentials']).map(cleanCertificateCode), PROFILE_LIMITS.credentials),
    hiddenFromPeople: data['hiddenFromPeople'] === true,
    hideLocation: data['hideLocation'] === true,
  };
}

/** Skills or interests typed in one box, separated by commas or new lines. */
export function splitTags(text: string): string[] {
  return text
    .split(/[,\n;]/)
    .map((value) => value.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------
// Completeness
// ---------------------------------------------------------------

export interface CompletenessStep {
  key: 'photo' | 'headline' | 'about' | 'location' | 'experience' | 'education' | 'skills' | 'languages';
  label: string;
  done: boolean;
  /** Where it is edited: My Profile (/profile) or the professional profile editor. */
  link: '/profile' | '/community/profile/edit';
}

/** An About text counts once it has at least this many characters. */
export const ABOUT_MIN_LENGTH = 30;

/**
 * The profile's completeness: the share of these steps done, and the steps.
 * Photo, About (bio) and location are edited in My Profile; the rest in the
 * professional profile editor.
 */
export function profileCompleteness(
  profile: ProfessionalProfile,
  basics: { photoUrl?: string; bio?: string; city?: string; currentCountry?: string },
): { percent: number; steps: CompletenessStep[] } {
  const account = '/profile' as const;
  const editor = '/community/profile/edit' as const;
  const about = (basics.bio ?? '').trim();
  const steps: CompletenessStep[] = [
    { key: 'photo', label: 'Add a photo', done: !!basics.photoUrl, link: account },
    { key: 'headline', label: 'Write a headline', done: !!profile.headline, link: editor },
    {
      key: 'about',
      // A short About is saved but does not count yet: say so, not "missing".
      label: about ? 'Write a little more in About (at least 30 characters)' : 'Say who you are (About)',
      done: about.length >= ABOUT_MIN_LENGTH,
      link: account,
    },
    { key: 'location', label: 'Add your city and country', done: !!basics.city && !!basics.currentCountry, link: account },
    { key: 'experience', label: 'Add your experience', done: profile.experience.length > 0, link: editor },
    { key: 'education', label: 'Add your education', done: profile.education.length > 0, link: editor },
    { key: 'skills', label: 'Add at least 3 skills', done: profile.skills.length >= 3, link: editor },
    { key: 'languages', label: 'Add the languages you speak', done: profile.languages.length > 0, link: editor },
  ];
  const done = steps.filter((step) => step.done).length;
  return { percent: Math.round((done / steps.length) * 100), steps };
}

// ---------------------------------------------------------------
// Display
// ---------------------------------------------------------------

/** "Mar 2024", in the reader's language. */
export function formatMonth(value: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return '';
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date);
}

/** Newest first: current jobs, then by end, then by start. */
export function sortExperience(items: ExperienceItem[]): ExperienceItem[] {
  const key = (item: ExperienceItem) => `${item.end ? item.end : '9999-99'}|${item.start}`;
  return [...items].sort((a, b) => key(b).localeCompare(key(a)));
}

/** Newest first. */
export function sortEducation(items: EducationItem[]): EducationItem[] {
  const key = (item: EducationItem) => `${item.endYear || '9999'}|${item.startYear}`;
  return [...items].sort((a, b) => key(b).localeCompare(key(a)));
}
