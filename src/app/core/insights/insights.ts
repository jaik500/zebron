/**
 * Management dashboard (Admin → Management dashboard, /admin/insights):
 * anonymous visit counts and speed, shared by the browser (InsightsService),
 * the server (src/server.ts, src/server/insights-collector.ts) and the page.
 *
 * Privacy: a beacon holds no account, no identifier and no address. The
 * browser keeps only the date of its last visit (localStorage) to say "first
 * visit today / this week / this month"; that date never leaves the device.
 * The server looks up the country of the network address and forgets the
 * address; it adds beacons up in memory and writes one daily rollup document
 * (insightsDaily/{yyyy-mm-dd}) at most once a minute per server instance.
 */

import { customDates } from '../../shared/dashboards/page-filters';
import { VITALS_METRICS, VITALS_THRESHOLDS, VitalsMetric, VitalsRecord, routeGroup } from '../performance/web-vitals';

export const INSIGHTS_ENDPOINT = '/api/insights';
export const INSIGHTS_ADMIN_ENDPOINT = '/api/admin/insights';
export const INSIGHTS_COLLECTION = 'insightsDaily';

/** US, Cameroon, or anywhere else (or unknown). */
export const INSIGHTS_COUNTRIES = ['US', 'CM', 'OT'] as const;
export type InsightsCountry = (typeof INSIGHTS_COUNTRIES)[number];
export type InsightsCountryFilter = 'all' | 'US' | 'CM';

export const INSIGHTS_DEVICES = ['phone', 'tablet', 'computer'] as const;
export type InsightsDevice = (typeof INSIGHTS_DEVICES)[number];

/** Periods ending today, in days: 1 day, 7, 30 and 90 days, 6 and 12 months. */
export const INSIGHTS_RANGES = [1, 7, 30, 90, 180, 365] as const;
/** Custom dates: not before Zebron's first records, at most a year. */
export const INSIGHTS_DATES = { min: '2024-01-01', maxDays: 366 } as const;
/** No visit was counted before this day (the counter's first release was 22 December 2026): earlier days are not read. */
export const INSIGHTS_SINCE = '2026-12-22';

/** Most page views one beacon may carry. */
export const INSIGHTS_MAX_VIEWS = 40;

// ---------------------------------------------------------------------------
// Applications and items
// ---------------------------------------------------------------------------

export const INSIGHTS_APPS = [
  { key: 'home', label: 'Home page' },
  { key: 'jobs', label: 'Jobs' },
  { key: 'learning', label: 'Courses and learning' },
  { key: 'test-center', label: 'Test Center' },
  { key: 'community', label: 'RondConnect' },
  { key: 'resources', label: 'Resources' },
  { key: 'market', label: 'Market and services' },
  { key: 'companies', label: 'Company pages' },
  { key: 'blog', label: 'Blog' },
  { key: 'appointments', label: 'Appointments' },
  { key: 'kids', label: 'Zebron Kids' },
  { key: 'help', label: 'Knowledge Center and support' },
  { key: 'tax', label: 'Tax & Pay calculator' },
  { key: 'organizations', label: 'Organizations' },
  { key: 'account', label: 'Sign-in and profile' },
  { key: 'admin', label: 'Platform admin' },
  { key: 'other', label: 'Other pages' },
] as const;
export type InsightsApp = (typeof INSIGHTS_APPS)[number]['key'];
const APP_KEYS: readonly string[] = INSIGHTS_APPS.map((app) => app.key);

/** First path segment → application. */
const APP_OF_SEGMENT: Record<string, InsightsApp> = {
  jobs: 'jobs',
  courses: 'learning', catalog: 'learning', learning: 'learning', certifications: 'learning', certificates: 'learning',
  verify: 'learning', careers: 'learning', skills: 'learning', 'coding-lab': 'learning', documents: 'learning',
  bootcamps: 'learning', learners: 'learning',
  'test-center': 'test-center', quizzes: 'test-center', 'quiz-details': 'test-center', practice: 'test-center', results: 'test-center',
  community: 'community', rewards: 'community', notifications: 'community',
  resources: 'resources',
  market: 'market', services: 'market',
  companies: 'companies',
  blog: 'blog', write: 'blog',
  book: 'appointments',
  kids: 'kids', games: 'kids', jeux: 'kids',
  knowledge: 'help', support: 'help', faq: 'help', contact: 'help', articles: 'help',
  'tax-calculator': 'tax',
  partner: 'organizations', organization: 'organizations', organizations: 'organizations', join: 'organizations', t: 'organizations', pricing: 'organizations',
  login: 'account', register: 'account', profile: 'account', settings: 'account',
  admin: 'admin', manage: 'admin',
  cameroon: 'home', cameroun: 'home',
};

export const INSIGHTS_ITEM_KINDS = ['job', 'course', 'resource', 'blog', 'market', 'company'] as const;
export type InsightsItemKind = (typeof INSIGHTS_ITEM_KINDS)[number];

/** Which item a page shows, by its first path segment. */
const ITEM_OF_SEGMENT: Record<string, InsightsItemKind> = {
  jobs: 'job',
  courses: 'course',
  resources: 'resource',
  blog: 'blog',
  market: 'market',
  companies: 'company',
};

