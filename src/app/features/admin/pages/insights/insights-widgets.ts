/**
 * Management dashboard widgets, registered on the shared dashboard engine
 * (shared/dashboards): the "insights" personal dashboard area for platform
 * administrators (/admin/insights).
 *
 * - Widgets: INSIGHTS_WIDGETS (types insights.*, offered only on this area),
 *   drawn by InsightsEngineWidgetComponent.
 * - Data sources: insights.report (a period and country) and
 *   insights.monthly (6 months for a country), through InsightsReportService.
 *   Their share key is the period and country only, so every widget on the
 *   same scope shares one load.
 * - Area: INSIGHTS_AREA (page filters, default layout, the person's layouts
 *   in users/{uid}/preferences/insightsDashboards).
 *
 * The definitions are plain data (no Angular) so tests can check them;
 * insights-dashboard-setup.ts has the data sources and registers both.
 */

import type { InsightsCountryFilter, InsightsItemKind, InsightsRange } from '../../../../core/insights/insights';
import type { DashboardWidget, WidgetSize } from '../../../../shared/dashboards/dashboard.model';
import { PageFilter, filterSetting, resolveSetting } from '../../../../shared/dashboards/page-filters';
import { PersonalArea, placeWidget } from '../../../../shared/dashboards/personal-dashboards';
import type { WidgetDefinition, WidgetSetting } from '../../../../shared/dashboards/widget.registry';

export const INSIGHTS_AREA_KEY = 'insights';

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

function select(key: string, label: string, options: readonly { value: string; label: string }[]): WidgetSetting {
  return { key, label, kind: 'select', options: [...options], defaultValue: options[0].value };
}

const PERIOD = filterSetting(PERIOD_FILTER);
const COUNTRY = filterSetting(COUNTRY_FILTER);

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

const CHARTS = (first: 'pie' | 'donut' | 'bars') =>
  select('chart', 'Chart', [
    { value: 'pie', label: 'Pie' },
    { value: 'donut', label: 'Donut' },
    { value: 'bars', label: 'Bars' },
  ].sort((a, b) => (a.value === first ? -1 : b.value === first ? 1 : 0)));

const TITLES: Record<string, Record<string, string>> = {
  kpi: { visits: 'Visits', visitors: 'Unique visitors', views: 'Page views', members: 'Active members', newVisitors: 'New visitors', signUps: 'Sign-ups', jobApplications: 'Job applications', enrolments: 'Course enrolments' },
  gauge: { signUpRate: 'Sign-up rate', goodSpeed: 'Good speed', passRate: 'Test Center pass rate', newShare: 'New visitors', memberShare: 'Signed-in visitors' },
  top: { job: 'Top jobs', course: 'Top courses', resource: 'Top resources', blog: 'Top blog posts', market: 'Top Market items', company: 'Top company pages' },
  speed: { tiles: 'Speed against the benchmark', app: 'Speed by application', connection: 'Speed by connection' },
};
const TITLE_KEY: Record<string, string> = { kpi: 'metric', gauge: 'metric', top: 'kind', speed: 'view' };

/** The period and country a widget shows (countries are always for all countries; monthly has no period). */
export function insightsScope(type: string, config: Record<string, unknown>, context: { filters?: Record<string, string> }): { range: InsightsRange; country: InsightsCountryFilter } {
  const range = Number(resolveSetting(config, 'period', context, PERIOD_FILTER.defaultValue));
  const country = resolveSetting(config, 'country', context, COUNTRY_FILTER.defaultValue);
  return {
    range: range === 7 || range === 90 ? range : 30,
    country: shortType(type) === 'countries' ? 'all' : country === 'US' || country === 'CM' ? country : 'all',
  };
}

function shortType(type: string): string {
  return type.startsWith(`${INSIGHTS_AREA_KEY}.`) ? type.slice(INSIGHTS_AREA_KEY.length + 1) : type;
}

