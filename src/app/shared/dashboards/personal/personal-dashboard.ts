/**
 * Personal dashboards: the part of the shared dashboard engine where each
 * person arranges their own widgets (Customize: add, reorder, size, options,
 * remove; several named dashboards, one default). Layouts are saved per
 * person and per dashboard area in users/{uid}/preferences/dashboards_<area>.
 *
 * (Shared organization dashboards, which a team sees together, are the other
 * part: ../dashboard.model.ts and organizations/{id}/dashboards.)
 *
 * Pure TypeScript (no Angular), so it is tested in
 * tests/unit/personal-dashboards.test.ts. An application adds a dashboard
 * area by describing it with a DashboardArea (its widgets, page filters,
 * default layout) and giving the page component a loader for its data; see
 * the Knowledge Center article "dev-shared-dashboards".
 */

/** Width on the 4-column grid of large screens: 1, 2, 3 or 4 columns. Tablets use 2 columns, phones 1. */
export type DashboardWidgetSize = 's' | 'm' | 'w' | 'f';
export const DASHBOARD_WIDGET_SIZES: { key: DashboardWidgetSize; label: string }[] = [
  { key: 's', label: 'Small' },
  { key: 'm', label: 'Medium' },
  { key: 'w', label: 'Wide' },
  { key: 'f', label: 'Full width' },
];

/** Limits (also checked by firestore.rules: 10 dashboards, ids of 40 characters). */
export const MAX_DASHBOARD_WIDGETS = 24;
export const MAX_DASHBOARDS = 10;
export const MAX_DASHBOARD_NAME = 60;
export const DEFAULT_DASHBOARD_ID = 'main';

/** The value of a widget option that means "follow the page's filter". */
export const FOLLOW_PAGE = 'page';

export interface PersonalWidget {
  id: string;
  type: string;
  size: DashboardWidgetSize;
  /** Option values; FOLLOW_PAGE for a filter option means "follow the page's choice". */
  options: Record<string, string>;
}

export interface PersonalDashboard {
  id: string;
  name: string;
  widgets: PersonalWidget[];
}

export interface PersonalLayouts {
  dashboards: PersonalDashboard[];
  defaultId: string;
}

export interface WidgetOption {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  defaultValue: string;
}

/** A filter at the top of the page (period, country...). A widget option with the same key can follow it or fix its own value. */
export interface PageFilter {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  defaultValue: string;
}

export interface PersonalWidgetDefinition {
  type: string;
  name: string;
  description: string;
  /** Material icon for the gallery. */
  icon: string;
  sizes: DashboardWidgetSize[];
  defaultSize: DashboardWidgetSize;
  /** Which data the widget draws, e.g. 'report'. Widgets with the same need and scope share one load. */
  need: string;
  /** The page filters the data depends on (default: every filter of the area). */
  scopeKeys?: string[];
  /** Filter values used when the widget follows the page, e.g. countries are always for all countries. */
  fixed?: Record<string, string>;
  options: WidgetOption[];
}

/** One dashboard area: a page where people build their own dashboards from one application's widgets. */
export interface DashboardArea {
  /** Lowercase letters and digits, e.g. 'insights'. Layouts go in users/{uid}/preferences/dashboards_<key>. */
  key: string;
  /** Only for areas made before the engine: their existing preference document. */
  preferenceId?: string;
  widgets: PersonalWidgetDefinition[];
  filters: PageFilter[];
  /** Always loaded at the page's own filters (for notes the page shows above the widgets). */
  pageNeed?: string;
  /** Name of the first dashboard, e.g. 'Top management'. */
  defaultName: string;
  defaultWidgets(): PersonalWidget[];
  /** Widgets a new dashboard starts with (default: none). */
  starterWidgets?(): PersonalWidget[];
  /** Widget heading (default: the widget's name). */
  title?(widget: PersonalWidget): string;
  /** Shown when the person resets a dashboard (English; translated by the page). */
  resetMessage?: string;
  /** Shown when data cannot be loaded and the error has no message of its own. */
  errorMessage?: string;
  maxDashboards?: number;
  maxWidgets?: number;
}

/** Filter values, e.g. { period: '30', country: 'all' }. */
export type DashboardScope = Record<string, string>;

export const AREA_KEY = /^[a-z0-9]{1,24}$/;

