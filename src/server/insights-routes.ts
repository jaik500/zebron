import express from 'express';
import { FieldValue, Firestore, Query, Timestamp } from 'firebase-admin/firestore';

import {
  INSIGHTS_ADMIN_ENDPOINT,
  INSIGHTS_COLLECTION,
  INSIGHTS_ENDPOINT,
  INSIGHTS_RANGES,
  InsightsCountry,
  InsightsCountryFilter,
  InsightsDayDoc,
  InsightsItemKind,
  InsightsOutcomes,
  InsightsReport,
  InsightsMonth,
  buildInsightsReport,
  cleanInsightsBeacon,
  compareTotals,
  lastMonths,
  monthDays,
  monthTotals,
  incrementTree,
  isRobotUserAgent,
  rangeDays,
  utcDay,
} from '../app/core/insights/insights';
import { VitalsRecord } from '../app/core/performance/web-vitals';
import { INSIGHTS_FLUSH_MS, InsightsCollector } from './insights-collector';

export interface InsightsDeps {
  firestore: Firestore;
  /** The visitor's country from the network address (US, CM) or null. */
  ipCountry: (req: express.Request) => string | null;
  isPlatformAdmin: (authorization: string | undefined) => Promise<boolean>;
  /** The published resources list the server already keeps (for resource names). */
  directoryJson: () => Promise<string>;
}

const DAY_MS = 86_400_000;
/** Past days do not change (late writes aside): read again after 6 hours; today and yesterday after a minute. */
const PAST_DAY_CACHE_MS = 6 * 60 * 60 * 1000;
const RECENT_DAY_CACHE_MS = 60 * 1000;
const OUTCOMES_CACHE_MS = 15 * 60 * 1000;
const NAMES_CACHE_MS = 60 * 60 * 1000;
const MONTHLY_CACHE_MS = 60 * 60 * 1000;
/** Months shown on the monthly conversions chart. */
const MONTHS = 6;

const ITEM_COLLECTIONS: Partial<Record<InsightsItemKind, { collection: string; field: string }>> = {
  job: { collection: 'jobs', field: 'title' },
  course: { collection: 'courses', field: 'title' },
  blog: { collection: 'blogPosts', field: 'title' },
  market: { collection: 'marketItems', field: 'title' },
};

function clientAddress(req: express.Request): string | undefined {
  return req.get('x-fah-client-ip') ?? req.get('x-forwarded-for')?.split(',')[0]?.trim() ?? req.socket.remoteAddress;
}

/**
 * The Management dashboard on the server:
 * - `POST /api/insights`: anonymous visit beacons (InsightsService), added up in memory;
 * - `recordVitals`: the speed records of `POST /api/vitals`, added up the same way;
 * - `GET /api/admin/insights?range=7|30|90&country=all|US|CM`: the report (platform admins), with the
 *   previous period and the same days a year earlier; `view=monthly` gives the last 6 months instead.
 * Rollups: insightsDaily/{yyyy-mm-dd} (field `d`, a map per country, not indexed).
 */
