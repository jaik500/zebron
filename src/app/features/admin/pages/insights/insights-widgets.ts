/**
 * Management dashboard widgets: the "insights" dashboard area of the shared
 * dashboard engine (shared/dashboards/personal). This file says which widgets
 * can be placed on a personal dashboard (Admin → Management dashboard), their
 * options, the page filters (period, country) and the default layout; the
 * engine does the rest (Customize, saving, loading each need once).
 *
 * A widget says which data it needs: 'report' for a period and country,
 * 'monthly' for a country. The page loads each distinct need once from
 * InsightsReportService and hands it to every widget that shares it.
 *
 * The thin wrappers at the end (cleanLayouts, widgetScope, dataNeeds...) keep
 * the Management dashboard's own names and shapes.
 */

import { InsightsCountryFilter, InsightsItemKind, InsightsRange } from '../../../../core/insights/insights';
import {
  DashboardArea,
  DashboardWidgetSize,
  MAX_DASHBOARDS,
  MAX_DASHBOARD_WIDGETS,
  PageFilter,
  PersonalLayouts,
  PersonalWidget,
  PersonalWidgetDefinition,
  cleanLayouts as cleanAreaLayouts,
  dataNeeds as areaNeeds,
  defaultLayouts as areaDefaultLayouts,
  filterOption,
  newWidget as newAreaWidget,
  option,
  registerDashboardArea,
  widgetScope as areaScope,
} from '../../../../shared/dashboards/personal/personal-dashboard';

export { DEFAULT_DASHBOARD_ID, MAX_DASHBOARD_NAME, moveWidget, moveWidgetTo } from '../../../../shared/dashboards/personal/personal-dashboard';

export type InsightsWidget = PersonalWidget;
export type InsightsLayouts = PersonalLayouts;
export type InsightsWidgetSize = DashboardWidgetSize;
export type InsightsWidgetDefinition = PersonalWidgetDefinition;

export const MAX_INSIGHTS_WIDGETS = MAX_DASHBOARD_WIDGETS;
export const MAX_INSIGHTS_DASHBOARDS = MAX_DASHBOARDS;

/** Page filters: the period and country buttons at the top of the page. */
export const PERIOD_FILTER: PageFilter = {
  key: 'period',
  label: 'Period',
  defaultValue: '30',
  choices: [
    { value: '7', label: '7 days' },
    { value: '30', label: '30 days' },
    { value: '90', label: '90 days' },
  ],
};

export const COUNTRY_FILTER: PageFilter = {
  key: 'country',
  label: 'Country',
  defaultValue: 'all',
  choices: [
    { value: 'all', label: 'All countries' },
    { value: 'US', label: 'United States' },
    { value: 'CM', label: 'Cameroon' },
  ],
};

const PERIOD = filterOption(PERIOD_FILTER);
const COUNTRY = filterOption(COUNTRY_FILTER);

export const KPI_METRICS = [
  { value: 'visits', label: 'Visits' },
  { value: 'visitors', label: 'Unique visitors' },
  { value: 'views', label: 'Page views' },
  { value: 'members', label: 'Active members' },
  { value: 'newVisitors', label: 'New visitors' },
  { value: 'signUps', label: 'Sign-ups' },
  { value: 'jobApplications', label: 'Job applications' },
  { value: 'enrolments', label: 'Course enrolments' },
] as const;

export const GAUGE_METRICS = [
  { value: 'signUpRate', label: 'Sign-up rate (sign-ups per unique visitor)' },
  { value: 'goodSpeed', label: 'Page loads with good speed' },
  { value: 'passRate', label: 'Test Center pass rate' },
  { value: 'newShare', label: 'Share of new visitors' },
  { value: 'memberShare', label: 'Share of visitors signed in' },
] as const;

const ITEM_KINDS: { value: InsightsItemKind; label: string }[] = [
  { value: 'job', label: 'Jobs' },
  { value: 'course', label: 'Courses' },
  { value: 'resource', label: 'Resources' },
  { value: 'blog', label: 'Blog posts' },
  { value: 'market', label: 'Market items' },
  { value: 'company', label: 'Company pages' },
];

