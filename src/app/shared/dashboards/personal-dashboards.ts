/**
 * Personal dashboard areas: pages where each person arranges their own
 * dashboards from one application's widgets (the first is the Management
 * dashboard, /admin/insights). They use the same widgets, data sources,
 * card, grid and builder as organization dashboards; only where layouts are
 * kept differs: one document per person and area,
 * users/{uid}/preferences/dashboards_<area> (firestore.rules, owner only).
 *
 * Pure TypeScript (no Angular), tested in tests/unit/personal-dashboards.test.ts.
 * Knowledge Center: dev-dashboard-engine, section "Personal dashboard areas".
 */

import type { Dashboard, DashboardWidget, WidgetSize } from './dashboard.model';
import type { PageFilter } from './page-filters';

export type { PageFilter } from './page-filters';

const isWidgetSize = (value: unknown): value is WidgetSize => value === 's' || value === 'm' || value === 'w' || value === 'f';

/** Limits for personal areas (firestore.rules also checks 10 dashboards and ids of 40 characters). */
export const MAX_PERSONAL_DASHBOARDS = 10;
export const MAX_PERSONAL_WIDGETS = 24;
export const MAX_PERSONAL_NAME = 60;
export const DEFAULT_PERSONAL_ID = 'main';

export interface PersonalArea {
  /** Lowercase letters and digits, e.g. 'insights'. Also the dashboards' appId, so only this area's widgets are offered. */
  key: string;
  /** Only for areas older than the engine: their existing preference document. */
  preferenceId?: string;
  filters: PageFilter[];
  /** Name of the first dashboard, e.g. 'Top management'. */
  defaultName: string;
  /** The default layout (Reset to default). Widget ids may be anything; they are made unique. */
  defaultWidgets(): DashboardWidget[];
  /** What a new dashboard starts with (default: nothing). */
  starterWidgets?(): DashboardWidget[];
  /** Shown when resetting (English; translated by the page). */
  resetMessage?: string;
  maxWidgets?: number;
  /** Widget types in layouts saved before the engine, mapped to today's (e.g. kpi → insights.kpi). */
  typeOf?(saved: string): string;
}

/** What a saved layout is checked against: the registered widget's sizes and select settings. */
export interface KnownWidget {
  sizes: WidgetSize[];
  defaultSize: WidgetSize;
  settings: { key: string; kind: string; options?: { value: string }[]; defaultValue?: string | number | boolean }[];
}

export interface PersonalDashboard {
  id: string;
  name: string;
  widgets: DashboardWidget[];
}

export interface PersonalLayouts {
  dashboards: PersonalDashboard[];
  defaultId: string;
}

const AREA_KEY = /^[a-z0-9]{1,24}$/;
const ID = /^[A-Za-z0-9_-]{1,40}$/;

/** users/{uid}/preferences/{this}. */
export function preferenceIdOf(area: Pick<PersonalArea, 'key' | 'preferenceId'>): string {
  if (area.preferenceId) return area.preferenceId;
  if (!AREA_KEY.test(area.key)) throw new Error(`Bad dashboard area key ${area.key}`);
  return `dashboards_${area.key}`;
}

