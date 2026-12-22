import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import {
  INSIGHTS_ITEM_KINDS,
  InsightsCountryFilter,
  InsightsItemKind,
  InsightsRange,
  InsightsReport,
  VitalsRating,
  rateP75,
} from '../../../../core/insights/insights';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { VITALS_METRICS, VITALS_THRESHOLDS, VitalsMetric } from '../../../../core/performance/web-vitals';
import { PageBarComponent } from '../../../../shared/components/page-bar/page-bar.component';
import { InsightsReportService } from './insights-report.service';

const METRIC_INFO: Record<VitalsMetric, { name: string; what: string }> = {
  LCP: { name: 'Largest Contentful Paint', what: 'Time until the main content shows' },
  INP: { name: 'Interaction to Next Paint', what: 'Delay after a tap or click' },
  CLS: { name: 'Cumulative Layout Shift', what: 'How much the page jumps while loading' },
  FCP: { name: 'First Contentful Paint', what: 'Time until anything shows' },
  TTFB: { name: 'Time to First Byte', what: 'Time until the server answers' },
};

const KIND_LABELS: Record<InsightsItemKind, string> = {
  job: 'Top jobs',
  course: 'Top courses',
  resource: 'Top resources',
  blog: 'Top blog posts',
  market: 'Top Market items',
  company: 'Top company pages',
};

const KIND_LINKS: Record<InsightsItemKind, string> = {
  job: '/jobs/',
  course: '/courses/',
  resource: '/resources/',
  blog: '/blog/',
  market: '/market/',
  company: '/companies/',
};

const RATING_CLASSES: Record<VitalsRating, string> = {
  good: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'needs-improvement': 'bg-amber-50 text-amber-800 border-amber-200',
  poor: 'bg-rose-50 text-rose-800 border-rose-200',
};
const RATING_LABELS: Record<VitalsRating, string> = { good: 'Good', 'needs-improvement': 'Needs improvement', poor: 'Poor' };

/**
 * Admin → Management dashboard (/admin/insights, platform administrators):
 * visitors, what they open, outcomes and speed against Google's thresholds,
 * for 7, 30 or 90 days and the United States, Cameroon or everywhere.
 * Data: InsightsReportService (one request; see src/server/insights-routes.ts).
 */