const ITEM_ID = /^[A-Za-z0-9_-]{2,100}$/;

function segments(path: string): string[] {
  return (path.split(/[?#]/)[0] ?? '').split('/').filter(Boolean);
}

/** The application a page belongs to. */
export function applicationOf(path: string): InsightsApp {
  const parts = segments(path).map((part) => part.toLowerCase());
  const [first = '', second = ''] = parts;
  if (!first) return 'home';
  if (first === 'find') return second === 'training' ? 'learning' : 'jobs';
  if (first === 'cm') {
    if (second === 'jeux') return 'kids';
    if (second === 'resources' || second === 'ressources') return 'resources';
    return 'home';
  }
  return APP_OF_SEGMENT[first] ?? 'other';
}

/** A page name (catalog, mine, …) rather than an id or a slug. */
function isPageName(segment: string): boolean {
  return /^[a-z]+$/.test(segment) && segment.length < 16;
}

/** The job, course, resource, blog post, Market item or company a page shows, if any. */
export function itemOf(path: string): { kind: InsightsItemKind; id: string } | null {
  const [first = '', second = ''] = segments(path);
  const kind = ITEM_OF_SEGMENT[first.toLowerCase()];
  if (!kind || !second || isPageName(second)) return null;
  let id = second;
  try {
    id = decodeURIComponent(second);
  } catch {
    return null;
  }
  return ITEM_ID.test(id) ? { kind, id } : null;
}

// ---------------------------------------------------------------------------
// Channels (where a visit comes from) and landing pages
// ---------------------------------------------------------------------------

export const INSIGHTS_CHANNELS = [
  { key: 'search', label: 'Search engines' },
  { key: 'facebook', label: 'Facebook and Instagram' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'email', label: 'Email' },
  { key: 'other', label: 'Other websites' },
  { key: 'direct', label: 'Direct or typed' },
] as const;
export type InsightsChannel = (typeof INSIGHTS_CHANNELS)[number]['key'];
const CHANNEL_KEYS: readonly string[] = INSIGHTS_CHANNELS.map((channel) => channel.key);

const CHANNEL_WORDS: [RegExp, InsightsChannel][] = [
  [/^(google|bing|yahoo|duckduckgo|ecosia|baidu|yandex|qwant|search|googlequicksearchbox)/, 'search'],
  [/^(facebook|fb|instagram|ig|meta|katana|messenger)/, 'facebook'],
  [/^(whatsapp|wa)$|^whatsapp/, 'whatsapp'],
  [/^(linkedin|lnkd)/, 'linkedin'],
  [/^(email|e-mail|mail|newsletter|gmail|outlook|gm)$|^(newsletter|mail)/, 'email'],
];

function channelOfWord(word: string): InsightsChannel | null {
  const clean = word.toLowerCase().replace(/^www\./, '').replace(/^(m|l|lm|web|mobile)\./, '');
  for (const [pattern, channel] of CHANNEL_WORDS) if (pattern.test(clean)) return channel;
  return null;
}

/**
 * Where a visit comes from, reduced to a channel name: utm_source first, then
 * the referrer's domain (android-app:// referrers name the app). Only the
 * channel is kept, never the address.
 */
export function channelOf(referrer: string, search: string, ownHost: string): InsightsChannel {
  const utm = /[?&]utm_source=([^&#]*)/i.exec(search)?.[1];
  if (utm) {
    let word = utm;
    try {
      word = decodeURIComponent(utm);
    } catch {
      // keep it as sent
    }
    return channelOfWord(word) ?? 'other';
  }
  if (!referrer) return 'direct';
  let host = '';
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return 'other';
  }
  if (!host) return 'other';
  if (host === ownHost.toLowerCase()) return 'direct';
  if (referrer.startsWith('android-app://')) {
    const app = host.split('.');
    return channelOfWord(app[app.length - 1] ?? '') ?? channelOfWord(app[1] ?? '') ?? 'other';
  }
  if (/(^|\.)(t\.co|x\.com|twitter\.com)$/.test(host)) return 'other';
  if (/(^|\.)(wa\.me)$/.test(host)) return 'whatsapp';
  if (/(^|\.)(lnkd\.in)$/.test(host)) return 'linkedin';
  if (/(^|\.)(fb\.me|fb\.com)$/.test(host)) return 'facebook';
  if (/(^|\.)(mail\.google\.com|outlook\.live\.com|outlook\.office\.com|mail\.yahoo\.com)$/.test(host)) return 'email';
  const parts = host.replace(/^www\./, '').split('.');
  return channelOfWord(parts.length > 2 && parts[0].length <= 3 ? parts[1] : parts[0]) ?? 'other';
}

const LANDING = /^\/[a-z0-9/:]{0,60}$/;

/** The landing page of a visit: its route group (no ids), as sent in a beacon. */
export function landingOf(path: string): string {
  return routeGroup(path);
}

/** Map key for a landing page (Firestore field names: no slashes). */
export function landingKey(page: string): string {
  return page.split('/').join('~');
}

export function landingPage(key: string): string {
  return key.split('~').join('/');
}

// ---------------------------------------------------------------------------
// Beacons
// ---------------------------------------------------------------------------

export interface InsightsView {
  a: InsightsApp;
  k?: InsightsItemKind;
  id?: string;
}

/**
 * What the browser sends (`POST /api/insights`), at most once each time the
 * page is hidden. `v` is present on the first beacon of a visit: letters
 * n (new device: no earlier visit stored), d (first visit today), w (none in
 * the 7 days before), m (none in 30), q (none in 90). `s` says the same about
 * signed-in visits (d, w, m, q), with no account named.
 */
export interface InsightsBeacon {
  dv: InsightsDevice;
  v?: string;
  s?: string;
  /** The visit is in the installed app (with `v`). */
  i?: boolean;
  /** Channel of the visit (with `v`). */
  ch?: InsightsChannel;
  /** Landing page route group (with `v`), e.g. /jobs/:id. */
  e?: string;
  p: InsightsView[];
}

/** The letters a freshness string may hold, in order. */
const VISIT_FLAGS = /^n?d?w?m?q?$/;
const MEMBER_FLAGS = /^d?w?m?q?$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Checks a beacon sent by a browser; null when anything is off. */
export function cleanInsightsBeacon(input: unknown): InsightsBeacon | null {
  if (!isObject(input)) return null;
  const { dv, v, s, i, p, ch, e } = input;
  if (ch !== undefined && (v === undefined || typeof ch !== 'string' || !CHANNEL_KEYS.includes(ch))) return null;
  if (e !== undefined && (v === undefined || typeof e !== 'string' || !LANDING.test(e))) return null;
  if (typeof dv !== 'string' || !(INSIGHTS_DEVICES as readonly string[]).includes(dv)) return null;
  if (v !== undefined && (typeof v !== 'string' || !VISIT_FLAGS.test(v))) return null;
  if (s !== undefined && (typeof s !== 'string' || !s || !MEMBER_FLAGS.test(s))) return null;
  if (i !== undefined && typeof i !== 'boolean') return null;
  if (!Array.isArray(p) || p.length > INSIGHTS_MAX_VIEWS) return null;
  const views: InsightsView[] = [];
  for (const view of p) {
    if (!isObject(view) || typeof view['a'] !== 'string' || !APP_KEYS.includes(view['a'])) return null;
    const clean: InsightsView = { a: view['a'] as InsightsApp };
    if (view['k'] !== undefined || view['id'] !== undefined) {
      if (typeof view['k'] !== 'string' || !(INSIGHTS_ITEM_KINDS as readonly string[]).includes(view['k'])) return null;
      if (typeof view['id'] !== 'string' || !ITEM_ID.test(view['id'])) return null;
      clean.k = view['k'] as InsightsItemKind;
      clean.id = view['id'];
    }
    views.push(clean);
  }
  if (v === undefined && s === undefined && !views.length) return null;
  const beacon: InsightsBeacon = { dv: dv as InsightsDevice, p: views };
  if (v !== undefined) beacon.v = v;
  if (s !== undefined) beacon.s = s;
  if (i) beacon.i = true;
  if (ch !== undefined) beacon.ch = ch as InsightsChannel;
  if (e !== undefined) beacon.e = e as string;
  return beacon;
}

/** Robots, crawlers, link previews and automated browsers. */
export const ROBOT_USER_AGENT =
  /bot|crawl|spider|slurp|mediapartners|google-inspectiontool|googleother|feedfetcher|lighthouse|pagespeed|headlesschrome|phantomjs|puppeteer|playwright|selenium|bingpreview|yandex|baidu|duckduck|facebookexternalhit|facebot|meta-externalagent|linkedin|whatsapp|telegram|discord|slack|embedly|curl\/|wget\/|python-requests|axios\/|node-fetch|go-http-client|okhttp|java\//i;

export function isRobotUserAgent(userAgent: string | null | undefined): boolean {
  return !userAgent || ROBOT_USER_AGENT.test(userAgent);
}

// ---------------------------------------------------------------------------
// Visit freshness (browser side, with the stored date of the last visit)
// ---------------------------------------------------------------------------

/** yyyy-mm-dd in UTC. */
export function utcDay(at: number | Date = Date.now()): string {
  return new Date(at).toISOString().slice(0, 10);
}

function dayNumber(day: string): number {
  return Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
}

/**
 * d/w/m/q letters for a visit today, given the day of the previous one
 * (null: none stored). Empty when the device already visited today.
 */
export function freshness(previousDay: string | null, today: string): string {
  if (previousDay === today) return '';
  const gap = previousDay && /^\d{4}-\d{2}-\d{2}$/.test(previousDay) ? dayNumber(today) - dayNumber(previousDay) : Infinity;
  if (!(gap > 0)) return '';
  return 'd' + (gap > 7 ? 'w' : '') + (gap > 30 ? 'm' : '') + (gap > 90 ? 'q' : '');
}

// ---------------------------------------------------------------------------
// Speed histograms (p75 from bucket counts; Google's thresholds are edges)
// ---------------------------------------------------------------------------

/** Upper edges of the buckets; a last bucket holds everything above. */
export const VITALS_BUCKETS: Record<VitalsMetric, readonly number[]> = {
  LCP: [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 8000, 10000, 15000, 20000],
  FCP: [300, 600, 900, 1200, 1500, 1800, 2200, 2600, 3000, 4000, 5000, 7000, 10000],
  INP: [50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 2000],
  CLS: [0.02, 0.05, 0.075, 0.1, 0.15, 0.2, 0.25, 0.4, 0.6, 1],
  TTFB: [100, 200, 300, 400, 600, 800, 1000, 1200, 1500, 1800, 2500, 4000],
};

/** Bucket counts: key `b<index>`. */
export type Histogram = Record<string, number>;

export function bucketOf(metric: VitalsMetric, value: number): number {
  const edges = VITALS_BUCKETS[metric];
  const index = edges.findIndex((edge) => value <= edge);
  return index === -1 ? edges.length : index;
}

export function histogramTotal(histogram: Histogram | undefined): number {
  return Object.values(histogram ?? {}).reduce((sum, count) => sum + (Number(count) || 0), 0);
}

/** 75th percentile estimated from the buckets (linear inside a bucket); null when empty. */
export function histogramP75(metric: VitalsMetric, histogram: Histogram | undefined): number | null {
  const total = histogramTotal(histogram);
  if (!total || !histogram) return null;
  const edges = VITALS_BUCKETS[metric];
  const rank = total * 0.75;
  let seen = 0;
  for (let index = 0; index <= edges.length; index++) {
    const count = Number(histogram[`b${index}`]) || 0;
    if (!count) continue;
    if (seen + count >= rank) {
      const lower = index === 0 ? 0 : edges[index - 1];
      if (index === edges.length) return lower;
      const upper = edges[index];
      const value = lower + ((rank - seen) / count) * (upper - lower);
      return metric === 'CLS' ? Math.round(value * 1000) / 1000 : Math.round(value);
    }
    seen += count;
  }
  return null;
}

/** Share (0–1) of measurements within Google's "good" threshold; null when empty. */
export function histogramGoodShare(metric: VitalsMetric, histogram: Histogram | undefined): number | null {
  const total = histogramTotal(histogram);
  if (!total || !histogram) return null;
  const edges = VITALS_BUCKETS[metric];
  const good = VITALS_THRESHOLDS[metric][0];
  let count = 0;
  edges.forEach((edge, index) => {
    if (edge <= good) count += Number(histogram[`b${index}`]) || 0;
  });
  return count / total;
}

// ---------------------------------------------------------------------------
// Daily counters (one map per country in insightsDaily/{day}.d)
// ---------------------------------------------------------------------------

type Letters = Partial<Record<'d' | 'w' | 'm' | 'q', number>>;

export interface VitalsCounters {
  /** Page loads measured. */
  n?: number;
  /** Page loads whose LCP, INP and CLS (those measured) were all good. */
  good?: number;
  h?: Partial<Record<VitalsMetric, { all?: Histogram; app?: Record<string, Histogram>; conn?: Record<string, Histogram> }>>;
}

export interface InsightsCounters {
  visits?: number;
  views?: number;
  /** Visits from a device with no earlier visit stored. */
  new?: number;
  /** Visits in the installed app. */
  installed?: number;
  /** First visits of a device today / for 7 / 30 / 90 days. */
  u?: Letters;
  /** The same for signed-in visits (active members). */
  s?: Letters;
  /** Visits by device type. */
  dev?: Partial<Record<InsightsDevice, number>>;
  /** Visits by channel. */
  ch?: Record<string, number>;
  /** Visits by landing page (keys: landingKey). */
  land?: Record<string, number>;
  /** Page views by application. */
  app?: Record<string, number>;
  /** Page views by item: item.job.{id}. */
  item?: Partial<Record<InsightsItemKind, Record<string, number>>>;
  vit?: VitalsCounters;
}

function bump(target: Record<string, unknown>, key: string, by = 1): void {
  target[key] = (Number(target[key]) || 0) + by;
}

function child<T extends object>(target: Record<string, unknown>, key: string): T {
  const existing = target[key];
  if (isObject(existing)) return existing as T;
  const created = {} as T;
  target[key] = created;
  return created;
}

function addLetters(target: Record<string, unknown>, key: string, letters: string): void {
  if (!letters) return;
  const map = child<Record<string, unknown>>(target, key);
  for (const letter of letters) if ('dwmq'.includes(letter)) bump(map, letter);
}

/** Adds one beacon to a country's counters. */
export function addBeacon(counters: InsightsCounters, beacon: InsightsBeacon): void {
  const target = counters as Record<string, unknown>;
  if (beacon.v !== undefined) {
    bump(target, 'visits');
    if (beacon.v.includes('n')) bump(target, 'new');
    if (beacon.i) bump(target, 'installed');
    bump(child(target, 'dev'), beacon.dv);
    addLetters(target, 'u', beacon.v.replace('n', ''));
    if (beacon.ch) bump(child(target, 'ch'), beacon.ch);
    if (beacon.e) bump(child(target, 'land'), landingKey(beacon.e));
  }
  if (beacon.s) addLetters(target, 's', beacon.s);
  if (beacon.p.length) {
    bump(target, 'views', beacon.p.length);
    const apps = child<Record<string, unknown>>(target, 'app');
    for (const view of beacon.p) {
      bump(apps, view.a);
      if (view.k && view.id) bump(child(child(target, 'item'), view.k), view.id);
    }
  }
}

const CORE_METRICS: readonly VitalsMetric[] = ['LCP', 'INP', 'CLS'];

/**
 * Adds a speed record. `alreadyCounted` lists metrics of the same page load
 * counted from an earlier record (a page reports again when hidden twice):
 * those are skipped, and the load itself is counted only the first time.
 */
export function addVitals(counters: InsightsCounters, record: VitalsRecord, alreadyCounted: ReadonlySet<string> = new Set()): void {
  const vit = child<Record<string, unknown>>(counters as Record<string, unknown>, 'vit');
  const app = applicationOf(record.r);
  if (!alreadyCounted.size) {
    bump(vit, 'n');
    const core = CORE_METRICS.filter((metric) => record.m[metric] !== undefined);
    if (core.length && core.every((metric) => (record.m[metric] as number) <= VITALS_THRESHOLDS[metric][0])) bump(vit, 'good');
  }
  const histograms = child<Record<string, unknown>>(vit, 'h');
  for (const metric of VITALS_METRICS) {
    const value = record.m[metric];
    if (value === undefined || alreadyCounted.has(metric)) continue;
    const bucket = `b${bucketOf(metric, value)}`;
    const forMetric = child<Record<string, unknown>>(histograms, metric);
    bump(child(forMetric, 'all'), bucket);
    bump(child(child(forMetric, 'app'), app), bucket);
    bump(child(child(forMetric, 'conn'), record.n), bucket);
  }
}

/** Adds every number of `source` into `target` (deep). */
export function mergeCounters<T extends object>(target: T, source: unknown): T {
  if (!isObject(source)) return target;
  const into = target as Record<string, unknown>;
  for (const [key, value] of Object.entries(source)) {
    if (typeof value === 'number' && Number.isFinite(value)) bump(into, key, value);
    else if (isObject(value)) mergeCounters(child(into, key), value);
  }
  return target;
}

/** The same tree with every number turned into `increment(number)`. */
export function incrementTree(tree: object, increment: (by: number) => unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === 'number') {
      if (value) out[key] = increment(value);
    } else if (isObject(value)) {
      const inner = incrementTree(value, increment);
      if (Object.keys(inner).length) out[key] = inner;
    }
  }
  return out;
}

/** Keeps the `max` biggest entries of a count map. */
export function topEntries(map: Record<string, number> | undefined, max: number): [string, number][] {
  return Object.entries(map ?? {})
    .filter(([, count]) => typeof count === 'number' && count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max);
}

/** Pending counters of one server instance: day → country → counters. */
export class InsightsBuffer {
  private days = new Map<string, Map<InsightsCountry, InsightsCounters>>();

  counters(day: string, country: InsightsCountry): InsightsCounters {
    let countries = this.days.get(day);
    if (!countries) this.days.set(day, (countries = new Map()));
    let counters = countries.get(country);
    if (!counters) countries.set(country, (counters = {}));
    return counters;
  }

  get empty(): boolean {
    return this.days.size === 0;
  }

  /** Everything pending, then empty. Items are capped per kind to keep the documents small. */
  take(maxItemsPerKind = 200): { day: string; d: Partial<Record<InsightsCountry, InsightsCounters>> }[] {
    const out = [...this.days.entries()].map(([day, countries]) => {
      const d: Partial<Record<InsightsCountry, InsightsCounters>> = {};
      for (const [country, counters] of countries) {
        if (counters.land) counters.land = Object.fromEntries(topEntries(counters.land, maxItemsPerKind));
        if (counters.item) {
          for (const kind of Object.keys(counters.item) as InsightsItemKind[]) {
            counters.item[kind] = Object.fromEntries(topEntries(counters.item[kind], maxItemsPerKind));
          }
        }
        d[country] = counters;
      }
      return { day, d };
    });
    this.days = new Map();
    return out;
  }

  /** Puts counters back after a failed write. */
  restore(entries: { day: string; d: Partial<Record<InsightsCountry, InsightsCounters>> }[]): void {
    for (const { day, d } of entries) {
      for (const [country, counters] of Object.entries(d)) mergeCounters(this.counters(day, country as InsightsCountry), counters);
    }
  }
}

// ---------------------------------------------------------------------------
// The report shown on the page
// ---------------------------------------------------------------------------

/** One insightsDaily document: `d` holds a counters map per country. */
export interface InsightsDayDoc {
  day: string;
  d?: Partial<Record<InsightsCountry, InsightsCounters>>;
}

export interface InsightsDailyRow {
  day: string;
  visits: number;
  views: number;
  visitors: number;
  newVisitors: number;
  members: number;
}

export interface InsightsSpeedRow {
  key: string;
  label: string;
  /** Measurements of LCP (the most common metric), to judge how reliable a row is. */
  samples: number;
  p75: Partial<Record<VitalsMetric, number | null>>;
}

export interface InsightsCompareTotals {
  visits: number;
  views: number;
  visitors: number;
  members: number;
  newVisitors: number;
  signUps?: number | null;
  jobApplications?: number | null;
  enrolments?: number | null;
}

export interface InsightsMonth {
  /** yyyy-mm */
  month: string;
  visits: number;
  visitors: number;
  signUps: number | null;
  jobApplications: number | null;
  enrolments: number | null;
}

export interface InsightsOutcomes {
  signUps: number | null;
  jobApplications: number | null;
  enrolments: number | null;
  completions: number | null;
  examsTaken: number | null;
  examsPassed: number | null;
  organizations: number | null;
}

export interface InsightsReport {
  range: number;
  country: InsightsCountryFilter;
  from: string;
  to: string;
  generatedAt: number;
  daily: InsightsDailyRow[];
  totals: {
    visits: number;
    views: number;
    /** Unique devices in the range (estimate). */
    visitors: number;
    visitorsPerDay: number;
    newVisitors: number;
    returningVisitors: number;
    /** Devices with a signed-in visit in the range (estimate of active members). */
    members: number;
    membersPerDay: number;
    installedVisits: number;
    viewsPerVisit: number;
  };
  /** Visits by channel, most first. */
  channels: { key: string; label: string; visits: number }[];
  /** The 10 most common landing pages. */
  landing: { page: string; visits: number }[];
  /** The same totals for the period before and for the same days a year earlier (null: no data). */
  compare?: { previous: InsightsCompareTotals | null; lastYear: InsightsCompareTotals | null };
  /** Visits by country (only when the filter is all). */
  countries: Partial<Record<InsightsCountry, number>>;
  devices: Partial<Record<InsightsDevice, number>>;
  apps: { key: string; label: string; views: number }[];
  top: Partial<Record<InsightsItemKind, { id: string; views: number; name?: string }[]>>;
  speed: {
    measured: number;
    goodVisitShare: number | null;
    metrics: { metric: VitalsMetric; p75: number | null; goodShare: number | null; samples: number; rating: VitalsRating | null }[];
    byApp: InsightsSpeedRow[];
    byConnection: InsightsSpeedRow[];
  };
  outcomes?: InsightsOutcomes;
}

export type VitalsRating = 'good' | 'needs-improvement' | 'poor';

export function rateP75(metric: VitalsMetric, value: number | null): VitalsRating | null {
  if (value === null) return null;
  const [good, poor] = VITALS_THRESHOLDS[metric];
  return value <= good ? 'good' : value <= poor ? 'needs-improvement' : 'poor';
}

/** The days of a range ending today (oldest first). */
export function rangeDays(range: number, today = utcDay()): string[] {
  const end = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: range }, (_, index) => utcDay(end - (range - 1 - index) * 86_400_000));
}

