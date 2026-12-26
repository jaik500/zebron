import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { InsightsCountryFilter, InsightsDailyRow, InsightsRecord, InsightsRecordKind } from '../../../../core/insights/insights';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { InsightsReportService } from './insights-report.service';

export interface InsightsDetailsData {
  /** English; translated here. */
  title: string;
  /** yyyy-mm-dd_yyyy-mm-dd */
  period: string;
  country: InsightsCountryFilter;
  /** The records to list; null: visits, which are anonymous, so the days are listed instead. */
  kind: InsightsRecordKind | null;
}

/** The admin page with everything about a kind of record. */
const PAGES: Record<InsightsRecordKind, string> = {
  signUps: '/admin/users',
  jobApplications: '/admin/jobs/applications',
  enrolments: '/admin/learning-activity',
  completions: '/admin/learning-activity',
  examsTaken: '/admin/learning-activity',
  examsPassed: '/admin/learning-activity',
  organizations: '/admin/organizations',
};
const COUNTRY_NAMES: Record<string, string> = { US: 'United States', CM: 'Cameroon' };

/** Drill-down from a Management dashboard number: the records it counts, or the days of a visit number. */
@Component({
  selector: 'zb-insights-details-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <div class="flex max-h-[85vh] flex-col" data-testid="insights-details">
      <div class="flex items-start gap-2 bg-linear-to-r from-brand-dark via-brand to-brand px-5 py-3 text-always-white">
        <div class="min-w-0 flex-1">
          <h2 class="m-0 text-base font-semibold text-always-white">{{ data.title | t }}</h2>
          <p class="text-xs text-always-white">{{ '{0} to {1} (UTC)' | t: dates }}</p>
        </div>
        <button type="button" (click)="ref.close()" class="rounded-md p-1 text-always-white hover:bg-always-white/15 focus-visible:outline-2 focus-visible:outline-always-white" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>
      <div class="min-h-32 flex-1 overflow-auto px-5 py-3">
        @if (data.kind) {
          <ul class="divide-y divide-slate-100 text-sm">
            @for (record of records(); track record.id) {
              <li class="flex items-baseline justify-between gap-3 py-2">
                <span class="min-w-0">
                  <span class="block break-words font-medium text-navy">{{ record.name || ('No name' | t) }}</span>
                  @if (record.detail) {
                    <span class="block break-words text-xs text-slate-500">{{ countryName(record.detail) | t }}</span>
                  }
                </span>
                <span class="shrink-0 text-xs text-slate-500">{{ when(record.at) }}</span>
              </li>
            }
          </ul>
          @if (!loading() && !error() && !records().length) {
            <p class="text-sm text-slate-500">{{ 'No records in this period.' | t }}</p>
          }
        } @else if (days().length) {
          <table class="w-full text-sm">
            <thead><tr class="text-left text-xs text-slate-500">
              <th scope="col" class="py-1 pr-2">{{ 'Day' | t }}</th>
              <th scope="col" class="px-1 py-1 text-right">{{ 'Visits' | t }}</th>
              <th scope="col" class="px-1 py-1 text-right">{{ 'Unique visitors' | t }}</th>
              <th scope="col" class="px-1 py-1 text-right">{{ 'New visitors' | t }}</th>
              <th scope="col" class="px-1 py-1 text-right">{{ 'Active members' | t }}</th>
              <th scope="col" class="py-1 pl-1 text-right">{{ 'Page views' | t }}</th>
            </tr></thead>
            <tbody>
              @for (row of days(); track row.day) {
                <tr class="border-t border-slate-100 text-navy">
                  <th scope="row" class="py-1 pr-2 text-left font-medium">{{ row.day }}</th>
                  <td class="px-1 py-1 text-right">{{ row.visits }}</td>
                  <td class="px-1 py-1 text-right">{{ row.visitors }}</td>
                  <td class="px-1 py-1 text-right">{{ row.newVisitors }}</td>
                  <td class="px-1 py-1 text-right">{{ row.members }}</td>
                  <td class="py-1 pl-1 text-right">{{ row.views }}</td>
                </tr>
              }
            </tbody>
          </table>
        } @else if (!loading() && !error()) {
          <p class="text-sm text-slate-500">{{ 'No visits yet.' | t }}</p>
        }
        @if (loading()) {
          <p class="py-2 text-sm text-slate-500" role="status">{{ 'Loading…' | t }}</p>
        }
        @if (error()) {
          <p class="py-2 text-sm text-rose-700" role="alert">{{ error() | t }}</p>
        }
        @if (next() && !loading()) {
          <button type="button" class="mt-2 h-9 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-brand hover:bg-slate-50" (click)="load()">{{ 'Show more' | t }}</button>
        }
      </div>
      <div class="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
        @if (data.kind; as kind) {
          @if (kind !== 'signUps' && data.country !== 'all') {
            <p>{{ 'These records are for all countries.' | t }}</p>
          }
          <a [routerLink]="page(kind)" (click)="ref.close()" class="font-semibold text-brand hover:underline">{{ 'Open the full admin page' | t }}</a>
        } @else {
          {{ 'Visits are anonymous: Zebron keeps daily counts, not who visited. Days without visits are left out.' | t }}
        }
      </div>
    </div>
  `,
})
export class InsightsDetailsDialogComponent implements OnInit {
  protected readonly data = inject<InsightsDetailsData>(MAT_DIALOG_DATA);
  protected readonly ref = inject<MatDialogRef<InsightsDetailsDialogComponent>>(MatDialogRef);
  private readonly reports = inject(InsightsReportService);
  private readonly i18n = inject(I18nService);

  protected readonly dates = this.data.period.split('_');
  protected readonly records = signal<InsightsRecord[]>([]);
  private readonly daily = signal<InsightsDailyRow[]>([]);
  protected readonly days = computed(() => this.daily().filter((row) => row.visits || row.views).reverse());
  protected readonly next = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      if (this.data.kind) {
        const page = await this.reports.records(this.data.kind, this.data.period, this.data.country, this.next() ?? '');
        this.records.update((records) => [...records, ...page.records]);
        this.next.set(page.next);
      } else {
        this.daily.set((await this.reports.load(this.data.period, this.data.country, { outcomes: false })).daily);
      }
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'The management dashboard is not available right now (ZPLT-INS-001).');
    } finally {
      this.loading.set(false);
    }
  }

  protected page(kind: InsightsRecordKind): string {
    return PAGES[kind];
  }

  protected countryName(detail: string): string {
    return this.data.kind === 'signUps' ? COUNTRY_NAMES[detail] ?? detail : detail;
  }

  /** UTC, like the days counted. */
  protected when(at: number): string {
    return at ? new Intl.DateTimeFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(at) : '';
  }
}