@Component({
  selector: 'zb-insights-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, MatProgressSpinnerModule, RouterLink, TranslatePipe, PageBarComponent],
  template: `
    <div class="mt-16 min-h-screen bg-canvas pb-12">
      <app-page-bar icon="insights" [title]="'Management dashboard' | t" [text]="'How Zebron is doing: visitors, interest, outcomes and speed.' | t">
        <button type="button" class="zb-bar-action" (click)="load(true)" [disabled]="loading()" [attr.aria-label]="'Refresh' | t">
          <mat-icon aria-hidden="true" [class.animate-spin]="loading()">refresh</mat-icon><span class="max-sm:hidden">{{ 'Refresh' | t }}</span>
        </button>
      </app-page-bar>

      <main class="zb-page py-3 sm:py-5">
        <!-- Filters -->
        <div class="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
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
          @if (report(); as r) {
            <span class="text-xs text-slate-500">{{ '{0} to {1} (UTC)' | t: [r.from, r.to] }}</span>
          }
        </div>

        @if (loading() && !report()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="40" /></div>
        } @else if (error()) {
          <p class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">{{ error() }}</p>
        } @else if (report(); as r) {
          @if (!r.totals.visits && !r.speed.measured) {
            <p class="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {{ 'No visits counted yet for this period. Counting started when this dashboard was released; numbers appear within about two minutes of a visit.' | t }}
            </p>
          }

          <!-- 1. Visitors -->
          <section class="mb-4" aria-labelledby="ins-visitors">
            <h2 id="ins-visitors" class="mb-2 text-lg font-semibold text-navy">{{ 'Visitors' | t }}</h2>
            <div class="grid grid-cols-2 gap-1.5 sm:gap-3 md:grid-cols-4">
              <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Visits' | t }}</p>
                <p class="text-2xl font-semibold text-navy">{{ fmt(r.totals.visits) }}</p>
                <p class="text-xs text-slate-500">{{ '{0} page views · {1} per visit' | t: [fmt(r.totals.views), r.totals.viewsPerVisit] }}</p>
              </div>
              <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Unique visitors (estimate)' | t }}</p>
                <p class="text-2xl font-semibold text-navy">{{ fmt(r.totals.visitors) }}</p>
                <p class="text-xs text-slate-500">{{ 'About {0} a day' | t: [fmt(r.totals.visitorsPerDay)] }}</p>
              </div>
              <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'New and returning' | t }}</p>
                <p class="text-2xl font-semibold text-navy">{{ fmt(r.totals.newVisitors) }} <span class="text-base font-normal text-slate-500">/ {{ fmt(r.totals.returningVisitors) }}</span></p>
                <p class="text-xs text-slate-500">{{ 'New devices / returning (estimate)' | t }}</p>
              </div>
              <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Active members (estimate)' | t }}</p>
                <p class="text-2xl font-semibold text-navy">{{ fmt(r.totals.members) }}</p>
                <p class="text-xs text-slate-500">{{ 'Signed-in visitors · about {0} a day' | t: [fmt(r.totals.membersPerDay)] }}</p>
              </div>
            </div>

            <!-- Visits chart -->
            <div class="mt-2 rounded-xl border border-slate-200 bg-white p-3 sm:mt-3 sm:p-4">
              <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 class="text-sm font-semibold text-navy">{{ (weekly() ? 'Visits per week' : 'Visits per day') | t }}</h3>
                <p class="flex items-center gap-3 text-xs text-slate-500">
                  <span class="inline-flex items-center gap-1"><span class="inline-block h-2.5 w-2.5 rounded-sm bg-brand"></span>{{ 'Visits' | t }}</span>
                  <span class="inline-flex items-center gap-1"><span class="inline-block h-0.5 w-3 bg-amber-500"></span>{{ 'Unique visitors' | t }}</span>
                </p>
              </div>
              <svg [attr.viewBox]="'0 0 ' + chart().width + ' 160'" class="h-40 w-full" preserveAspectRatio="none" role="img" [attr.aria-label]="chartLabel()">
                @for (bar of chart().bars; track bar.label) {
                  <rect [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.w" [attr.height]="bar.h" rx="1.5" class="fill-brand"><title>{{ bar.title }}</title></rect>
                }
                <polyline [attr.points]="chart().line" fill="none" class="stroke-amber-500" stroke-width="2" vector-effect="non-scaling-stroke" />
              </svg>
              <div class="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>{{ chart().first }}</span><span>{{ chart().last }}</span>
              </div>
            </div>

            <div class="mt-2 grid grid-cols-1 gap-2 sm:mt-3 sm:gap-3 md:grid-cols-2">
              <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                <h3 class="mb-2 text-sm font-semibold text-navy">{{ 'Visits by country' | t }}</h3>
                @if (country() === 'all') {
                  @for (row of countryRows(); track row.key) {
                    <div class="mb-1.5">
                      <div class="flex justify-between text-sm"><span>{{ row.label | t }}</span><span class="font-semibold">{{ fmt(row.value) }} · {{ pct(row.share) }}</span></div>
                      <div class="h-2 rounded bg-slate-100"><div class="h-2 rounded bg-brand" [style.width.%]="row.share * 100"></div></div>
                    </div>
                  } @empty {
                    <p class="text-sm text-slate-500">{{ 'No visits yet.' | t }}</p>
                  }
                } @else {
                  <p class="text-sm text-slate-500">{{ 'Showing one country. Choose All to compare countries.' | t }}</p>
                }
              </div>
              <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                <h3 class="mb-2 text-sm font-semibold text-navy">{{ 'Visits by device' | t }}</h3>
                @for (row of deviceRows(); track row.key) {
                  <div class="mb-1.5">
                    <div class="flex justify-between text-sm"><span>{{ row.label | t }}</span><span class="font-semibold">{{ fmt(row.value) }} · {{ pct(row.share) }}</span></div>
                    <div class="h-2 rounded bg-slate-100"><div class="h-2 rounded bg-brand" [style.width.%]="row.share * 100"></div></div>
                  </div>
                } @empty {
                  <p class="text-sm text-slate-500">{{ 'No visits yet.' | t }}</p>
                }
                @if (r.totals.installedVisits) {
                  <p class="mt-2 text-xs text-slate-500">{{ '{0} visits in the installed app' | t: [fmt(r.totals.installedVisits)] }}</p>
                }
              </div>
            </div>
          </section>

          <!-- 2. Interest -->
          <section class="mb-4" aria-labelledby="ins-interest">
            <h2 id="ins-interest" class="mb-2 text-lg font-semibold text-navy">{{ 'What people open' | t }}</h2>
            <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
              <h3 class="mb-2 text-sm font-semibold text-navy">{{ 'Page views by application' | t }}</h3>
              @for (app of r.apps; track app.key) {
                <div class="mb-1.5">
                  <div class="flex justify-between gap-2 text-sm"><span class="min-w-0 truncate">{{ app.label | t }}</span><span class="shrink-0 font-semibold">{{ fmt(app.views) }} · {{ pct(app.views / (r.totals.views || 1)) }}</span></div>
                  <div class="h-2 rounded bg-slate-100"><div class="h-2 rounded bg-brand" [style.width.%]="(app.views / maxAppViews()) * 100"></div></div>
                </div>
              } @empty {
                <p class="text-sm text-slate-500">{{ 'No page views yet.' | t }}</p>
              }
            </div>
            <div class="mt-2 grid grid-cols-1 gap-2 sm:mt-3 sm:gap-3 md:grid-cols-2 lg:grid-cols-3">
              @for (kind of topKinds(); track kind) {
                <div class="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                  <h3 class="mb-2 text-sm font-semibold text-navy">{{ kindLabel(kind) | t }}</h3>
                  <ol class="space-y-1 text-sm">
                    @for (item of r.top[kind]; track item.id; let i = $index) {
                      <li class="flex min-w-0 items-baseline gap-2">
                        <span class="w-4 shrink-0 text-right text-xs text-slate-400">{{ i + 1 }}</span>
                        <a class="min-w-0 flex-1 truncate text-brand hover:underline" [routerLink]="kindLink(kind) + item.id" [title]="item.name || item.id">{{ item.name || item.id }}</a>
                        <span class="shrink-0 font-semibold">{{ fmt(item.views) }}</span>
                      </li>
                    }
                  </ol>
                </div>
              }
            </div>
          </section>

          <!-- 3. Outcomes -->
          <section class="mb-4" aria-labelledby="ins-outcomes">
            <h2 id="ins-outcomes" class="mb-2 text-lg font-semibold text-navy">{{ 'Outcomes' | t }}</h2>
            @if (r.outcomes; as o) {
              <div class="grid grid-cols-2 gap-1.5 sm:gap-3 md:grid-cols-4">
                @for (tile of outcomeTiles(); track tile.label) {
                  <div class="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                    <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ tile.label | t }}</p>
                    <p class="text-2xl font-semibold text-navy">{{ tile.value === null ? '—' : fmt(tile.value) }}</p>
                    @if (tile.note) {
                      <p class="text-xs text-slate-500">{{ tile.note | t }}</p>
                    }
                  </div>
                }
              </div>
              @if (country() !== 'all') {
                <p class="mt-2 text-xs text-slate-500">{{ 'Sign-ups follow the country chosen (the country on the account). The other outcomes are for all countries.' | t }}</p>
              }
            }
          </section>

          <!-- 4. Speed -->
          <section class="mb-4" aria-labelledby="ins-speed">
            <h2 id="ins-speed" class="mb-1 text-lg font-semibold text-navy">{{ 'Speed against the Google benchmark' | t }}</h2>
            <p class="mb-2 text-xs text-slate-500">
              {{ '75th percentile of real visits (a quarter of page loads are measured): green is good, amber needs improvement, red is poor.' | t }}
              @if (r.speed.goodVisitShare !== null) {
                {{ '{0} of {1} measured page loads were good on every measured core metric (LCP, INP, CLS).' | t: [pct(r.speed.goodVisitShare), fmt(r.speed.measured)] }}
              }
            </p>
            <div class="grid grid-cols-2 gap-1.5 sm:gap-3 md:grid-cols-5">
              @for (m of r.speed.metrics; track m.metric) {
                <div class="rounded-xl border p-3 sm:p-4" [class]="ratingClass(m.rating)">
                  <p class="text-xs font-semibold uppercase tracking-wide">{{ m.metric }}</p>
                  <p class="text-2xl font-semibold">{{ value(m.metric, m.p75) }}</p>
                  <p class="text-xs">{{ ratingLabel(m.rating) | t }} · {{ 'good ≤ {0}' | t: [value(m.metric, threshold(m.metric))] }}</p>
                  <p class="mt-1 text-xs opacity-80">{{ metricWhat(m.metric) | t }}</p>
                  @if (m.goodShare !== null) {
                    <p class="text-xs opacity-80">{{ '{0} good · {1} measured' | t: [pct(m.goodShare), fmt(m.samples)] }}</p>
                  }
                </div>
              }
            </div>

            @for (table of speedTables(); track table.title) {
              <div class="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-white sm:mt-3">
                <table class="w-full min-w-[36rem] text-sm">
                  <caption class="px-3 pt-3 text-left text-sm font-semibold text-navy sm:px-4">{{ table.title | t }}</caption>
                  <thead>
                    <tr class="text-left text-xs text-slate-500">
                      <th scope="col" class="px-3 py-2 sm:px-4">{{ table.column | t }}</th>
                      <th scope="col" class="px-2 py-2 text-right">{{ 'Measured' | t }}</th>
                      @for (metric of metrics; track metric) {
                        <th scope="col" class="px-2 py-2 text-right">{{ metric }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of table.rows; track row.key) {
                      <tr class="border-t border-slate-100">
                        <th scope="row" class="px-3 py-1.5 text-left font-medium sm:px-4">{{ row.label | t }}</th>
                        <td class="px-2 py-1.5 text-right text-slate-500">{{ fmt(row.samples) }}</td>
                        @for (metric of metrics; track metric) {
                          <td class="px-2 py-1.5 text-right">
                            <span class="inline-block rounded border px-1.5 py-0.5 text-xs font-semibold" [class]="ratingClass(rate(metric, row.p75[metric] ?? null))">{{ value(metric, row.p75[metric] ?? null) }}</span>
                          </td>
                        }
                      </tr>
                    } @empty {
                      <tr><td class="px-3 py-3 text-slate-500 sm:px-4" [attr.colspan]="metrics.length + 2">{{ 'No speed measurements yet.' | t }}</td></tr>
                    }
                  </tbody>
                </table>
              </div>
            }
            <p class="mt-2 text-xs text-slate-500">{{ 'Rows with few measurements (under about 50) can swing a lot from day to day.' | t }}</p>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 sm:p-4" aria-labelledby="ins-about">
            <h2 id="ins-about" class="mb-1 text-sm font-semibold text-navy">{{ 'What is counted' | t }}</h2>
            <p>{{ 'Zebron counts visits itself, without cookies, accounts or identifiers: the browser keeps only the date of its last visit and sends small anonymous counts. Network addresses are used only to find the country and are not stored. Robots and browsers with Do Not Track or Global Privacy Control are not counted. A device is counted, not a person: clearing the browser or using another device counts again. Zebron POS has its own app and is not included.' | t }}</p>
            <p class="mt-1"><a routerLink="/knowledge" [queryParams]="{ q: 'Management dashboard' }" class="text-brand hover:underline">{{ 'Every number explained in the Knowledge Center' | t }}</a></p>
          </section>
        }
      </main>
    </div>
  `,
})
export class InsightsAdminComponent {
  private readonly reports = inject(InsightsReportService);
  private readonly i18n = inject(I18nService);

