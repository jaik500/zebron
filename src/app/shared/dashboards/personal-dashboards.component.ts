import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenu, MatMenuModule } from '@angular/material/menu';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { DashboardBuilderComponent, DashboardStore } from './dashboard-builder.component';
import { DashboardGridComponent } from './dashboard-grid.component';
import { DashboardContext, DashboardDataSourceRegistry } from './data-source.registry';
import { Dashboard } from './dashboard.model';
import { PageFilter, customDates } from './page-filters';
import {
  MAX_PERSONAL_DASHBOARDS,
  PersonalArea,
  PersonalLayouts,
  defaultFilters,
  maxWidgetsOf,
  newPersonalId,
  toDashboard,
  withDashboard,
  withoutDashboard,
} from './personal-dashboards';
import { PersonalDashboardsService } from './personal-dashboards.service';

/**
 * The body of a personal dashboard page (e.g. Admin → Management dashboard):
 * the dashboard picker (★ = default), the page filters, a menu (New
 * dashboard, Set as default, Reset to default, Delete dashboard), the
 * engine's grid, and the engine's builder for Customize. The page keeps its
 * own title bar and calls customize() and refresh() from it. With menuInBar,
 * phones have no ⋮ beside the picker: the page's bar opens optionsMenu().
 *
 *   <app-personal-dashboards #board="personalDashboards" [area]="area" [context]="context">
 *     <span dashboardFilters>…</span>   after the filters
 *     <div dashboardNotes>…</div>       above the widgets
 *     …                                  under the widgets
 *   </app-personal-dashboards>
 */
@Component({
  selector: 'app-personal-dashboards',
  exportAs: 'personalDashboards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, MatMenuModule, TranslatePipe, DashboardGridComponent, DashboardBuilderComponent],
  template: `
    @if (!layouts()) {
      <div class="grid grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12" aria-hidden="true">
        <div class="h-40 animate-pulse rounded-2xl bg-slate-200/70 md:col-span-3 lg:col-span-3"></div>
        <div class="h-40 animate-pulse rounded-2xl bg-slate-200/70 md:col-span-3 lg:col-span-3"></div>
        <div class="h-40 animate-pulse rounded-2xl bg-slate-200/70 md:col-span-6 lg:col-span-6"></div>
      </div>
    } @else {
      @if (mode() === 'view') {
        <div class="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
          <label class="sr-only" [attr.for]="'dash-' + area().key">{{ 'Dashboard' | t }}</label>
          <select [id]="'dash-' + area().key" class="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-900" (change)="select($any($event.target).value)">
            @for (dashboard of layouts()!.dashboards; track dashboard.id) {
              <option [value]="dashboard.id" [selected]="dashboard.id === current()?.id">{{ dashboard.name | t }}{{ dashboard.id === layouts()!.defaultId ? ' ★' : '' }}</option>
            }
          </select>
          <button type="button" class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50" [class.max-sm:hidden]="menuInBar()" [matMenuTriggerFor]="menu" [attr.aria-label]="'Dashboard options' | t" [title]="'Dashboard options' | t">
            <mat-icon aria-hidden="true">more_vert</mat-icon>
          </button>
          @for (filter of area().filters; track filter.key) {
            @let custom = customOpen() === filter.key || isCustom(filter);
            <select class="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-900" [attr.aria-label]="filter.label | t" (change)="chooseFilter(filter, $any($event.target).value)">
              @for (choice of filter.choices; track choice.value) {
                <option [value]="choice.value" [selected]="!custom && filters()[filter.key] === choice.value">{{ choice.label | t }}</option>
              }
              @if (filter.dates) {
                <option value="custom" [selected]="custom">{{ 'Custom dates…' | t }}</option>
              }
            </select>
            @if (filter.dates; as limits) {
              @if (custom) {
                <form class="flex flex-wrap items-center gap-2" (submit)="$event.preventDefault(); applyDates(filter, from.value, to.value)">
                  <input #from type="date" required class="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900" [min]="limits.min" [max]="today()" [value]="datesOf(filter).from" [attr.aria-label]="'From' | t" />
                  <span class="text-sm text-slate-500" aria-hidden="true">–</span>
                  <input #to type="date" required class="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900" [min]="limits.min" [max]="today()" [value]="datesOf(filter).to" [attr.aria-label]="'To' | t" />
                  <button type="submit" class="h-9 rounded-lg bg-brand px-3 text-sm font-semibold text-always-white">{{ 'Apply' | t }}</button>
                </form>
                @if (datesError()) {
                  <span class="text-xs text-rose-700" role="alert">{{ 'Choose a start date before the end date, not in the future and at most {0} days apart.' | t: [limits.maxDays] }}</span>
                }
              }
            }
          }
          <ng-content select="[dashboardFilters]" />
          @if (saveState() === 'saved') {
            <span class="text-xs text-emerald-700" role="status">{{ 'Layout saved' | t }}</span>
          } @else if (saveState() === 'failed') {
            <span class="text-xs text-rose-700" role="alert">{{ 'The layout could not be saved. Check your connection and try again.' | t }}</span>
          }
        </div>
      }

      <mat-menu #menu="matMenu" xPosition="after">
        <button mat-menu-item type="button" [disabled]="layouts()!.dashboards.length >= maxDashboards" (click)="addDashboard()">
          <mat-icon>add</mat-icon><span>{{ 'New dashboard' | t }}</span>
        </button>
        <button mat-menu-item type="button" [disabled]="current()?.id === layouts()!.defaultId" (click)="setDefault()">
          <mat-icon>star</mat-icon><span>{{ 'Set as default' | t }}</span>
        </button>
        <button mat-menu-item type="button" (click)="resetDashboard()">
          <mat-icon>restart_alt</mat-icon><span>{{ 'Reset to default' | t }}</span>
        </button>
        <button mat-menu-item type="button" class="!text-rose-700" [disabled]="layouts()!.dashboards.length < 2" (click)="deleteDashboard()">
          <mat-icon class="!text-rose-700">delete</mat-icon><span>{{ 'Delete dashboard' | t }}</span>
        </button>
      </mat-menu>

      <ng-content select="[dashboardNotes]" />

      @if (dashboard(); as shown) {
        @if (mode() === 'edit') {
          <app-dashboard-builder
            [dashboard]="shown"
            [context]="widgetContext()"
            [maxWidgets]="maxWidgets()"
            [personal]="true"
            [store]="store"
            (saved)="afterSave()"
            (cancelled)="mode.set('view')"
            (reloadRequested)="mode.set('view')"
          />
        } @else if (shown.widgets.length) {
          <app-dashboard-grid [widgets]="shown.widgets" [context]="widgetContext()" />
        } @else {
          <div class="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            {{ 'This dashboard has no widgets yet.' | t }}
            <button type="button" class="ml-1 font-semibold text-brand hover:underline" (click)="customize()">{{ 'Add widget' | t }}</button>
          </div>
        }
      }

      <ng-content />
    }
  `,
})
export class PersonalDashboardsComponent implements OnInit {
  readonly area = input.required<PersonalArea>();
  /** Who is looking (the page's context; the area, filters and revision are added here). */
  readonly context = input.required<DashboardContext>();
  /** The page's title bar has the ⋮ button on phones. */
  readonly menuInBar = input(false);

