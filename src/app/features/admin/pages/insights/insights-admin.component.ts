import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import { InsightsCountryFilter, InsightsMonth, InsightsRange, InsightsReport } from '../../../../core/insights/insights';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ConfirmationService } from '../../../../core/services/confirmation.service';
import { PageBarComponent } from '../../../../shared/components/page-bar/page-bar.component';
import { InsightsLayoutService } from './insights-layout.service';
import { InsightsReportService } from './insights-report.service';
import { InsightsWidgetComponent } from './insights-widget.component';
import {
  DEFAULT_DASHBOARD_ID,
  INSIGHTS_WIDGETS,
  INSIGHTS_WIDGET_SIZES,
  InsightsDashboard,
  InsightsLayouts,
  InsightsWidget,
  InsightsWidgetDefinition,
  InsightsWidgetSize,
  MAX_DASHBOARD_NAME,
  MAX_INSIGHTS_DASHBOARDS,
  MAX_INSIGHTS_WIDGETS,
  dataNeeds,
  defaultWidgets,
  moveWidget,
  moveWidgetTo,
  newInsightsId,
  newWidget,
  widgetDefinition,
  widgetScope,
} from './insights-widgets';

/** Grid widths, written out so Tailwind keeps them: 1 column on phones, 2 on tablets, 4 on large screens. */
const SIZE_CLASSES: Record<InsightsWidgetSize, string> = {
  s: 'col-span-1',
  m: 'col-span-1 lg:col-span-2',
  w: 'col-span-1 md:col-span-2 lg:col-span-3',
  f: 'col-span-1 md:col-span-2 lg:col-span-4',
};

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

/**
 * Admin → Management dashboard (/admin/insights, platform administrators).
 *
 * Each person builds their own dashboards from the widgets in
 * insights-widgets.ts: add from the gallery, remove, reorder (drag, or the
 * arrow buttons), resize and set options; several named dashboards, one
 * default. Layouts are saved in users/{uid}/preferences/insightsDashboards.
 * Numbers come from InsightsReportService: one request per distinct period
 * and country on the dashboard, shared by every widget that needs it.
 */
