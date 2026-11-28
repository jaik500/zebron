import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ZbSelectComponent, ZbSelectOption } from '../../../../shared/components/zb-select/zb-select.component';
import { downloadCsv } from '../../../../shared/csv-download';
import { LIST_FILTER, ListFilter } from '../../../../shared/list-filter';
import {
  ACTIVITY_LIMITS,
  CertificateRow,
  LearningActivityService,
  ProgressRow,
  TestResultRow,
} from './learning-activity.service';
import { ActivityPeriod, PERIOD_LABELS, inPeriod, periodStart, summarize, timeAgo } from './learning-activity-summary';

type Tab = 'progress' | 'results' | 'certificates';

/** Rows shown at first; "Show more" adds this many. */
const PAGE = 100;

/**
 * Admin → Learning activity (platform administrators): who is learning, live.
 * Course progress, Test Center results and course final exams, and
 * certificates across Zebron and every organization, updating as it happens.
 *
 * Route: /admin/learning-activity (adminGuard). Data: LearningActivityService.
 * Values have Show matching / Filter out buttons (shared/list-filter).
 */
@Component({
  selector: 'app-learning-activity',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [LearningActivityService, ListFilter],
  imports: [DatePipe, FormsModule, RouterLink, MatIconModule, TranslatePipe, ZbSelectComponent, ...LIST_FILTER],
  template: `
    <main class="mt-16 min-h-screen overflow-x-clip bg-slate-50">
      <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="zb-page mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 py-3">
          <nav class="flex min-w-0 flex-1 items-center gap-1 text-sm" aria-label="Breadcrumb">
            <a routerLink="/admin" class="shrink-0 text-white/80 hover:text-white hover:underline">{{ 'Admin' | t }}</a>
            <mat-icon class="!h-4 !w-4 shrink-0 !text-[16px] text-white/60" aria-hidden="true">chevron_right</mat-icon>
            <span class="truncate font-semibold" aria-current="page">{{ 'Learning activity' | t }}</span>
          </nav>
          <span
            class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold"
            [title]="updatedLabel()"
          >
            <span class="relative flex h-2 w-2" aria-hidden="true">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75 motion-reduce:hidden"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-300"></span>
            </span>
            {{ 'Live' | t }}
          </span>
        </div>
      </header>

      <section class="zb-page mx-auto max-w-7xl pb-12 pt-3">
        @if (data.error(); as error) {
          <p class="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ error }}</p>
        }

        <!-- Summary for the chosen period -->
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6" aria-live="polite">
          @for (card of summaryCards(); track card.label) {
            <div class="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
              <div class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <mat-icon class="!h-4 !w-4 shrink-0 !text-[16px] text-[#007979]" aria-hidden="true">{{ card.icon }}</mat-icon>
                <span class="truncate">{{ card.label | t }}</span>
              </div>
              <div class="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{{ card.value }}</div>
            </div>
          }
        </div>

        <!-- Filters -->
        <div class="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <div class="w-[calc(50%-0.25rem)] sm:w-44">
            <zb-select [label]="'Period' | t" [options]="periodOptions()" [(value)]="period" [block]="true" />
          </div>
          <div class="w-[calc(50%-0.25rem)] sm:w-60">
            <zb-select
              [label]="'Organization' | t"
              [options]="organizationOptions()"
              [(value)]="organization"
              [clearValue]="'all'"
              [block]="true"
            />
          </div>
          <label class="relative min-w-0 flex-1 basis-56">
            <span class="sr-only">{{ 'Search learners, courses and tests' | t }}</span>
            <mat-icon class="pointer-events-none absolute left-2.5 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-slate-400" aria-hidden="true">search</mat-icon>
            <input
              type="search"
              [(ngModel)]="search"
              [placeholder]="'Search learners, courses and tests' | t"
              class="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#007979] focus:ring-2 focus:ring-[#007979]/20"
            />
          </label>
          <button
            type="button"
            (click)="download()"
            class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:border-[#007979] hover:text-[#007979]"
          >
            <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">download</mat-icon>
            {{ 'CSV' | t }}
          </button>
        </div>

        <!-- Tabs -->
        <div class="mt-3 flex max-w-full overflow-x-auto rounded-lg bg-slate-200/70 p-1" role="tablist" [attr.aria-label]="'Activity' | t">
          @for (item of tabs; track item.key) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="tab() === item.key"
              (click)="selectTab(item.key)"
              [class]="tab() === item.key
                ? 'inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 shadow-sm'
                : 'inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900'"
            >
              {{ item.label | t }}
              <span class="rounded-full bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600">{{ tabCount(item.key) }}</span>
            </button>
          }
        </div>

        <div class="mt-3">
          <zb-filter-chips [shown]="shownCount()" [total]="periodCount()" />
        </div>

        <div class="mt-2 min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          @if (!tabLoaded()) {
            <p class="p-6 text-center text-sm text-slate-500">{{ 'Loading…' | t }}</p>
          } @else if (!shownCount()) {
            <p class="p-6 text-center text-sm text-slate-500">{{ 'No activity matches.' | t }}</p>
          } @else {
            @switch (tab()) {
              @case ('progress') {
                <div class="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_150px_110px] gap-3 border-b border-[#007979]/15 bg-[#E8F4F4] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#035e5e] lg:grid">
                  <span>{{ 'Learner' | t }}</span><span>{{ 'Course' | t }}</span><span>{{ 'Organization' | t }}</span><span>{{ 'Progress' | t }}</span><span>{{ 'Last activity' | t }}</span>
                </div>
                <ul class="divide-y divide-slate-100">
                  @for (row of visibleProgress(); track row.id) {
                    <li class="grid min-w-0 grid-cols-1 gap-x-3 gap-y-1 px-4 py-2.5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_150px_110px] lg:items-center">
                      <span class="min-w-0 truncate text-sm font-semibold text-slate-900" [zbFilterValue]="{ field: 'learner', fieldLabel: ('Learner' | t), value: row.userId, valueLabel: learner(row.userId, row.learnerName) }">{{ learner(row.userId, row.learnerName) }}</span>
                      <span class="min-w-0 truncate text-sm text-slate-700" [zbFilterValue]="{ field: 'course', fieldLabel: ('Course' | t), value: row.courseTitle }">{{ row.courseTitle }}</span>
                      <span class="min-w-0 truncate text-xs text-slate-500 lg:text-sm" [zbFilterValue]="{ field: 'organization', fieldLabel: ('Organization' | t), value: row.organizationId ?? 'zebron', valueLabel: data.organizationName(row.organizationId) }">{{ data.organizationName(row.organizationId) }}</span>
                      <span class="flex items-center gap-2">
                        <span class="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" [attr.aria-valuenow]="row.percent" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="'Progress' | t">
                          <span class="block h-full rounded-full" [class]="row.status === 'completed' ? 'block h-full rounded-full bg-emerald-600' : 'block h-full rounded-full bg-[#007979]'" [style.width.%]="row.percent"></span>
                        </span>
                        <span class="w-24 shrink-0 text-xs tabular-nums text-slate-600" [zbFilterValue]="{ field: 'status', fieldLabel: ('Status' | t), value: row.status, valueLabel: (statusLabel(row.status) | t) }">
                          @if (row.status === 'completed') { {{ 'Completed' | t }} } @else { {{ row.percent }}% · {{ row.lessonsDone }}/{{ row.lessonCount }} }
                        </span>
                      </span>
                      <span class="text-xs text-slate-500" [title]="(row.updatedAt | date: 'medium') ?? ''">{{ ago(row.updatedAt) }}</span>
                    </li>
                  }
                </ul>
              }
              @case ('results') {
                <div class="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_120px_110px] gap-3 border-b border-[#007979]/15 bg-[#E8F4F4] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#035e5e] lg:grid">
                  <span>{{ 'Learner' | t }}</span><span>{{ 'Test' | t }}</span><span>{{ 'Organization' | t }}</span><span>{{ 'Score' | t }}</span><span>{{ 'Taken' | t }}</span>
                </div>
                <ul class="divide-y divide-slate-100">
                  @for (row of visibleResults(); track row.id) {
                    <li class="grid min-w-0 grid-cols-1 gap-x-3 gap-y-1 px-4 py-2.5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_120px_110px] lg:items-center">
                      <span class="min-w-0 truncate text-sm font-semibold text-slate-900" [zbFilterValue]="{ field: 'learner', fieldLabel: ('Learner' | t), value: row.userId, valueLabel: learner(row.userId) }">{{ learner(row.userId) }}</span>
                      <span class="flex min-w-0 flex-wrap items-center gap-x-2 text-sm text-slate-700">
                        <span class="min-w-0 truncate" [zbFilterValue]="{ field: 'test', fieldLabel: ('Test' | t), value: row.quizName }">{{ row.quizName }}</span>
                        <span class="rounded-full bg-slate-100 px-1.5 py-px text-[11px] font-medium text-slate-600" [zbFilterValue]="{ field: 'kind', fieldLabel: ('Kind' | t), value: kind(row), valueLabel: (kind(row) | t) }">{{ kind(row) | t }}</span>
                      </span>
                      <span class="min-w-0 truncate text-xs text-slate-500 lg:text-sm" [zbFilterValue]="{ field: 'organization', fieldLabel: ('Organization' | t), value: row.organizationId ?? 'zebron', valueLabel: data.organizationName(row.organizationId) }">{{ data.organizationName(row.organizationId) }}</span>
                      <span class="text-sm font-semibold tabular-nums" [class]="row.score >= 70 ? 'text-sm font-semibold tabular-nums text-emerald-700' : 'text-sm font-semibold tabular-nums text-rose-700'">
                        {{ row.score }}% <span class="text-xs font-normal text-slate-500">({{ row.correct }}/{{ row.total }})</span>
                      </span>
                      <span class="text-xs text-slate-500" [title]="(row.completedAt | date: 'medium') ?? ''">{{ ago(row.completedAt) }}</span>
                    </li>
                  }
                </ul>
              }
              @case ('certificates') {
                <div class="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_120px_110px] gap-3 border-b border-[#007979]/15 bg-[#E8F4F4] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#035e5e] lg:grid">
                  <span>{{ 'Learner' | t }}</span><span>{{ 'Course' | t }}</span><span>{{ 'Organization' | t }}</span><span>{{ 'Certificate' | t }}</span><span>{{ 'Issued' | t }}</span>
                </div>
                <ul class="divide-y divide-slate-100">
                  @for (row of visibleCertificates(); track row.code) {
                    <li class="grid min-w-0 grid-cols-1 gap-x-3 gap-y-1 px-4 py-2.5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_minmax(0,1fr)_120px_110px] lg:items-center">
                      <span class="min-w-0 truncate text-sm font-semibold text-slate-900" [zbFilterValue]="{ field: 'learner', fieldLabel: ('Learner' | t), value: row.userId, valueLabel: learner(row.userId, row.learnerName) }">{{ learner(row.userId, row.learnerName) }}</span>
                      <span class="min-w-0 truncate text-sm text-slate-700" [zbFilterValue]="{ field: 'course', fieldLabel: ('Course' | t), value: row.courseTitle }">{{ row.courseTitle }}</span>
                      <span class="min-w-0 truncate text-xs text-slate-500 lg:text-sm" [zbFilterValue]="{ field: 'organization', fieldLabel: ('Organization' | t), value: row.organizationId ?? 'zebron', valueLabel: data.organizationName(row.organizationId) }">{{ data.organizationName(row.organizationId) }}</span>
                      <span class="flex items-center gap-1.5 text-xs">
                        <a [routerLink]="['/verify', row.code]" class="font-mono text-[#007979] hover:underline">{{ row.code }}</a>
                        @if (row.revoked) {
                          <span class="rounded-full bg-rose-50 px-1.5 py-px text-[11px] font-semibold text-rose-700">{{ 'Revoked' | t }}</span>
                        }
                      </span>
                      <span class="text-xs text-slate-500" [title]="(row.issuedAt | date: 'medium') ?? ''">{{ ago(row.issuedAt) }}</span>
                    </li>
                  }
                </ul>
              }
            }
            @if (shownCount() > limit()) {
              <div class="border-t border-slate-100 p-3 text-center">
                <button type="button" (click)="limit.set(limit() + PAGE)" class="text-sm font-semibold text-[#007979] hover:underline">
                  {{ 'Show more ({0} more)' | t: [shownCount() - limit()] }}
                </button>
              </div>
            }
          }
        </div>

        <p class="mt-3 text-xs text-slate-500">
          {{ 'Live: the newest {0} course progress records, {1} test results and {2} certificates. Older activity is in each organization’s Team progress and Test Center.' | t: [LIMITS.progress, LIMITS.results, LIMITS.certificates] }}
        </p>
      </section>
    </main>
  `,
})
export class LearningActivityComponent implements OnInit {
  protected readonly data = inject(LearningActivityService);
  protected readonly listFilter = inject(ListFilter);
  private readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly PAGE = PAGE;
  protected readonly LIMITS = ACTIVITY_LIMITS;