/** Which freshness letter gives unique devices for a range. */
function rangeLetter(range: number): 'd' | 'w' | 'm' | 'q' {
  return range <= 1 ? 'd' : range <= 7 ? 'w' : range <= 30 ? 'm' : 'q';
}

const CONNECTION_LABELS: Record<string, string> = {
  '4g': '4G or faster',
  '3g': '3G',
  '2g': '2G',
  'slow-2g': 'Slow 2G',
  unknown: 'Unknown (Safari, Firefox)',
};

function speedRows(
  histograms: Partial<Record<VitalsMetric, Record<string, Histogram>>>,
  labels: (key: string) => string,
): InsightsSpeedRow[] {
  const keys = new Set<string>();
  for (const metric of VITALS_METRICS) for (const key of Object.keys(histograms[metric] ?? {})) keys.add(key);
  return [...keys]
    .map((key) => {
      const p75: Partial<Record<VitalsMetric, number | null>> = {};
      for (const metric of VITALS_METRICS) p75[metric] = histogramP75(metric, histograms[metric]?.[key]);
      const samples = Math.max(...VITALS_METRICS.map((metric) => histogramTotal(histograms[metric]?.[key])));
      return { key, label: labels(key), samples, p75 };
    })
    .filter((row) => row.samples > 0)
    .sort((a, b) => b.samples - a.samples);
}

