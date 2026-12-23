import { describe, expect, it } from 'vitest';

import { FOLLOW_PAGE, filterSetting, resolveSetting } from '../../src/app/shared/dashboards/page-filters';
import {
  DEFAULT_PERSONAL_ID,
  KnownWidget,
  MAX_PERSONAL_DASHBOARDS,
  PersonalArea,
  cleanLayouts,
  defaultFilters,
  defaultLayouts,
  placeWidget,
  preferenceIdOf,
  toDashboard,
  withDashboard,
  withoutDashboard,
} from '../../src/app/shared/dashboards/personal-dashboards';

/** A second, made-up personal dashboard area: the helpers know nothing about the Management dashboard. */
const STATUS = { key: 'status', label: 'Status', defaultValue: 'open', choices: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }] };
const COUNT: KnownWidget = {
  sizes: ['s', 'm'],
  defaultSize: 's',
  settings: [{ key: 'what', kind: 'select', options: [{ value: 'tickets' }, { value: 'people' }], defaultValue: 'tickets' }, filterSetting(STATUS), { key: 'limit', kind: 'number', defaultValue: 5 }],
};
const known = (type: string) => (type === 'example.count' ? COUNT : undefined);
const EXAMPLE: PersonalArea = {
  key: 'example',
  filters: [STATUS],
  defaultName: 'My overview',
  defaultWidgets: () => [placeWidget('example.count', COUNT)],
  typeOf: (saved) => `example.${saved}`,
};

describe('personal dashboard areas', () => {
  it('names the preference document', () => {
    expect(preferenceIdOf(EXAMPLE)).toBe('dashboards_example');
    expect(preferenceIdOf({ key: 'insights', preferenceId: 'insightsDashboards' })).toBe('insightsDashboards');
    expect(() => preferenceIdOf({ key: 'Bad key' })).toThrow();
  });

  it('places widgets with their defaults', () => {
    const widget = placeWidget('example.count', COUNT, { what: 'people', status: 'nope' }, 'f');
    expect(widget).toMatchObject({ type: 'example.count', size: 's', title: '', config: { what: 'people', status: FOLLOW_PAGE, limit: 5 } });
    expect(defaultLayouts(EXAMPLE)).toMatchObject({ defaultId: DEFAULT_PERSONAL_ID, dashboards: [{ name: 'My overview' }] });
    expect(defaultFilters(EXAMPLE)).toEqual({ status: 'open' });
  });

  it('cleans saved layouts, including ones saved before the engine', () => {
    const cleaned = cleanLayouts(
      EXAMPLE,
      {
        defaultId: 'missing',
        dashboards: [
          {
            id: 'a', name: '  Mine  ',
            widgets: [
              { id: 'w1', type: 'count', size: 'f', options: { what: 'people', status: 'closed', extra: 'x' } },
              { id: 'w1', type: 'example.count', size: 's', config: {} },
              { id: 'w2', type: 'unknown', size: 's', config: {} },
              { id: 'bad id!', type: 'example.count', size: 's', config: {} },
            ],
          },
          { id: 'a', name: 'Duplicate', widgets: [] },
          'junk',
        ],
      },
      known,
    );
    expect(cleaned.defaultId).toBe('a');
    expect(cleaned.dashboards).toHaveLength(1);
    expect(cleaned.dashboards[0].name).toBe('Mine');
    expect(cleaned.dashboards[0].widgets).toEqual([{ id: 'w1', type: 'example.count', size: 's', title: '', config: { what: 'people', status: 'closed', limit: 5 } }]);
    const many = cleanLayouts(EXAMPLE, { dashboards: Array.from({ length: 20 }, (_, i) => ({ id: `d${i}`, name: 'x', widgets: [] })), defaultId: 'd3' }, known);
    expect(many.dashboards).toHaveLength(MAX_PERSONAL_DASHBOARDS);
    expect(many.defaultId).toBe('d3');
    expect(cleanLayouts(EXAMPLE, null, known).dashboards[0].name).toBe('My overview');
  });

  it('turns a personal dashboard into the engine model and back', () => {
    const layouts = defaultLayouts(EXAMPLE);
    const dashboard = toDashboard(EXAMPLE, layouts.dashboards[0], layouts, 'u1');
    expect(dashboard).toMatchObject({ id: 'main', appId: 'example', scope: 'personal', isDefault: true, ownerId: 'u1' });
    const renamed = withDashboard(layouts, { ...dashboard, name: '  New name ', widgets: [] });
    expect(renamed.dashboards[0]).toEqual({ id: 'main', name: 'New name', widgets: [] });
    const two = { ...layouts, dashboards: [...layouts.dashboards, { id: 'b', name: 'B', widgets: [] }] };
    expect(withoutDashboard(two, 'main')).toEqual({ dashboards: [{ id: 'b', name: 'B', widgets: [] }], defaultId: 'b' });
    expect(withoutDashboard(layouts, 'main')).toBe(layouts);
  });

  it('follows page filters unless a widget picks its own', () => {
    const context = { filters: { status: 'closed' } };
    expect(resolveSetting({ status: FOLLOW_PAGE }, 'status', context)).toBe('closed');
    expect(resolveSetting({}, 'status', context)).toBe('closed');
    expect(resolveSetting({ status: 'open' }, 'status', context)).toBe('open');
    expect(resolveSetting({}, 'other', context, 'x')).toBe('x');
  });
});
