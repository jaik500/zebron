import express from 'express';
import { FieldValue, Firestore, Query, Timestamp } from 'firebase-admin/firestore';

import {
  INSIGHTS_ADMIN_ENDPOINT,
  INSIGHTS_COLLECTION,
  INSIGHTS_ENDPOINT,
  INSIGHTS_SINCE,
  COMPARE_METRICS,
  CompareMetric,
  INSIGHTS_RECORD_KINDS,
  InsightsComparison,
  InsightsRecordKind,
  InsightsRecordsPage,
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
  comparableKind,
  isOutcomeMetric,
  parsePeriod,
  periodSteps,
  rangeDays,
  stepValue,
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
/** Records listed at a time when drilling down. */
const RECORDS_PAGE = 25;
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
 * - `GET /api/admin/insights?period=1|7|30|90|180|365|from_to&country=all|US|CM`: the report (platform admins), with the
 *   previous period and the same days a year earlier; `view=monthly` gives the last 6 months instead;
 *   `view=compare&metric=&periods=2026,2025,2024` gives 2 or 3 years, quarters or months step by step;
 *   `view=records&kind=signUps&period=[&after=]` lists the records behind an outcome, 25 at a time.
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
      if (day < INSIGHTS_SINCE) return false; // nothing was counted then: no read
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

  const stepCache = new Map<string, { value: number | null; at: number }>();

  /** An outcome counted for one step; finished steps are kept a day. */
  async function stepCount(metric: 'signUps' | 'jobApplications' | 'enrolments', country: InsightsCountryFilter, from: string, to: string, today: string): Promise<number | null> {
    const scope = metric === 'signUps' ? country : 'all';
    const key = `${metric}:${scope}:${from}:${to}`;
    const cached = stepCache.get(key);
    if (cached && Date.now() - cached.at < (to <= today ? DAY_MS : OUTCOMES_CACHE_MS)) return cached.value;
    const value = await count(
      metric === 'signUps' ? between(usersQuery(scope), 'createdAt', from, to)
        : metric === 'jobApplications' ? between(firestore.collection('jobApplications'), 'createdAt', from, to)
          : between(firestore.collectionGroup('courseProgress'), 'startedAt', from, to),
    );
    if (stepCache.size > 1000) stepCache.clear();
    if (value !== null) stepCache.set(key, { value, at: Date.now() });
    return value;
  }

  /** 2 or 3 periods of the same kind, step by step. */
  async function compare(metric: CompareMetric, country: InsightsCountryFilter, periods: string[], today: string): Promise<InsightsComparison | null> {
    const kind = comparableKind(periods, today);
    if (!kind) return null;
    const tomorrow = utcDay(Date.parse(`${today}T00:00:00Z`) + DAY_MS);
    const series = await Promise.all(periods.map(async (period) => {
      const steps = periodSteps(period);
      let values: (number | null)[];
      if (isOutcomeMetric(metric)) {
        values = await Promise.all(steps.map((step) => (step.from > today ? null : stepCount(metric, country, step.from, step.to, today))));
      } else {
        const days = steps.map((step) => {
          const from = step.from < INSIGHTS_SINCE ? INSIGHTS_SINCE : step.from;
          const to = step.to < tomorrow ? step.to : tomorrow;
          const length = Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
          return length > 0 ? rangeDays(length, utcDay(Date.parse(to) - DAY_MS)) : [];
        });
        const docs = new Map((await dayDocs(days.flat())).map((doc) => [doc.day, doc]));
        values = days.map((list) => (list.length ? stepValue(list.map((day) => docs.get(day) ?? { day }), country, metric, kind) : null));
      }
      // Unique devices of several steps cannot be added up.
      const unique = metric === 'visitors' || metric === 'members';
      const known = values.filter((value): value is number => value !== null);
      return { period, values, total: unique || !known.length ? null : known.reduce((a, b) => a + b, 0) };
    }));
    return { metric, country, kind, series };
  }

  const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

  /** The records counted by an outcome, newest first: the same queries as the counts. */
  async function records(kind: InsightsRecordKind, country: InsightsCountryFilter, from: string, to: string | null, after: string): Promise<InsightsRecordsPage> {
    const sources: Record<InsightsRecordKind, { query: Query; field: string }> = {
      signUps: { query: usersQuery(country), field: 'createdAt' },
      jobApplications: { query: firestore.collection('jobApplications'), field: 'createdAt' },
      enrolments: { query: firestore.collectionGroup('courseProgress'), field: 'startedAt' },
      completions: { query: firestore.collectionGroup('courseProgress'), field: 'completedAt' },
      examsTaken: { query: firestore.collection('quizResults'), field: 'createdAt' },
      examsPassed: { query: firestore.collection('quizResults').where('passed', '==', true), field: 'createdAt' },
      organizations: { query: firestore.collection('organizations'), field: 'createdAt' },
    };
    const { query, field } = sources[kind];
    let q = between(query, field, from, to).orderBy(field, 'desc').limit(RECORDS_PAGE + 1);
    if (after) {
      const last = await firestore.doc(after).get();
      if (last.exists) q = q.startAfter(last);
    }
    const found = (await q.get()).docs;
    const page = found.slice(0, RECORDS_PAGE);
    // Learners are named from their account when the record has no name.
    const learner = (doc: (typeof page)[number]) => text(doc.get('userId')) || doc.ref.parent.parent?.id || '';
    const people = new Map<string, string>();
    if (kind !== 'signUps' && kind !== 'jobApplications' && kind !== 'organizations') {
      const ids = [...new Set(page.filter((doc) => !text(doc.get('learnerName'))).map(learner).filter(Boolean))];
      if (ids.length) for (const user of await firestore.getAll(...ids.map((id) => firestore.doc(`users/${id}`)))) people.set(user.id, text(user.get('displayName')));
    }
    return {
      records: page.map((doc) => {
        const at = doc.get(field);
        const base = { id: doc.ref.path, at: at instanceof Timestamp ? at.toMillis() : 0 };
        const score = doc.get('scorePercentage') ?? doc.get('score') ?? doc.get('percentage');
        switch (kind) {
          case 'signUps': return { ...base, name: text(doc.get('displayName')), detail: text(doc.get('country')) };
          case 'jobApplications': return { ...base, name: text(doc.get('name')), detail: [text(doc.get('jobTitle')), text(doc.get('organizationName'))].filter(Boolean).join(' · ') };
          case 'organizations': return { ...base, name: text(doc.get('name')), detail: '' };
          case 'enrolments':
          case 'completions': return { ...base, name: text(doc.get('learnerName')) || people.get(learner(doc)) || '', detail: text(doc.get('courseTitle')) };
          default: return { ...base, name: people.get(learner(doc)) || '', detail: [text(doc.get('quizName')) || text(doc.get('quizTitle')), typeof score === 'number' ? `${Math.round(score)}%` : ''].filter(Boolean).join(' · ') };
        }
      }),
      next: found.length > RECORDS_PAGE ? page[page.length - 1].ref.path : null,
    };
  }

  /** A record path this list can continue from (never any other document). */
  const AFTER = /^(users\/[^/]+(\/courseProgress\/[^/]+)?|(jobApplications|quizResults|organizations)\/[^/]+)$/;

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
    const now = Date.now();
    const today = utcDay(now);
    // range: pages opened before periods had their own setting.
    const period = parsePeriod(String(req.query['period'] ?? req.query['range'] ?? ''), today);
    const countryParam = String(req.query['country'] ?? 'all');
    if (!period || !['all', 'US', 'CM'].includes(countryParam)) {
      res.status(400).json({ error: 'Choose a period of at most 366 days that is not in the future, and a country.' });
      return;
    }
    const country = countryParam as InsightsCountryFilter;
    try {
      await collector.flush();
      if (req.query['view'] === 'monthly') {
        res.json({ country, months: await monthly(country) });
        return;
      }
      if (req.query['view'] === 'compare') {
        const metric = String(req.query['metric'] ?? '') as CompareMetric;
        const comparison = COMPARE_METRICS.includes(metric) ? await compare(metric, country, String(req.query['periods'] ?? '').split(','), today) : null;
        if (comparison) res.json(comparison);
        else res.status(400).json({ error: 'Choose 2 or 3 different periods of the same kind: years, quarters or months.' });
        return;
      }
      if (req.query['view'] === 'records') {
        const kind = String(req.query['kind'] ?? '') as InsightsRecordKind;
        const after = String(req.query['after'] ?? '');
        if (!INSIGHTS_RECORD_KINDS.includes(kind) || (after && !AFTER.test(after))) {
          res.status(400).json({ error: 'These records are not available.' });
          return;
        }
        res.json(await records(kind, country, period.from, period.to < today ? utcDay(Date.parse(`${period.to}T00:00:00Z`) + DAY_MS) : null, after));
        return;
      }
      const range = period.days;
      const end = Date.parse(`${period.to}T00:00:00Z`);
      const previousEnd = utcDay(end - range * DAY_MS);
      const yearEnd = utcDay(end - 365 * DAY_MS);
      const days = rangeDays(range, period.to);
      const until = period.to < today ? utcDay(end + DAY_MS) : null;
      const previousDays = rangeDays(range, previousEnd);
      const yearDays = rangeDays(range, yearEnd);
      const [docs, previousDocs, yearDocs] = await Promise.all([dayDocs(days), dayDocs(previousDays), dayDocs(yearDays)]);
      const report = buildInsightsReport(docs, range, country, period.to);
      const previous = compareTotals(buildInsightsReport(previousDocs, range, country, previousEnd));
      const lastYear = compareTotals(buildInsightsReport(yearDocs, range, country, yearEnd));
      const withOutcomes = req.query['outcomes'] !== '0';
      const [counts, previousCounts] = await Promise.all([
        withOutcomes ? outcomes(country, days[0], until) : Promise.resolve(undefined),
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
