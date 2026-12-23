import { describe, expect, it } from 'vitest';

import {
  DEFAULT_DASHBOARD_ID,
  DashboardArea,
  FOLLOW_PAGE,
  MAX_DASHBOARDS,
  PageFilter,
  cleanLayouts,
  dashboardArea,
  dashboardAreas,
  dataNeeds,
  defaultLayouts,
  defaultScope,
  filterOption,
  moveWidget,
  needKey,
  newWidget,
  option,
  pageNeed,
  preferenceIdOf,
  registerDashboardArea,
  widgetScope,
} from '../../src/app/shared/dashboards/personal/personal-dashboard';
import { INSIGHTS_AREA } from '../../src/app/features/admin/pages/insights/insights-widgets';

/**
 * The example from the Knowledge Center article dev-shared-dashboards: a
 * second dashboard area with its own widgets and one page filter, to show the
 * engine knows nothing about the Management dashboard.
 */
const STATUS: PageFilter = {
  key: 'status',
  label: 'Status',
  defaultValue: 'open',
  choices: [
    { value: 'open', label: 'Open' },
    { value: 'closed', label: 'Closed' },
  ],
};

const EXAMPLE: DashboardArea = {
  key: 'example',
  filters: [STATUS],
  pageNeed: 'summary',
  defaultName: 'My overview',
  widgets: [
    {
      type: 'count', name: 'Count', description: 'How many.', icon: 'pin',
      sizes: ['s', 'm'], defaultSize: 's', need: 'summary',
      options: [option('what', 'Count', [{ value: 'tickets', label: 'Tickets' }, { value: 'people', label: 'People' }]), filterOption(STATUS)],
    },
    {
      type: 'latest', name: 'Latest', description: 'The newest items.', icon: 'list',
      sizes: ['m', 'w', 'f'], defaultSize: 'w', need: 'latest', scopeKeys: [],
      options: [],
    },
  ],
  defaultWidgets: () => [newWidget(EXAMPLE, 'count'), newWidget(EXAMPLE, 'latest')],
};

describe('personal dashboard engine', () => {
  it('registers areas and names their preference document', () => {
    registerDashboardArea(EXAMPLE);
    expect(dashboardArea('example')).toBe(EXAMPLE);
    expect(dashboardAreas().map((area) => area.key)).toEqual(expect.arrayContaining(['insights', 'example']));
    expect(preferenceIdOf(EXAMPLE)).toBe('dashboards_example');
    expect(preferenceIdOf(INSIGHTS_AREA)).toBe('insightsDashboards');
    expect(() => preferenceIdOf({ key: 'Bad key' })).toThrow();
    expect(() => registerDashboardArea({ ...EXAMPLE, key: 'twice', widgets: [EXAMPLE.widgets[0], EXAMPLE.widgets[0]] })).toThrow();
  });

  it('makes widgets and default layouts', () => {
    const widget = newWidget(EXAMPLE, 'count', { what: 'people' }, 'f');
    expect(widget).toMatchObject({ type: 'count', size: 's', options: { what: 'people', status: FOLLOW_PAGE } });
    expect(() => newWidget(EXAMPLE, 'nope')).toThrow();
    const layouts = defaultLayouts(EXAMPLE);
    expect(layouts.defaultId).toBe(DEFAULT_DASHBOARD_ID);
    expect(layouts.dashboards[0]).toMatchObject({ name: 'My overview' });
    expect(layouts.dashboards[0].widgets.map((w) => w.type)).toEqual(['count', 'latest']);
  });

  it('cleans saved layouts against the area', () => {
    const cleaned = cleanLayouts(EXAMPLE, {
      dashboards: [{ id: 'a', name: '', widgets: [{ id: 'x', type: 'kpi', size: 's', options: {} }, { id: 'y', type: 'count', size: 'w', options: { status: 'closed', what: '??' } }] }],
      defaultId: 'a',
    });
    expect(cleaned.dashboards[0].name).toBe('Dashboard');
    expect(cleaned.dashboards[0].widgets).toEqual([{ id: 'y', type: 'count', size: 's', options: { what: 'tickets', status: 'closed' } }]);
    const many = cleanLayouts({ ...EXAMPLE, maxDashboards: 2 }, { dashboards: Array.from({ length: MAX_DASHBOARDS + 5 }, (_, i) => ({ id: `d${i}`, name: 'x', widgets: [] })) });
    expect(many.dashboards).toHaveLength(2);
    expect(cleanLayouts(EXAMPLE, 'junk').dashboards[0].name).toBe('My overview');
  });

  it('works out each widget scope and loads each need once', () => {
    const page = defaultScope(EXAMPLE);
    expect(page).toEqual({ status: 'open' });
    const widgets = [newWidget(EXAMPLE, 'count'), newWidget(EXAMPLE, 'count', { what: 'people' }), newWidget(EXAMPLE, 'count', { status: 'closed' }), newWidget(EXAMPLE, 'latest'), newWidget(EXAMPLE, 'latest')];
    expect(widgetScope(EXAMPLE, widgets[0], page)).toEqual({ status: 'open' });
    expect(widgetScope(EXAMPLE, widgets[2], page)).toEqual({ status: 'closed' });
    expect(widgetScope(EXAMPLE, widgets[3], page)).toEqual({});
    const needs = dataNeeds(EXAMPLE, widgets, page);
    expect(needs.map((need) => need.key)).toEqual(['summary|status=open', 'summary|status=closed', 'latest']);
    expect(pageNeed(EXAMPLE, { status: 'closed' })).toEqual({ key: 'summary|status=closed', need: 'summary', scope: { status: 'closed' } });
    expect(needKey('a', { b: '1', a: '2' })).toBe('a|a=2|b=1');
  });

  it('moves any list of items with ids', () => {
    expect(moveWidget([{ id: 'a' }, { id: 'b' }], 'b', -1).map((item) => item.id)).toEqual(['b', 'a']);
  });
});