  private readonly service = inject(PersonalDashboardsService);
  private readonly sources = inject(DashboardDataSourceRegistry);
  private readonly confirmation = inject(ConfirmationService);
  private readonly i18n = inject(I18nService);
  private readonly builder = viewChild(DashboardBuilderComponent);
  /** The ⋮ menu, for a button in the page's title bar (undefined until the dashboards are loaded). */
  readonly optionsMenu = viewChild<MatMenu>('menu');

  protected readonly maxDashboards = MAX_PERSONAL_DASHBOARDS;
  protected readonly maxWidgets = computed(() => maxWidgetsOf(this.area()));

  readonly layouts = signal<PersonalLayouts | null>(null);
  readonly mode = signal<'view' | 'edit'>('view');
  /** The page filters' values, e.g. { period: '30', country: 'all' }. */
  readonly filters = signal<Record<string, string>>({});
  /** The filter whose "Custom dates…" is open, and whether the dates were refused. */
  protected readonly customOpen = signal('');
  protected readonly datesError = signal(false);
  private readonly revision = signal(0);
  private readonly currentId = signal('');
  protected readonly saveState = signal<'' | 'saved' | 'failed'>('');

  readonly current = computed(() => {
    const layouts = this.layouts();
    return layouts?.dashboards.find((dashboard) => dashboard.id === this.currentId()) ?? layouts?.dashboards[0];
  });

  protected readonly dashboard = computed<Dashboard | null>(() => {
    const layouts = this.layouts();
    const current = this.current();
    return layouts && current ? toDashboard(this.area(), current, layouts, this.context().userId ?? '') : null;
  });

  /** The context widgets load in: this area, the page filters and the refresh count. */
  readonly widgetContext = computed<DashboardContext>(() => ({ ...this.context(), appId: this.area().key, filters: this.filters(), revision: this.revision() }));

  /** Saving from the builder: the edited dashboard goes back into the person's layouts. */
  protected readonly store: DashboardStore = {
    save: async (dashboard) => {
      const layouts = this.layouts();
      if (!layouts) return;
      const next = withDashboard(layouts, dashboard);
      await this.service.save(this.area(), next);
      this.layouts.set(next);
    },
  };

