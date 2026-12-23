/**
 * Management dashboard widgets: what can be placed on a personal dashboard
 * (Admin → Management dashboard), their options and the default layout.
 *
 * Pure (no Angular), so layouts can be checked in tests and the registry can
 * be reused by organization dashboards later: a widget only says which data
 * it needs ('report' for a period and country, 'monthly' for a country); the
 * page asks an InsightsDataSource for each distinct need once and hands the
 * result to every widget that shares it. An organization dashboard would
 * supply its own data source (its own data, its own access rules) and the
 * same widgets.
 */

import { InsightsCountryFilter, InsightsItemKind, InsightsMonth, InsightsRange, InsightsReport } from '../../../../core/insights/insights';

/** Width on the 4-column grid of large screens: 1, 2, 3 or 4 columns. Tablets use 2 columns, phones 1. */
export type InsightsWidgetSize = 's' | 'm' | 'w' | 'f';
export const INSIGHTS_WIDGET_SIZES: { key: InsightsWidgetSize; label: string }[] = [
  { key: 's', label: 'Small' },
  { key: 'm', label: 'Medium' },
  { key: 'w', label: 'Wide' },
  { key: 'f', label: 'Full width' },
];

export const MAX_INSIGHTS_WIDGETS = 24;
export const MAX_INSIGHTS_DASHBOARDS = 10;
export const MAX_DASHBOARD_NAME = 60;

export interface InsightsWidget {
  id: string;
  type: string;
  size: InsightsWidgetSize;
  /** Option values; 'page' for period or country means "follow the page's choice". */
  options: Record<string, string>;
}

export interface InsightsDashboard {
  id: string;
  name: string;
  widgets: InsightsWidget[];
}

export interface InsightsLayouts {
  dashboards: InsightsDashboard[];
  defaultId: string;
}

/** Where widgets get their numbers (the platform's: GET /api/admin/insights). */
export interface InsightsDataSource {
  report(range: InsightsRange, country: InsightsCountryFilter): Promise<InsightsReport>;
  monthly(country: InsightsCountryFilter): Promise<InsightsMonth[]>;
}

export interface WidgetOption {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  defaultValue: string;
}

export interface InsightsWidgetDefinition {
  type: string;
  name: string;
  description: string;
  icon: string;
  sizes: InsightsWidgetSize[];
  defaultSize: InsightsWidgetSize;
  /** 'report': one period and country; 'monthly': the last 6 months for a country. */
  data: 'report' | 'monthly';
  options: WidgetOption[];
}

const PERIOD: WidgetOption = {
  key: 'period',
  label: 'Period',
  defaultValue: 'page',
  choices: [
    { value: 'page', label: 'Same as the page' },
    { value: '7', label: '7 days' },
    { value: '30', label: '30 days' },
    { value: '90', label: '90 days' },
  ],
};

const COUNTRY: WidgetOption = {
  key: 'country',
  label: 'Country',
  defaultValue: 'page',
  choices: [
    { value: 'page', label: 'Same as the page' },
    { value: 'all', label: 'All countries' },
    { value: 'US', label: 'United States' },
    { value: 'CM', label: 'Cameroon' },
  ],
};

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

const option = (key: string, label: string, choices: readonly { value: string; label: string }[], defaultValue = choices[0].value): WidgetOption => ({
  key,
  label,
  choices: [...choices],
  defaultValue,
});

