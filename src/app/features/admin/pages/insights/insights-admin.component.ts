import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';

import { InsightsReport } from '../../../../core/insights/insights';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { AuthService } from '../../../../core/services/auth.service';
import { PageBarComponent } from '../../../../shared/components/page-bar/page-bar.component';
import { DashboardContext, DashboardDataSourceRegistry } from '../../../../shared/dashboards/data-source.registry';
import { PersonalDashboardsComponent } from '../../../../shared/dashboards/personal-dashboards.component';
import { registerInsightsDashboards } from './insights-dashboard-setup';
import { INSIGHTS_AREA } from './insights-widgets';

/**
 * Admin → Management dashboard (/admin/insights, platform administrators).
 *
 * The "insights" personal dashboard area of the shared dashboard engine
 * (shared/dashboards): each administrator arranges their own dashboards from
 * the widgets in insights-widgets.ts (layouts in
 * users/{uid}/preferences/insightsDashboards). Numbers come from
 * InsightsReportService through the insights.* data sources: one request
 * per distinct period and country, shared by every widget that needs it.
 */
@Component({
  selector: 'zb-insights-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, MatMenuModule, RouterLink, TranslatePipe, PageBarComponent, PersonalDashboardsComponent],
  template: `
    <div class="mt-16 min-h-screen bg-canvas pb-12">
      <app-page-bar icon="insights" [title]="'Management dashboard' | t" [text]="'How Zebron is doing: visitors, interest, outcomes and speed.' | t" [shortText]="'Visitors and outcomes' | t">
        @if (editing()) {
          <button type="button" class="zb-bar-action" (click)="board()?.done()">
            <mat-icon aria-hidden="true">close</mat-icon><span class="max-sm:hidden">{{ 'Close' | t }}</span>
          </button>
        } @else {
          <button type="button" class="zb-bar-action" (click)="board()?.customize()">
            <mat-icon aria-hidden="true">dashboard_customize</mat-icon><span class="max-sm:hidden">{{ 'Customize' | t }}</span>
          </button>
          <button type="button" class="zb-bar-action" (click)="board()?.refresh()" [attr.aria-label]="'Refresh' | t">
            <mat-icon aria-hidden="true">refresh</mat-icon><span class="max-sm:hidden">{{ 'Refresh' | t }}</span>
          </button>
          @if (board()?.optionsMenu(); as menu) {
            <button type="button" class="zb-bar-action sm:!hidden" [matMenuTriggerFor]="menu" [attr.aria-label]="'Dashboard options' | t">
              <mat-icon aria-hidden="true">more_vert</mat-icon>
            </button>
          }
        }
      </app-page-bar>

      <main class="zb-page py-3 sm:py-5">
        <app-personal-dashboards [area]="area" [context]="context()" [menuInBar]="true">
          <ng-container dashboardFilters>
            @if (pageReport(); as r) {
              <span class="text-xs text-slate-500">{{ '{0} to {1} (UTC)' | t: [r.from, r.to] }}</span>
            }
          </ng-container>
          <ng-container dashboardNotes>
            @if (pageError()) {
              <p class="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ pageError() | t }}</p>
            }
            @if (pageReport(); as r) {
              @if (!editing() && !r.totals.visits && !r.speed.measured) {
                <p class="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  {{ 'No visits counted yet for this period. Counting started when this dashboard was released; numbers appear within about two minutes of a visit.' | t }}
                </p>
              }
            }
          </ng-container>

          <section class="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 sm:p-4" aria-labelledby="ins-about">
            <h2 id="ins-about" class="mb-1 text-sm font-semibold text-navy">{{ 'What is counted' | t }}</h2>
            <p>{{ 'Zebron counts visits itself, without cookies, accounts or identifiers: the browser keeps only the date of its last visit and sends small anonymous counts. Network addresses are used only to find the country and are not stored. Robots and browsers with Do Not Track or Global Privacy Control are not counted. A device is counted, not a person: clearing the browser or using another device counts again. Zebron POS has its own app and is not included.' | t }}</p>
            <p class="mt-1">{{ 'Channels come from the website a visit came from (its name only) or a utm_source tag; landing pages are the page group a visit started on, never a full address.' | t }}</p>
            <p class="mt-1"><a routerLink="/knowledge" [queryParams]="{ q: 'Management dashboard' }" class="text-brand hover:underline">{{ 'Every number explained in the Knowledge Center' | t }}</a></p>
          </section>
        </app-personal-dashboards>
      </main>
    </div>
  `,
})
export class InsightsAdminComponent {
  private readonly auth = inject(AuthService);
  private readonly sources = inject(DashboardDataSourceRegistry);

  protected readonly area = INSIGHTS_AREA;
  protected readonly board = viewChild(PersonalDashboardsComponent);
  protected readonly editing = computed(() => this.board()?.mode() === 'edit');

  /** Platform administrators only (adminGuard and the report endpoint check it): everything is allowed here. */
  protected readonly context = computed<DashboardContext>(() => ({
    organizationId: 'platform',
    appId: INSIGHTS_AREA.key,
    userId: this.auth.firebaseUser()?.uid ?? null,
    role: null,
    isPlatformAdmin: true,
    basePath: '/admin',
    isAppActive: () => true,
    can: () => true,
  }));

  /** The report for the page's own period and country (the dates and the "no visits yet" note); shared with the widgets' load. */
  protected readonly pageReport = signal<InsightsReport | null>(null);
  protected readonly pageError = signal('');

  constructor() {
    registerInsightsDashboards();
    effect(() => {
      const board = this.board();
      // Layouts first: they load after the board has its inputs (reading its context sooner throws NG0950).
      if (!board?.layouts()) return;
      const context = board.widgetContext();
      untracked(() => {
        this.sources
          .load('insights.report', context, { period: 'page', country: 'page' }, (context.revision ?? 0) > 0)
          .then((data) => {
            this.pageError.set('');
            this.pageReport.set(data.kind === 'custom' ? (data.value as InsightsReport) : null);
          })
          .catch((error: unknown) => this.pageError.set(error instanceof Error ? error.message : 'The management dashboard is not available right now (ZPLT-INS-001).'));
      });
    });
  }
}
