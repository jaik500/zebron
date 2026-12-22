import { describe, expect, it } from 'vitest';

import {
  InsightsBuffer,
  InsightsCounters,
  addBeacon,
  addVitals,
  applicationOf,
  bucketOf,
  buildInsightsReport,
  cleanInsightsBeacon,
  freshness,
  histogramGoodShare,
  histogramP75,
  incrementTree,
  isRobotUserAgent,
  itemOf,
  mergeCounters,
  rangeDays,
  rateP75,
} from '../../src/app/core/insights/insights';
import { VitalsRecord } from '../../src/app/core/performance/web-vitals';
import { InsightsCollector } from '../../src/server/insights-collector';

const vitals = (m: VitalsRecord['m'], extra: Partial<VitalsRecord> = {}): VitalsRecord => ({
  id: 'load000001', r: '/jobs/:id', c: 'CM', l: 'fr', n: '3g', i: false, rp: false, m, ...extra,
});

describe('applicationOf and itemOf', () => {
  it('maps pages to applications', () => {
    expect(applicationOf('/')).toBe('home');
    expect(applicationOf('/jobs/abc123?x=1')).toBe('jobs');
    expect(applicationOf('/find/training')).toBe('learning');
    expect(applicationOf('/find/job')).toBe('jobs');
    expect(applicationOf('/courses/catalog')).toBe('learning');
    expect(applicationOf('/test-center/quizzes')).toBe('test-center');
    expect(applicationOf('/community/chat')).toBe('community');
    expect(applicationOf('/cm/ressources')).toBe('resources');
    expect(applicationOf('/cm/jeux')).toBe('kids');
    expect(applicationOf('/book/zebron')).toBe('appointments');
    expect(applicationOf('/admin/insights')).toBe('admin');
    expect(applicationOf('/something-new')).toBe('other');
  });

  it('finds the item a page shows, never a page name', () => {
    expect(itemOf('/jobs/external_usajobs_123')).toEqual({ kind: 'job', id: 'external_usajobs_123' });
    expect(itemOf('/courses/intro-to-python/lessons/1')).toEqual({ kind: 'course', id: 'intro-to-python' });
    expect(itemOf('/resources/food-pantry-douala')).toEqual({ kind: 'resource', id: 'food-pantry-douala' });
    expect(itemOf('/blog/Ab12Cd34')).toEqual({ kind: 'blog', id: 'Ab12Cd34' });
    expect(itemOf('/jobs/my')).toBeNull();
    expect(itemOf('/courses/catalog')).toBeNull();
    expect(itemOf('/market/sell')).toBeNull();
    expect(itemOf('/community/post/abc-123')).toBeNull();
    expect(itemOf('/jobs/has%20space')).toBeNull();
  });
});

describe('cleanInsightsBeacon', () => {
  const beacon = { dv: 'phone', v: 'ndwmq', s: 'd', i: true, p: [{ a: 'jobs', k: 'job', id: 'job-1' }, { a: 'home' }] };

  it('keeps a valid beacon', () => {
    expect(cleanInsightsBeacon(beacon)).toEqual(beacon);
    expect(cleanInsightsBeacon({ dv: 'computer', p: [{ a: 'blog' }] })).toEqual({ dv: 'computer', p: [{ a: 'blog' }] });
    expect(cleanInsightsBeacon({ dv: 'tablet', v: '', p: [] })).toEqual({ dv: 'tablet', v: '', p: [] });
  });

  it('refuses anything off', () => {
    expect(cleanInsightsBeacon(null)).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, dv: 'watch' })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, v: 'x' })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, v: 'dn' })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, s: '' })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, p: [{ a: 'nope' }] })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, p: [{ a: 'jobs', k: 'job', id: 'a/b' }] })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, p: [{ a: 'jobs', id: 'x1' }] })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, p: Array(41).fill({ a: 'home' }) })).toBeNull();
    expect(cleanInsightsBeacon({ dv: 'phone', p: [] })).toBeNull();
    expect(cleanInsightsBeacon({ ...beacon, uid: 'someone' })?.p).toHaveLength(2);
    expect(JSON.stringify(cleanInsightsBeacon({ ...beacon, uid: 'someone' }))).not.toContain('someone');
  });
});

