import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LINE_STYLES, SERIES_DOTS, gaugePaths, lineRuns, miniBars, niceMax, slices } from './charts';

/**
 * Generic chart pieces for dashboard widgets (inline SVG, no chart library):
 * a big number with mini bars and trends, a half-circle gauge, ranked bars,
 * shares as pie, donut or bars, bars over time with a line, and up to three
 * periods as lines on one graph. They only
 * draw what they are given; each application turns its data into these
 * inputs. Labels are English and translated here.
 */

export interface ChartRow {
  key: string;
  label: string;
  value: number;
}

function numberFormat(i18n: I18nService, value: number): string {
  return new Intl.NumberFormat(i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 1 }).format(value);
}

export function percent(share: number, decimals = 0): string {
  return `${(share * 100).toFixed(decimals)}%`;
}

/** +12%, −3% or ±0% for a change (0.12 = +12%); — when unknown. */
export function percentSigned(value: number | null): string {
  if (value === null) return '—';
  const rounded = Math.round(value * 100);
  return `${rounded > 0 ? '+' : rounded < 0 ? '−' : '±'}${Math.abs(rounded)}%`;
}

export function trendClass(value: number | null): string {
  if (value === null || Math.round(value * 100) === 0) return 'font-semibold text-slate-500';
  return value > 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700';
}

/** One number, daily mini bars under it and changes against earlier periods. */
@Component({
  selector: 'zb-dash-big-number',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <p class="text-3xl font-semibold text-navy">{{ value() === null ? '—' : fmt(value()!) }}</p>
    @if (bars().length) {
      <svg viewBox="0 0 100 30" class="mt-1 h-10 w-full" preserveAspectRatio="none" aria-hidden="true">
        @for (bar of bars(); track $index) {
          <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" rx="0.8" class="fill-brand" />
        }
      </svg>
    }
    @for (trend of trends(); track trend.label) {
      <p class="text-xs" [class.mt-1]="$first"><span [class]="trendClass(trend.change)">{{ signed(trend.change) }}</span> <span class="text-slate-500">{{ trend.label | t }}</span></p>
    }
  `,
})
export class DashBigNumberComponent {
  readonly value = input<number | null>(null);
  /** Values for the mini bars (oldest first); none: no bars. */
  readonly series = input<readonly number[]>([]);
  /** Changes as shares (0.12 = +12%) with their English label, e.g. 'vs previous period'. */
  readonly trends = input<readonly { change: number | null; label: string }[]>([]);

  private readonly i18n = inject(I18nService);
  protected readonly bars = computed(() => miniBars(this.series()));
  protected readonly trendClass = trendClass;
  protected readonly signed = percentSigned;

  protected fmt(value: number): string {
    return numberFormat(this.i18n, value);
  }
}

/** A share on a half-circle dial, with a note under it. */
@Component({
  selector: 'zb-dash-gauge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <div class="flex flex-col items-center">
      <svg viewBox="0 0 120 64" class="w-full max-w-[14rem]" role="img" [attr.aria-label]="(label() | t) + ': ' + (share() === null ? '—' : pct(share()!))">
        <path [attr.d]="paths().track" class="fill-slate-200" />
        @if (paths().value) {
          <path [attr.d]="paths().value" [class]="fill()" />
        }
        <text x="60" y="58" text-anchor="middle" class="fill-navy text-[18px] font-semibold">{{ share() === null ? '—' : pct(share()!, decimals()) }}</text>
      </svg>
      <p class="mt-1 text-center text-xs text-slate-500">{{ note() | t: noteParams() }}</p>
    </div>
  `,
})
export class DashGaugeComponent {
  /** 0–1, or null when unknown. */
  readonly share = input<number | null>(null);
  /** The share at a full dial (0.1: the dial goes to 10%). */
  readonly scale = input(1);
  readonly decimals = input(0);
  readonly label = input('');
  readonly note = input('');
  readonly noteParams = input<(string | number)[]>([]);
  readonly fill = input('fill-brand');

  protected readonly paths = computed(() => gaugePaths(this.share() === null ? 0 : (this.share() as number) / this.scale()));
  protected readonly pct = percent;
}