const COUNTRY_LABELS: Record<string, string> = Object.fromEntries(COUNTRY_FILTER.choices.map((choice) => [choice.value, choice.label]));

const lazyWidget = () => import('./insights-engine-widget.component').then((m) => m.InsightsEngineWidgetComponent);

interface Spec {
  type: string;
  name: string;
  icon: string;
  description: string;
  sizes: WidgetSize[];
  defaultSize: WidgetSize;
  monthly?: boolean;
  settings: WidgetSetting[];
}

const SPECS: Spec[] = [
  { type: 'kpi', name: 'Big number', icon: 'pin', description: 'One number with daily mini bars and the change against the previous period and last year.', sizes: ['s', 'm'], defaultSize: 's', settings: [select('metric', 'Number', KPI_METRICS), PERIOD, COUNTRY] },
  { type: 'gauge', name: 'Gauge', icon: 'speed', description: 'A rate on a half-circle dial: sign-up rate, good speed, pass rate, new or signed-in visitors.', sizes: ['s', 'm'], defaultSize: 's', settings: [select('metric', 'Rate', GAUGE_METRICS), PERIOD, COUNTRY] },
  { type: 'visits', name: 'Visits over time', icon: 'bar_chart', description: 'Visits per day (per week for 90 days) with unique visitors as a line.', sizes: ['m', 'w', 'f'], defaultSize: 'w', settings: [PERIOD, COUNTRY] },
  { type: 'channels', name: 'Top channels', icon: 'alt_route', description: 'Where visits come from: search engines, Facebook, WhatsApp, LinkedIn, email, other websites, direct.', sizes: ['s', 'm', 'w'], defaultSize: 'm', settings: [PERIOD, COUNTRY] },
  { type: 'landing', name: 'Top landing pages', icon: 'login', description: 'The pages visits start on, most first.', sizes: ['s', 'm', 'w'], defaultSize: 'm', settings: [PERIOD, COUNTRY] },
  { type: 'devices', name: 'Devices', icon: 'devices', description: 'Visits from phones, tablets and computers.', sizes: ['s', 'm'], defaultSize: 's', settings: [CHARTS('pie'), PERIOD, COUNTRY] },
  { type: 'newReturning', name: 'New and returning', icon: 'donut_large', description: 'New visitors against returning ones.', sizes: ['s', 'm'], defaultSize: 's', settings: [CHARTS('donut'), PERIOD, COUNTRY] },
  { type: 'countries', name: 'Countries', icon: 'public', description: 'Visits from the United States, Cameroon and elsewhere (all countries only).', sizes: ['s', 'm'], defaultSize: 'm', settings: [CHARTS('bars'), PERIOD] },
  {
    type: 'monthly', name: 'Monthly conversions', icon: 'stacked_bar_chart', description: 'Bars: sign-ups, job applications and enrolments per month; line: sign-up rate.', sizes: ['w', 'f'], defaultSize: 'f', monthly: true,
    settings: [
      select('series', 'Bars', [
        { value: 'all', label: 'Sign-ups, applications and enrolments' },
        { value: 'signUps', label: 'Sign-ups' },
        { value: 'jobApplications', label: 'Job applications' },
        { value: 'enrolments', label: 'Course enrolments' },
      ]),
      COUNTRY,
    ],
  },
  { type: 'apps', name: 'Interest by application', icon: 'apps', description: 'Page views per application: Jobs, Courses, Test Center, RondConnect, Resources, Market…', sizes: ['m', 'w', 'f'], defaultSize: 'm', settings: [PERIOD, COUNTRY] },
  { type: 'top', name: 'Most viewed', icon: 'leaderboard', description: 'The 10 most viewed jobs, courses, resources, blog posts, Market items or company pages.', sizes: ['s', 'm', 'w'], defaultSize: 'm', settings: [select('kind', 'Show', ITEM_KINDS), PERIOD, COUNTRY] },
  { type: 'outcomes', name: 'Outcomes', icon: 'flag', description: 'Sign-ups, job applications, enrolments, completions, Test Center results and passes, organizations.', sizes: ['m', 'w', 'f'], defaultSize: 'm', settings: [PERIOD, COUNTRY] },
  {
    type: 'speed', name: 'Speed against the benchmark', icon: 'bolt', description: '75th percentile of LCP, INP, CLS, FCP and TTFB against Google\u2019s thresholds.', sizes: ['m', 'w', 'f'], defaultSize: 'w',
    settings: [
      select('view', 'Show', [
        { value: 'tiles', label: 'Metric tiles' },
        { value: 'app', label: 'By application' },
        { value: 'connection', label: 'By connection' },
      ]),
      PERIOD,
      COUNTRY,
    ],
  },
];

