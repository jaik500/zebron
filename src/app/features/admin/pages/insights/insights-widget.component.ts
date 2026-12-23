import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  INSIGHTS_ITEM_KINDS,
  InsightsCompareTotals,
  InsightsItemKind,
  InsightsMonth,
  InsightsReport,
  VitalsRating,
  change,
  rateP75,
} from '../../../../core/insights/insights';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { VITALS_METRICS, VITALS_THRESHOLDS, VitalsMetric } from '../../../../core/performance/web-vitals';
import { SERIES_DOTS, SERIES_FILLS, gaugePaths, miniBars, niceMax, slices, weekly } from './insights-charts';
import { GAUGE_METRICS, InsightsWidget, KPI_METRICS, signUpRate } from './insights-widgets';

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

type Row = { key: string; label: string; value: number };

/**
 * The body of one Management dashboard widget (insights-widgets.ts). It only
 * draws: the page loads each report once and passes it to every widget that
 * needs the same period and country.
 */
@Component({
  selector: 'zb-insights-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, TranslatePipe],
  template: `
    @let r = report();
    @switch (widget().type) {
      @case ('kpi') {
        @let k = kpi();
        <p class="text-3xl font-semibold text-navy">{{ k.value === null ? '—' : fmt(k.value) }}</p>
        @if (k.bars.length) {
          <svg viewBox="0 0 100 30" class="mt-1 h-10 w-full" preserveAspectRatio="none" aria-hidden="true">
            @for (bar of k.bars; track $index) {
              <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" rx="0.8" class="fill-brand" />
            }
          </svg>
        }
        <p class="mt-1 text-xs"><span [class]="trendClass(k.previous)">{{ pctSigned(k.previous) }}</span> <span class="text-slate-500">{{ 'vs previous period' | t }}</span></p>
        <p class="text-xs"><span [class]="trendClass(k.lastYear)">{{ pctSigned(k.lastYear) }}</span> <span class="text-slate-500">{{ 'vs last year' | t }}</span></p>
      }

      @case ('gauge') {
        @let g = gauge();
        <div class="flex flex-col items-center">
          <svg viewBox="0 0 120 64" class="w-full max-w-[14rem]" role="img" [attr.aria-label]="(g.label | t) + ': ' + (g.share === null ? '—' : pct(g.share))">
            <path [attr.d]="g.paths.track" class="fill-slate-200" />
            @if (g.paths.value) {
              <path [attr.d]="g.paths.value" [class]="g.fill" />
            }
            <text x="60" y="58" text-anchor="middle" class="fill-navy text-[18px] font-semibold">{{ g.share === null ? '—' : pct(g.share, g.decimals) }}</text>
          </svg>
          <p class="mt-1 text-center text-xs text-slate-500">{{ g.note | t: g.noteParams }}</p>
        </div>
      }

      @case ('visits') {
        @let c = visitsChart();
        <p class="mb-1 flex flex-wrap gap-3 text-xs text-slate-500">
          <span class="inline-flex items-center gap-1"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-brand"></span>{{ (c.weekly ? 'Visits per week' : 'Visits per day') | t }}</span>
          <span class="inline-flex items-center gap-1"><span class="inline-block h-0.5 w-3 bg-amber-500"></span>{{ 'Unique visitors' | t }}</span>
        </p>
        <svg [attr.viewBox]="'0 0 ' + c.width + ' 120'" class="h-36 w-full" preserveAspectRatio="none" role="img" [attr.aria-label]="'Visits over time' | t">
          @for (bar of c.bars; track $index) {
            <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" rx="1.5" class="fill-brand"><title>{{ bar.title }}</title></rect>
          }
          <polyline [attr.points]="c.line" fill="none" class="stroke-amber-500" stroke-width="2" vector-effect="non-scaling-stroke" />
        </svg>
        <div class="mt-1 flex justify-between text-[11px] text-slate-500"><span>{{ r?.from }}</span><span>{{ r?.to }}</span></div>
      }

      @case ('channels') {
        <ng-container *ngTemplateOutlet="bars; context: { rows: channelRows(), empty: 'No visits yet.' }" />
      }
      @case ('landing') {
        <ng-container *ngTemplateOutlet="bars; context: { rows: landingRows(), empty: 'No visits yet.', code: true }" />
      }
      @case ('apps') {
        <ng-container *ngTemplateOutlet="bars; context: { rows: appRows(), empty: 'No page views yet.' }" />
      }
      @case ('countries') {
        <ng-container *ngTemplateOutlet="shares; context: { rows: countryRows() }" />
      }
      @case ('devices') {
        <ng-container *ngTemplateOutlet="shares; context: { rows: deviceRows() }" />
      }
      @case ('newReturning') {
        <ng-container *ngTemplateOutlet="shares; context: { rows: newReturningRows() }" />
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
            <div class="min-w-0 rounded-lg bg-slate-50 p-2">
              <p class="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">{{ tile.label | t }}</p>
              <p class="text-xl font-semibold text-navy">{{ tile.value === null ? '—' : fmt(tile.value) }}</p>
              @if (tile.note) {
                <p class="truncate text-[11px] text-slate-500">{{ tile.note | t: tile.params }}</p>
              }
            </div>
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
            <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" rx="1" [class]="bar.fill"><title>{{ bar.title }}</title></rect>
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

    <ng-template #bars let-rows="rows" let-empty="empty" let-code="code">
      @let max = maxOf(rows);
      <ul class="space-y-1.5">
        @for (row of rows; track row.key; let i = $index) {
          <li>
            <div class="flex items-center justify-between gap-2 text-sm">
              <span class="flex min-w-0 items-center gap-1.5">
                <span class="inline-block h-2.5 w-2.5 shrink-0 rounded-full" [class]="dot(i)"></span>
                @if (code) {
                  <code class="truncate text-xs text-navy">{{ row.label }}</code>
                } @else {
                  <span class="truncate text-navy">{{ row.label | t }}</span>
                }
              </span>
              <span class="shrink-0 font-semibold text-navy">{{ fmt(row.value) }}</span>
            </div>
            <div class="mt-0.5 h-1.5 rounded bg-slate-100"><div class="h-1.5 rounded" [class]="dot(i)" [style.width.%]="(row.value / max) * 100"></div></div>
          </li>
        } @empty {
          <li class="text-sm text-slate-500">{{ empty | t }}</li>
        }
      </ul>
    </ng-template>

    <ng-template #shares let-rows="rows">
      @let chart = widget().options['chart'] ?? 'pie';
      @if (chart === 'bars') {
        <ng-container *ngTemplateOutlet="bars; context: { rows: rows, empty: 'No visits yet.' }" />
      } @else {
        @let parts = pieSlices(rows, chart === 'donut');
        @if (parts.length) {
          <div class="flex items-center gap-3">
            <svg viewBox="0 0 100 100" class="h-28 w-28 shrink-0" role="img" [attr.aria-label]="pieLabel(parts)">
              @for (part of parts; track part.key) {
                <path [attr.d]="part.path" [class]="part.fill"><title>{{ part.label | t }}: {{ pct(part.share) }}</title></path>
              }
            </svg>
            <ul class="min-w-0 space-y-1 text-sm">
              @for (part of parts; track part.key) {
                <li class="flex items-center gap-1.5">
                  <span class="inline-block h-2.5 w-2.5 shrink-0 rounded-full" [class]="part.dot"></span>
                  <span class="truncate text-navy">{{ part.label | t }}</span>
                  <span class="shrink-0 font-semibold text-navy">{{ pct(part.share) }}</span>
                </li>
              }
            </ul>
          </div>
        } @else {
          <p class="text-sm text-slate-500">{{ 'No visits yet.' | t }}</p>
        }
      }
    </ng-template>
  `,
})
export class InsightsWidgetComponent {
  readonly widget = input.required<InsightsWidget>();
  readonly report = input<InsightsReport | null>(null);
  readonly months = input<InsightsMonth[] | null>(null);

