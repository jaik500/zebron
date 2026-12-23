import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';

import {
  INSIGHTS_ITEM_KINDS,
  INSIGHTS_SINCE,
  InsightsCompareTotals,
  InsightsComparison,
  InsightsCountryFilter,
  InsightsItemKind,
  InsightsMonth,
  InsightsRecordKind,
  InsightsReport,
  VitalsRating,
  change,
  monthDays,
  periodSteps,
  utcDay,
  isOutcomeMetric,
  rateP75,
} from '../../../../core/insights/insights';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { VITALS_METRICS, VITALS_THRESHOLDS, VitalsMetric } from '../../../../core/performance/web-vitals';
import { SERIES_DOTS, SERIES_FILLS, niceMax, weekly } from '../../../../shared/dashboards/charts/charts';
import {
  ChartRow,
  DashBarsLineComponent,
  DashBigNumberComponent,
  DashCompareLinesComponent,
  DashGaugeComponent,
  DashRankedBarsComponent,
  DashSharesComponent,
  percent,
} from '../../../../shared/dashboards/charts/chart-parts.component';
import { GAUGE_METRICS, KPI_METRICS, comparePeriodLabel, signUpRate } from './insights-widgets';

/** What this component draws: the short widget type (e.g. 'kpi') and its settings. */
export interface InsightsWidgetView {
  type: string;
  options: Record<string, string>;
}

const RATING_CLASSES: Record<VitalsRating, string> = {
  good: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'needs-improvement': 'bg-amber-50 text-amber-800 border-amber-200',
  poor: 'bg-rose-50 text-rose-800 border-rose-200',
};
const RATING_LABELS: Record<VitalsRating, string> = { good: 'Good', 'needs-improvement': 'Needs improvement', poor: 'Poor' };
const METRIC_WHAT: Record<VitalsMetric, string> = {
  LCP: 'Time until the main content shows',
  INP: 'Delay after a tap or click',
  CLS: 'How much the page jumps while loading',
  FCP: 'Time until anything shows',
  TTFB: 'Time until the server answers',
};
const KIND_LINKS: Record<InsightsItemKind, string> = {
  job: '/jobs/', course: '/courses/', resource: '/resources/', blog: '/blog/', market: '/market/', company: '/companies/',
};

type Row = ChartRow;

/**
 * The body of one Management dashboard widget (insights-widgets.ts). It only
 * draws: the page loads each report once and passes it to every widget that
 * needs the same period and country.
 */
