import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { InsightsReport, VitalsRating } from '../../../../core/insights/insights';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { VitalsMetric } from '../../../../core/performance/web-vitals';
import { InsightsReportService } from './insights-report.service';

const DOT: Record<VitalsRating, string> = { good: 'bg-emerald-500', 'needs-improvement': 'bg-amber-500', poor: 'bg-rose-500' };

/**
 * Two compact cards on the Admin dashboard: "Visitors this week" and "Speed",
 * both opening the Management dashboard. One request (7 days, all countries,
 * no outcome counts), shared with the page for 2 minutes.
 */
@Component({
  selector: 'zb-insights-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe],
  template: `
    <div class="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
      <a routerLink="/admin/insights" class="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 bg-white p-2 shadow-sm hover:border-brand sm:rounded-2xl sm:p-4" data-testid="insights-visitors-card">
        <mat-icon class="shrink-0 text-brand" aria-hidden="true">groups</mat-icon>
        <span class="min-w-0 flex-1">
          <span class="block text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Visitors this week' | t }}</span>
          @if (report(); as r) {
            <span class="block text-lg font-semibold text-navy">{{ fmt(r.totals.visitors) }}
              <span class="text-sm font-normal text-slate-500">{{ '· {0} visits · {1} members' | t: [fmt(r.totals.visits), fmt(r.totals.members)] }}</span>
            </span>
          } @else {
            <span class="block text-sm text-slate-500">{{ failed() ? ('Not available' | t) : ('Loading…' | t) }}</span>
          }
        </span>
        <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">chevron_right</mat-icon>
      </a>
      <a routerLink="/admin/insights" class="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 bg-white p-2 shadow-sm hover:border-brand sm:rounded-2xl sm:p-4" data-testid="insights-speed-card">
        <mat-icon class="shrink-0 text-brand" aria-hidden="true">speed</mat-icon>
        <span class="min-w-0 flex-1">
          <span class="block text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Speed (7 days)' | t }}</span>
          @if (report(); as r) {
            <span class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-navy">
              @for (m of core(); track m.metric) {
                <span class="inline-flex items-center gap-1"><span class="inline-block h-2.5 w-2.5 rounded-full" [class]="dot(m.rating)"></span>{{ m.metric }} {{ value(m.metric, m.p75) }}</span>
              }
              @if (r.speed.goodVisitShare !== null) {
                <span class="text-slate-500">{{ '{0} good' | t: [pct(r.speed.goodVisitShare)] }}</span>
              }
            </span>
          } @else {
            <span class="block text-sm text-slate-500">{{ failed() ? ('Not available' | t) : ('Loading…' | t) }}</span>
          }
        </span>
        <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">chevron_right</mat-icon>
      </a>
    </div>
  `,
})
export class InsightsSummaryComponent {
  private readonly i18n = inject(I18nService);
  protected readonly report = signal<InsightsReport | null>(null);
  protected readonly failed = signal(false);

  protected readonly core = computed(() => (this.report()?.speed.metrics ?? []).filter((m) => m.metric === 'LCP' || m.metric === 'INP' || m.metric === 'CLS'));

  constructor() {
    inject(InsightsReportService)
      .load(7, 'all', { outcomes: false })
      .then((report) => this.report.set(report))
      .catch(() => this.failed.set(true));
  }

  protected fmt(value: number): string {
    return new Intl.NumberFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US').format(value);
  }

  protected pct(share: number): string {
    return `${Math.round(share * 100)}%`;
  }

  protected dot(rating: VitalsRating | null): string {
    return rating ? DOT[rating] : 'bg-slate-300';
  }

  protected value(metric: VitalsMetric, value: number | null): string {
    if (value === null) return '—';
    if (metric === 'CLS') return value.toFixed(2);
    return value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value)} ms`;
  }
}
