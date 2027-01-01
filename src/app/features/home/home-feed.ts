import type { CountryCode, ResourceCountry } from '../../core/country/country';

/**
 * GET /api/home (src/server/home-feed.ts): the numbers and the newest lines
 * of the home page in one small answer, instead of some thirty Firestore
 * reads by each visitor. Dates are milliseconds.
 */
export interface HomeFeed {
  counts: { resources: number; jobs: number; bootcamps: number };
  resources: { id: string; slug: string; name: string; addedAt: number | null; free: boolean; online: boolean; country: ResourceCountry }[];
  jobs: { id: string; title: string; organization: string; place: string; remote: boolean; country: CountryCode }[];
  /** The next starting dates (YYYY-MM-DD), soonest first. */
  classes: { resourceId: string; slug: string; program: string; school: string; date: string }[];
}

export const HOME_FEED_URL = '/api/home';

/**
 * GET /api/home/cameroon: the numbers, employers and articles on /cm, counted by the
 * server from the lists it already keeps (/api/jobs/open, /api/directory),
 * so a phone no longer downloads every job and reads every resource and post.
 * null: that list could not be read just now.
 */
export interface CameroonFeed {
  jobs: number | null;
  resources: number | null;
  /** Most open jobs first. */
  employers: { name: string; count: number; organizationId?: string }[];
  /** The articles to read, for readers of each language (orderForFrontDoor); forCameroon: set for Cameroon. */
  posts: Record<'en' | 'fr', { id: string; title: string; forCameroon: boolean }[]>;
}

export const CAMEROON_FEED_URL = '/api/home/cameroon';