/** Adds the day documents up into the report for one range and country filter. */
export function buildInsightsReport(
  docs: readonly InsightsDayDoc[],
  range: number,
  country: InsightsCountryFilter,
  today = utcDay(),
): InsightsReport {
  const days = rangeDays(range, today);
  const byDay = new Map(docs.map((doc) => [doc.day, doc]));
  const countriesOf = (doc: InsightsDayDoc | undefined): InsightsCounters[] => {
    if (!doc?.d) return [];
    return country === 'all' ? INSIGHTS_COUNTRIES.map((code) => doc.d?.[code]).filter((c): c is InsightsCounters => !!c) : doc.d[country] ? [doc.d[country] as InsightsCounters] : [];
  };

  const total: InsightsCounters = {};
  const countries: Partial<Record<InsightsCountry, number>> = {};
  const daily: InsightsDailyRow[] = days.map((day) => {
    const doc = byDay.get(day);
    const sum: InsightsCounters = {};
    for (const counters of countriesOf(doc)) mergeCounters(sum, counters);
    mergeCounters(total, sum);
    if (country === 'all' && doc?.d) {
      for (const code of INSIGHTS_COUNTRIES) {
        const visits = doc.d[code]?.visits ?? 0;
        if (visits) countries[code] = (countries[code] ?? 0) + visits;
      }
    }
    return {
      day,
      visits: sum.visits ?? 0,
      views: sum.views ?? 0,
      visitors: sum.u?.d ?? 0,
      newVisitors: sum.new ?? 0,
      members: sum.s?.d ?? 0,
    };
  });

  const letter = rangeLetter(range);
  const visitors = total.u?.[letter] ?? 0;
  const newVisitors = total.new ?? 0;
  const members = total.s?.[letter] ?? 0;
  const visits = total.visits ?? 0;
  const views = total.views ?? 0;

  const apps = INSIGHTS_APPS.map((app) => ({ key: app.key, label: app.label, views: total.app?.[app.key] ?? 0 }))
    .filter((app) => app.views > 0)
    .sort((a, b) => b.views - a.views);

  const channels = INSIGHTS_CHANNELS.map((channel) => ({ key: channel.key, label: channel.label, visits: total.ch?.[channel.key] ?? 0 }))
    .filter((channel) => channel.visits > 0)
    .sort((a, b) => b.visits - a.visits);
  const landing = topEntries(total.land, 10).map(([key, count]) => ({ page: landingPage(key), visits: count }));

  const top: InsightsReport['top'] = {};
  for (const kind of INSIGHTS_ITEM_KINDS) {
    const entries = topEntries(total.item?.[kind], 10);
    if (entries.length) top[kind] = entries.map(([id, count]) => ({ id, views: count }));
  }

  const h = total.vit?.h ?? {};
  const metrics = VITALS_METRICS.map((metric) => {
    const all = h[metric]?.all;
    const p75 = histogramP75(metric, all);
    return { metric, p75, goodShare: histogramGoodShare(metric, all), samples: histogramTotal(all), rating: rateP75(metric, p75) };
  });
  const pick = (part: 'app' | 'conn') =>
    Object.fromEntries(VITALS_METRICS.map((metric) => [metric, h[metric]?.[part] ?? {}])) as Partial<Record<VitalsMetric, Record<string, Histogram>>>;
  const appLabel = (key: string) => INSIGHTS_APPS.find((app) => app.key === key)?.label ?? key;
  const measured = total.vit?.n ?? 0;

  return {
    range,
    country,
    from: days[0],
    to: days[days.length - 1],
    generatedAt: Date.now(),
    daily,
    totals: {
      visits,
      views,
      visitors,
      visitorsPerDay: Math.round(daily.reduce((sum, row) => sum + row.visitors, 0) / days.length),
      newVisitors,
      returningVisitors: Math.max(0, visitors - newVisitors),
      members,
      membersPerDay: Math.round(daily.reduce((sum, row) => sum + row.members, 0) / days.length),
      installedVisits: total.installed ?? 0,
      viewsPerVisit: visits ? Math.round((views / visits) * 10) / 10 : 0,
    },
    channels,
    landing,
    countries,
    devices: total.dev ?? {},
    apps,
    top,
    speed: {
      measured,
      goodVisitShare: measured ? (total.vit?.good ?? 0) / measured : null,
      metrics,
      byApp: speedRows(pick('app'), appLabel),
      byConnection: speedRows(pick('conn'), (key) => CONNECTION_LABELS[key] ?? key),
    },
  };
}