  protected readonly ranges: readonly InsightsRange[] = [7, 30, 90];
  protected readonly countryOptions: readonly { key: InsightsCountryFilter; label: string }[] = [
    { key: 'all', label: 'All countries' },
    { key: 'US', label: 'United States' },
    { key: 'CM', label: 'Cameroon' },
  ];
  protected readonly metrics = VITALS_METRICS;

  protected readonly range = signal<InsightsRange>(30);
  protected readonly country = signal<InsightsCountryFilter>('all');
  protected readonly report = signal<InsightsReport | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  constructor() {
    void this.load();
  }

  protected setRange(range: InsightsRange): void {
    if (range === this.range()) return;
    this.range.set(range);
    void this.load();
  }

  protected setCountry(country: InsightsCountryFilter): void {
    if (country === this.country()) return;
    this.country.set(country);
    void this.load();
  }

  async load(fresh = false): Promise<void> {
    const range = this.range();
    const country = this.country();
    this.loading.set(true);
    this.error.set('');
    try {
      const report = await this.reports.load(range, country, { fresh });
      if (range === this.range() && country === this.country()) this.report.set(report);
    } catch (error: unknown) {
      this.error.set(this.i18n.t(error instanceof Error ? error.message : 'The management dashboard is not available right now (ZPLT-INS-001).'));
    } finally {
      this.loading.set(false);
    }
  }