  async ngOnInit(): Promise<void> {
    this.filters.set(defaultFilters(this.area()));
    const layouts = await this.service.load(this.area());
    this.layouts.set(layouts);
    this.currentId.set(layouts.defaultId);
  }

  // ---- For the page's title bar -------------------------------------------

  customize(): void {
    this.mode.set('edit');
  }

  /** Leaves Customize, asking first when there are unsaved changes. */
  done(): void {
    if (this.builder()?.hasUnsavedChanges() && typeof window !== 'undefined' && !window.confirm(this.i18n.t('Discard your changes?'))) return;
    this.mode.set('view');
  }

  /** Loads every widget again (each distinct load once). */
  refresh(): void {
    this.revision.update((value) => value + 1);
  }

  /** For a route guard. */
  hasUnsavedChanges(): boolean {
    return this.mode() === 'edit' && !!this.builder()?.hasUnsavedChanges();
  }

  // ---- Picker and filters ---------------------------------------------------

  protected select(id: string): void {
    this.currentId.set(id);
  }

  protected setFilter(key: string, value: string): void {
    this.filters.update((filters) => ({ ...filters, [key]: value }));
  }

  /** "Custom dates…" only opens the two dates; nothing loads until Apply. */
  protected chooseFilter(filter: PageFilter, value: string): void {
    this.datesError.set(false);
    if (filter.dates && value === 'custom') {
      this.customOpen.set(filter.key);
      return;
    }
    if (this.customOpen() === filter.key) this.customOpen.set('');
    this.setFilter(filter.key, value);
  }

  protected isCustom(filter: PageFilter): boolean {
    return !!filter.dates && !!customDates(this.filters()[filter.key] ?? '', filter.dates);
  }

  protected today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /** The dates shown first: the ones applied, else the last 30 days. */
  protected datesOf(filter: PageFilter): { from: string; to: string } {
    const applied = filter.dates && customDates(this.filters()[filter.key] ?? '', filter.dates);
    return applied || { from: new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10), to: this.today() };
  }

  protected applyDates(filter: PageFilter, from: string, to: string): void {
    const value = `${from}_${to}`;
    const valid = !!filter.dates && !!customDates(value, filter.dates);
    this.datesError.set(!valid);
    if (valid) this.setFilter(filter.key, value);
  }

  // ---- Dashboards -----------------------------------------------------------

  protected afterSave(): void {
    this.mode.set('view');
    this.saveState.set('saved');
  }

  private async commit(next: PersonalLayouts): Promise<boolean> {
    this.saveState.set('');
    try {
      await this.service.save(this.area(), next);
      this.layouts.set(next);
      this.saveState.set('saved');
      return true;
    } catch {
      this.saveState.set('failed');
      return false;
    }
  }

  protected async addDashboard(): Promise<void> {
    const layouts = this.layouts();
    if (!layouts || layouts.dashboards.length >= MAX_PERSONAL_DASHBOARDS) return;
    const dashboard = {
      id: newPersonalId('d'),
      name: this.i18n.t('Dashboard {0}', [layouts.dashboards.length + 1]),
      widgets: this.area().starterWidgets?.() ?? [],
    };
    if (await this.commit({ ...layouts, dashboards: [...layouts.dashboards, dashboard] })) {
      this.currentId.set(dashboard.id);
      this.mode.set('edit');
    }
  }

  protected async setDefault(): Promise<void> {
    const layouts = this.layouts();
    const id = this.current()?.id;
    if (layouts && id) await this.commit({ ...layouts, defaultId: id });
  }

  protected async resetDashboard(): Promise<void> {
    const layouts = this.layouts();
    const current = this.current();
    if (!layouts || !current) return;
    const confirmed = await this.confirmation.confirm({
      title: this.i18n.t('Reset this dashboard?'),
      message: this.i18n.t(this.area().resetMessage ?? 'Its widgets are replaced by the default layout. Your other dashboards are kept.'),
      icon: 'restart_alt',
      confirmText: this.i18n.t('Reset to default'),
    });
    if (confirmed) await this.commit(withDashboard(layouts, { ...current, widgets: this.area().defaultWidgets() }));
  }

  protected async deleteDashboard(): Promise<void> {
    const layouts = this.layouts();
    const current = this.current();
    if (!layouts || !current || layouts.dashboards.length < 2) return;
    const confirmed = await this.confirmation.confirm({
      title: this.i18n.t('Delete this dashboard?'),
      message: this.i18n.t('"{0}" and its widgets will be deleted. The numbers are not affected.', [current.name]),
      icon: 'delete',
      confirmText: this.i18n.t('Delete'),
    });
    if (!confirmed) return;
    const next = withoutDashboard(layouts, current.id);
    if (await this.commit(next)) this.currentId.set(next.defaultId);
  }

  /** Clears loaded data (e.g. after the page changes something the widgets show). */
  clearData(): void {
    this.sources.clear();
  }
}