  protected readonly tabs: { key: Tab; label: string }[] = [
    { key: 'progress', label: 'Course progress' },
    { key: 'results', label: 'Tests and exams' },
    { key: 'certificates', label: 'Certificates' },
  ];
  protected readonly tab = signal<Tab>('progress');
  protected readonly period = signal<ActivityPeriod>('7d');
  protected readonly organization = signal<string>('all');
  protected readonly search = signal('');
  protected readonly limit = signal(PAGE);
  /** Re-reads "5 min ago" and the period start every minute. */
  private readonly now = signal(new Date());

  ngOnInit(): void {
    this.data.start();
    const timer = setInterval(() => this.now.set(new Date()), 60_000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  protected readonly updatedLabel = computed(() => {
    const at = this.data.updatedAt();
    return at ? this.i18n.t('Updated {0}', [at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })]) : '';
  });

  protected selectTab(tab: Tab): void {
    this.tab.set(tab);
    this.limit.set(PAGE);
  }

  // ---------- Filters ----------
  protected readonly periodOptions = computed<ZbSelectOption<ActivityPeriod>[]>(() =>
    (Object.keys(PERIOD_LABELS) as ActivityPeriod[]).map((value) => ({ value, label: this.i18n.t(PERIOD_LABELS[value]) })),
  );