export const INSIGHTS_WIDGETS: PersonalWidgetDefinition[] = [
  {
    type: 'kpi', name: 'Big number', icon: 'pin',
    description: 'One number with daily mini bars and the change against the previous period and last year.',
    sizes: ['s', 'm'], defaultSize: 's', need: 'report',
    options: [option('metric', 'Number', KPI_METRICS), PERIOD, COUNTRY],
  },
  {
    type: 'gauge', name: 'Gauge', icon: 'speed',
    description: 'A rate on a half-circle dial: sign-up rate, good speed, pass rate, new or signed-in visitors.',
    sizes: ['s', 'm'], defaultSize: 's', need: 'report',
    options: [option('metric', 'Rate', GAUGE_METRICS), PERIOD, COUNTRY],
  },
  {
    type: 'visits', name: 'Visits over time', icon: 'bar_chart',
    description: 'Visits per day (per week for 90 days) with unique visitors as a line.',
    sizes: ['m', 'w', 'f'], defaultSize: 'w', need: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'channels', name: 'Top channels', icon: 'alt_route',
    description: 'Where visits come from: search engines, Facebook, WhatsApp, LinkedIn, email, other websites, direct.',
    sizes: ['s', 'm', 'w'], defaultSize: 'm', need: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'landing', name: 'Top landing pages', icon: 'login',
    description: 'The pages visits start on, most first.',
    sizes: ['s', 'm', 'w'], defaultSize: 'm', need: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'devices', name: 'Devices', icon: 'devices',
    description: 'Visits from phones, tablets and computers.',
    sizes: ['s', 'm'], defaultSize: 's', need: 'report',
    options: [option('chart', 'Chart', [{ value: 'pie', label: 'Pie' }, { value: 'donut', label: 'Donut' }, { value: 'bars', label: 'Bars' }]), PERIOD, COUNTRY],
  },
  {
    type: 'newReturning', name: 'New and returning', icon: 'donut_large',
    description: 'New visitors against returning ones.',
    sizes: ['s', 'm'], defaultSize: 's', need: 'report',
    options: [option('chart', 'Chart', [{ value: 'donut', label: 'Donut' }, { value: 'pie', label: 'Pie' }, { value: 'bars', label: 'Bars' }]), PERIOD, COUNTRY],
  },
  {
    type: 'countries', name: 'Countries', icon: 'public',
    description: 'Visits from the United States, Cameroon and elsewhere (all countries only).',
    sizes: ['s', 'm'], defaultSize: 'm', need: 'report', fixed: { country: 'all' },
    options: [option('chart', 'Chart', [{ value: 'bars', label: 'Bars' }, { value: 'pie', label: 'Pie' }, { value: 'donut', label: 'Donut' }]), PERIOD],
  },
  {
    type: 'monthly', name: 'Monthly conversions', icon: 'stacked_bar_chart',
    description: 'Bars: sign-ups, job applications and enrolments per month; line: sign-up rate.',
    sizes: ['w', 'f'], defaultSize: 'f', need: 'monthly', scopeKeys: ['country'],
    options: [
      option('series', 'Bars', [
        { value: 'all', label: 'Sign-ups, applications and enrolments' },
        { value: 'signUps', label: 'Sign-ups' },
        { value: 'jobApplications', label: 'Job applications' },
        { value: 'enrolments', label: 'Course enrolments' },
      ]),
      COUNTRY,
    ],
  },
  {
    type: 'apps', name: 'Interest by application', icon: 'apps',
    description: 'Page views per application: Jobs, Courses, Test Center, RondConnect, Resources, Market…',
    sizes: ['m', 'w', 'f'], defaultSize: 'm', need: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'top', name: 'Most viewed', icon: 'leaderboard',
    description: 'The 10 most viewed jobs, courses, resources, blog posts, Market items or company pages.',
    sizes: ['s', 'm', 'w'], defaultSize: 'm', need: 'report',
    options: [option('kind', 'Show', ITEM_KINDS), PERIOD, COUNTRY],
  },
  {
    type: 'outcomes', name: 'Outcomes', icon: 'flag',
    description: 'Sign-ups, job applications, enrolments, completions, Test Center results and passes, organizations.',
    sizes: ['m', 'w', 'f'], defaultSize: 'm', need: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'speed', name: 'Speed against the benchmark', icon: 'bolt',
    description: '75th percentile of LCP, INP, CLS, FCP and TTFB against Google\u2019s thresholds.',
    sizes: ['m', 'w', 'f'], defaultSize: 'w', need: 'report',
    options: [
      option('view', 'Show', [
        { value: 'tiles', label: 'Metric tiles' },
        { value: 'app', label: 'By application' },
        { value: 'connection', label: 'By connection' },
      ]),
      PERIOD,
      COUNTRY,
    ],
  },
];

export function widgetDefinition(type: string): PersonalWidgetDefinition | undefined {
  return INSIGHTS_WIDGETS.find((definition) => definition.type === type);
}

const KPI_TITLES: Record<string, string> = {
  visits: 'Visits',
  visitors: 'Unique visitors',
  views: 'Page views',
  members: 'Active members',
  newVisitors: 'New visitors',
  signUps: 'Sign-ups',
  jobApplications: 'Job applications',
  enrolments: 'Course enrolments',
};
const GAUGE_TITLES: Record<string, string> = {
  signUpRate: 'Sign-up rate',
  goodSpeed: 'Good speed',
  passRate: 'Test Center pass rate',
  newShare: 'New visitors',
  memberShare: 'Signed-in visitors',
};
const TOP_TITLES: Record<string, string> = {
  job: 'Top jobs',
  course: 'Top courses',
  resource: 'Top resources',
  blog: 'Top blog posts',
  market: 'Top Market items',
  company: 'Top company pages',
};
const SPEED_TITLES: Record<string, string> = {
  tiles: 'Speed against the benchmark',
  app: 'Speed by application',
  connection: 'Speed by connection',
};