/** The totals compared on KPI cards; null when the days hold no data at all. */
export function compareTotals(report: InsightsReport): InsightsCompareTotals | null {
  const t = report.totals;
  if (!t.visits && !t.views) return null;
  return { visits: t.visits, views: t.views, visitors: t.visitors, members: t.members, newVisitors: t.newVisitors };
}

/** Change from `before` to `now` (0.25 = +25%); null when there is nothing to compare with. */
export function change(now: number | null | undefined, before: number | null | undefined): number | null {
  if (now === null || now === undefined || !before) return null;
  return (now - before) / before;
}

/** The last `count` months (yyyy-mm, oldest first) ending with today's month. */
export function lastMonths(count: number, today = utcDay()): string[] {
  const [year, month] = today.split('-').map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - 1 - index), 1));
    return date.toISOString().slice(0, 7);
  });
}

/** Every day of a month (yyyy-mm), up to today. */
export function monthDays(month: string, today = utcDay()): string[] {
  const [year, m] = month.split('-').map(Number);
  const days: string[] = [];
  for (let day = 1; day <= 31; day++) {
    const date = new Date(Date.UTC(year, m - 1, day));
    if (date.getUTCMonth() !== m - 1) break;
    const key = date.toISOString().slice(0, 10);
    if (key > today) break;
    days.push(key);
  }
  return days;
}