@Component({
  selector: 'zb-insights-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe, DashBigNumberComponent, DashCompareLinesComponent, DashGaugeComponent, DashBarsLineComponent, DashRankedBarsComponent, DashSharesComponent],
  template: `
    @let r = report();
    @switch (widget().type) {
      @case ('kpi') {
        @let k = kpi();
        <zb-dash-big-number [value]="k.value" [series]="k.series" [trends]="[{ change: k.previous, label: 'vs previous period' }, { change: k.lastYear, label: 'vs last year' }]" />
        <button type="button" class="mt-1 text-xs font-semibold text-brand hover:underline" (click)="details(k.label, k.records)">{{ k.records ? 'View records' : 'View days' | t }}</button>
      }

      @case ('gauge') {
        @let g = gauge();
        <zb-dash-gauge [share]="g.share" [scale]="g.scale" [decimals]="g.decimals" [label]="g.label" [note]="g.note" [noteParams]="g.noteParams" [fill]="g.fill" />
        @if (g.details; as d) {
          <button type="button" class="mx-auto mt-1 block text-xs font-semibold text-brand hover:underline" (click)="details(d.title, d.records)">{{ d.records ? 'View records' : 'View days' | t }}</button>
        }
      }

      @case ('visits') {
        @let c = visitsChart();
        <zb-dash-bars-line [bars]="c.bars" [line]="c.line" [labels]="c.labels" [barLabel]="c.weekly ? 'Visits per week' : 'Visits per day'" lineLabel="Unique visitors" ariaLabel="Visits over time" [from]="r?.from" [to]="r?.to" />
        <button type="button" class="mt-1 text-xs font-semibold text-brand hover:underline" (click)="details('Visits', null)">{{ 'View days' | t }}</button>
      }

      @case ('channels') {
        <zb-dash-ranked-bars [rows]="channelRows()" empty="No visits yet." />
      }
      @case ('landing') {
        <zb-dash-ranked-bars [rows]="landingRows()" empty="No visits yet." [code]="true" />
      }
      @case ('apps') {
        <zb-dash-ranked-bars [rows]="appRows()" empty="No page views yet." />
      }
      @case ('countries') {
        <zb-dash-shares [rows]="countryRows()" [chart]="chart()" empty="No visits yet." />
      }
      @case ('devices') {
        <zb-dash-shares [rows]="deviceRows()" [chart]="chart()" empty="No visits yet." />
      }
      @case ('newReturning') {
        <zb-dash-shares [rows]="newReturningRows()" [chart]="chart()" empty="No visits yet." />
      }

      @case ('top') {
        @let kind = topKind();
        <ol class="space-y-1 text-sm">
          @for (item of r?.top?.[kind] ?? []; track item.id; let i = $index) {
            <li class="flex min-w-0 items-baseline gap-2">
              <span class="w-4 shrink-0 text-right text-xs text-slate-400">{{ i + 1 }}</span>
              <a class="min-w-0 flex-1 truncate text-brand hover:underline" [routerLink]="kindLink(kind) + item.id" [title]="item.name || item.id">{{ item.name || item.id }}</a>
              <span class="shrink-0 font-semibold text-navy">{{ fmt(item.views) }}</span>
            </li>
          } @empty {
            <li class="text-slate-500">{{ 'No page views yet.' | t }}</li>
          }
        </ol>
      }

      @case ('outcomes') {
        <div class="grid grid-cols-2 gap-2">
          @for (tile of outcomeTiles(); track tile.label) {
            <button type="button" class="min-w-0 rounded-lg bg-slate-50 p-2 text-left enabled:hover:bg-slate-100" [disabled]="!tile.records || !tile.value" [title]="tile.records && tile.value ? ('View records' | t) : ''" (click)="details(tile.label, tile.records)">
              <span class="block truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">{{ tile.label | t }}</span>
              <span class="block text-xl font-semibold text-navy" [class.underline]="tile.records && tile.value" [class.decoration-dotted]="tile.records && tile.value">{{ tile.value === null ? '—' : fmt(tile.value) }}</span>
              @if (tile.note) {
                <span class="block truncate text-[11px] text-slate-500">{{ tile.note | t: tile.params }}</span>
              }
            </button>
          }
        </div>
        @if (r && r.country !== 'all') {
          <p class="mt-2 text-xs text-slate-500">{{ 'Sign-ups follow the country chosen (the country on the account). The other outcomes are for all countries.' | t }}</p>
        }
      }

      @case ('monthly') {
        @let m = monthlyChart();
        <p class="mb-1 flex flex-wrap gap-3 text-xs text-slate-500">
          @for (series of m.series; track series.key) {
            <span class="inline-flex items-center gap-1"><span class="inline-block h-2.5 w-2.5 rounded-sm" [class]="series.dot"></span>{{ series.label | t }}</span>
          }
          <span class="inline-flex items-center gap-1"><span class="inline-block h-0.5 w-3 bg-navy"></span>{{ 'Sign-up rate (right axis)' | t }}</span>
        </p>
        <svg viewBox="0 0 320 150" class="h-48 w-full" role="img" [attr.aria-label]="'Monthly conversions' | t">
          @for (tick of m.ticks; track tick.y) {
            <line x1="28" [attr.y1]="tick.y" x2="292" [attr.y2]="tick.y" class="stroke-slate-200" stroke-width="0.5" />
            <text x="24" [attr.y]="tick.y + 3" text-anchor="end" class="fill-slate-500 text-[8px]">{{ tick.left }}</text>
            <text x="296" [attr.y]="tick.y + 3" class="fill-slate-500 text-[8px]">{{ tick.right }}</text>
          }
          @for (bar of m.bars; track $index) {
            <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" rx="1" class="cursor-pointer" [class]="bar.fill" role="button" tabindex="0" [attr.aria-label]="bar.title" (click)="monthDetails(bar.label, bar.kind, bar.month)" (keydown.enter)="monthDetails(bar.label, bar.kind, bar.month)"><title>{{ bar.title }}</title></rect>
          }
          <polyline [attr.points]="m.line" fill="none" class="stroke-navy" stroke-width="1.5" />
          @for (point of m.points; track $index) {
            <circle [attr.cx]="point.x" [attr.cy]="point.y" r="2" class="fill-navy"><title>{{ point.title }}</title></circle>
          }
          @for (label of m.labels; track label.x) {
            <text [attr.x]="label.x" y="146" text-anchor="middle" class="fill-slate-500 text-[8px]">{{ label.text }}</text>
          }
        </svg>
      }

      @case ('compare') {
        @if (comparison(); as c) {
          @let lines = compareChart();
          <zb-dash-compare-lines [labels]="lines.labels" [series]="lines.series" [ariaLabel]="lines.label" (picked)="stepDetails($event)" />
          <p class="mt-1 text-xs text-slate-500">{{ 'Click a point for its details.' | t }}</p>
          @if (!isOutcome(c.metric)) {
            <p class="mt-1 text-xs text-slate-500">{{ 'Visits are counted since {0}; earlier dates have no data.' | t: [since] }}</p>
          } @else if (c.metric !== 'signUps' && c.country !== 'all') {
            <p class="mt-1 text-xs text-slate-500">{{ 'This number is for all countries.' | t }}</p>
          }
        } @else {
          <p class="text-sm text-slate-500">{{ 'Choose 2 or 3 different periods of the same kind: years, quarters or months.' | t }}</p>
        }
      }

      @case ('speed') {
        @let view = widget().options['view'];
        @if (view === 'tiles' || !view) {
          @if (r && r.speed.goodVisitShare !== null) {
            <p class="mb-2 text-xs text-slate-500">{{ '{0} of {1} measured page loads were good on every measured core metric (LCP, INP, CLS).' | t: [pct(r.speed.goodVisitShare), fmt(r.speed.measured)] }}</p>
          }
          <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
            @for (m of r?.speed?.metrics ?? []; track m.metric) {
              <div class="min-w-0 rounded-lg border p-2" [class]="ratingClass(m.rating)">
                <p class="text-xs font-semibold">{{ m.metric }}</p>
                <p class="text-xl font-semibold">{{ value(m.metric, m.p75) }}</p>
                <p class="text-[11px]">{{ ratingLabel(m.rating) | t }} · {{ 'good ≤ {0}' | t: [value(m.metric, threshold(m.metric))] }}</p>
                <p class="text-[11px] opacity-80">{{ metricWhat(m.metric) | t }}</p>
                @if (m.goodShare !== null) {
                  <p class="text-[11px] opacity-80">{{ '{0} good · {1} measured' | t: [pct(m.goodShare), fmt(m.samples)] }}</p>
                }
              </div>
            }
          </div>
        } @else {
          @let rows = view === 'app' ? r?.speed?.byApp ?? [] : r?.speed?.byConnection ?? [];
          <div class="overflow-x-auto">
            <table class="w-full min-w-[30rem] text-sm">
              <thead>
                <tr class="text-left text-xs text-slate-500">
                  <th scope="col" class="py-1 pr-2">{{ (view === 'app' ? 'Application' : 'Connection') | t }}</th>
                  <th scope="col" class="px-1 py-1 text-right">{{ 'Measured' | t }}</th>
                  @for (metric of metrics; track metric) {
                    <th scope="col" class="px-1 py-1 text-right">{{ metric }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of rows; track row.key) {
                  <tr class="border-t border-slate-100">
                    <th scope="row" class="py-1 pr-2 text-left font-medium text-navy">{{ row.label | t }}</th>
                    <td class="px-1 py-1 text-right text-slate-500">{{ fmt(row.samples) }}</td>
                    @for (metric of metrics; track metric) {
                      <td class="px-1 py-1 text-right">
                        <span class="inline-block rounded border px-1.5 py-0.5 text-xs font-semibold" [class]="ratingClass(rate(metric, row.p75[metric] ?? null))">{{ value(metric, row.p75[metric] ?? null) }}</span>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr><td class="py-2 text-slate-500" [attr.colspan]="metrics.length + 2">{{ 'No speed measurements yet.' | t }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    }
  `,
})
export class InsightsWidgetComponent {
  readonly widget = input.required<InsightsWidgetView>();
  readonly report = input<InsightsReport | null>(null);
  readonly months = input<InsightsMonth[] | null>(null);
  readonly comparison = input<InsightsComparison | null>(null);
  /** The widget's country, for widgets without a report. */
  readonly country = input<InsightsCountryFilter>('all');