/** A widget's heading: the number, rate, list or view it shows. */
export function insightsTitle(widget: PersonalWidget): string {
  const o = widget.options;
  switch (widget.type) {
    case 'kpi':
      return KPI_TITLES[o['metric']] ?? 'Big number';
    case 'gauge':
      return GAUGE_TITLES[o['metric']] ?? 'Gauge';
    case 'top':
      return TOP_TITLES[o['kind']] ?? 'Most viewed';
    case 'speed':
      return SPEED_TITLES[o['view']] ?? 'Speed against the benchmark';
    default:
      return widgetDefinition(widget.type)?.name ?? widget.type;
  }
}

/** A new widget of a type with its default size and options. */
export function newWidget(type: string, options: Record<string, string> = {}, size?: DashboardWidgetSize): PersonalWidget {
  return newAreaWidget(INSIGHTS_AREA, type, options, size);
}

/** The default layout for top management. */
export function defaultWidgets(): PersonalWidget[] {
  return [
    newWidget('kpi', { metric: 'visits' }),
    newWidget('kpi', { metric: 'visitors' }),
    newWidget('kpi', { metric: 'signUps' }),
    newWidget('gauge', { metric: 'signUpRate' }),
    newWidget('channels'),
    newWidget('landing'),
    newWidget('devices', { chart: 'pie' }),
    newWidget('newReturning', { chart: 'donut' }),
    newWidget('countries'),
    newWidget('monthly'),
    newWidget('apps'),
    newWidget('outcomes'),
    newWidget('top', { kind: 'job' }),
    newWidget('top', { kind: 'course' }),
    newWidget('speed', { view: 'tiles' }, 'w'),
    newWidget('gauge', { metric: 'goodSpeed' }),
  ];
}

/**
 * The Management dashboard's dashboard area. Its layouts stay in
 * users/{uid}/preferences/insightsDashboards (the document it used before
 * the engine), so nobody's saved dashboards are lost.
 */
export const INSIGHTS_AREA: DashboardArea = registerDashboardArea({
  key: 'insights',
  preferenceId: 'insightsDashboards',
  widgets: INSIGHTS_WIDGETS,
  filters: [PERIOD_FILTER, COUNTRY_FILTER],
  pageNeed: 'report',
  defaultName: 'Top management',
  defaultWidgets,
  starterWidgets: () => [newWidget('kpi', { metric: 'visits' }), newWidget('visits')],
  title: insightsTitle,
  resetMessage: 'Its widgets are replaced by the default layout for top management. Your other dashboards are kept.',
  errorMessage: 'The management dashboard is not available right now (ZPLT-INS-001).',
});

type Page = { range: InsightsRange; country: InsightsCountryFilter };

/** The page's period and country as the engine's filter values. */
export function insightsScope(page: Page): Record<string, string> {
  return { period: String(page.range), country: page.country };
}

export function defaultLayouts(): PersonalLayouts {
  return areaDefaultLayouts(INSIGHTS_AREA);
}

/** A saved layout made safe: unknown widgets and options dropped, limits applied; the default when nothing is left. */
export function cleanLayouts(value: unknown): PersonalLayouts {
  return cleanAreaLayouts(INSIGHTS_AREA, value);
}

/** The engine's filter values as a period and country. */
export function pageOf(scope: Record<string, string>, fallback: Page = { range: 30, country: 'all' }): Page {
  const range = Number(scope['period']);
  return {
    range: range === 7 || range === 30 || range === 90 ? range : fallback.range,
    country: (scope['country'] as InsightsCountryFilter | undefined) ?? fallback.country,
  };
}

/** The period and country a widget shows. */
export function widgetScope(widget: PersonalWidget, page: Page): Page {
  return pageOf(areaScope(INSIGHTS_AREA, widget, insightsScope(page)), page);
}

/** The distinct data a dashboard needs, so each is loaded once whatever the number of widgets. */
export function dataNeeds(widgets: readonly PersonalWidget[], page: Page): { reports: Page[]; monthly: InsightsCountryFilter[] } {
  const needs = areaNeeds(INSIGHTS_AREA, widgets, insightsScope(page));
  return {
    reports: needs.filter((need) => need.need === 'report').map((need) => pageOf(need.scope, page)),
    monthly: needs.filter((need) => need.need === 'monthly').map((need) => need.scope['country'] as InsightsCountryFilter),
  };
}

/**
 * Sign-ups per unique visitor, or null when it cannot be trusted: no visitors,
 * or more sign-ups than visitors (visits are counted only since the counter
 * started, while every new account counts as a sign-up).
 */
export function signUpRate(signUps: number | null | undefined, visitors: number): number | null {
  if (signUps === null || signUps === undefined || !visitors || signUps > visitors) return null;
  return signUps / visitors;
}