describe('robots', () => {
  it('spots robots and automated browsers', () => {
    expect(isRobotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isRobotUserAgent('Mozilla/5.0 HeadlessChrome/120.0')).toBe(true);
    expect(isRobotUserAgent('facebookexternalhit/1.1')).toBe(true);
    expect(isRobotUserAgent('curl/8.4.0')).toBe(true);
    expect(isRobotUserAgent('')).toBe(true);
    expect(isRobotUserAgent(undefined)).toBe(true);
    expect(isRobotUserAgent('Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toBe(false);
    expect(isRobotUserAgent('Google')).toBe(false);
  });
});

describe('freshness', () => {
  it('says how long since the last visit', () => {
    expect(freshness(null, '2026-12-22')).toBe('dwmq');
    expect(freshness('2026-12-22', '2026-12-22')).toBe('');
    expect(freshness('2026-12-21', '2026-12-22')).toBe('d');
    expect(freshness('2026-12-15', '2026-12-22')).toBe('d');
    expect(freshness('2026-12-14', '2026-12-22')).toBe('dw');
    expect(freshness('2026-11-21', '2026-12-22')).toBe('dwm');
    expect(freshness('2026-09-01', '2026-12-22')).toBe('dwmq');
    expect(freshness('2027-01-01', '2026-12-22')).toBe('');
    expect(freshness('garbage', '2026-12-22')).toBe('dwmq');
  });
});

describe('speed histograms', () => {
  it('puts thresholds on bucket edges', () => {
    expect(bucketOf('LCP', 2500)).toBe(4);
    expect(bucketOf('LCP', 2501)).toBe(5);
    expect(bucketOf('LCP', 99_000)).toBe(14);
    expect(bucketOf('CLS', 0.1)).toBe(3);
  });

  it('estimates p75 and the good share', () => {
    // 100 loads: 50 in (0,500], 30 in (2000,2500], 20 in (4000,5000].
    const h = { b0: 50, b4: 30, b8: 20 };
    expect(histogramP75('LCP', h)).toBe(2417);
    expect(histogramGoodShare('LCP', h)).toBe(0.8);
    expect(histogramP75('LCP', {})).toBeNull();
    expect(histogramP75('LCP', { b14: 4 })).toBe(20000);
    expect(histogramP75('CLS', { b3: 4 })).toBe(0.094);
    expect(rateP75('LCP', 2417)).toBe('good');
    expect(rateP75('INP', 300)).toBe('needs-improvement');
    expect(rateP75('CLS', 0.3)).toBe('poor');
    expect(rateP75('CLS', null)).toBeNull();
  });
});

describe('daily counters', () => {
  it('adds beacons', () => {
    const c: InsightsCounters = {};
    addBeacon(c, { dv: 'phone', v: 'ndwmq', i: true, p: [{ a: 'jobs', k: 'job', id: 'j1' }, { a: 'home' }] });
    addBeacon(c, { dv: 'computer', v: '', s: 'dw', p: [{ a: 'jobs', k: 'job', id: 'j1' }] });
    addBeacon(c, { dv: 'phone', s: 'd', p: [] });
    expect(c).toEqual({
      visits: 2, new: 1, installed: 1, views: 3,
      dev: { phone: 1, computer: 1 },
      u: { d: 1, w: 1, m: 1, q: 1 },
      s: { d: 2, w: 1 },
      app: { jobs: 2, home: 1 },
      item: { job: { j1: 2 } },
    });
  });

  it('adds speed records once per page load', () => {
    const c: InsightsCounters = {};
    addVitals(c, vitals({ LCP: 1800, CLS: 0.05, TTFB: 300 }));
    addVitals(c, vitals({ LCP: 5000, INP: 600 }, { id: 'load000002', n: '4g', r: '/' }));
    addVitals(c, vitals({ INP: 90 }), new Set(['LCP', 'CLS', 'TTFB']));
    expect(c.vit?.n).toBe(2);
    expect(c.vit?.good).toBe(1);
    expect(c.vit?.h?.LCP?.all).toEqual({ b3: 1, b8: 1 });
    expect(c.vit?.h?.LCP?.app).toEqual({ jobs: { b3: 1 }, home: { b8: 1 } });
    expect(c.vit?.h?.INP?.conn).toEqual({ '4g': { b8: 1 }, '3g': { b1: 1 } });
  });

  it('merges and turns numbers into increments', () => {
    const merged = mergeCounters<InsightsCounters>({ visits: 1, app: { jobs: 2 } }, { visits: 2, app: { jobs: 1, blog: 4 }, junk: 'x' });
    expect(merged).toEqual({ visits: 3, app: { jobs: 3, blog: 4 } });
    expect(incrementTree({ a: 2, b: { c: 1, d: 0 }, e: {} }, (n) => `+${n}`)).toEqual({ a: '+2', b: { c: '+1' } });
  });

  it('caps items per kind and restores after a failed write', () => {
    const buffer = new InsightsBuffer();
    const c = buffer.counters('2026-12-22', 'CM');
    c.item = { job: { a: 3, b: 1, c: 2 } };
    const taken = buffer.take(2);
    expect(taken[0].d.CM?.item?.job).toEqual({ a: 3, c: 2 });
    expect(buffer.empty).toBe(true);
    buffer.restore(taken);
    expect(buffer.counters('2026-12-22', 'CM').item?.job).toEqual({ a: 3, c: 2 });
  });
});

describe('buildInsightsReport', () => {
  const docs = [
    { day: '2026-12-21', d: { US: { visits: 10, views: 30, new: 4, u: { d: 8, w: 6, m: 5, q: 5 }, s: { d: 2, w: 1 }, dev: { phone: 6, computer: 4 }, app: { jobs: 20, home: 10 }, item: { job: { j1: 5, j2: 9 } } } } },
    {
      day: '2026-12-22',
      d: {
        CM: { visits: 5, views: 5, u: { d: 5, w: 3, m: 3, q: 3 }, dev: { phone: 5 }, app: { community: 5 }, vit: { n: 4, good: 3, h: { LCP: { all: { b0: 3, b8: 1 }, app: { community: { b0: 3, b8: 1 } }, conn: { '3g': { b0: 3, b8: 1 } } } } } },
        OT: { visits: 1, views: 1, u: { d: 1, w: 1 }, app: { home: 1 } },
      },
    },
  ];

  it('adds every country for All', () => {
    const r = buildInsightsReport(docs, 7, 'all', '2026-12-22');
    expect(r.from).toBe('2026-12-16');
    expect(r.daily).toHaveLength(7);
    expect(r.totals.visits).toBe(16);
    expect(r.totals.visitors).toBe(10);
    expect(r.totals.newVisitors).toBe(4);
    expect(r.totals.returningVisitors).toBe(6);
    expect(r.totals.members).toBe(1);
    expect(r.totals.viewsPerVisit).toBe(2.3);
    expect(r.countries).toEqual({ US: 10, CM: 5, OT: 1 });
    expect(r.apps.map((a) => a.key)).toEqual(['jobs', 'home', 'community']);
    expect(r.top.job).toEqual([{ id: 'j2', views: 9 }, { id: 'j1', views: 5 }]);
    expect(r.speed.measured).toBe(4);
    expect(r.speed.goodVisitShare).toBe(0.75);
    const lcp = r.speed.metrics.find((m) => m.metric === 'LCP');
    expect(lcp?.samples).toBe(4);
    expect(lcp?.goodShare).toBe(0.75);
    expect(r.speed.byConnection[0]).toMatchObject({ key: '3g', samples: 4 });
  });

  it('keeps to one country and uses the right unique-visitor letter', () => {
    const r = buildInsightsReport(docs, 30, 'CM', '2026-12-22');
    expect(r.totals.visits).toBe(5);
    expect(r.totals.visitors).toBe(3);
    expect(r.countries).toEqual({});
    expect(r.daily).toHaveLength(30);
    expect(buildInsightsReport(docs, 90, 'US', '2026-12-22').totals.visitors).toBe(5);
  });

  it('works with no data', () => {
    const r = buildInsightsReport([], 7, 'all', '2026-12-22');
    expect(r.totals.visits).toBe(0);
    expect(r.speed.goodVisitShare).toBeNull();
    expect(r.speed.metrics.every((m) => m.p75 === null)).toBe(true);
  });

  it('lists the days of a range', () => {
    expect(rangeDays(3, '2026-03-01')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01']);
  });
});

describe('InsightsCollector', () => {
  it('writes at most once a minute, one write per day, and retries a failed write', async () => {
    let now = Date.parse('2026-12-22T10:00:00Z');
    const writes: { day: string; d: unknown }[] = [];
    let fail = true;
    const collector = new InsightsCollector(async (day, d) => {
      if (fail) throw new Error('offline');
      writes.push({ day, d: JSON.parse(JSON.stringify(d)) });
    }, () => now);

    collector.addBeacon({ dv: 'phone', v: 'd', p: [{ a: 'home' }] }, 'CM');
    await collector.flushIfDue();
    expect(writes).toHaveLength(0);

    now += 61_000;
    await collector.flushIfDue(); // fails, counters go back
    expect(writes).toHaveLength(0);

    fail = false;
    collector.addBeacon({ dv: 'phone', p: [{ a: 'jobs' }] }, 'US');
    collector.addVitals(vitals({ LCP: 1000 }), 'US');
    collector.addVitals(vitals({ LCP: 1100, CLS: 0.01 }), 'US');
    now += 61_000;
    await collector.flushIfDue();
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({
      day: '2026-12-22',
      d: { CM: { visits: 1, views: 1 }, US: { views: 1, vit: { n: 1, h: { LCP: { all: { b1: 1 } }, CLS: { all: { b0: 1 } } } } } },
    });
    await collector.flush();
    expect(writes).toHaveLength(1);
  });

  it('limits beacons per address per minute, then forgets the address', () => {
    let now = 0;
    const collector = new InsightsCollector(async () => undefined, () => now);
    for (let i = 0; i < 30; i++) expect(collector.allow('1.2.3.4')).toBe(true);
    expect(collector.allow('1.2.3.4')).toBe(false);
    expect(collector.allow('5.6.7.8')).toBe(true);
    now += 60_000;
    expect(collector.allow('1.2.3.4')).toBe(true);
  });
});