export function registerInsightsRoutes(app: express.Express, deps: InsightsDeps): { recordVitals: (req: express.Request, record: VitalsRecord) => void } {
  const { firestore } = deps;

  const collector = new InsightsCollector(async (day, d) => {
    await firestore
      .doc(`${INSIGHTS_COLLECTION}/${day}`)
      .set({ day, d: incrementTree(d, (by) => FieldValue.increment(by)), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  });

  // Cloud Run may slow timers between requests; beacons also flush when due.
  const timer = setInterval(() => void collector.flushIfDue(), INSIGHTS_FLUSH_MS);
  timer.unref?.();
  process.once('SIGTERM', () => void collector.flush());

  const countryOf = (req: express.Request): InsightsCountry => {
    const code = deps.ipCountry(req);
    return code === 'US' || code === 'CM' ? code : 'OT';
  };

  app.post(INSIGHTS_ENDPOINT, express.json({ limit: '4kb', type: ['application/json', 'text/plain'] }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(204).end();
    if (req.get('dnt') === '1' || req.get('sec-gpc') === '1') return;
    if (isRobotUserAgent(req.get('user-agent'))) return;
    const beacon = cleanInsightsBeacon(req.body);
    if (!beacon || !collector.allow(clientAddress(req))) return;
    collector.addBeacon(beacon, countryOf(req));
    await collector.flushIfDue();
  });
  app.use(INSIGHTS_ENDPOINT, (_error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(400).end();
  });

  const recordVitals = (req: express.Request, record: VitalsRecord) => {
    if (isRobotUserAgent(req.get('user-agent')) || !collector.allow(clientAddress(req))) return;
    collector.addVitals(record, countryOf(req));
    void collector.flushIfDue();
  };

  // ---- Reading the rollups ------------------------------------------------

  const dayCache = new Map<string, { doc: InsightsDayDoc; readAt: number }>();

  async function dayDocs(days: string[]): Promise<InsightsDayDoc[]> {
    const now = Date.now();
    const recent = new Set([utcDay(now), utcDay(now - DAY_MS)]);
    const stale = days.filter((day) => {
      const cached = dayCache.get(day);
      return !cached || now - cached.readAt > (recent.has(day) ? RECENT_DAY_CACHE_MS : PAST_DAY_CACHE_MS);
    });
    if (stale.length) {
      const snapshots = await firestore.getAll(...stale.map((day) => firestore.doc(`${INSIGHTS_COLLECTION}/${day}`)));
      snapshots.forEach((snapshot, index) => {
        const day = stale[index];
        dayCache.set(day, { doc: { day, d: snapshot.get('d') ?? undefined }, readAt: now });
      });
    }
    return days.map((day) => dayCache.get(day)?.doc ?? { day });
  }

  const outcomesCache = new Map<string, { value: InsightsOutcomes; at: number }>();

  const timestamp = (day: string) => Timestamp.fromMillis(Date.parse(`${day}T00:00:00Z`));

  const count = (query: Query): Promise<number | null> =>
    query
      .count()
      .get()
      .then((snapshot) => snapshot.data().count)
      .catch((error: unknown) => {
        console.warn('Insights count failed:', error instanceof Error ? error.message : String(error));
        return null;
      });

  /** Records with `field` from `from` (inclusive) to `to` (exclusive, open when null). */
  const between = (query: Query, field: string, from: string, to: string | null): Query => {
    let q = query.where(field, '>=', timestamp(from));
    if (to) q = q.where(field, '<', timestamp(to));
    return q;
  };

  const usersQuery = (country: InsightsCountryFilter): Query =>
    country === 'all' ? firestore.collection('users') : firestore.collection('users').where('country', '==', country);

  /** Outcomes from `from` to `to` (null: up to now). `short` counts only sign-ups, applications and enrolments. */
  async function outcomes(country: InsightsCountryFilter, from: string, to: string | null, short = false): Promise<InsightsOutcomes> {
    const key = `${country}:${from}:${to}:${short}`;
    const cached = outcomesCache.get(key);
    if (cached && Date.now() - cached.at < OUTCOMES_CACHE_MS) return cached.value;
    const [signUps, jobApplications, enrolments, completions, examsTaken, examsPassed, organizations] = await Promise.all([
      count(between(usersQuery(country), 'createdAt', from, to)),
      count(between(firestore.collection('jobApplications'), 'createdAt', from, to)),
      count(between(firestore.collectionGroup('courseProgress'), 'startedAt', from, to)),
      short ? null : count(between(firestore.collectionGroup('courseProgress'), 'completedAt', from, to)),
      short ? null : count(between(firestore.collection('quizResults'), 'createdAt', from, to)),
      short ? null : count(between(firestore.collection('quizResults').where('passed', '==', true), 'createdAt', from, to)),
      short ? null : count(between(firestore.collection('organizations'), 'createdAt', from, to)),
    ]);
    const value = { signUps, jobApplications, enrolments, completions, examsTaken, examsPassed, organizations };
    if (outcomesCache.size > 200) outcomesCache.clear();
    outcomesCache.set(key, { value, at: Date.now() });
    return value;
  }

  const monthlyCache = new Map<string, { value: InsightsMonth[]; at: number }>();

  /** The last 6 months: visits and monthly unique visitors from the day documents, and outcome counts. */
  async function monthly(country: InsightsCountryFilter): Promise<InsightsMonth[]> {
    const cached = monthlyCache.get(country);
    if (cached && Date.now() - cached.at < MONTHLY_CACHE_MS) return cached.value;
    const months = lastMonths(MONTHS);
    const value = await Promise.all(
      months.map(async (month, index) => {
        const days = monthDays(month);
        const next = months[index + 1] ? `${months[index + 1]}-01` : null;
        const [docs, counts] = await Promise.all([dayDocs(days), outcomes(country, `${month}-01`, next, true)]);
        const totals = monthTotals(docs, country);
        return { month, ...totals, signUps: counts.signUps, jobApplications: counts.jobApplications, enrolments: counts.enrolments };
      }),
    );
    monthlyCache.set(country, { value, at: Date.now() });
    return value;
  }

  const names = new Map<string, { name: string; at: number }>();

  async function addNames(report: InsightsReport): Promise<void> {
    const now = Date.now();
    const known = (kind: string, id: string) => {
      const entry = names.get(`${kind}:${id}`);
      return entry && now - entry.at < NAMES_CACHE_MS ? entry.name : undefined;
    };
    const reads: Promise<void>[] = [];
    for (const [kind, rows] of Object.entries(report.top) as [InsightsItemKind, { id: string; name?: string }[]][]) {
      const missing = rows.filter((row) => known(kind, row.id) === undefined);
      if (!missing.length) continue;
      const source = ITEM_COLLECTIONS[kind];
      if (source) {
        reads.push(
          firestore.getAll(...missing.map((row) => firestore.doc(`${source.collection}/${row.id}`))).then((snapshots) => {
            snapshots.forEach((snapshot, index) => {
              const name = snapshot.get(source.field);
              names.set(`${kind}:${missing[index].id}`, { name: typeof name === 'string' ? name : '', at: now });
            });
          }),
        );
      } else if (kind === 'resource') {
        reads.push(
          deps.directoryJson().then((json) => {
            const resources = (JSON.parse(json) as { resources?: { slug?: string; name?: string }[] }).resources ?? [];
            const bySlug = new Map(resources.map((resource) => [resource.slug ?? '', resource.name ?? '']));
            for (const row of missing) names.set(`resource:${row.id}`, { name: bySlug.get(row.id) ?? '', at: now });
          }),
        );
      }
    }
    await Promise.all(reads.map((read) => read.catch(() => undefined)));
    for (const [kind, rows] of Object.entries(report.top) as [InsightsItemKind, { id: string; name?: string }[]][]) {
      for (const row of rows) {
        const name = known(kind, row.id);
        if (name) row.name = name;
      }
    }
  }

  app.get(INSIGHTS_ADMIN_ENDPOINT, async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    try {
      if (!(await deps.isPlatformAdmin(req.get('authorization')))) {
        res.status(403).json({ error: 'Platform administrators only.' });
        return;
      }
    } catch {
      res.status(401).json({ error: 'Sign in again.' });
      return;
    }
    const range = Number(req.query['range']);
    const countryParam = String(req.query['country'] ?? 'all');
    if (!(INSIGHTS_RANGES as readonly number[]).includes(range) || !['all', 'US', 'CM'].includes(countryParam)) {
      res.status(400).json({ error: 'Choose a range of 7, 30 or 90 days and a country of all, US or CM.' });
      return;
    }
    const country = countryParam as InsightsCountryFilter;
    try {
      await collector.flush();
      if (req.query['view'] === 'monthly') {
        res.json({ country, months: await monthly(country) });
        return;
      }
      const now = Date.now();
      const today = utcDay(now);
      const previousEnd = utcDay(now - range * DAY_MS);
      const yearEnd = utcDay(now - 365 * DAY_MS);
      const days = rangeDays(range, today);
      const previousDays = rangeDays(range, previousEnd);
      const yearDays = rangeDays(range, yearEnd);
      const [docs, previousDocs, yearDocs] = await Promise.all([dayDocs(days), dayDocs(previousDays), dayDocs(yearDays)]);
      const report = buildInsightsReport(docs, range, country, today);
      const previous = compareTotals(buildInsightsReport(previousDocs, range, country, previousEnd));
      const lastYear = compareTotals(buildInsightsReport(yearDocs, range, country, yearEnd));
      const withOutcomes = req.query['outcomes'] !== '0';
      const [counts, previousCounts] = await Promise.all([
        withOutcomes ? outcomes(country, days[0], null) : Promise.resolve(undefined),
        withOutcomes ? outcomes(country, previousDays[0], days[0], true) : Promise.resolve(undefined),
        addNames(report),
      ]);
      if (counts) report.outcomes = counts;
      const previousWithCounts = previousCounts
        ? { ...(previous ?? { visits: 0, views: 0, visitors: 0, members: 0, newVisitors: 0 }), signUps: previousCounts.signUps, jobApplications: previousCounts.jobApplications, enrolments: previousCounts.enrolments }
        : previous;
      report.compare = { previous: previousWithCounts, lastYear };
      res.json(report);
    } catch (error: unknown) {
      console.error('Insights report failed:', error instanceof Error ? error.message : String(error));
      res.status(503).json({ error: 'The management dashboard is not available right now (ZPLT-INS-001).' });
    }
  });

  return { recordVitals };
}
