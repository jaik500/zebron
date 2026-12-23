import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { InsightsMonth, InsightsReport } from '../../../../core/insights/insights';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PageBarComponent } from '../../../../shared/components/page-bar/page-bar.component';
import {
  DashboardLoader,
  DashboardWidgetTemplateDirective,
  PersonalDashboardComponent,
} from '../../../../shared/dashboards/personal/personal-dashboard.component';
import { DashboardScope, PersonalWidget } from '../../../../shared/dashboards/personal/personal-dashboard';
import { InsightsReportService } from './insights-report.service';
import { InsightsWidgetComponent } from './insights-widget.component';
import { COUNTRY_FILTER, INSIGHTS_AREA, pageOf, widgetDefinition } from './insights-widgets';

/**
 * Admin → Management dashboard (/admin/insights, platform administrators).
 *
 * The "insights" area of the shared dashboard engine
 * (shared/dashboards/personal): each person builds their own dashboards from
 * the widgets in insights-widgets.ts; layouts are saved in
 * users/{uid}/preferences/insightsDashboards. Numbers come from
 * InsightsReportService: one request per distinct period and country on the
 * dashboard, shared by every widget that needs it.
 */
@Component({
  selector: 'zb-insights-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe, PageBarComponent, InsightsWidgetComponent, PersonalDashboardComponent, DashboardWidgetTemplateDirective],
  template: `
    <div class="mt-16 min-h-screen bg-canvas pb-12">
      <app-page-bar icon="insights" [title]="'Management dashboard' | t" [text]="'How Zebron is doing: visitors, interest, outcomes and speed.' | t">
        <button type="button" class="zb-bar-action" (click)="board()?.toggleEdit()" [attr.aria-pressed]="editing()">
          <mat-icon aria-hidden="true">{{ editing() ? 'check' : 'dashboard_customize' }}</mat-icon>
          <span class="max-sm:hidden">{{ (editing() ? 'Done' : 'Customize') | t }}</span>
        </button>
        <button type="button" class="zb-bar-action" (click)="board()?.loadData(true)" [disabled]="loading()" [attr.aria-label]="'Refresh' | t">
          <mat-icon aria-hidden="true" [class.animate-spin]="loading()">refresh</mat-icon><span class="max-sm:hidden">{{ 'Refresh' | t }}</span>
        </button>
      </app-page-bar>

      <main class="zb-page py-3 sm:py-5">
        <zb-personal-dashboard [area]="area" [loader]="loader" [scopeLabel]="scopeLabel">
          <ng-container zbDashboardFilters>
            @if (pageReport(); as r) {
              <span class="text-xs text-slate-500">{{ '{0} to {1} (UTC)' | t: [r.from, r.to] }}</span>
            }
          </ng-container>
          <ng-container zbDashboardNotes>
            @if (pageReport(); as r) {
              @if (!r.totals.visits && !r.speed.measured) {
                <p class="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  {{ 'No visits counted yet for this period. Counting started when this dashboard was released; numbers appear within about two minutes of a visit.' | t }}
                </p>
              }
            }
          </ng-container>

          <ng-template zbDashboardWidget let-widget let-data="data">
            <zb-insights-widget [widget]="widget" [report]="reportOf(widget, data)" [months]="monthsOf(widget, data)" />
          </ng-template>

          <section class="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 sm:p-4" aria-labelledby="ins-about">
            <h2 id="ins-about" class="mb-1 text-sm font-semibold text-navy">{{ 'What is counted' | t }}</h2>
            <p>{{ 'Zebron counts visits itself, without cookies, accounts or identifiers: the browser keeps only the date of its last visit and sends small anonymous counts. Network addresses are used only to find the country and are not stored. Robots and browsers with Do Not Track or Global Privacy Control are not counted. A device is counted, not a person: clearing the browser or using another device counts again. Zebron POS has its own app and is not included.' | t }}</p>
            <p class="mt-1">{{ 'Channels come from the website a visit came from (its name only) or a utm_source tag; landing pages are the page group a visit started on, never a full address.' | t }}</p>
            <p class="mt-1"><a routerLink="/knowledge" [queryParams]="{ q: 'Management dashboard' }" class="text-brand hover:underline">{{ 'Every number explained in the Knowledge Center' | t }}</a></p>
          </section>
        </zb-personal-dashboard>
      </main>
    </div>
  `,
})
export class InsightsAdminComponent {
  private readonly reports = inject(InsightsReportService);
  private readonly i18n = inject(I18nService);

  protected readonly area = INSIGHTS_AREA;
  protected readonly board = viewChild(PersonalDashboardComponent);
  protected readonly editing = computed(() => this.board()?.editing() ?? false);
  protected readonly loading = computed(() => this.board()?.loading() ?? false);
  /** The report for the page's own period and country (dates and the "no visits yet" note). */
  protected readonly pageReport = computed(() => (this.board()?.pageData() as InsightsReport | null | undefined) ?? null);

  /** 'report': the period and country; 'monthly': the last 6 months for a country. */
  protected readonly loader: DashboardLoader = (need, scope, fresh) => {
    const page = pageOf(scope);
    return need === 'monthly' ? this.reports.monthly(page.country, fresh) : this.reports.load(page.range, page.country, { fresh });
  };

  protected readonly scopeLabel = (widget: PersonalWidget, scope: DashboardScope): string => {
    const page = pageOf(scope);
    const country = this.i18n.t(COUNTRY_FILTER.choices.find((choice) => choice.value === page.country)?.label ?? '');
    if (widgetDefinition(widget.type)?.need === 'monthly') return `${this.i18n.t('Last 6 months')} · ${country}`;
    return `${this.i18n.t('{0} days', [page.range])} · ${country}`;
  };

  protected reportOf(widget: PersonalWidget, data: unknown): InsightsReport | null {
    return widgetDefinition(widget.type)?.need === 'report' ? ((data as InsightsReport | null) ?? null) : null;
  }

  protected monthsOf(widget: PersonalWidget, data: unknown): InsightsMonth[] | null {
    return widgetDefinition(widget.type)?.need === 'monthly' ? ((data as InsightsMonth[] | null) ?? null) : null;
  }
}