  private readonly i18n = inject(I18nService);
  private readonly dialog = inject(MatDialog);

  // ---- Drill-down -------------------------------------------------------------

  /** Opens the records behind a number (or the days, for anonymous visit numbers) for the widget's period. */
  protected details(title: string, kind: InsightsRecordKind | null): void {
    const r = this.report();
    if (r) void this.open(title, kind, r.from, r.to, r.country);
  }

  protected monthDetails(title: string, kind: InsightsRecordKind, month: string): void {
    const days = monthDays(month);
    // The chart holds no country; sign-ups follow the widget's.
    if (days.length) void this.open(title, kind, days[0], days[days.length - 1], this.country());
  }

  protected stepDetails(point: { key: string; step: number }): void {
    const c = this.comparison();
    const step = periodSteps(point.key)[point.step];
    if (!c || !step) return;
    const last = utcDay(Date.parse(`${step.to}T00:00:00Z`) - 86_400_000);
    const today = utcDay();
    void this.open(KPI_METRICS.find((item) => item.value === c.metric)?.label ?? '', isOutcomeMetric(c.metric) ? c.metric : null, step.from, last < today ? last : today, c.country);
  }

  private async open(title: string, kind: InsightsRecordKind | null, from: string, to: string, country: InsightsCountryFilter): Promise<void> {
    const { InsightsDetailsDialogComponent } = await import('./insights-details-dialog.component');
    this.dialog.open(InsightsDetailsDialogComponent, { data: { title, kind, period: `${from}_${to}`, country }, width: '40rem', maxWidth: '95vw', autoFocus: 'dialog' });
  }
  protected readonly metrics = VITALS_METRICS;
  protected readonly since = INSIGHTS_SINCE;
  protected readonly isOutcome = isOutcomeMetric;