/** The Management dashboard's widgets on the engine. */
export const INSIGHTS_WIDGETS: WidgetDefinition[] = SPECS.map((spec) => ({
  type: `${INSIGHTS_AREA_KEY}.${spec.type}`,
  name: spec.name,
  description: spec.description,
  icon: spec.icon,
  apps: [INSIGHTS_AREA_KEY],
  sizes: spec.sizes,
  defaultSize: spec.defaultSize,
  dataSource: spec.monthly ? 'insights.monthly' : spec.type === 'countries' ? 'insights.reportAll' : 'insights.report',
  settings: spec.settings,
  titleOf: (config) => (TITLE_KEY[spec.type] ? TITLES[spec.type][String(config[TITLE_KEY[spec.type]])] ?? '' : ''),
  subtitleOf: (config, context) => {
    const scope = insightsScope(spec.type, config, context);
    const country = { text: COUNTRY_LABELS[scope.country] ?? scope.country };
    return spec.monthly ? [{ text: 'Last 6 months' }, country] : [{ text: '{0} days', params: [scope.range] }, country];
  },
  component: lazyWidget,
}));

export function insightsWidget(type: string): WidgetDefinition | undefined {
  const full = type.includes('.') ? type : `${INSIGHTS_AREA_KEY}.${type}`;
  return INSIGHTS_WIDGETS.find((definition) => definition.type === full);
}

/** A placed Management dashboard widget (short type, e.g. 'kpi'), with its default size and settings. */
export function newWidget(type: string, config: Record<string, unknown> = {}, size?: WidgetSize): DashboardWidget {
  const definition = insightsWidget(type);
  if (!definition) throw new Error(`Unknown widget ${type}`);
  return placeWidget(definition.type, definition, config, size);
}

/** The default layout for top management. */
export function defaultWidgets(): DashboardWidget[] {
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
 * The Management dashboard's personal dashboard area. Layouts stay in
 * users/{uid}/preferences/insightsDashboards (the document used before the
 * engine); widget types saved then ('kpi') are read as today's ('insights.kpi').
 */
export const INSIGHTS_AREA: PersonalArea = {
  key: INSIGHTS_AREA_KEY,
  preferenceId: 'insightsDashboards',
  filters: [PERIOD_FILTER, COUNTRY_FILTER],
  defaultName: 'Top management',
  defaultWidgets,
  starterWidgets: () => [newWidget('kpi', { metric: 'visits' }), newWidget('visits')],
  resetMessage: 'Its widgets are replaced by the default layout for top management. Your other dashboards are kept.',
  maxWidgets: 24,
  typeOf: (saved) => (saved.includes('.') ? saved : `${INSIGHTS_AREA_KEY}.${saved}`),
};

/**
 * Sign-ups per unique visitor, or null when it cannot be trusted: no visitors,
 * or more sign-ups than visitors (visits are counted only since the counter
 * started, while every new account counts as a sign-up).
 */
export function signUpRate(signUps: number | null | undefined, visitors: number): number | null {
  if (signUps === null || signUps === undefined || !visitors || signUps > visitors) return null;
  return signUps / visitors;
}

/** The short widget type the drawing component switches on ('insights.kpi' → 'kpi'). */
export { shortType as insightsShortType };