  private readonly i18n = inject(I18nService);
  protected readonly metrics = VITALS_METRICS;

  // ---- Formatting -----------------------------------------------------------

  protected fmt(value: number): string {
    return new Intl.NumberFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 1 }).format(value);
  }

  protected pct(share: number, decimals = 0): string {
    return `${(share * 100).toFixed(decimals)}%`;
  }

  protected pctSigned(value: number | null): string {
    if (value === null) return '—';
    const rounded = Math.round(value * 100);
    return `${rounded > 0 ? '+' : rounded < 0 ? '−' : '±'}${Math.abs(rounded)}%`;
  }

  protected trendClass(value: number | null): string {
    if (value === null || Math.round(value * 100) === 0) return 'font-semibold text-slate-500';
    return value > 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700';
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

  protected dot(index: number): string {
    return SERIES_DOTS[index % SERIES_DOTS.length];
  }

  protected maxOf(rows: Row[]): number {
    return Math.max(1, ...rows.map((row) => row.value));
  }

  protected pieSlices(rows: Row[], donut: boolean) {
    return slices(rows.filter((row) => row.value > 0), donut);
  }

  protected pieLabel(parts: { label: string; share: number }[]): string {
    return parts.map((part) => `${this.i18n.t(part.label)} ${this.pct(part.share)}`).join(', ');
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
      bars: miniBars(daily.length > 45 ? weekly(daily) : daily),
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
    return { label, share, decimals, note, noteParams, fill, paths: gaugePaths(share === null ? 0 : share / scale) };
  });

  protected readonly visitsChart = computed(() => {
    const daily = this.report()?.daily ?? [];
    const isWeekly = daily.length > 45;
    const visits = daily.map((row) => row.visits);
    const visitors = daily.map((row) => row.visitors);
    const v = isWeekly ? weekly(visits) : visits;
    const u = isWeekly ? weekly(visitors) : visitors;
    const labels = isWeekly ? weekly(daily.map(() => 0)).map((_, index) => `${index + 1}`) : daily.map((row) => row.day);
    const width = Math.max(v.length * 10, 100);
    const max = Math.max(1, ...v, ...u);
    const slot = width / Math.max(v.length, 1);
    return {
      weekly: isWeekly,
      width,
      bars: v.map((value, index) => {
        const h = (value / max) * 110;
        return { x: index * slot + slot * 0.15, w: slot * 0.7, y: 120 - h, h, title: `${labels[index]}: ${value} · ${u[index]}` };
      }),
      line: u.map((value, index) => `${index * slot + slot / 2},${120 - (value / max) * 110}`).join(' '),
    };
  });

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
      { label: 'Sign-ups', value: o.signUps, note: 'New accounts', params: [] as string[] },
      { label: 'Job applications', value: o.jobApplications, note: 'Apply on Zebron', params: [] },
      { label: 'Course enrolments', value: o.enrolments, note: 'Courses started', params: [] },
      { label: 'Course completions', value: o.completions, note: 'Courses finished', params: [] },
      { label: 'Test Center results', value: o.examsTaken, note: 'Practice and exams', params: [] },
      { label: 'Passed', value: o.examsPassed, note: passRate ? '{0} pass rate' : '', params: [passRate] },
      { label: 'Organizations provisioned', value: o.organizations, note: 'New partner organizations', params: [] },
      { label: 'Visits per sign-up', value: o.signUps && signUpRate(o.signUps, r?.totals.visitors ?? 0) !== null ? Math.round(((r?.totals.visits ?? 0) / o.signUps) * 10) / 10 : null, note: 'Conversion: lower is better', params: [] },
    ];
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
        return { x: left + index * slot + slot * 0.15 + sIndex * barWidth, w: barWidth * 0.9, y: top + height - h, h, fill: s.fill, title: `${m.month} · ${this.i18n.t(s.label)}: ${m[s.key] ?? '—'}` };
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