  protected readonly organizationOptions = computed<ZbSelectOption[]>(() => {
    const ids = new Set<string>();
    for (const row of [...this.data.progress(), ...this.data.results(), ...this.data.certificates()]) {
      if (row.organizationId) ids.add(row.organizationId);
    }
    const organizations = [...ids]
      .map((id) => ({ value: id, label: this.data.organizationName(id) }))
      .sort((a, b) => a.label.localeCompare(b.label));
    return [
      { value: 'all', label: this.i18n.t('All organizations') },
      { value: 'zebron', label: this.i18n.t('Zebron (own courses and tests)') },
      ...organizations,
    ];
  });

  private readonly start = computed(() => periodStart(this.period(), this.now()));

  private matchesOrganization(organizationId: string | null): boolean {
    const chosen = this.organization();
    return chosen === 'all' || (chosen === 'zebron' ? !organizationId : organizationId === chosen);
  }

  private matchesSearch(...values: string[]): boolean {
    const words = this.search().trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const haystack = values.join(' ').toLowerCase();
    return words.every((word) => haystack.includes(word));
  }

  // ---------- Rows (period → organization → search → Show matching / Filter out) ----------
  private readonly periodProgress = computed(() => this.data.progress().filter((row) => inPeriod(row.updatedAt, this.start())));
  private readonly periodResults = computed(() => this.data.results().filter((row) => inPeriod(row.completedAt, this.start())));
  private readonly periodCertificates = computed(() => this.data.certificates().filter((row) => inPeriod(row.issuedAt, this.start())));