let counter = 0;
export function newPersonalId(prefix = 'w'): string {
  counter = (counter + 1) % 1296;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`.slice(0, 20);
}

/** A placed widget with its default size and settings (select settings only keep known choices). */
export function placeWidget(type: string, known: KnownWidget, config: Record<string, unknown> = {}, size?: WidgetSize): DashboardWidget {
  return { id: newPersonalId(), type, size: size && known.sizes.includes(size) ? size : known.defaultSize, title: '', config: cleanConfig(known, config) };
}

function cleanConfig(known: KnownWidget, given: Record<string, unknown>): Record<string, unknown> {
  const config: Record<string, unknown> = {};
  for (const setting of known.settings) {
    const value = given[setting.key];
    if (setting.kind === 'select') {
      config[setting.key] = typeof value === 'string' && setting.options?.some((choice) => choice.value === value) ? value : setting.defaultValue;
    } else if (value !== undefined) {
      config[setting.key] = value;
    } else if (setting.defaultValue !== undefined) {
      config[setting.key] = setting.defaultValue;
    }
  }
  return config;
}

export function defaultLayouts(area: PersonalArea): PersonalLayouts {
  return { dashboards: [{ id: DEFAULT_PERSONAL_ID, name: area.defaultName, widgets: area.defaultWidgets() }], defaultId: DEFAULT_PERSONAL_ID };
}

function cleanWidget(area: PersonalArea, value: unknown, knownOf: (type: string) => KnownWidget | undefined): DashboardWidget | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  const saved = typeof raw['type'] === 'string' ? raw['type'] : '';
  const type = knownOf(saved) ? saved : area.typeOf?.(saved) ?? saved;
  const known = knownOf(type);
  if (!known || typeof raw['id'] !== 'string' || !ID.test(raw['id'])) return null;
  const size = isWidgetSize(raw['size']) && known.sizes.includes(raw['size']) ? raw['size'] : known.defaultSize;
  // Layouts saved before the engine kept settings under "options".
  const given = (typeof raw['config'] === 'object' && raw['config'] !== null ? raw['config'] : typeof raw['options'] === 'object' && raw['options'] !== null ? raw['options'] : {}) as Record<string, unknown>;
  const title = typeof raw['title'] === 'string' ? raw['title'].trim().slice(0, 80) : '';
  return { id: raw['id'], type, size, title, config: cleanConfig(known, given) };
}

/** A saved layout made safe: unknown widgets and settings dropped, limits applied; the default when nothing is left. */
export function cleanLayouts(area: PersonalArea, value: unknown, knownOf: (type: string) => KnownWidget | undefined): PersonalLayouts {
  const raw = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const list = Array.isArray(raw['dashboards']) ? raw['dashboards'] : [];
  const dashboards: PersonalDashboard[] = [];
  const ids = new Set<string>();
  for (const item of list.slice(0, MAX_PERSONAL_DASHBOARDS)) {
    if (typeof item !== 'object' || item === null) continue;
    const dashboard = item as Record<string, unknown>;
    const id = typeof dashboard['id'] === 'string' && ID.test(dashboard['id']) && !ids.has(dashboard['id']) ? dashboard['id'] : null;
    if (!id) continue;
    ids.add(id);
    const name = (typeof dashboard['name'] === 'string' ? dashboard['name'] : '').trim().slice(0, MAX_PERSONAL_NAME) || 'Dashboard';
    const seen = new Set<string>();
    const widgets = (Array.isArray(dashboard['widgets']) ? dashboard['widgets'] : [])
      .map((widget) => cleanWidget(area, widget, knownOf))
      .filter((widget): widget is DashboardWidget => !!widget && !seen.has(widget.id) && !!seen.add(widget.id))
      .slice(0, maxWidgetsOf(area));
    dashboards.push({ id, name, widgets });
  }
  if (!dashboards.length) return defaultLayouts(area);
  const defaultId = typeof raw['defaultId'] === 'string' && ids.has(raw['defaultId']) ? raw['defaultId'] : dashboards[0].id;
  return { dashboards, defaultId };
}

export function maxWidgetsOf(area: PersonalArea): number {
  return Math.min(area.maxWidgets ?? MAX_PERSONAL_WIDGETS, MAX_PERSONAL_WIDGETS);
}

/** The engine's Dashboard for one personal dashboard (the grid and builder work on these). */
export function toDashboard(area: PersonalArea, dashboard: PersonalDashboard, layouts: PersonalLayouts, userId: string): Dashboard {
  return {
    id: dashboard.id,
    organizationId: '',
    name: dashboard.name,
    description: '',
    appId: area.key,
    scope: 'personal',
    ownerId: userId,
    viewMinRole: 'org_owner',
    editMinRole: 'org_owner',
    isDefault: layouts.defaultId === dashboard.id,
    widgets: dashboard.widgets,
    templateId: '',
    templateVersion: 0,
    createdAt: null,
    updatedAt: null,
    updatedBy: userId,
  };
}

/** Puts an edited dashboard back into the layouts (name and widgets). */
export function withDashboard(layouts: PersonalLayouts, dashboard: Pick<Dashboard, 'id' | 'name' | 'widgets'>): PersonalLayouts {
  const name = dashboard.name.trim().slice(0, MAX_PERSONAL_NAME) || 'Dashboard';
  return {
    ...layouts,
    dashboards: layouts.dashboards.map((item) => (item.id === dashboard.id ? { id: item.id, name, widgets: dashboard.widgets.map((widget) => ({ ...widget, config: { ...widget.config } })) } : item)),
  };
}

/** Removes a dashboard (never the last one); the default moves to the first when it goes. */
export function withoutDashboard(layouts: PersonalLayouts, id: string): PersonalLayouts {
  if (layouts.dashboards.length < 2) return layouts;
  const dashboards = layouts.dashboards.filter((item) => item.id !== id);
  return { dashboards, defaultId: layouts.defaultId === id ? dashboards[0].id : layouts.defaultId };
}

/** The page filters' starting values. */
export function defaultFilters(area: Pick<PersonalArea, 'filters'>): Record<string, string> {
  return Object.fromEntries(area.filters.map((filter) => [filter.key, filter.defaultValue]));
}