/** Visits and monthly unique visitors (letter m) of one month from its day documents. */
export function monthTotals(docs: readonly InsightsDayDoc[], country: InsightsCountryFilter): { visits: number; visitors: number } {
  const sum: InsightsCounters = {};
  for (const doc of docs) {
    for (const code of INSIGHTS_COUNTRIES) {
      if (country !== 'all' && code !== country) continue;
      mergeCounters(sum, doc.d?.[code]);
    }
  }
  return { visits: sum.visits ?? 0, visitors: sum.u?.m ?? 0 };
}

/** A period from its setting: a number of days ending today ('30') or custom dates ('2026-01-01_2026-03-31'); null when not allowed. */
export function parsePeriod(value: string, today = utcDay()): { from: string; to: string; days: number } | null {
  const range = Number(value);
  if ((INSIGHTS_RANGES as readonly number[]).includes(range)) return { from: rangeDays(range, today)[0], to: today, days: range };
  return customDates(value, INSIGHTS_DATES, today);
}

// ---------------------------------------------------------------------------
// Comparing periods: 2 or 3 years, quarters or months on one graph
// ---------------------------------------------------------------------------

export const COMPARE_METRICS = ['visits', 'visitors', 'views', 'members', 'newVisitors', 'signUps', 'jobApplications', 'enrolments'] as const;
export type CompareMetric = (typeof COMPARE_METRICS)[number];
export type ComparePeriodKind = 'year' | 'quarter' | 'month';
/** Counted from Zebron's records (any date), not by the visit counter. */
export const isOutcomeMetric = (metric: string): metric is 'signUps' | 'jobApplications' | 'enrolments' =>
  metric === 'signUps' || metric === 'jobApplications' || metric === 'enrolments';