  protected readonly progressRows = computed(() =>
    this.listFilter.apply(
      this.periodProgress().filter(
        (row) =>
          this.matchesOrganization(row.organizationId) &&
          this.matchesSearch(this.learner(row.userId, row.learnerName), row.courseTitle, this.data.organizationName(row.organizationId)),
      ),
      (row, field) => this.progressField(row, field),
    ),
  );

  protected readonly resultRows = computed(() =>
    this.listFilter.apply(
      this.periodResults().filter(
        (row) =>
          this.matchesOrganization(row.organizationId) &&
          this.matchesSearch(this.learner(row.userId), row.quizName, this.data.organizationName(row.organizationId)),
      ),
      (row, field) => this.resultField(row, field),
    ),
  );

  protected readonly certificateRows = computed(() =>
    this.listFilter.apply(
      this.periodCertificates().filter(
        (row) =>
          this.matchesOrganization(row.organizationId) &&
          this.matchesSearch(this.learner(row.userId, row.learnerName), row.courseTitle, row.code, this.data.organizationName(row.organizationId)),
      ),
      (row, field) => this.certificateField(row, field),
    ),
  );

  protected readonly visibleProgress = computed(() => this.progressRows().slice(0, this.limit()));
  protected readonly visibleResults = computed(() => this.resultRows().slice(0, this.limit()));
  protected readonly visibleCertificates = computed(() => this.certificateRows().slice(0, this.limit()));

  protected readonly shownCount = computed(() => {
    switch (this.tab()) {
      case 'progress':
        return this.progressRows().length;
      case 'results':
        return this.resultRows().length;
      default:
        return this.certificateRows().length;
    }
  });

  protected readonly periodCount = computed(() => {
    switch (this.tab()) {
      case 'progress':
        return this.periodProgress().length;
      case 'results':
        return this.periodResults().length;
      default:
        return this.periodCertificates().length;
    }
  });

  protected tabCount(tab: Tab): number {
    return tab === 'progress' ? this.progressRows().length : tab === 'results' ? this.resultRows().length : this.certificateRows().length;
  }