  // ---- Formatting -----------------------------------------------------------

  protected fmt(value: number): string {
    return new Intl.NumberFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US').format(value);
  }

  protected pct(share: number): string {
    return `${Math.round(share * 100)}%`;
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
    return METRIC_INFO[metric].what;
  }

  protected kindLabel(kind: InsightsItemKind): string {
    return KIND_LABELS[kind];
  }

  protected kindLink(kind: InsightsItemKind): string {
    return KIND_LINKS[kind];
  }

  // ---- Derived --------------------------------------------------------------

  /** 90 days are drawn per week, shorter ranges per day. */
  protected readonly weekly = computed(() => this.range() === 90);

  protected readonly chart = computed(() => {
    const daily = this.report()?.daily ?? [];
    const groups: { label: string; visits: number; visitors: number }[] = [];
    const size = this.weekly() ? 7 : 1;
    // Weeks end on the last day, so the newest week is complete.
    const start = daily.length % size;
    if (start) groups.push({ label: daily[0]?.day ?? '', visits: 0, visitors: 0 });
    daily.forEach((row, index) => {
      if (index >= start && (index - start) % size === 0) groups.push({ label: row.day, visits: 0, visitors: 0 });
      const group = groups[groups.length - 1];
      group.visits += row.visits;
      group.visitors += row.visitors;
    });
    const width = Math.max(groups.length * 10, 100);
    const max = Math.max(1, ...groups.map((group) => Math.max(group.visits, group.visitors)));
    const slot = width / Math.max(groups.length, 1);
    const bars = groups.map((group, index) => {
      const h = (group.visits / max) * 150;
      return {
        label: group.label,
        x: index * slot + slot * 0.15,
        w: slot * 0.7,
        y: 160 - h,
        h,
        title: `${group.label}: ${group.visits} · ${group.visitors}`,
      };
    });
    const line = groups.map((group, index) => `${index * slot + slot / 2},${160 - (group.visitors / max) * 150}`).join(' ');
    return { width, bars, line, first: groups[0]?.label ?? '', last: groups[groups.length - 1]?.label ?? '' };
  });