/** Ranked rows with a bar each, largest first as given. */
@Component({
  selector: 'zb-dash-ranked-bars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <ul class="space-y-1.5">
      @for (row of rows(); track row.key; let i = $index) {
        <li>
          <div class="flex items-center justify-between gap-2 text-sm">
            <span class="flex min-w-0 items-center gap-1.5">
              <span class="inline-block h-2.5 w-2.5 shrink-0 rounded-full" [class]="dot(i)"></span>
              @if (code()) {
                <code class="truncate text-xs text-navy">{{ row.label }}</code>
              } @else {
                <span class="truncate text-navy">{{ row.label | t }}</span>
              }
            </span>
            <span class="shrink-0 font-semibold text-navy">{{ fmt(row.value) }}</span>
          </div>
          <div class="mt-0.5 h-1.5 rounded bg-slate-100"><div class="h-1.5 rounded" [class]="dot(i)" [style.width.%]="(row.value / max()) * 100"></div></div>
        </li>
      } @empty {
        <li class="text-sm text-slate-500">{{ empty() | t }}</li>
      }
    </ul>
  `,
})
export class DashRankedBarsComponent {
  readonly rows = input<readonly ChartRow[]>([]);
  readonly empty = input('Nothing yet.');
  /** Labels are page addresses or codes: shown as code, not translated. */
  readonly code = input(false);

  private readonly i18n = inject(I18nService);
  protected readonly max = computed(() => Math.max(1, ...this.rows().map((row) => row.value)));

  protected dot(index: number): string {
    return SERIES_DOTS[index % SERIES_DOTS.length];
  }

  protected fmt(value: number): string {
    return numberFormat(this.i18n, value);
  }
}

/** Parts of a whole as a pie, a donut or ranked bars. */
@Component({
  selector: 'zb-dash-shares',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, DashRankedBarsComponent],
  template: `
    @if (chart() === 'bars') {
      <zb-dash-ranked-bars [rows]="rows()" [empty]="empty()" />
    } @else {
      @let parts = pieSlices();
      @if (parts.length) {
        <div class="flex items-center gap-3">
          <svg viewBox="0 0 100 100" class="h-28 w-28 shrink-0" role="img" [attr.aria-label]="pieLabel()">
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
        <p class="text-sm text-slate-500">{{ empty() | t }}</p>
      }
    }
  `,
})
export class DashSharesComponent {
  readonly rows = input<readonly ChartRow[]>([]);
  readonly chart = input<string>('pie');
  readonly empty = input('Nothing yet.');

  private readonly i18n = inject(I18nService);
  protected readonly pct = percent;
  protected readonly pieSlices = computed(() => slices(this.rows().filter((row) => row.value > 0), this.chart() === 'donut'));
  protected readonly pieLabel = computed(() => this.pieSlices().map((part) => `${this.i18n.t(part.label)} ${percent(part.share)}`).join(', '));
}

/** Bars over time with a second series as a line, and the first and last dates under them. */
@Component({
  selector: 'zb-dash-bars-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    @let c = chart();
    <p class="mb-1 flex flex-wrap gap-3 text-xs text-slate-500">
      <span class="inline-flex items-center gap-1"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-brand"></span>{{ barLabel() | t }}</span>
      @if (line().length) {
        <span class="inline-flex items-center gap-1"><span class="inline-block h-0.5 w-3 bg-amber-500"></span>{{ lineLabel() | t }}</span>
      }
    </p>
    <svg [attr.viewBox]="'0 0 ' + c.width + ' 120'" class="h-36 w-full" preserveAspectRatio="none" role="img" [attr.aria-label]="ariaLabel() | t">
      @for (bar of c.bars; track $index) {
        <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" rx="1.5" class="fill-brand"><title>{{ bar.title }}</title></rect>
      }
      @if (c.line) {
        <polyline [attr.points]="c.line" fill="none" class="stroke-amber-500" stroke-width="2" vector-effect="non-scaling-stroke" />
      }
    </svg>
    <div class="mt-1 flex justify-between text-[11px] text-slate-500"><span>{{ from() }}</span><span>{{ to() }}</span></div>
  `,
})
export class DashBarsLineComponent {
  readonly bars = input<readonly number[]>([]);
  /** Same length as bars, or empty for no line. */
  readonly line = input<readonly number[]>([]);
  /** Tooltip label per bar. */
  readonly labels = input<readonly string[]>([]);
  readonly barLabel = input('');
  readonly lineLabel = input('');
  readonly ariaLabel = input('');
  readonly from = input<string | undefined>('');
  readonly to = input<string | undefined>('');

  protected readonly chart = computed(() => {
    const v = this.bars();
    const u = this.line();
    const labels = this.labels();
    const width = Math.max(v.length * 10, 100);
    const max = Math.max(1, ...v, ...u);
    const slot = width / Math.max(v.length, 1);
    return {
      width,
      bars: v.map((value, index) => {
        const h = (value / max) * 110;
        return { x: index * slot + slot * 0.15, w: slot * 0.7, y: 120 - h, h, title: `${labels[index] ?? ''}: ${value}${u.length ? ` · ${u[index]}` : ''}` };
      }),
      line: u.map((value, index) => `${index * slot + slot / 2},${120 - (value / max) * 110}`).join(' '),
    };
  });
}