  protected readonly tabLoaded = computed(() => this.data.loaded()[this.tab()]);

  // ---------- Summary (follows the period and the organization) ----------
  protected readonly summaryCards = computed(() => {
    const organization = (row: { organizationId: string | null }) => this.matchesOrganization(row.organizationId);
    const summary = summarize(
      {
        progress: this.data.progress().filter(organization),
        results: this.data.results().filter(organization),
        certificates: this.data.certificates().filter(organization),
      },
      this.start(),
    );
    return [
      { label: 'Active learners', value: summary.activeLearners, icon: 'group' },
      { label: 'Courses in progress', value: summary.coursesInProgress, icon: 'play_lesson' },
      { label: 'Courses completed', value: summary.coursesCompleted, icon: 'task_alt' },
      { label: 'Tests taken', value: summary.testsTaken, icon: 'quiz' },
      { label: 'Average score', value: summary.averageScore === null ? '—' : `${summary.averageScore}%`, icon: 'grade' },
      { label: 'Certificates', value: summary.certificatesIssued, icon: 'workspace_premium' },
    ];
  });

  // ---------- Display helpers ----------
  protected learner(userId: string, fromRow = ''): string {
    return this.data.learnerName(userId, fromRow);
  }

  protected ago(value: Date | null): string {
    const text = timeAgo(value, this.now());
    const match = text.match(/^(\d+) (min ago|h ago|days ago)$/);
    return match ? this.i18n.t(`{0} ${match[2]}`, [match[1]]) : this.i18n.t(text);
  }

  protected statusLabel(status: string): string {
    return status === 'completed' ? 'Completed' : 'In progress';
  }

  protected kind(row: TestResultRow): string {
    if (row.source === 'course') return 'Final exam';
    return row.mode === 'exam' ? 'Exam' : 'Practice';
  }

  private progressField(row: ProgressRow, field: string): unknown {
    switch (field) {
      case 'learner':
        return row.userId;
      case 'course':
        return row.courseTitle;
      case 'organization':
        return row.organizationId ?? 'zebron';
      case 'status':
        return row.status;
      default:
        return '';
    }
  }

  private resultField(row: TestResultRow, field: string): unknown {
    switch (field) {
      case 'learner':
        return row.userId;
      case 'test':
        return row.quizName;
      case 'organization':
        return row.organizationId ?? 'zebron';
      case 'kind':
        return this.kind(row);
      default:
        return '';
    }
  }

  private certificateField(row: CertificateRow, field: string): unknown {
    switch (field) {
      case 'learner':
        return row.userId;
      case 'course':
        return row.courseTitle;
      case 'organization':
        return row.organizationId ?? 'zebron';
      default:
        return '';
    }
  }

  // ---------- CSV: what the current tab shows ----------
  protected download(): void {
    const day = (value: Date | null) => (value ? value.toISOString().replace('T', ' ').slice(0, 16) : '');
    switch (this.tab()) {
      case 'progress':
        downloadCsv('learning-activity-progress', [
          ['Learner', 'Course', 'Organization', 'Status', 'Percent', 'Lessons done', 'Lessons', 'Started', 'Completed', 'Last activity'],
          ...this.progressRows().map((row) => [
            this.learner(row.userId, row.learnerName),
            row.courseTitle,
            this.data.organizationName(row.organizationId),
            this.statusLabel(row.status),
            row.percent,
            row.lessonsDone,
            row.lessonCount,
            day(row.startedAt),
            day(row.completedAt),
            day(row.updatedAt),
          ]),
        ]);
        return;
      case 'results':
        downloadCsv('learning-activity-tests', [
          ['Learner', 'Test', 'Kind', 'Organization', 'Score %', 'Correct', 'Questions', 'Taken'],
          ...this.resultRows().map((row) => [
            this.learner(row.userId),
            row.quizName,
            this.kind(row),
            this.data.organizationName(row.organizationId),
            row.score,
            row.correct,
            row.total,
            day(row.completedAt),
          ]),
        ]);
        return;
      default:
        downloadCsv('learning-activity-certificates', [
          ['Learner', 'Course', 'Organization', 'Provider', 'Code', 'Score %', 'Revoked', 'Issued'],
          ...this.certificateRows().map((row) => [
            this.learner(row.userId, row.learnerName),
            row.courseTitle,
            this.data.organizationName(row.organizationId),
            row.providerName,
            row.code,
            row.score,
            row.revoked ? 'yes' : 'no',
            day(row.issuedAt),
          ]),
        ]);
    }
  }
}