export interface InsightsComparison {
  metric: CompareMetric;
  country: InsightsCountryFilter;
  kind: ComparePeriodKind;
  /** One value per step of the period (month, week or day); null: not counted, or still to come. */
  series: { period: string; values: (number | null)[]; total: number | null }[];
}

const COMPARE_PERIOD = /^(20\d{2})(?:-Q([1-4])|-(0[1-9]|1[0-2]))?$/;

/** '2026' is a year, '2026-Q4' a quarter, '2026-12' a month. */
export function comparePeriodKind(period: string): ComparePeriodKind | null {
  const match = COMPARE_PERIOD.exec(period);
  return !match ? null : match[2] ? 'quarter' : match[3] ? 'month' : 'year';
}

/** The kind of 2 or 3 different periods that can share a graph: the same kind, from 2024, already started. */
export function comparableKind(periods: readonly string[], today = utcDay()): ComparePeriodKind | null {
  const kind = comparePeriodKind(periods[0] ?? '');
  const ok = kind && periods.length >= 2 && periods.length <= 3 && new Set(periods).size === periods.length
    && periods.every((period) => comparePeriodKind(period) === kind && periodSteps(period)[0].from >= INSIGHTS_DATES.min && periodSteps(period)[0].from <= today);
  return ok ? kind : null;
}