@Component({
  selector: 'zb-insights-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, MatProgressSpinnerModule, RouterLink, TranslatePipe, PageBarComponent, InsightsWidgetComponent],
  template: `
    <div class="mt-16 min-h-screen bg-canvas pb-12">
      <app-page-bar icon="insights" [title]="'Management dashboard' | t" [text]="'How Zebron is doing: visitors, interest, outcomes and speed.' | t">
        <button type="button" class="zb-bar-action" (click)="toggleEdit()" [attr.aria-pressed]="editing()">
          <mat-icon aria-hidden="true">{{ editing() ? 'check' : 'dashboard_customize' }}</mat-icon>
          <span class="max-sm:hidden">{{ (editing() ? 'Done' : 'Customize') | t }}</span>
        </button>
        <button type="button" class="zb-bar-action" (click)="loadData(true)" [disabled]="loading()" [attr.aria-label]="'Refresh' | t">
          <mat-icon aria-hidden="true" [class.animate-spin]="loading()">refresh</mat-icon><span class="max-sm:hidden">{{ 'Refresh' | t }}</span>
        </button>
      </app-page-bar>

      <main class="zb-page py-3 sm:py-5">
        @if (!layouts()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="40" /></div>
        } @else {
          <!-- Dashboards and filters -->
          <div class="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
            <label class="sr-only" for="ins-dashboard">{{ 'Dashboard' | t }}</label>
            <select id="ins-dashboard" class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-semibold text-navy" [value]="current()?.id" (change)="selectDashboard($any($event.target).value)">
              @for (dashboard of layouts()!.dashboards; track dashboard.id) {
                <option [value]="dashboard.id">{{ dashboard.name | t }}{{ dashboard.id === layouts()!.defaultId ? ' ★' : '' }}</option>
              }
            </select>
            <div class="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" [attr.aria-label]="'Period' | t">
              @for (option of ranges; track option) {
                <button type="button" class="rounded-md px-3 py-1.5 text-sm font-semibold" [class.bg-brand]="range() === option" [class.text-always-white]="range() === option"
                  [class.text-slate-600]="range() !== option" [attr.aria-pressed]="range() === option" (click)="setRange(option)">
                  {{ '{0} days' | t: [option] }}
                </button>
              }
            </div>
            <div class="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" [attr.aria-label]="'Country' | t">
              @for (option of countryOptions; track option.key) {
                <button type="button" class="rounded-md px-3 py-1.5 text-sm font-semibold" [class.bg-brand]="country() === option.key" [class.text-always-white]="country() === option.key"
                  [class.text-slate-600]="country() !== option.key" [attr.aria-pressed]="country() === option.key" (click)="setCountry(option.key)">
                  {{ option.label | t }}
                </button>
              }
            </div>
            @if (pageReport(); as r) {
              <span class="text-xs text-slate-500">{{ '{0} to {1} (UTC)' | t: [r.from, r.to] }}</span>
            }
            @if (saveState() === 'saved') {
              <span class="text-xs text-emerald-700" role="status">{{ 'Layout saved' | t }}</span>
            } @else if (saveState() === 'failed') {
              <span class="text-xs text-rose-700" role="alert">{{ 'The layout could not be saved. Check your connection and try again.' | t }}</span>
            }
          </div>

          <!-- Edit toolbar -->
          @if (editing()) {
            <section class="mb-3 rounded-xl border border-brand/40 bg-white p-3 sm:mb-4" aria-labelledby="ins-edit">
              <h2 id="ins-edit" class="sr-only">{{ 'Customize this dashboard' | t }}</h2>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" class="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-always-white hover:opacity-90 disabled:opacity-50" (click)="gallery.set(!gallery())" [attr.aria-expanded]="gallery()" [disabled]="(current()?.widgets?.length ?? 0) >= maxWidgets">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">add</mat-icon>{{ 'Add widget' | t }}
                </button>
                <form class="flex items-center gap-1" (submit)="$event.preventDefault(); rename(nameInput.value)">
                  <label class="sr-only" for="ins-name">{{ 'Dashboard name' | t }}</label>
                  <input #nameInput id="ins-name" class="w-44 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-navy" [value]="current()?.name ?? ''" [attr.maxlength]="maxName" />
                  <button type="submit" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50">{{ 'Rename' | t }}</button>
                </form>
                <button type="button" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50" (click)="addDashboard()" [disabled]="layouts()!.dashboards.length >= maxDashboards">{{ 'New dashboard' | t }}</button>
                <button type="button" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50" (click)="setDefault()" [disabled]="current()?.id === layouts()!.defaultId">{{ 'Set as default' | t }}</button>
                <button type="button" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50" (click)="resetDashboard()">{{ 'Reset to default' | t }}</button>
                <button type="button" class="rounded-lg border border-rose-200 px-2 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50" (click)="deleteDashboard()" [disabled]="layouts()!.dashboards.length < 2">{{ 'Delete dashboard' | t }}</button>
              </div>
              <p class="mt-2 text-xs text-slate-500">{{ 'Drag widgets to reorder them, or use the arrow buttons. Changes are saved for you only.' | t }}</p>

              @if (gallery()) {
                <ul class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3" [attr.aria-label]="'Widget gallery' | t">
                  @for (definition of definitions; track definition.type) {
                    <li>
                      <button type="button" class="flex h-full w-full items-start gap-2 rounded-lg border border-slate-200 p-2 text-left hover:border-brand hover:bg-slate-50" (click)="addWidget(definition)">
                        <mat-icon aria-hidden="true" class="shrink-0 text-brand">{{ definition.icon }}</mat-icon>
                        <span class="min-w-0">
                          <span class="block text-sm font-semibold text-navy">{{ definition.name | t }}</span>
                          <span class="block text-xs text-slate-500">{{ definition.description | t }}</span>
                        </span>
                      </button>
                    </li>
                  }
                </ul>
              }
            </section>
          }

          @if (error()) {
            <p class="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ error() }}</p>
          }
          @if (pageReport(); as r) {
            @if (!r.totals.visits && !r.speed.measured) {
              <p class="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                {{ 'No visits counted yet for this period. Counting started when this dashboard was released; numbers appear within about two minutes of a visit.' | t }}
              </p>
            }
          }

          <!-- Widgets -->
          <div class="grid grid-cols-1 gap-2 sm:gap-3 md:grid-cols-2 lg:grid-cols-4">
            @for (widget of current()?.widgets ?? []; track widget.id; let first = $first; let last = $last) {
              <section
                class="min-w-0 rounded-xl border bg-white p-3 sm:p-4"
                [class]="sizeClass(widget.size)"
                [class.border-slate-200]="dropTarget() !== widget.id"
                [class.border-brand]="dropTarget() === widget.id"
                [class.opacity-60]="dragId() === widget.id"
                [attr.draggable]="editing() ? 'true' : null"
                (dragstart)="dragStart($event, widget.id)"
                (dragover)="dragOver($event, widget.id)"
                (dragleave)="dropTarget.set(null)"
                (drop)="drop($event, widget.id)"
                (dragend)="dragEnd()"
                [attr.aria-labelledby]="'ins-w-' + widget.id"
              >
                <div class="mb-2 flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h2 [id]="'ins-w-' + widget.id" class="truncate text-sm font-semibold text-navy">{{ title(widget) | t }}</h2>
                    <p class="truncate text-[11px] text-slate-500">{{ scopeLabel(widget) }}</p>
                  </div>
                  @if (editing()) {
                    <div class="flex shrink-0 items-center gap-0.5">
                      <mat-icon aria-hidden="true" class="cursor-grab text-slate-400 max-md:hidden">drag_indicator</mat-icon>
                      <button type="button" class="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30" (click)="move(widget.id, -1)" [disabled]="first" [attr.aria-label]="'Move earlier' | t">
                        <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">arrow_upward</mat-icon>
                      </button>
                      <button type="button" class="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30" (click)="move(widget.id, 1)" [disabled]="last" [attr.aria-label]="'Move later' | t">
                        <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">arrow_downward</mat-icon>
                      </button>
                      <button type="button" class="rounded p-1 text-slate-600 hover:bg-slate-100" (click)="toggleOptions(widget.id)" [attr.aria-expanded]="optionsFor() === widget.id" [attr.aria-label]="'Widget settings' | t">
                        <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">tune</mat-icon>
                      </button>
                      <button type="button" class="rounded p-1 text-rose-700 hover:bg-rose-50" (click)="removeWidget(widget.id)" [attr.aria-label]="'Remove widget' | t">
                        <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">close</mat-icon>
                      </button>
                    </div>
                  }
                </div>

                @if (editing() && optionsFor() === widget.id) {
                  @let definition = definitionOf(widget);
                  <div class="mb-3 grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-2 sm:grid-cols-2">
                    <label class="text-xs font-semibold text-slate-600">
                      {{ 'Size' | t }}
                      <select class="mt-0.5 block w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-sm text-navy" [value]="widget.size" (change)="setSize(widget.id, $any($event.target).value)">
                        @for (size of sizesOf(definition); track size.key) {
                          <option [value]="size.key">{{ size.label | t }}</option>
                        }
                      </select>
                    </label>
                    @for (item of definition?.options ?? []; track item.key) {
                      <label class="text-xs font-semibold text-slate-600">
                        {{ item.label | t }}
                        <select class="mt-0.5 block w-full rounded border border-slate-200 bg-white px-1.5 py-1 text-sm text-navy" [value]="widget.options[item.key]" (change)="setOption(widget.id, item.key, $any($event.target).value)">
                          @for (choice of item.choices; track choice.value) {
                            <option [value]="choice.value">{{ choice.label | t }}</option>
                          }
                        </select>
                      </label>
                    }
                  </div>
                }

                @if (needsLoading(widget)) {
                  <div class="flex justify-center py-6"><mat-spinner diameter="28" /></div>
                } @else {
                  <zb-insights-widget [widget]="widget" [report]="reportFor(widget)" [months]="monthsFor(widget)" />
                }
              </section>
            } @empty {
              <div class="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
                {{ 'This dashboard has no widgets yet.' | t }}
                <button type="button" class="ml-1 font-semibold text-brand hover:underline" (click)="editing.set(true); gallery.set(true)">{{ 'Add widget' | t }}</button>
              </div>
            }
          </div>

          <section class="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 sm:p-4" aria-labelledby="ins-about">
            <h2 id="ins-about" class="mb-1 text-sm font-semibold text-navy">{{ 'What is counted' | t }}</h2>
            <p>{{ 'Zebron counts visits itself, without cookies, accounts or identifiers: the browser keeps only the date of its last visit and sends small anonymous counts. Network addresses are used only to find the country and are not stored. Robots and browsers with Do Not Track or Global Privacy Control are not counted. A device is counted, not a person: clearing the browser or using another device counts again. Zebron POS has its own app and is not included.' | t }}</p>
            <p class="mt-1">{{ 'Channels come from the website a visit came from (its name only) or a utm_source tag; landing pages are the page group a visit started on, never a full address.' | t }}</p>
            <p class="mt-1"><a routerLink="/knowledge" [queryParams]="{ q: 'Management dashboard' }" class="text-brand hover:underline">{{ 'Every number explained in the Knowledge Center' | t }}</a></p>
          </section>
        }
      </main>
    </div>
  `,
})
export class InsightsAdminComponent implements OnInit {
  private readonly reports = inject(InsightsReportService);
  private readonly layoutService = inject(InsightsLayoutService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly i18n = inject(I18nService);

  protected readonly ranges: readonly InsightsRange[] = [7, 30, 90];
  protected readonly countryOptions: readonly { key: InsightsCountryFilter; label: string }[] = [
    { key: 'all', label: 'All countries' },
    { key: 'US', label: 'United States' },
    { key: 'CM', label: 'Cameroon' },
  ];
  protected readonly definitions = INSIGHTS_WIDGETS;
  protected readonly maxWidgets = MAX_INSIGHTS_WIDGETS;
  protected readonly maxDashboards = MAX_INSIGHTS_DASHBOARDS;
  protected readonly maxName = MAX_DASHBOARD_NAME;

  protected readonly range = signal<InsightsRange>(30);
  protected readonly country = signal<InsightsCountryFilter>('all');
  protected readonly layouts = signal<InsightsLayouts | null>(null);
  protected readonly currentId = signal<string>(DEFAULT_DASHBOARD_ID);
  protected readonly editing = signal(false);
  protected readonly gallery = signal(false);
  protected readonly optionsFor = signal<string | null>(null);
  protected readonly dragId = signal<string | null>(null);
  protected readonly dropTarget = signal<string | null>(null);
  protected readonly saveState = signal<'' | 'saved' | 'failed'>('');
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  /** Loaded data, keyed by "range:country" and by country. */
  private readonly reportData = signal<Record<string, InsightsReport>>({});
  private readonly monthData = signal<Record<string, InsightsMonth[]>>({});

  protected readonly current = computed<InsightsDashboard | undefined>(() => {
    const layouts = this.layouts();
    return layouts?.dashboards.find((dashboard) => dashboard.id === this.currentId()) ?? layouts?.dashboards[0];
  });

  /** The report for the page's own period and country (dates and the "no visits yet" note). */
  protected readonly pageReport = computed(() => this.reportData()[`${this.range()}:${this.country()}`] ?? null);

  async ngOnInit(): Promise<void> {
    const layouts = await this.layoutService.load();
    this.layouts.set(layouts);
    this.currentId.set(layouts.defaultId);
    await this.loadData();
  }

  // ---- Data -----------------------------------------------------------------

  /** Loads each distinct period and country the dashboard needs, once. */
  async loadData(fresh = false): Promise<void> {
    const widgets = this.current()?.widgets ?? [];
    const page = { range: this.range(), country: this.country() };
    const needs = dataNeeds(widgets, page);
    if (!needs.reports.some((need) => need.range === page.range && need.country === page.country)) needs.reports.push(page);
    const reports = needs.reports.filter((need) => fresh || !this.reportData()[`${need.range}:${need.country}`]);
    const months = needs.monthly.filter((country) => fresh || !this.monthData()[country]);
    if (!reports.length && !months.length) return;
    this.loading.set(true);
    this.error.set('');
    try {
      await Promise.all([
        ...reports.map(async (need) => {
          const report = await this.reports.load(need.range, need.country, { fresh });
          this.reportData.update((data) => ({ ...data, [`${need.range}:${need.country}`]: report }));
        }),
        ...months.map(async (country) => {
          const list = await this.reports.monthly(country, fresh);
          this.monthData.update((data) => ({ ...data, [country]: list }));
        }),
      ]);
    } catch (error) {
      this.error.set(error instanceof Error ? this.i18n.t(error.message) : this.i18n.t('The management dashboard is not available right now (ZPLT-INS-001).'));
    } finally {
      this.loading.set(false);
    }
  }

  protected reportFor(widget: InsightsWidget): InsightsReport | null {
    const scope = widgetScope(widget, { range: this.range(), country: this.country() });
    return this.reportData()[`${scope.range}:${scope.country}`] ?? null;
  }

  protected monthsFor(widget: InsightsWidget): InsightsMonth[] | null {
    const scope = widgetScope(widget, { range: this.range(), country: this.country() });
    return this.monthData()[scope.country] ?? null;
  }

  protected needsLoading(widget: InsightsWidget): boolean {
    if (!this.loading()) return false;
    return widgetDefinition(widget.type)?.data === 'monthly' ? !this.monthsFor(widget) : !this.reportFor(widget);
  }

  protected setRange(range: InsightsRange): void {
    this.range.set(range);
    void this.loadData();
  }

  protected setCountry(country: InsightsCountryFilter): void {
    this.country.set(country);
    void this.loadData();
  }

  // ---- Labels ---------------------------------------------------------------

  protected definitionOf(widget: InsightsWidget): InsightsWidgetDefinition | undefined {
    return widgetDefinition(widget.type);
  }

  protected title(widget: InsightsWidget): string {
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

  protected scopeLabel(widget: InsightsWidget): string {
    const scope = widgetScope(widget, { range: this.range(), country: this.country() });
    const country = this.i18n.t(this.countryOptions.find((option) => option.key === scope.country)?.label ?? '');
    if (widgetDefinition(widget.type)?.data === 'monthly') return `${this.i18n.t('Last 6 months')} · ${country}`;
    return `${this.i18n.t('{0} days', [scope.range])} · ${country}`;
  }

  protected sizeClass(size: InsightsWidgetSize): string {
    return SIZE_CLASSES[size];
  }

  protected sizesOf(definition: InsightsWidgetDefinition | undefined) {
    return INSIGHTS_WIDGET_SIZES.filter((size) => definition?.sizes.includes(size.key));
  }

  // ---- Editing --------------------------------------------------------------

  protected toggleEdit(): void {
    this.editing.update((value) => !value);
    this.gallery.set(false);
    this.optionsFor.set(null);
  }

  protected toggleOptions(id: string): void {
    this.optionsFor.update((current) => (current === id ? null : id));
  }

  protected selectDashboard(id: string): void {
    this.currentId.set(id);
    this.optionsFor.set(null);
    void this.loadData();
  }

  /** Changes the open dashboard's widgets, saves, and loads any new data. */
  private updateWidgets(change: (widgets: InsightsWidget[]) => InsightsWidget[], reload = false): void {
    const id = this.current()?.id;
    this.commit((layouts) => ({
      ...layouts,
      dashboards: layouts.dashboards.map((dashboard) => (dashboard.id === id ? { ...dashboard, widgets: change(dashboard.widgets) } : dashboard)),
    }));
    if (reload) void this.loadData();
  }

  private commit(change: (layouts: InsightsLayouts) => InsightsLayouts): void {
    const layouts = this.layouts();
    if (!layouts) return;
    const next = change(layouts);
    this.layouts.set(next);
    this.saveState.set('');
    void this.layoutService.save(next).then((saved) => this.saveState.set(saved ? 'saved' : 'failed'));
  }

  protected addWidget(definition: InsightsWidgetDefinition): void {
    if ((this.current()?.widgets.length ?? 0) >= MAX_INSIGHTS_WIDGETS) return;
    const widget = newWidget(definition.type);
    this.updateWidgets((widgets) => [...widgets, widget], true);
    this.gallery.set(false);
    this.optionsFor.set(widget.id);
  }

  protected removeWidget(id: string): void {
    this.updateWidgets((widgets) => widgets.filter((widget) => widget.id !== id));
  }

  protected move(id: string, by: number): void {
    this.updateWidgets((widgets) => moveWidget(widgets, id, by));
  }

  protected setSize(id: string, size: InsightsWidgetSize): void {
    this.updateWidgets((widgets) => widgets.map((widget) => (widget.id === id ? { ...widget, size } : widget)));
  }

  protected setOption(id: string, key: string, value: string): void {
    this.updateWidgets((widgets) => widgets.map((widget) => (widget.id === id ? { ...widget, options: { ...widget.options, [key]: value } } : widget)), true);
  }

  protected rename(name: string): void {
    const clean = name.trim().slice(0, MAX_DASHBOARD_NAME);
    if (!clean) return;
    const id = this.current()?.id;
    this.commit((layouts) => ({ ...layouts, dashboards: layouts.dashboards.map((dashboard) => (dashboard.id === id ? { ...dashboard, name: clean } : dashboard)) }));
  }

  protected addDashboard(): void {
    const layouts = this.layouts();
    if (!layouts || layouts.dashboards.length >= MAX_INSIGHTS_DASHBOARDS) return;
    const dashboard: InsightsDashboard = {
      id: newInsightsId('d'),
      name: this.i18n.t('Dashboard {0}', [layouts.dashboards.length + 1]),
      widgets: [newWidget('kpi', { metric: 'visits' }), newWidget('visits')],
    };
    this.commit((value) => ({ ...value, dashboards: [...value.dashboards, dashboard] }));
    this.currentId.set(dashboard.id);
    this.gallery.set(true);
    void this.loadData();
  }

  protected setDefault(): void {
    const id = this.current()?.id;
    if (id) this.commit((layouts) => ({ ...layouts, defaultId: id }));
  }

  protected async resetDashboard(): Promise<void> {
    const confirmed = await this.confirmation.confirm({
      title: this.i18n.t('Reset this dashboard?'),
      message: this.i18n.t('Its widgets are replaced by the default layout for top management. Your other dashboards are kept.'),
      icon: 'restart_alt',
      confirmText: this.i18n.t('Reset to default'),
    });
    if (!confirmed) return;
    this.updateWidgets(() => defaultWidgets(), true);
    this.optionsFor.set(null);
  }

  protected async deleteDashboard(): Promise<void> {
    const layouts = this.layouts();
    const dashboard = this.current();
    if (!layouts || !dashboard || layouts.dashboards.length < 2) return;
    const confirmed = await this.confirmation.confirm({
      title: this.i18n.t('Delete this dashboard?'),
      message: this.i18n.t('"{0}" and its widgets will be deleted. The numbers are not affected.', [dashboard.name]),
      icon: 'delete',
      confirmText: this.i18n.t('Delete'),
    });
    if (!confirmed) return;
    this.commit((value) => {
      const dashboards = value.dashboards.filter((item) => item.id !== dashboard.id);
      return { dashboards, defaultId: value.defaultId === dashboard.id ? dashboards[0].id : value.defaultId };
    });
    this.currentId.set(this.layouts()!.defaultId);
    void this.loadData();
  }

  // ---- Drag and drop (the arrow buttons do the same from the keyboard) ------

  protected dragStart(event: DragEvent, id: string): void {
    if (!this.editing()) return;
    this.dragId.set(id);
    event.dataTransfer?.setData('text/plain', id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  protected dragOver(event: DragEvent, id: string): void {
    if (!this.editing() || !this.dragId()) return;
    event.preventDefault();
    this.dropTarget.set(id);
  }

  protected drop(event: DragEvent, id: string): void {
    event.preventDefault();
    const from = this.dragId();
    if (from && from !== id) this.updateWidgets((widgets) => moveWidgetTo(widgets, from, id));
    this.dragEnd();
  }

  protected dragEnd(): void {
    this.dragId.set(null);
    this.dropTarget.set(null);
  }
}