  // ---- Formatting -----------------------------------------------------------

  protected fmt(value: number): string {
    return new Intl.NumberFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 1 }).format(value);
  }

  protected pct(share: number, decimals = 0): string {
    return percent(share, decimals);
  }

  protected value(metric: VitalsMetric, value: number | null): string {
    if (value === null) return '—';
    if (metric === 'CLS') return value.toFixed(2);
    return value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value)} ms`;
  }

  protected threshold(metric: VitalsMetric): number {
    return VITALS_THRESHOLDS[metric][0];
  }

  protected rate(metric: VitalsMetric, value: number | null): VitalsRating | null {
    return rateP75(metric, value);
  }

  protected ratingClass(rating: VitalsRating | null): string {
    return rating ? RATING_CLASSES[rating] : 'bg-white text-slate-500 border-slate-200';
  }

  protected ratingLabel(rating: VitalsRating | null): string {
    return rating ? RATING_LABELS[rating] : 'Not measured yet';
  }

  protected metricWhat(metric: VitalsMetric): string {
    return METRIC_WHAT[metric];
  }

  protected kindLink(kind: InsightsItemKind): string {
    return KIND_LINKS[kind];
  }

  // ---- Data for each widget -------------------------------------------------

  protected readonly kpi = computed(() => {
    const r = this.report();
    const metric = this.widget().options['metric'] ?? 'visits';
    const outcome = metric === 'signUps' || metric === 'jobApplications' || metric === 'enrolments';
    const totals = r?.totals as Record<string, number> | undefined;
    const value = !r ? null : outcome ? r.outcomes?.[metric as 'signUps'] ?? null : totals?.[metric] ?? 0;
    const compare = (totals: InsightsCompareTotals | null | undefined) => (totals ? (totals as unknown as Record<string, number | null | undefined>)[metric] : undefined);
    const daily = r && !outcome ? r.daily.map((row) => (row as unknown as Record<string, number>)[metric] ?? 0) : [];
    return {
      value,
      label: KPI_METRICS.find((item) => item.value === metric)?.label ?? '',
      records: isOutcomeMetric(metric) ? metric : null,
      series: daily.length > 45 ? weekly(daily) : daily,
      previous: change(value, compare(r?.compare?.previous)),
      lastYear: change(value, compare(r?.compare?.lastYear)),
    };
  });

  protected readonly gauge = computed(() => {
    const r = this.report();
    const metric = this.widget().options['metric'] ?? 'signUpRate';
    const label = GAUGE_METRICS.find((item) => item.value === metric)?.label ?? '';
    const visitors = r?.totals.visitors ?? 0;
    let share: number | null = null;
    let scale = 1;
    let note = '';
    let noteParams: (string | number)[] = [];
    let decimals = 0;
    let fill = 'fill-brand';
    if (r) {
      switch (metric) {
        case 'signUpRate': {
          const signUps = r.outcomes?.signUps ?? null;
          share = signUpRate(signUps, visitors);
          scale = 0.1;
          decimals = 1;
          note = share === null && signUps
            ? 'Not enough visit data yet: {0} sign-ups, {1} unique visitors counted'
            : '{0} sign-ups from {1} unique visitors (dial: 0–10%)';
          noteParams = [this.fmt(signUps ?? 0), this.fmt(visitors)];
          break;
        }
        case 'goodSpeed':
          share = r.speed.goodVisitShare;
          note = '{0} page loads measured; good on LCP, INP and CLS';
          noteParams = [this.fmt(r.speed.measured)];
          fill = share === null ? 'fill-brand' : share >= 0.75 ? 'fill-emerald-500' : share >= 0.5 ? 'fill-amber-500' : 'fill-rose-500';
          break;
        case 'passRate': {
          const taken = r.outcomes?.examsTaken ?? 0;
          share = taken ? (r.outcomes?.examsPassed ?? 0) / taken : null;
          note = '{0} passed of {1} Test Center results';
          noteParams = [this.fmt(r.outcomes?.examsPassed ?? 0), this.fmt(taken)];
          fill = share === null ? 'fill-brand' : share >= 0.7 ? 'fill-emerald-500' : share >= 0.5 ? 'fill-amber-500' : 'fill-rose-500';
          break;
        }
        case 'newShare':
          share = visitors ? r.totals.newVisitors / visitors : null;
          note = '{0} new of {1} unique visitors';
          noteParams = [this.fmt(r.totals.newVisitors), this.fmt(visitors)];
          break;
        case 'memberShare':
          share = visitors ? r.totals.members / visitors : null;
          note = '{0} signed-in of {1} unique visitors';
          noteParams = [this.fmt(r.totals.members), this.fmt(visitors)];
          break;
      }
    }
    const details: { title: string; records: InsightsRecordKind | null } | null =
      metric === 'signUpRate' ? { title: 'Sign-ups', records: 'signUps' } : metric === 'passRate' ? { title: 'Test Center results', records: 'examsTaken' } : metric === 'goodSpeed' ? null : { title: 'Visits', records: null };
    return { label, share, scale, decimals, note, noteParams, fill, details };
  });

  protected readonly visitsChart = computed(() => {
    const daily = this.report()?.daily ?? [];
    const isWeekly = daily.length > 45;
    const visits = daily.map((row) => row.visits);
    const visitors = daily.map((row) => row.visitors);
    return {
      weekly: isWeekly,
      bars: isWeekly ? weekly(visits) : visits,
      line: isWeekly ? weekly(visitors) : visitors,
      labels: isWeekly ? weekly(daily.map(() => 0)).map((_, index) => `${index + 1}`) : daily.map((row) => row.day),
    };
  });

  /** Pie, donut or bars for the share widgets. */
  protected readonly chart = computed(() => this.widget().options['chart'] ?? 'pie');

  protected readonly channelRows = computed<Row[]>(() => (this.report()?.channels ?? []).map((c) => ({ key: c.key, label: c.label, value: c.visits })));

  protected readonly landingRows = computed<Row[]>(() => (this.report()?.landing ?? []).map((l) => ({ key: l.page, label: l.page, value: l.visits })));

  protected readonly appRows = computed<Row[]>(() => (this.report()?.apps ?? []).map((a) => ({ key: a.key, label: a.label, value: a.views })));

  protected readonly countryRows = computed<Row[]>(() => {
    const c = this.report()?.countries ?? {};
    return [
      { key: 'US', label: 'United States', value: c.US ?? 0 },
      { key: 'CM', label: 'Cameroon', value: c.CM ?? 0 },
      { key: 'OT', label: 'Other or unknown', value: c.OT ?? 0 },
    ].filter((row) => row.value > 0);
  });

  protected readonly deviceRows = computed<Row[]>(() => {
    const d = this.report()?.devices ?? {};
    return [
      { key: 'phone', label: 'Phones', value: d.phone ?? 0 },
      { key: 'computer', label: 'Computers', value: d.computer ?? 0 },
      { key: 'tablet', label: 'Tablets', value: d.tablet ?? 0 },
    ].filter((row) => row.value > 0);
  });

  protected readonly newReturningRows = computed<Row[]>(() => {
    const t = this.report()?.totals;
    return [
      { key: 'new', label: 'New visitors', value: t?.newVisitors ?? 0 },
      { key: 'returning', label: 'Returning visitors', value: t?.returningVisitors ?? 0 },
    ].filter((row) => row.value > 0);
  });

  protected readonly topKind = computed<InsightsItemKind>(() => {
    const kind = this.widget().options['kind'] as InsightsItemKind;
    return INSIGHTS_ITEM_KINDS.includes(kind) ? kind : 'job';
  });

  protected readonly outcomeTiles = computed(() => {
    const r = this.report();
    const o = r?.outcomes;
    if (!o) return [];
    const passRate = o.examsTaken ? `${Math.round(((o.examsPassed ?? 0) / o.examsTaken) * 100)}%` : '';
    return [
      { label: 'Sign-ups', value: o.signUps, records: 'signUps' as InsightsRecordKind | null, note: 'New accounts', params: [] as string[] },
      { label: 'Job applications', value: o.jobApplications, records: 'jobApplications' as InsightsRecordKind | null, note: 'Apply on Zebron', params: [] },
      { label: 'Course enrolments', value: o.enrolments, records: 'enrolments' as InsightsRecordKind | null, note: 'Courses started', params: [] },
      { label: 'Course completions', value: o.completions, records: 'completions' as InsightsRecordKind | null, note: 'Courses finished', params: [] },
      { label: 'Test Center results', value: o.examsTaken, records: 'examsTaken' as InsightsRecordKind | null, note: 'Practice and exams', params: [] },
      { label: 'Passed', value: o.examsPassed, records: 'examsPassed' as InsightsRecordKind | null, note: passRate ? '{0} pass rate' : '', params: [passRate] },
      { label: 'Organizations provisioned', value: o.organizations, records: 'organizations' as InsightsRecordKind | null, note: 'New partner organizations', params: [] },
      { label: 'Visits per sign-up', value: o.signUps && signUpRate(o.signUps, r?.totals.visitors ?? 0) !== null ? Math.round(((r?.totals.visits ?? 0) / o.signUps) * 10) / 10 : null, records: null, note: 'Conversion: lower is better', params: [] },
    ];
  });

  protected readonly compareChart = computed(() => {
    const c = this.comparison();
    const series = (c?.series ?? []).map((item) => ({ key: item.period, label: this.i18n.t(comparePeriodLabel(item.period)), values: item.values, total: item.total }));
    const steps = Math.max(0, ...series.map((item) => item.values.length));
    const month = new Intl.DateTimeFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { month: 'short', timeZone: 'UTC' });
    const labels = Array.from({ length: steps }, (_, index) => (c?.kind === 'year' ? month.format(new Date(Date.UTC(2026, index, 1))) : c?.kind === 'quarter' ? this.i18n.t('W{0}', [index + 1]) : String(index + 1)));
    return { labels, series, label: `${this.i18n.t('Compare periods')}: ${series.map((item) => item.label).join(', ')}` };
  });

  protected readonly monthlyChart = computed(() => {
    const months = this.months() ?? [];
    const chosen = this.widget().options['series'] ?? 'all';
    const all = [
      { key: 'signUps', label: 'Sign-ups' },
      { key: 'jobApplications', label: 'Job applications' },
      { key: 'enrolments', label: 'Course enrolments' },
    ] as const;
    const series = all
      .map((item, index) => ({ ...item, dot: SERIES_DOTS[index], fill: SERIES_FILLS[index] }))
      .filter((item) => chosen === 'all' || item.key === chosen);
    const left = 28;
    const plot = 264;
    const top = 8;
    const height = 124;
    const slot = plot / Math.max(months.length, 1);
    const maxBar = niceMax(Math.max(0, ...months.flatMap((m) => series.map((s) => m[s.key] ?? 0))));
    const rates = months.map((m) => signUpRate(m.signUps, m.visitors));
    const maxRate = niceMax(Math.max(0.01, ...rates.map((rate) => rate ?? 0)) * 100) / 100;
    const barWidth = (slot * 0.7) / Math.max(series.length, 1);
    const monthName = new Intl.DateTimeFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { month: 'short', timeZone: 'UTC' });
    const bars = months.flatMap((m, index) =>
      series.map((s, sIndex) => {
        const value = m[s.key] ?? 0;
        const h = (value / maxBar) * height;
        return { x: left + index * slot + slot * 0.15 + sIndex * barWidth, w: barWidth * 0.9, y: top + height - h, h, fill: s.fill, kind: s.key, label: s.label, month: m.month, title: `${m.month} · ${this.i18n.t(s.label)}: ${m[s.key] ?? '—'}` };
      }),
    );
    const points = months
      .map((m, index) => ({ rate: rates[index], x: left + index * slot + slot / 2, month: m.month }))
      .filter((p) => p.rate !== null)
      .map((p) => ({ x: p.x, y: top + height - ((p.rate as number) / maxRate) * height, title: `${p.month}: ${this.pct(p.rate as number, 1)}` }));
    const ticks = [0, 0.5, 1].map((f) => ({ y: top + height - f * height, left: this.fmt(maxBar * f), right: this.pct(maxRate * f, maxRate < 0.1 ? 1 : 0) }));
    return {
      series,
      bars,
      points,
      line: points.map((p) => `${p.x},${p.y}`).join(' '),
      ticks,
      labels: months.map((m, index) => ({ x: left + index * slot + slot / 2, text: monthName.format(new Date(`${m.month}-01T00:00:00Z`)) })),
    };
  });
}