/** users/{uid}/preferences/{this}: where a person's layouts for an area are kept. */
export function preferenceIdOf(area: Pick<DashboardArea, 'key' | 'preferenceId'>): string {
  if (area.preferenceId) return area.preferenceId;
  if (!AREA_KEY.test(area.key)) throw new Error(`Bad dashboard area key ${area.key}`);
  return `dashboards_${area.key}`;
}

/** A widget option shorthand: the first choice is the default. */
export function option(key: string, label: string, choices: readonly { value: string; label: string }[], defaultValue = choices[0].value): WidgetOption {
  return { key, label, choices: [...choices], defaultValue };
}

/** A widget option for a page filter: "Same as the page" first, then the filter's own choices. */
export function filterOption(filter: PageFilter): WidgetOption {
  return { key: filter.key, label: filter.label, defaultValue: FOLLOW_PAGE, choices: [{ value: FOLLOW_PAGE, label: 'Same as the page' }, ...filter.choices] };
}

export function widgetDefinition(area: DashboardArea, type: string): PersonalWidgetDefinition | undefined {
  return area.widgets.find((definition) => definition.type === type);
}

let counter = 0;
export function newDashboardId(prefix = 'w'): string {
  counter = (counter + 1) % 1296;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`.slice(0, 20);
}

/** A new widget of a type with its default size and options. */
export function newWidget(area: DashboardArea, type: string, options: Record<string, string> = {}, size?: DashboardWidgetSize): PersonalWidget {
  const definition = widgetDefinition(area, type);
  if (!definition) throw new Error(`Unknown widget ${type}`);
  const values: Record<string, string> = {};
  for (const item of definition.options) values[item.key] = options[item.key] ?? item.defaultValue;
  return { id: newDashboardId(), type, size: size && definition.sizes.includes(size) ? size : definition.defaultSize, options: values };
}

export function defaultLayouts(area: DashboardArea): PersonalLayouts {
  return { dashboards: [{ id: DEFAULT_DASHBOARD_ID, name: area.defaultName, widgets: area.defaultWidgets() }], defaultId: DEFAULT_DASHBOARD_ID };
}

const ID = /^[A-Za-z0-9_-]{1,40}$/;

function cleanWidget(area: DashboardArea, value: unknown): PersonalWidget | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  const definition = typeof raw['type'] === 'string' ? widgetDefinition(area, raw['type']) : undefined;
  if (!definition || typeof raw['id'] !== 'string' || !ID.test(raw['id'])) return null;
  const size = definition.sizes.includes(raw['size'] as DashboardWidgetSize) ? (raw['size'] as DashboardWidgetSize) : definition.defaultSize;
  const given = typeof raw['options'] === 'object' && raw['options'] !== null ? (raw['options'] as Record<string, unknown>) : {};
  const options: Record<string, string> = {};
  for (const item of definition.options) {
    const chosen = given[item.key];
    options[item.key] = typeof chosen === 'string' && item.choices.some((choice) => choice.value === chosen) ? chosen : item.defaultValue;
  }
  return { id: raw['id'], type: definition.type, size, options };
}

/** A saved layout made safe: unknown widgets and options dropped, limits applied; the default when nothing is left. */
export function cleanLayouts(area: DashboardArea, value: unknown): PersonalLayouts {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const list = Array.isArray(raw['dashboards']) ? raw['dashboards'] : [];
  const dashboards: PersonalDashboard[] = [];
  const ids = new Set<string>();
  for (const item of list.slice(0, Math.min(area.maxDashboards ?? MAX_DASHBOARDS, MAX_DASHBOARDS))) {
    if (typeof item !== 'object' || item === null) continue;
    const dashboard = item as Record<string, unknown>;
    const id = typeof dashboard['id'] === 'string' && ID.test(dashboard['id']) && !ids.has(dashboard['id']) ? dashboard['id'] : null;
    if (!id) continue;
    ids.add(id);
    const name = (typeof dashboard['name'] === 'string' ? dashboard['name'] : '').trim().slice(0, MAX_DASHBOARD_NAME) || 'Dashboard';
    const seen = new Set<string>();
    const widgets = (Array.isArray(dashboard['widgets']) ? dashboard['widgets'] : [])
      .map((widget) => cleanWidget(area, widget))
      .filter((widget): widget is PersonalWidget => !!widget && !seen.has(widget.id) && !!seen.add(widget.id))
      .slice(0, area.maxWidgets ?? MAX_DASHBOARD_WIDGETS);
    dashboards.push({ id, name, widgets });
  }
  if (!dashboards.length) return defaultLayouts(area);
  const defaultId = typeof raw['defaultId'] === 'string' && ids.has(raw['defaultId']) ? raw['defaultId'] : dashboards[0].id;
  return { dashboards, defaultId };
}

/** Moves a widget by `by` places (negative: earlier); the list unchanged at the ends. */
export function moveWidget<T extends { id: string }>(widgets: readonly T[], id: string, by: number): T[] {
  const from = widgets.findIndex((widget) => widget.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= widgets.length) return [...widgets];
  const next = [...widgets];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Moves a widget to the place of another (drag and drop). */
export function moveWidgetTo<T extends { id: string }>(widgets: readonly T[], id: string, targetId: string): T[] {
  const from = widgets.findIndex((widget) => widget.id === id);
  const to = widgets.findIndex((widget) => widget.id === targetId);
  if (from < 0 || to < 0 || from === to) return [...widgets];
  return moveWidget(widgets, id, to - from);
}

/** The filter values a widget shows: its own choice, else the definition's fixed value, else the page's. */
export function widgetScope(area: DashboardArea, widget: PersonalWidget, page: DashboardScope): DashboardScope {
  const definition = widgetDefinition(area, widget.type);
  const keys = definition?.scopeKeys ?? area.filters.map((filter) => filter.key);
  const scope: DashboardScope = {};
  for (const key of keys) {
    const filter = area.filters.find((item) => item.key === key);
    const own = widget.options[key];
    const valid = (value: string | undefined) => value !== undefined && (!filter || filter.choices.some((choice) => choice.value === value));
    scope[key] = valid(own) ? own : valid(definition?.fixed?.[key]) ? definition!.fixed![key] : page[key] ?? filter?.defaultValue ?? '';
  }
  return scope;
}

/** The key one load is kept under: the need and its filter values. */
export function needKey(need: string, scope: DashboardScope): string {
  return [need, ...Object.keys(scope).sort().map((key) => `${key}=${scope[key]}`)].join('|');
}

export interface DataNeed {
  key: string;
  need: string;
  scope: DashboardScope;
}

/** The distinct data a dashboard needs, so each is loaded once whatever the number of widgets. */
export function dataNeeds(area: DashboardArea, widgets: readonly PersonalWidget[], page: DashboardScope): DataNeed[] {
  const needs = new Map<string, DataNeed>();
  for (const widget of widgets) {
    const definition = widgetDefinition(area, widget.type);
    if (!definition) continue;
    const scope = widgetScope(area, widget, page);
    const key = needKey(definition.need, scope);
    needs.set(key, { key, need: definition.need, scope });
  }
  return [...needs.values()];
}

/** The page's own filter values for the area's page need, or null. */
export function pageNeed(area: DashboardArea, page: DashboardScope): DataNeed | null {
  if (!area.pageNeed) return null;
  const scope: DashboardScope = {};
  for (const filter of area.filters) scope[filter.key] = page[filter.key] ?? filter.defaultValue;
  return { key: needKey(area.pageNeed, scope), need: area.pageNeed, scope };
}

/** The page filters' starting values. */
export function defaultScope(area: DashboardArea): DashboardScope {
  return Object.fromEntries(area.filters.map((filter) => [filter.key, filter.defaultValue]));
}

/**
 * Every dashboard area, so tools (and tests) can list them. Each application
 * registers its own area from its own folder; the engine never imports
 * application code.
 */
const AREAS = new Map<string, DashboardArea>();

export function registerDashboardArea(area: DashboardArea): DashboardArea {
  preferenceIdOf(area);
  const types = new Set<string>();
  for (const definition of area.widgets) {
    if (types.has(definition.type)) throw new Error(`Widget ${definition.type} twice in ${area.key}`);
    types.add(definition.type);
  }
  AREAS.set(area.key, area);
  return area;
}

export function dashboardArea(key: string): DashboardArea | undefined {
  return AREAS.get(key);
}

export function dashboardAreas(): DashboardArea[] {
  return [...AREAS.values()];
}