export const INSIGHTS_WIDGETS: InsightsWidgetDefinition[] = [
  {
    type: 'kpi', name: 'Big number', icon: 'pin',
    description: 'One number with daily mini bars and the change against the previous period and last year.',
    sizes: ['s', 'm'], defaultSize: 's', data: 'report',
    options: [option('metric', 'Number', KPI_METRICS), PERIOD, COUNTRY],
  },
  {
    type: 'gauge', name: 'Gauge', icon: 'speed',
    description: 'A rate on a half-circle dial: sign-up rate, good speed, pass rate, new or signed-in visitors.',
    sizes: ['s', 'm'], defaultSize: 's', data: 'report',
    options: [option('metric', 'Rate', GAUGE_METRICS), PERIOD, COUNTRY],
  },
  {
    type: 'visits', name: 'Visits over time', icon: 'bar_chart',
    description: 'Visits per day (per week for 90 days) with unique visitors as a line.',
    sizes: ['m', 'w', 'f'], defaultSize: 'w', data: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'channels', name: 'Top channels', icon: 'alt_route',
    description: 'Where visits come from: search engines, Facebook, WhatsApp, LinkedIn, email, other websites, direct.',
    sizes: ['s', 'm', 'w'], defaultSize: 'm', data: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'landing', name: 'Top landing pages', icon: 'login',
    description: 'The pages visits start on, most first.',
    sizes: ['s', 'm', 'w'], defaultSize: 'm', data: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'devices', name: 'Devices', icon: 'devices',
    description: 'Visits from phones, tablets and computers.',
    sizes: ['s', 'm'], defaultSize: 's', data: 'report',
    options: [option('chart', 'Chart', [{ value: 'pie', label: 'Pie' }, { value: 'donut', label: 'Donut' }, { value: 'bars', label: 'Bars' }]), PERIOD, COUNTRY],
  },
  {
    type: 'newReturning', name: 'New and returning', icon: 'donut_large',
    description: 'New visitors against returning ones.',
    sizes: ['s', 'm'], defaultSize: 's', data: 'report',
    options: [option('chart', 'Chart', [{ value: 'donut', label: 'Donut' }, { value: 'pie', label: 'Pie' }, { value: 'bars', label: 'Bars' }]), PERIOD, COUNTRY],
  },
  {
    type: 'countries', name: 'Countries', icon: 'public',
    description: 'Visits from the United States, Cameroon and elsewhere (all countries only).',
    sizes: ['s', 'm'], defaultSize: 'm', data: 'report',
    options: [option('chart', 'Chart', [{ value: 'bars', label: 'Bars' }, { value: 'pie', label: 'Pie' }, { value: 'donut', label: 'Donut' }]), PERIOD],
  },
  {
    type: 'monthly', name: 'Monthly conversions', icon: 'stacked_bar_chart',
    description: 'Bars: sign-ups, job applications and enrolments per month; line: sign-up rate.',
    sizes: ['w', 'f'], defaultSize: 'f', data: 'monthly',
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
    sizes: ['m', 'w', 'f'], defaultSize: 'm', data: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'top', name: 'Most viewed', icon: 'leaderboard',
    description: 'The 10 most viewed jobs, courses, resources, blog posts, Market items or company pages.',
    sizes: ['s', 'm', 'w'], defaultSize: 'm', data: 'report',
    options: [option('kind', 'Show', ITEM_KINDS), PERIOD, COUNTRY],
  },
  {
    type: 'outcomes', name: 'Outcomes', icon: 'flag',
    description: 'Sign-ups, job applications, enrolments, completions, Test Center results and passes, organizations.',
    sizes: ['m', 'w', 'f'], defaultSize: 'm', data: 'report',
    options: [PERIOD, COUNTRY],
  },
  {
    type: 'speed', name: 'Speed against the benchmark', icon: 'bolt',
    description: '75th percentile of LCP, INP, CLS, FCP and TTFB against Google\u2019s thresholds.',
    sizes: ['m', 'w', 'f'], defaultSize: 'w', data: 'report',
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

export function widgetDefinition(type: string): InsightsWidgetDefinition | undefined {
  return INSIGHTS_WIDGETS.find((definition) => definition.type === type);
}

let counter = 0;
export function newInsightsId(prefix = 'w'): string {
  counter = (counter + 1) % 1296;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`.slice(0, 20);
}

/** A new widget of a type with its default size and options. */
export function newWidget(type: string, options: Record<string, string> = {}, size?: InsightsWidgetSize): InsightsWidget {
  const definition = widgetDefinition(type);
  if (!definition) throw new Error(`Unknown widget ${type}`);
  const values: Record<string, string> = {};
  for (const item of definition.options) values[item.key] = options[item.key] ?? item.defaultValue;
  return { id: newInsightsId(), type, size: size && definition.sizes.includes(size) ? size : definition.defaultSize, options: values };
}

/** The default layout for top management. */
export function defaultWidgets(): InsightsWidget[] {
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

export const DEFAULT_DASHBOARD_ID = 'main';

export function defaultLayouts(): InsightsLayouts {
  return { dashboards: [{ id: DEFAULT_DASHBOARD_ID, name: 'Top management', widgets: defaultWidgets() }], defaultId: DEFAULT_DASHBOARD_ID };
}

const ID = /^[A-Za-z0-9_-]{1,40}$/;

function cleanWidget(value: unknown): InsightsWidget | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  const definition = typeof raw['type'] === 'string' ? widgetDefinition(raw['type']) : undefined;
  if (!definition || typeof raw['id'] !== 'string' || !ID.test(raw['id'])) return null;
  const size = definition.sizes.includes(raw['size'] as InsightsWidgetSize) ? (raw['size'] as InsightsWidgetSize) : definition.defaultSize;
  const given = typeof raw['options'] === 'object' && raw['options'] !== null ? (raw['options'] as Record<string, unknown>) : {};
  const options: Record<string, string> = {};
  for (const item of definition.options) {
    const chosen = given[item.key];
    options[item.key] = typeof chosen === 'string' && item.choices.some((choice) => choice.value === chosen) ? chosen : item.defaultValue;
  }
  return { id: raw['id'], type: definition.type, size, options };
}

/** A saved layout made safe: unknown widgets and options dropped, limits applied; the default when nothing is left. */
export function cleanLayouts(value: unknown): InsightsLayouts {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const list = Array.isArray(raw['dashboards']) ? raw['dashboards'] : [];
  const dashboards: InsightsDashboard[] = [];
  const ids = new Set<string>();
  for (const item of list.slice(0, MAX_INSIGHTS_DASHBOARDS)) {
    if (typeof item !== 'object' || item === null) continue;
    const dashboard = item as Record<string, unknown>;
    const id = typeof dashboard['id'] === 'string' && ID.test(dashboard['id']) && !ids.has(dashboard['id']) ? dashboard['id'] : null;
    if (!id) continue;
    ids.add(id);
    const name = (typeof dashboard['name'] === 'string' ? dashboard['name'] : '').trim().slice(0, MAX_DASHBOARD_NAME) || 'Dashboard';
    const seen = new Set<string>();
    const widgets = (Array.isArray(dashboard['widgets']) ? dashboard['widgets'] : [])
      .map(cleanWidget)
      .filter((widget): widget is InsightsWidget => !!widget && !seen.has(widget.id) && !!seen.add(widget.id))
      .slice(0, MAX_INSIGHTS_WIDGETS);
    dashboards.push({ id, name, widgets });
  }
  if (!dashboards.length) return defaultLayouts();
  const defaultId = typeof raw['defaultId'] === 'string' && ids.has(raw['defaultId']) ? raw['defaultId'] : dashboards[0].id;
  return { dashboards, defaultId };
}

/** Moves a widget by `by` places (negative: earlier); the list unchanged at the ends. */
export function moveWidget(widgets: readonly InsightsWidget[], id: string, by: number): InsightsWidget[] {
  const from = widgets.findIndex((widget) => widget.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= widgets.length) return [...widgets];
  const next = [...widgets];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Moves a widget to the place of another (drag and drop). */
export function moveWidgetTo(widgets: readonly InsightsWidget[], id: string, targetId: string): InsightsWidget[] {
  const from = widgets.findIndex((widget) => widget.id === id);
  const to = widgets.findIndex((widget) => widget.id === targetId);
  if (from < 0 || to < 0 || from === to) return [...widgets];
  return moveWidget(widgets, id, to - from);
}

/** The period and country a widget shows. */
export function widgetScope(
  widget: InsightsWidget,
  page: { range: InsightsRange; country: InsightsCountryFilter },
): { range: InsightsRange; country: InsightsCountryFilter } {
  const period = widget.options['period'];
  const country = widget.options['country'];
  return {
    range: period === '7' || period === '30' || period === '90' ? (Number(period) as InsightsRange) : page.range,
    country: country === 'all' || country === 'US' || country === 'CM' ? country : widget.type === 'countries' ? 'all' : page.country,
  };
}

/** The distinct data a dashboard needs, so each is loaded once whatever the number of widgets. */
export function dataNeeds(
  widgets: readonly InsightsWidget[],
  page: { range: InsightsRange; country: InsightsCountryFilter },
): { reports: { range: InsightsRange; country: InsightsCountryFilter }[]; monthly: InsightsCountryFilter[] } {
  const reports = new Map<string, { range: InsightsRange; country: InsightsCountryFilter }>();
  const monthly = new Set<InsightsCountryFilter>();
  for (const widget of widgets) {
    const definition = widgetDefinition(widget.type);
    if (!definition) continue;
    const scope = widgetScope(widget, page);
    if (definition.data === 'monthly') monthly.add(scope.country);
    else reports.set(`${scope.range}:${scope.country}`, scope);
  }
  return { reports: [...reports.values()], monthly: [...monthly] };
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
