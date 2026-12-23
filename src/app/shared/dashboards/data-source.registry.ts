import { EnvironmentInjector, Injectable, inject, runInInjectionContext } from '@angular/core';

import { PartnerPermission, PartnerRole } from '../../core/services/partner-access.service';

/**
 * Data sources: how a widget gets its numbers, always through an app's own
 * service and with the viewer's own rights (never by reading Firestore here).
 *
 * Each app registers its sources in its own folder; the engine never imports
 * app code. Cost rules (Knowledge Center: Shared Dashboard Engine):
 *   1. Totals never come from reading every document: use a count query or
 *      the organizations/{id}/stats/{appId} summary.
 *   4. `realtime` only with a stated reason (polls).
 *   A source that would read more than 50 documents per open needs a summary.
 */

/** Who is looking, where. */
export interface DashboardContext {
  organizationId: string;
  /** The dashboard's app ('organization' for a cross-app overview). */
  appId: string;
  userId: string | null;
  role: PartnerRole | null;
  isPlatformAdmin: boolean;
  /** Base route of the organization's pages, e.g. /partner/org/abc. */
  basePath: string;
  /** Is this app switched on for the organization? (The page fills it from the organization store.) */
  isAppActive(appId: string): boolean;
  /** PartnerAccessService.can(), so shared code stays free of app imports. */
  can(permission: PartnerPermission): boolean;
  /** Bumped by the page to make widgets reload (after "Refresh" or a save). */
  revision?: number;
  /**
   * Page filters (e.g. { period: '30', country: 'all' }) on pages that have
   * them. A widget setting with the value FOLLOW_PAGE follows the filter of
   * the same key (see resolveSetting()).
   */
  filters?: Record<string, string>;
}

export { FOLLOW_PAGE, resolveSetting } from './page-filters';

/** Shared by every kind: when the figure was computed, and why it can't be shown yet. */
interface DataMeta {
  /** For summaries: when they were last computed. */
  asOf?: Date | null;
  /** Shown instead of the figure, e.g. 'Figures appear after tonight's update.' */
  pending?: string;
}

export interface NumberData extends DataMeta {
  kind: 'number';
  value: number;
  /** e.g. '%', 'members'. */
  unit?: string;
  /** 'money': shown as US dollars (Business Operations), no unit. */
  format?: 'money';
  caption?: string;
  link?: string;
}

export interface ListData extends DataMeta {
  kind: 'list';
  items: { title: string; subtitle?: string; link?: string; icon?: string }[];
  /** "See all" link. */
  link?: string;
}

export interface ProgressData extends DataMeta {
  kind: 'progress';
  value: number;
  target: number;
  caption?: string;
  link?: string;
}

export interface SeriesData extends DataMeta {
  kind: 'series';
  points: { label: string; value: number }[];
  unit?: string;
  /** Time series: draw the latest point (e.g. this week) darker. */
  highlightLast?: boolean;
  /** 'money': values shown as US dollars. */
  format?: 'money';
}

/** An application's own data for its own widget component (e.g. the Management dashboard report). */
export interface CustomData extends DataMeta {
  kind: 'custom';
  value: unknown;
  /** Rows for the card's CSV button; none: no CSV button. */
  csv?: (string | number)[][];
}

export type WidgetData = NumberData | ListData | ProgressData | SeriesData | CustomData;
export type DataShape = WidgetData['kind'];

export interface DataSourceDefinition {
  /** Unique, e.g. 'virtualClassroom.upcomingSessions'. */
  key: string;
  name: string;
  /** Must be active for the organization (checked by the widget shell). */
  appId: string;
  shape: DataShape;
  /** Hide widgets using this source from people without the permission. */
  permission?: PartnerPermission;
  /** Cost rule 4: only with a reason, e.g. 'Votes arrive during a live session'. */
  realtime?: { reason: string };
  /**
   * The part of a widget's settings (and the page filters) that changes what
   * is loaded. Widgets whose share key is the same share one load: ten
   * widgets on the same period and country cost one request. load() then
   * receives this instead of the full settings. Omit: the full settings.
   */
  shareKey?(config: Record<string, unknown>, context: DashboardContext): Record<string, unknown>;
  /**
   * Fetch the data. Runs in an injection context, so `inject(SomeService)`
   * works at the top of the function (before the first await). `fresh`: the
   * person asked to refresh, so skip any cache of your own.
   */
  load(context: DashboardContext, config: Record<string, unknown>, fresh?: boolean): Promise<WidgetData>;
}

/** Loaded data is kept for this long per browser tab, so moving around doesn't re-read. */
const CACHE_MS = 5 * 60_000;

@Injectable({ providedIn: 'root' })
export class DashboardDataSourceRegistry {
  private readonly injector = inject(EnvironmentInjector);
  private readonly sources = new Map<string, DataSourceDefinition>();
  private readonly cache = new Map<string, { at: number; data: Promise<WidgetData>; forcedAt?: number }>();

  register(...definitions: DataSourceDefinition[]): void {
    for (const definition of definitions) {
      this.sources.set(definition.key, definition);
    }
  }

  get(key: string): DataSourceDefinition | undefined {
    return this.sources.get(key);
  }

  all(): DataSourceDefinition[] {
    return [...this.sources.values()];
  }

  /**
   * Load through the source, sharing one request per key, organization and
   * settings (or share key) for 5 minutes. A forced load (Refresh) is shared
   * too: every widget forced for the same revision gets the same fresh load.
   */
  load(key: string, context: DashboardContext, config: Record<string, unknown>, force = false): Promise<WidgetData> {
    const source = this.sources.get(key);
    if (!source) {
      return Promise.reject(new Error(`Unknown data source: ${key}`));
    }

    const shared = source.shareKey ? source.shareKey(config, context) : config;
    const cacheKey = [key, context.organizationId, context.userId ?? '', stableJson(shared)].join('|');
    const cached = this.cache.get(cacheKey);
    const revision = context.revision ?? 0;
    if (cached && Date.now() - cached.at < CACHE_MS && (!force || cached.forcedAt === revision)) {
      return cached.data;
    }

    const data = runInInjectionContext(this.injector, () => source.load(context, shared, force));
    this.cache.set(cacheKey, { at: Date.now(), data, forcedAt: force ? revision : undefined });
    // A failed load is not cached.
    data.catch(() => this.cache.delete(cacheKey));
    return data;
  }

  /** Forget cached data (after an edit that changes it). */
  clear(): void {
    this.cache.clear();
  }
}

function stableJson(value: Record<string, unknown>): string {
  return JSON.stringify(Object.keys(value).sort().map((key) => [key, value[key]]));
}
