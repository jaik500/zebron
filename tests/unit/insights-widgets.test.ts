import { describe, expect, it } from 'vitest';

import {
  InsightsCounters,
  addBeacon,
  buildInsightsReport,
  change,
  channelOf,
  cleanInsightsBeacon,
  compareTotals,
  landingKey,
  landingOf,
  landingPage,
  lastMonths,
  monthDays,
  monthTotals,
} from '../../src/app/core/insights/insights';
import { arcPath, gaugePaths, miniBars, niceMax, slices, weekly } from '../../src/app/features/admin/pages/insights/insights-charts';
import {
  DEFAULT_DASHBOARD_ID,
  INSIGHTS_WIDGETS,
  MAX_INSIGHTS_DASHBOARDS,
  MAX_INSIGHTS_WIDGETS,
  InsightsWidget,
  cleanLayouts,
  dataNeeds,
  defaultLayouts,
  moveWidget,
  moveWidgetTo,
  newWidget,
  widgetScope,
} from '../../src/app/features/admin/pages/insights/insights-widgets';

describe('channelOf', () => {
  const own = 'zebron.org';
  it('reads utm_source first', () => {
    expect(channelOf('https://www.google.com/', '?utm_source=whatsapp', own)).toBe('whatsapp');
    expect(channelOf('', '?a=1&utm_source=Facebook&utm_medium=post', own)).toBe('facebook');
    expect(channelOf('', '?utm_source=newsletter', own)).toBe('email');
    expect(channelOf('', '?utm_source=flyer', own)).toBe('other');
  });
  it('reduces the referrer to a channel', () => {
    expect(channelOf('', '', own)).toBe('direct');
    expect(channelOf('https://zebron.org/jobs', '', own)).toBe('direct');
    expect(channelOf('https://www.google.cm/', '', own)).toBe('search');
    expect(channelOf('https://www.bing.com/search?q=x', '', own)).toBe('search');
    expect(channelOf('https://m.facebook.com/', '', own)).toBe('facebook');
    expect(channelOf('https://l.instagram.com/', '', own)).toBe('facebook');
    expect(channelOf('https://wa.me/123', '', own)).toBe('whatsapp');
    expect(channelOf('https://www.linkedin.com/feed/', '', own)).toBe('linkedin');
    expect(channelOf('https://lnkd.in/abc', '', own)).toBe('linkedin');
    expect(channelOf('https://mail.google.com/', '', own)).toBe('email');
    expect(channelOf('https://t.co/abc', '', own)).toBe('other');
    expect(channelOf('https://example.org/page', '', own)).toBe('other');
    expect(channelOf('android-app://com.whatsapp', '', own)).toBe('whatsapp');
    expect(channelOf('not a url', '', own)).toBe('other');
  });
});

describe('landing pages', () => {
  it('uses the page group and a key without slashes', () => {
    expect(landingOf('/jobs/abc123')).toBe('/jobs/:id');
    expect(landingKey('/jobs/:id')).toBe('~jobs~:id');
    expect(landingPage(landingKey('/jobs/:id'))).toBe('/jobs/:id');
  });

  it('accepts a channel and landing page only with a new visit', () => {
    expect(cleanInsightsBeacon({ dv: 'phone', v: 'd', ch: 'search', e: '/jobs/:id', p: [] })).toEqual({ dv: 'phone', v: 'd', ch: 'search', e: '/jobs/:id', p: [] });
    expect(cleanInsightsBeacon({ dv: 'phone', ch: 'search', p: [] })).toBeNull();
    expect(cleanInsightsBeacon({ dv: 'phone', v: 'd', ch: 'tiktok', p: [] })).toBeNull();
    expect(cleanInsightsBeacon({ dv: 'phone', v: 'd', e: 'https://x.org/', p: [] })).toBeNull();
  });

  it('counts channels and landing pages on visits and reports them', () => {
    const c: InsightsCounters = {};
    addBeacon(c, { dv: 'phone', v: 'd', ch: 'whatsapp', e: '/jobs/:id', p: [] });
    addBeacon(c, { dv: 'phone', v: 'd', ch: 'whatsapp', e: '/', p: [] });
    addBeacon(c, { dv: 'phone', v: 'd', ch: 'search', e: '/', p: [] });
    expect(c.ch).toEqual({ whatsapp: 2, search: 1 });
    const r = buildInsightsReport([{ day: '2026-12-22', d: { CM: c } }], 7, 'all', '2026-12-22');
    expect(r.channels[0]).toMatchObject({ key: 'whatsapp', visits: 2 });
    expect(r.landing[0]).toEqual({ page: '/', visits: 2 });
  });
});