/** The steps of a period: a year's 12 months, a quarter's weeks (from its first day), a month's days. `to` is exclusive. */
export function periodSteps(period: string): { from: string; to: string }[] {
  const match = COMPARE_PERIOD.exec(period);
  if (!match) return [];
  const year = Number(match[1]);
  const day = (y: number, month: number, date = 1) => new Date(Date.UTC(y, month, date)).toISOString().slice(0, 10);
  if (!match[2] && !match[3]) return Array.from({ length: 12 }, (_, month) => ({ from: day(year, month), to: day(year, month + 1) }));
  const first = match[2] ? (Number(match[2]) - 1) * 3 : Number(match[3]) - 1;
  const end = day(year, first + (match[2] ? 3 : 1));
  const size = match[2] ? 7 : 1;
  const steps: { from: string; to: string }[] = [];
  for (let date = 1; day(year, first, date) < end; date += size) {
    const to = day(year, first, date + size);
    steps.push({ from: day(year, first, date), to: to < end ? to : end });
  }
  return steps;
}

/** One visit number for a step, from its day documents; unique devices use the freshness letter of the step's length. */
export function stepValue(docs: readonly InsightsDayDoc[], country: InsightsCountryFilter, metric: CompareMetric, kind: ComparePeriodKind): number {
  const sum: InsightsCounters = {};
  for (const doc of docs) for (const code of INSIGHTS_COUNTRIES) if (country === 'all' || code === country) mergeCounters(sum, doc.d?.[code]);
  const letter = kind === 'year' ? 'm' : kind === 'quarter' ? 'w' : 'd';
  switch (metric) {
    case 'visits': return sum.visits ?? 0;
    case 'views': return sum.views ?? 0;
    case 'newVisitors': return sum.new ?? 0;
    case 'visitors': return sum.u?.[letter] ?? 0;
    case 'members': return sum.s?.[letter] ?? 0;
    default: return 0;
  }
}

// ---------------------------------------------------------------------------
// Drill-down: the records behind an outcome (platform administrators)
// ---------------------------------------------------------------------------

export const INSIGHTS_RECORD_KINDS = ['signUps', 'jobApplications', 'enrolments', 'completions', 'examsTaken', 'examsPassed', 'organizations'] as const;
export type InsightsRecordKind = (typeof INSIGHTS_RECORD_KINDS)[number];

export interface InsightsRecord {
  id: string;
  /** Milliseconds. */
  at: number;
  /** The person or organization ('' when the record has no name). */
  name: string;
  /** The job, course or test, or the account's country. */
  detail: string;
}

export interface InsightsRecordsPage {
  records: InsightsRecord[];
  /** Pass as `after` for the next page; null at the end. */
  next: string | null;
}