export interface CompareSeries {
  key: string;
  label: string;
  /** One value per x label; null: no data (the line breaks). */
  values: readonly (number | null)[];
  /** Shown next to the name (null: no data). */
  total: number | null;
}

/** Up to three periods on one graph, each a line over the same steps (months, weeks or days). */
@Component({
  selector: 'zb-dash-compare-lines',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    @let c = chart();
    <p class="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      @for (line of c.lines; track line.key) {
        <span class="inline-flex items-center gap-1.5">
          <svg viewBox="0 0 20 6" class="h-1.5 w-5" aria-hidden="true"><line x1="0" y1="3" x2="20" y2="3" stroke-width="3" [class]="line.style.stroke" [attr.stroke-dasharray]="line.style.dash || null" /></svg>
          <span class="font-semibold text-navy">{{ line.label }}</span>
          <span>{{ line.empty ? ('No data' | t) : line.total === null ? '' : fmt(line.total) }}</span>
        </span>
      }
    </p>
    <svg viewBox="0 0 320 150" class="h-48 w-full" role="group" [attr.aria-label]="ariaLabel()">
      @for (tick of c.ticks; track tick.y) {
        <line x1="28" [attr.y1]="tick.y" x2="312" [attr.y2]="tick.y" class="stroke-slate-200" stroke-width="0.5" />
        <text x="24" [attr.y]="tick.y + 3" text-anchor="end" class="fill-slate-500 text-[8px]">{{ tick.text }}</text>
      }
      @for (line of c.lines; track line.key) {
        @for (run of line.runs; track $index) {
          <polyline [attr.points]="run" fill="none" [class]="line.style.stroke" stroke-width="1.5" [attr.stroke-dasharray]="line.style.dash || null" />
        }
        @for (point of line.points; track $index) {
          <circle [attr.cx]="point.x" [attr.cy]="point.y" r="3" class="cursor-pointer" [class]="line.style.fill" role="button" tabindex="0" [attr.aria-label]="point.title"
            (click)="picked.emit({ key: line.key, step: point.step })" (keydown.enter)="picked.emit({ key: line.key, step: point.step })"><title>{{ point.title }}</title></circle>
        }
      }
      @for (label of c.labels; track label.x) {
        <text [attr.x]="label.x" y="146" text-anchor="middle" class="fill-slate-500 text-[8px]">{{ label.text }}</text>
      }
    </svg>
  `,
})
export class DashCompareLinesComponent {
  readonly labels = input<readonly string[]>([]);
  readonly series = input<readonly CompareSeries[]>([]);
  readonly ariaLabel = input('');
  /** A point was clicked: the series key and the step's index. */
  readonly picked = output<{ key: string; step: number }>();

  private readonly i18n = inject(I18nService);

  protected fmt(value: number): string {
    return numberFormat(this.i18n, value);
  }

  protected readonly chart = computed(() => {
    const labels = this.labels();
    const slot = 284 / Math.max(labels.length, 1);
    const x = (index: number) => Math.round((28 + index * slot + slot / 2) * 10) / 10;
    const max = niceMax(Math.max(0, ...this.series().flatMap((item) => item.values.map((value) => value ?? 0))));
    const y = (value: number) => Math.round((132 - (value / max) * 124) * 10) / 10;
    const every = Math.ceil(labels.length / 14);
    return {
      ticks: [0, 0.5, 1].map((f) => ({ y: y(max * f), text: this.fmt(max * f) })),
      labels: labels.map((text, index) => ({ x: x(index), text })).filter((_, index) => index % every === 0),
      lines: this.series().slice(0, LINE_STYLES.length).map((item, index) => {
        const all = item.values.map((value, step) => ({ value, step, x: x(step), y: y(value ?? 0), title: `${item.label} · ${labels[step] ?? ''}: ${value === null ? '—' : this.fmt(value)}` }));
        return {
          key: item.key,
          label: item.label,
          total: item.total,
          empty: all.every((point) => point.value === null),
          style: LINE_STYLES[index],
          runs: lineRuns(all).map((run) => run.map((point) => `${point.x},${point.y}`).join(' ')),
          points: all.filter((point) => point.value !== null),
        };
      }),
    };
  });
}