describe('comparisons and months', () => {
  it('computes changes', () => {
    expect(change(15, 10)).toBe(0.5);
    expect(change(5, 10)).toBe(-0.5);
    expect(change(5, 0)).toBeNull();
    expect(change(null, 10)).toBeNull();
  });

  it('gives no comparison totals for empty days', () => {
    expect(compareTotals(buildInsightsReport([], 7, 'all', '2026-12-22'))).toBeNull();
    const r = buildInsightsReport([{ day: '2026-12-22', d: { US: { visits: 3, views: 6 } } }], 7, 'all', '2026-12-22');
    expect(compareTotals(r)).toMatchObject({ visits: 3, views: 6 });
  });

  it('lists months and their days', () => {
    expect(lastMonths(3, '2026-02-10')).toEqual(['2025-12', '2026-01', '2026-02']);
    expect(monthDays('2026-02', '2026-12-22')).toHaveLength(28);
    expect(monthDays('2026-12', '2026-12-03')).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  it('adds a month up per country', () => {
    const docs = [
      { day: '2026-12-01', d: { US: { visits: 2, u: { m: 2 } }, CM: { visits: 3, u: { m: 1 } } } },
      { day: '2026-12-02', d: { CM: { visits: 1 } } },
    ];
    expect(monthTotals(docs, 'all')).toEqual({ visits: 6, visitors: 3 });
    expect(monthTotals(docs, 'CM')).toEqual({ visits: 4, visitors: 1 });
  });
});

describe('widget registry', () => {
  it('has a sensible default layout', () => {
    const layouts = defaultLayouts();
    expect(layouts.defaultId).toBe(DEFAULT_DASHBOARD_ID);
    expect(layouts.dashboards[0].widgets.length).toBeGreaterThan(8);
    expect(layouts.dashboards[0].widgets.length).toBeLessThanOrEqual(MAX_INSIGHTS_WIDGETS);
    for (const definition of INSIGHTS_WIDGETS) {
      expect(definition.sizes).toContain(definition.defaultSize);
      for (const option of definition.options) expect(option.choices.map((c) => c.value)).toContain(option.defaultValue);
    }
  });

  it('cleans saved layouts', () => {
    expect(cleanLayouts(null)).toMatchObject({ defaultId: DEFAULT_DASHBOARD_ID });
    const cleaned = cleanLayouts({
      defaultId: 'missing',
      dashboards: [
        {
          id: 'a', name: '  Mine  ',
          widgets: [
            { id: 'w1', type: 'kpi', size: 'f', options: { metric: 'signUps', period: '999', extra: 'x' } },
            { id: 'w1', type: 'kpi', size: 's', options: {} },
            { id: 'w2', type: 'unknown', size: 's', options: {} },
            { id: 'bad id!', type: 'gauge', size: 's', options: {} },
          ],
        },
        { id: 'a', name: 'Duplicate', widgets: [] },
        'junk',
      ],
    });
    expect(cleaned.defaultId).toBe('a');
    expect(cleaned.dashboards).toHaveLength(1);
    expect(cleaned.dashboards[0].name).toBe('Mine');
    expect(cleaned.dashboards[0].widgets).toEqual([{ id: 'w1', type: 'kpi', size: 's', options: { metric: 'signUps', period: 'page', country: 'page' } }]);
    const many = cleanLayouts({ dashboards: Array.from({ length: 20 }, (_, i) => ({ id: `d${i}`, name: 'x', widgets: [] })), defaultId: 'd3' });
    expect(many.dashboards).toHaveLength(MAX_INSIGHTS_DASHBOARDS);
    expect(many.defaultId).toBe('d3');
  });

  const list = (): InsightsWidget[] => ['a', 'b', 'c', 'd'].map((id) => ({ id, type: 'kpi', size: 's', options: {} }));

  it('moves widgets', () => {
    expect(moveWidget(list(), 'b', -1).map((w) => w.id)).toEqual(['b', 'a', 'c', 'd']);
    expect(moveWidget(list(), 'a', -1).map((w) => w.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(moveWidget(list(), 'd', 1).map((w) => w.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(moveWidgetTo(list(), 'a', 'c').map((w) => w.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveWidgetTo(list(), 'd', 'b').map((w) => w.id)).toEqual(['a', 'd', 'b', 'c']);
  });

  it('loads each period and country once', () => {
    const page = { range: 30 as const, country: 'CM' as const };
    const widgets = [
      newWidget('kpi'),
      newWidget('gauge'),
      newWidget('kpi', { period: '7' }),
      newWidget('countries'),
      newWidget('monthly'),
      newWidget('monthly', { country: 'all' }),
      newWidget('channels', { period: '30', country: 'CM' }),
    ];
    expect(widgetScope(widgets[3], page)).toEqual({ range: 30, country: 'all' });
    const needs = dataNeeds(widgets, page);
    expect(needs.reports).toEqual([
      { range: 30, country: 'CM' },
      { range: 7, country: 'CM' },
      { range: 30, country: 'all' },
    ]);
    expect(needs.monthly).toEqual(['CM', 'all']);
  });
});

describe('chart helpers', () => {
  it('draws pies, donuts and gauges', () => {
    expect(slices([], false)).toEqual([]);
    const parts = slices([{ key: 'a', label: 'A', value: 3 }, { key: 'b', label: 'B', value: 1 }], true);
    expect(parts.map((p) => p.share)).toEqual([0.75, 0.25]);
    expect(parts[0].path.startsWith('M')).toBe(true);
    expect(arcPath(50, 50, 0, 50, 0, Math.PI * 2)).toContain('A50,50');
    expect(gaugePaths(0).value).toBe('');
    expect(gaugePaths(2).value).toBe(gaugePaths(1).value);
  });

  it('makes mini bars, weeks and round maxima', () => {
    expect(miniBars([])).toEqual([]);
    const bars = miniBars([0, 5, 10]);
    expect(bars).toHaveLength(3);
    expect(Math.max(...bars.map((b) => b.h))).toBeCloseTo(30, 0);
    // Weeks end today, so the oldest week may be short.
    expect(weekly([1, 1, 1, 1, 1, 1, 1, 2])).toEqual([1, 8]);
    expect(niceMax(0)).toBeGreaterThan(0);
    expect(niceMax(73)).toBe(100);
    expect(niceMax(4)).toBe(5);
  });
});

describe('signUpRate', () => {
  it('is sign-ups per visitor when there are enough visitors', async () => {
    const { signUpRate } = await import('../../src/app/features/admin/pages/insights/insights-widgets');
    expect(signUpRate(2, 100)).toBe(0.02);
  });
  it('is null with no visitors, no count, or more sign-ups than visitors', async () => {
    const { signUpRate } = await import('../../src/app/features/admin/pages/insights/insights-widgets');
    expect(signUpRate(9, 1)).toBeNull();
    expect(signUpRate(1, 0)).toBeNull();
    expect(signUpRate(null, 10)).toBeNull();
  });
});
