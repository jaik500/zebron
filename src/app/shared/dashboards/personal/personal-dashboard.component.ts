import { ChangeDetectionStrategy, Component, Directive, OnInit, TemplateRef, computed, contentChild, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { PersonalLayoutService } from './personal-layout.service';
import {
  DASHBOARD_WIDGET_SIZES,
  DEFAULT_DASHBOARD_ID,
  DashboardArea,
  DashboardScope,
  DashboardWidgetSize,
  MAX_DASHBOARDS,
  MAX_DASHBOARD_NAME,
  MAX_DASHBOARD_WIDGETS,
  PersonalDashboard,
  PersonalLayouts,
  PersonalWidget,
  PersonalWidgetDefinition,
  dataNeeds,
  defaultScope,
  moveWidget,
  moveWidgetTo,
  needKey,
  newDashboardId,
  newWidget,
  pageNeed,
  widgetDefinition,
  widgetScope,
} from './personal-dashboard';

/** Loads one need (e.g. 'report') for filter values; `fresh` skips any cache. */
export type DashboardLoader = (need: string, scope: DashboardScope, fresh: boolean) => Promise<unknown>;

/** What a widget body template receives: the widget, its loaded data (null while loading) and its filter values. */
export interface DashboardWidgetContext {
  $implicit: PersonalWidget;
  data: unknown;
  scope: DashboardScope;
}

/** Marks the template that draws a widget's body: <ng-template zbDashboardWidget let-widget let-data="data">. */
@Directive({ selector: 'ng-template[zbDashboardWidget]' })
export class DashboardWidgetTemplateDirective {
  readonly template = inject<TemplateRef<DashboardWidgetContext>>(TemplateRef);

  static ngTemplateContextGuard(_dir: DashboardWidgetTemplateDirective, context: unknown): context is DashboardWidgetContext {
    return true;
  }
}

/** Grid widths, written out so Tailwind keeps them: 1 column on phones, 2 on tablets, 4 on large screens. */
const SIZE_CLASSES: Record<DashboardWidgetSize, string> = {
  s: 'col-span-1',
  m: 'col-span-1 lg:col-span-2',
  w: 'col-span-1 md:col-span-2 lg:col-span-3',
  f: 'col-span-1 md:col-span-2 lg:col-span-4',
};

/**
 * A personal dashboard page body for any dashboard area: the dashboard
 * picker and page filters, Customize (gallery, drag or arrows to reorder,
 * size, options, remove, new / rename / delete / default / reset), the grid,
 * and loading each distinct need once. The page gives the area, a loader,
 * and a template that draws a widget's body; it keeps its own title bar and
 * calls toggleEdit() and loadData(true) from it.
 *
 * Projected content: [zbDashboardFilters] goes after the filters (e.g. the
 * dates shown), [zbDashboardNotes] above the widgets, the rest below them.
 */
@Component({
  selector: 'zb-personal-dashboard',
  exportAs: 'dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    @if (!layouts()) {
      <div class="flex justify-center py-16"><mat-spinner diameter="40" /></div>
    } @else {
      <!-- Dashboards and filters -->
      <div class="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
        <label class="sr-only" [attr.for]="prefix() + 'dashboard'">{{ 'Dashboard' | t }}</label>
        <select [id]="prefix() + 'dashboard'" class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm font-semibold text-navy" [value]="current()?.id" (change)="selectDashboard($any($event.target).value)">
          @for (dashboard of layouts()!.dashboards; track dashboard.id) {
            <option [value]="dashboard.id">{{ dashboard.name | t }}{{ dashboard.id === layouts()!.defaultId ? ' ★' : '' }}</option>
          }
        </select>
        @for (filter of area().filters; track filter.key) {
          <div class="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" [attr.aria-label]="filter.label | t">
            @for (choice of filter.choices; track choice.value) {
              @let on = page()[filter.key] === choice.value;
              <button type="button" class="rounded-md px-3 py-1.5 text-sm font-semibold" [class.bg-brand]="on" [class.text-always-white]="on"
                [class.text-slate-600]="!on" [attr.aria-pressed]="on" (click)="setFilter(filter.key, choice.value)">
                {{ choice.label | t }}
              </button>
            }
          </div>
        }
        <ng-content select="[zbDashboardFilters]" />
        @if (saveState() === 'saved') {
          <span class="text-xs text-emerald-700" role="status">{{ 'Layout saved' | t }}</span>
        } @else if (saveState() === 'failed') {
          <span class="text-xs text-rose-700" role="alert">{{ 'The layout could not be saved. Check your connection and try again.' | t }}</span>
        }
      </div>

      <!-- Edit toolbar -->
      @if (editing()) {
        <section class="mb-3 rounded-xl border border-brand/40 bg-white p-3 sm:mb-4" [attr.aria-labelledby]="prefix() + 'edit'">
          <h2 [id]="prefix() + 'edit'" class="sr-only">{{ 'Customize this dashboard' | t }}</h2>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-always-white hover:opacity-90 disabled:opacity-50" (click)="gallery.set(!gallery())" [attr.aria-expanded]="gallery()" [disabled]="(current()?.widgets?.length ?? 0) >= maxWidgets()">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">add</mat-icon>{{ 'Add widget' | t }}
            </button>
            <form class="flex items-center gap-1" (submit)="$event.preventDefault(); rename(nameInput.value)">
              <label class="sr-only" [attr.for]="prefix() + 'name'">{{ 'Dashboard name' | t }}</label>
              <input #nameInput [id]="prefix() + 'name'" class="w-44 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-navy" [value]="current()?.name ?? ''" [attr.maxlength]="maxName" />
              <button type="submit" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50">{{ 'Rename' | t }}</button>
            </form>
            <button type="button" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50" (click)="addDashboard()" [disabled]="layouts()!.dashboards.length >= maxDashboards()">{{ 'New dashboard' | t }}</button>
            <button type="button" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50" (click)="setDefault()" [disabled]="current()?.id === layouts()!.defaultId">{{ 'Set as default' | t }}</button>
            <button type="button" class="rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-semibold text-navy hover:bg-slate-50" (click)="resetDashboard()">{{ 'Reset to default' | t }}</button>
            <button type="button" class="rounded-lg border border-rose-200 px-2 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50" (click)="deleteDashboard()" [disabled]="layouts()!.dashboards.length < 2">{{ 'Delete dashboard' | t }}</button>
          </div>
          <p class="mt-2 text-xs text-slate-500">{{ 'Drag widgets to reorder them, or use the arrow buttons. Changes are saved for you only.' | t }}</p>

          @if (gallery()) {
            <ul class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3" [attr.aria-label]="'Widget gallery' | t">
              @for (definition of area().widgets; track definition.type) {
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
      <ng-content select="[zbDashboardNotes]" />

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
            [attr.aria-labelledby]="prefix() + 'w-' + widget.id"
          >
            <div class="mb-2 flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h2 [id]="prefix() + 'w-' + widget.id" class="truncate text-sm font-semibold text-navy">{{ title(widget) | t }}</h2>
                <p class="truncate text-[11px] text-slate-500">{{ scopeText(widget) }}</p>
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
            } @else if (body(); as template) {
              <ng-container *ngTemplateOutlet="template.template; context: { $implicit: widget, data: dataFor(widget), scope: scopeOf(widget) }" />
            }
          </section>
        } @empty {
          <div class="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
            {{ 'This dashboard has no widgets yet.' | t }}
            <button type="button" class="ml-1 font-semibold text-brand hover:underline" (click)="editing.set(true); gallery.set(true)">{{ 'Add widget' | t }}</button>
          </div>
        }
      </div>

      <ng-content />
    }
  `,
})
export class PersonalDashboardComponent implements OnInit {
  readonly area = input.required<DashboardArea>();
  readonly loader = input.required<DashboardLoader>();
  /** The line under a widget's title (default: its filter values, e.g. "30 days · All countries"). */
  readonly scopeLabel = input<((widget: PersonalWidget, scope: DashboardScope) => string) | null>(null);

  private readonly layoutService = inject(PersonalLayoutService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly i18n = inject(I18nService);

  protected readonly body = contentChild(DashboardWidgetTemplateDirective);
  protected readonly maxName = MAX_DASHBOARD_NAME;
  protected readonly maxWidgets = computed(() => Math.min(this.area().maxWidgets ?? MAX_DASHBOARD_WIDGETS, MAX_DASHBOARD_WIDGETS));
  protected readonly maxDashboards = computed(() => Math.min(this.area().maxDashboards ?? MAX_DASHBOARDS, MAX_DASHBOARDS));
  protected readonly prefix = computed(() => `dash-${this.area().key}-`);

  /** The page's filter values, e.g. { period: '30', country: 'all' }. */
  readonly page = signal<DashboardScope>({});
  readonly layouts = signal<PersonalLayouts | null>(null);
  readonly editing = signal(false);
  readonly loading = signal(false);
  protected readonly currentId = signal<string>(DEFAULT_DASHBOARD_ID);
  protected readonly gallery = signal(false);
  protected readonly optionsFor = signal<string | null>(null);
  protected readonly dragId = signal<string | null>(null);
  protected readonly dropTarget = signal<string | null>(null);
  protected readonly saveState = signal<'' | 'saved' | 'failed'>('');
  protected readonly error = signal('');

  /** Loaded data, keyed by needKey(). */
  private readonly loaded = signal<Record<string, unknown>>({});

  readonly current = computed<PersonalDashboard | undefined>(() => {
    const layouts = this.layouts();
    return layouts?.dashboards.find((dashboard) => dashboard.id === this.currentId()) ?? layouts?.dashboards[0];
  });

  /** The area's page need at the page's own filters (for notes above the widgets), or null. */
  readonly pageData = computed<unknown>(() => {
    const need = pageNeed(this.area(), this.page());
    return need ? this.loaded()[need.key] ?? null : null;
  });

  async ngOnInit(): Promise<void> {
    this.page.set(defaultScope(this.area()));
    const layouts = await this.layoutService.load(this.area());
    this.layouts.set(layouts);
    this.currentId.set(layouts.defaultId);
    await this.loadData();
  }

  // ---- Data -----------------------------------------------------------------

  /** Loads each distinct need of the open dashboard once (all again when fresh). */
  async loadData(fresh = false): Promise<void> {
    const area = this.area();
    const needs = dataNeeds(area, this.current()?.widgets ?? [], this.page());
    const own = pageNeed(area, this.page());
    if (own && !needs.some((need) => need.key === own.key)) needs.push(own);
    const missing = needs.filter((need) => fresh || !(need.key in this.loaded()));
    if (!missing.length) return;
    this.loading.set(true);
    this.error.set('');
    try {
      await Promise.all(
        missing.map(async (need) => {
          const data = await this.loader()(need.need, need.scope, fresh);
          this.loaded.update((value) => ({ ...value, [need.key]: data }));
        }),
      );
    } catch (error) {
      this.error.set(error instanceof Error ? this.i18n.t(error.message) : this.i18n.t(area.errorMessage ?? 'This dashboard is not available right now.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected scopeOf(widget: PersonalWidget): DashboardScope {
    return widgetScope(this.area(), widget, this.page());
  }

  protected dataFor(widget: PersonalWidget): unknown {
    const definition = widgetDefinition(this.area(), widget.type);
    return definition ? this.loaded()[needKey(definition.need, this.scopeOf(widget))] ?? null : null;
  }

  protected needsLoading(widget: PersonalWidget): boolean {
    return this.loading() && this.dataFor(widget) === null;
  }

  protected setFilter(key: string, value: string): void {
    this.page.update((page) => ({ ...page, [key]: value }));
    void this.loadData();
  }

  // ---- Labels ---------------------------------------------------------------

  protected definitionOf(widget: PersonalWidget): PersonalWidgetDefinition | undefined {
    return widgetDefinition(this.area(), widget.type);
  }

  protected title(widget: PersonalWidget): string {
    return this.area().title?.(widget) ?? widgetDefinition(this.area(), widget.type)?.name ?? widget.type;
  }

  protected scopeText(widget: PersonalWidget): string {
    const scope = this.scopeOf(widget);
    const custom = this.scopeLabel();
    if (custom) return custom(widget, scope);
    return Object.entries(scope)
      .map(([key, value]) => this.area().filters.find((filter) => filter.key === key)?.choices.find((choice) => choice.value === value)?.label ?? value)
      .map((label) => this.i18n.t(label))
      .join(' · ');
  }

  protected sizeClass(size: DashboardWidgetSize): string {
    return SIZE_CLASSES[size];
  }

  protected sizesOf(definition: PersonalWidgetDefinition | undefined) {
    return DASHBOARD_WIDGET_SIZES.filter((size) => definition?.sizes.includes(size.key));
  }

  // ---- Editing --------------------------------------------------------------

  toggleEdit(): void {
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
  private updateWidgets(change: (widgets: PersonalWidget[]) => PersonalWidget[], reload = false): void {
    const id = this.current()?.id;
    this.commit((layouts) => ({
      ...layouts,
      dashboards: layouts.dashboards.map((dashboard) => (dashboard.id === id ? { ...dashboard, widgets: change(dashboard.widgets) } : dashboard)),
    }));
    if (reload) void this.loadData();
  }

  private commit(change: (layouts: PersonalLayouts) => PersonalLayouts): void {
    const layouts = this.layouts();
    if (!layouts) return;
    const next = change(layouts);
    this.layouts.set(next);
    this.saveState.set('');
    void this.layoutService.save(this.area(), next).then((saved) => this.saveState.set(saved ? 'saved' : 'failed'));
  }

  protected addWidget(definition: PersonalWidgetDefinition): void {
    if ((this.current()?.widgets.length ?? 0) >= this.maxWidgets()) return;
    const widget = newWidget(this.area(), definition.type);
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

  protected setSize(id: string, size: DashboardWidgetSize): void {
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
    if (!layouts || layouts.dashboards.length >= this.maxDashboards()) return;
    const dashboard: PersonalDashboard = {
      id: newDashboardId('d'),
      name: this.i18n.t('Dashboard {0}', [layouts.dashboards.length + 1]),
      widgets: this.area().starterWidgets?.() ?? [],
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
      message: this.i18n.t(this.area().resetMessage ?? 'Its widgets are replaced by the default layout. Your other dashboards are kept.'),
      icon: 'restart_alt',
      confirmText: this.i18n.t('Reset to default'),
    });
    if (!confirmed) return;
    this.updateWidgets(() => this.area().defaultWidgets(), true);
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