  protected readonly chartLabel = computed(() => {
    const r = this.report();
    return r ? this.i18n.t('{0} visits from {1} to {2}', [r.totals.visits, r.from, r.to]) : '';
  });

  private shareRows(map: Partial<Record<string, number>>, labels: Record<string, string>) {
    const total = Object.values(map).reduce<number>((sum, value) => sum + (value ?? 0), 0) || 1;
    return Object.keys(labels)
      .map((key) => ({ key, label: labels[key], value: map[key] ?? 0, share: (map[key] ?? 0) / total }))
      .filter((row) => row.value > 0);
  }

  protected readonly countryRows = computed(() =>
    this.shareRows(this.report()?.countries ?? {}, { US: 'United States', CM: 'Cameroon', OT: 'Other or unknown' }),
  );

  protected readonly deviceRows = computed(() =>
    this.shareRows(this.report()?.devices ?? {}, { phone: 'Phones', tablet: 'Tablets', computer: 'Computers' }),
  );

  protected readonly maxAppViews = computed(() => Math.max(1, ...(this.report()?.apps ?? []).map((app) => app.views)));

  protected readonly topKinds = computed(() => INSIGHTS_ITEM_KINDS.filter((kind) => this.report()?.top[kind]?.length));

  protected readonly outcomeTiles = computed(() => {
    const o = this.report()?.outcomes;
    if (!o) return [];
    const passRate = o.examsTaken ? `${Math.round(((o.examsPassed ?? 0) / o.examsTaken) * 100)}%` : '';
    return [
      { label: 'Sign-ups', value: o.signUps, note: 'New accounts' },
      { label: 'Job applications', value: o.jobApplications, note: 'Apply on Zebron' },
      { label: 'Course enrolments', value: o.enrolments, note: 'Courses started' },
      { label: 'Course completions', value: o.completions, note: 'Courses finished' },
      { label: 'Test Center results', value: o.examsTaken, note: 'Practice and exams' },
      { label: 'Passed', value: o.examsPassed, note: passRate ? this.i18n.t('{0} pass rate', [passRate]) : '' },
      { label: 'Organizations provisioned', value: o.organizations, note: 'New partner organizations' },
      { label: 'Visits per sign-up', value: o.signUps ? Math.round(((this.report()?.totals.visits ?? 0) / o.signUps) * 10) / 10 : null, note: 'Conversion: lower is better' },
    ];
  });

  protected readonly speedTables = computed(() => {
    const speed = this.report()?.speed;
    if (!speed) return [];
    return [
      { title: 'By application (page the visit started on)', column: 'Application', rows: speed.byApp },
      { title: 'By connection', column: 'Connection', rows: speed.byConnection },
    ];
  });

}
