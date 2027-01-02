import { Component, DestroyRef, OnInit, afterNextRender, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';

import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { EmploymentType, Job, WorkArrangement } from '../../../../core/models/job.model';
import { JobStore } from '../../stores/job.store';
import { SaveJobButtonComponent } from '../../components/save-job-button.component';
import { LIST_FILTER, ListFilter } from '../../../../shared/list-filter';
import { PageViewOption, PageViewOptionsService } from '../../../../shared/page-view/page-view-options.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { CountryCode } from '../../../../core/country/country';
import { CountryService } from '../../../../core/country/country.service';

const PAGE_SIZE = 20;
const DAY_MS = 24 * 60 * 60 * 1000;
const VIEW_KEY = 'zebron.jobBoard.view';

const EMPLOYMENT_LABELS: Record<EmploymentType, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  temporary: 'Temporary',
};

const ARRANGEMENT_LABELS: Record<WorkArrangement, string> = {
  'on-site': 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
};

/** The query parameters this page reads and writes. */
interface BoardFilters {
  q: string;
  location: string;
  category: string;
  type: string;
  arrangement: string;
}

const EMPTY: BoardFilters = { q: '', location: '', category: '', type: '', arrangement: '' };

// The route loads it from here (resolveWithPage), so it is not in the startup code.
export { jobBoardFirstViewResolver } from '../../resolvers/job-board-first-view.resolver';

/**
 * /jobs: the public Zebron job board. Every open listing, with filters kept
 * in the address (?q=&location=&category=&type=&arrangement=) so searches
 * can be shared and linked from job alert emails. Free, no account needed.
 */
@Component({
  selector: 'app-job-board',
  standalone: true,
  // Show matching / Filter out (shared/list-filter): filter buttons on company, location, arrangement and type.
  providers: [ListFilter],
  imports: [RouterLink, MatDividerModule, MatIconModule, MatMenuModule, SaveJobButtonComponent, TranslatePipe, ...LIST_FILTER],
  template: `
    <main class="min-h-screen overflow-x-clip bg-gray-50 mt-16">
      <!-- Search and filters stay in view below the universal header (fixed; h-14, 56 px). -->
      <div class="sticky top-14 z-40 shadow-sm">
      <!-- Search band under the universal header -->
      <header class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
        <div class="mx-auto max-w-6xl px-4 py-2 sm:px-6 lg:px-8">
          <!-- The universal header shows the page name ("Job board"). -->
          <h1 class="sr-only">{{ 'Job board' | t }}</h1>

          <!-- items-start: on phones the open keyword search makes the box taller; the menu stays at the top. -->
          <div class="flex items-start gap-1">
          <form
            class="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-white text-gray-900 shadow-sm sm:flex-row sm:items-center"
            role="search"
            (submit)="$event.preventDefault()"
          >
            <!-- Keywords: always on wider screens; on phones, opened with the search icon. -->
            <label
              id="job-keywords"
              class="min-w-0 flex-1 items-center gap-2 px-3 transition-colors focus-within:bg-brand/5 sm:flex"
              [class.flex]="searchOpen()"
              [class.hidden]="!searchOpen()"
            >
              <mat-icon class="shrink-0 text-gray-400" aria-hidden="true">search</mat-icon>
              <span class="sr-only">{{ 'Keywords' | t }}</span>
              <input
                #keywords
                type="search"
                [value]="filters().q"
                (input)="type('q', $any($event.target).value)"
                [placeholder]="'Job title, skill or employer' | t"
                class="h-9 w-full min-w-0 appearance-none border-0 bg-transparent p-0 text-sm shadow-none !outline-none placeholder:text-gray-500 focus:border-0 focus:shadow-none focus:ring-0 focus-visible:!outline-none"
              />
            </label>
            <span
              class="mx-3 h-px bg-gray-200 sm:mx-0 sm:block sm:h-6 sm:w-px"
              [class.hidden]="!searchOpen()"
              aria-hidden="true"
            ></span>
            <div class="flex min-w-0 flex-1 items-center">
            <label class="flex min-w-0 flex-1 items-center gap-2 px-3 transition-colors focus-within:bg-brand/5">
              <mat-icon class="shrink-0 text-gray-400" aria-hidden="true">place</mat-icon>
              <span class="sr-only">{{ 'Location' | t }}</span>
              <input
                type="search"
                [value]="filters().location"
                (input)="type('location', $any($event.target).value)"
                [placeholder]="'City or state' | t"
                class="h-9 w-full min-w-0 appearance-none border-0 bg-transparent p-0 text-sm shadow-none !outline-none placeholder:text-gray-500 focus:border-0 focus:shadow-none focus:ring-0 focus-visible:!outline-none"
              />
            </label>
            <!-- Phones: show or hide the keyword search. -->
            <button
              type="button"
              (click)="toggleSearch(keywords)"
              class="mr-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition sm:hidden"
              [class]="searchOpen() ? 'bg-brand/10 text-brand' : 'text-gray-500 hover:bg-gray-100'"
              [attr.aria-expanded]="searchOpen()"
              aria-controls="job-keywords"
              [attr.aria-label]="(searchOpen() ? 'Hide keyword search' : 'Search by keyword') | t"
            >
              <mat-icon aria-hidden="true">{{ searchOpen() && !filters().q ? 'search_off' : 'search' }}</mat-icon>
            </button>
            </div>
          </form>

          <!-- ⋮ menu: list or card view (remembered on this device), then My jobs. -->
          <!-- The ::before makes the tap area 44px without a taller bar. -->
          <button
            type="button"
            [matMenuTriggerFor]="boardMenu"
            data-testid="job-board-menu"
            class="relative -mr-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition before:absolute before:-inset-1 before:content-[''] hover:bg-always-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            [attr.aria-label]="'More' | t"
            [title]="'More' | t"
          >
            <mat-icon aria-hidden="true">more_vert</mat-icon>
          </button>
          <mat-menu #boardMenu="matMenu" xPosition="before">
            <div role="group" [attr.aria-label]="'View' | t">
              @for (option of viewOptions; track option.value) {
                <button
                  mat-menu-item
                  type="button"
                  role="menuitemradio"
                  [attr.aria-checked]="view() === option.value"
                  [attr.data-testid]="'job-view-' + option.value"
                  (click)="setView(option.value)"
                >
                  <mat-icon aria-hidden="true" [class]="view() === option.value ? '!text-brand' : ''">{{ option.icon }}</mat-icon>
                  <!-- The check mark sits inside the text: the menu moves every other icon to the front. -->
                  <span class="flex items-center">
                    <span [class]="view() === option.value ? 'font-semibold text-brand' : ''">{{ option.label | t }}</span>
                    @if (view() === option.value) {
                      <mat-icon class="!ml-2 !mr-0 !text-brand" aria-hidden="true">check</mat-icon>
                    }
                  </span>
                </button>
              }
            </div>
            <mat-divider></mat-divider>
            <a mat-menu-item routerLink="/jobs/my" data-testid="job-board-my-jobs">
              <mat-icon aria-hidden="true">work_outline</mat-icon>
              <span>{{ 'My jobs' | t }}</span>
            </a>
          </mat-menu>
          </div>
        </div>
      </header>

      <!-- Filters -->
      <div class="border-b border-gray-200 bg-white">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-0.5 sm:px-6 lg:px-8">
          <!-- Phones: always two lines, in every language. The server sends the page in English; a longer
               French line of filters would push the jobs down when the app starts (layout shift). -->
          <div class="flex w-full min-w-0 items-center gap-2 sm:contents">
          <label class="sr-only" for="job-arrangement">{{ 'Work arrangement' | t }}</label>
          <select
            id="job-arrangement"
            (change)="set('arrangement', $any($event.target).value)"
            [class]="chip(filters().arrangement)"
          >
            <option value="" [selected]="!filters().arrangement">{{ 'Any arrangement' | t }}</option>
            @for (option of arrangements; track option.value) {
              <option [value]="option.value" [selected]="filters().arrangement === option.value">{{ option.label | t }}</option>
            }
          </select>
          <label class="sr-only" for="job-type">{{ 'Job type' | t }}</label>
          <select
            id="job-type"
            (change)="set('type', $any($event.target).value)"
            [class]="chip(filters().type)"
          >
            <option value="" [selected]="!filters().type">{{ 'Any job type' | t }}</option>
            @for (option of employmentTypes; track option.value) {
              <option [value]="option.value" [selected]="filters().type === option.value">{{ option.label | t }}</option>
            }
          </select>
          </div>
          <div class="flex w-full min-w-0 items-center gap-2 sm:contents">
          <label class="sr-only" for="job-category">{{ 'Category' | t }}</label>
          <select
            id="job-category"
            (change)="set('category', $any($event.target).value)"
            [class]="chip(filters().category)"
          >
            <option value="" [selected]="!filters().category">{{ 'Any category' | t }}</option>
            @for (category of store.categories(); track category) {
              <option [value]="category" [selected]="filters().category === category">{{ category }}</option>
            }
          </select>
          <a
            routerLink="/jobs/my"
            class="ml-auto inline-flex h-8 shrink-0 items-center gap-1 rounded-full text-sm font-medium text-brand hover:bg-brand/10 sm:order-last sm:px-2.5"
          >
            <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">bookmark_border</mat-icon>
            {{ 'Saved jobs and alerts' | t }}
          </a>
          </div>
          @if (anyFilter()) {
            <button
              type="button"
              (click)="clear()"
              class="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            >
              <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">close</mat-icon>
              {{ 'Clear all' | t }}
            </button>
          }
        </div>
      </div>
      </div>

      <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        @if (store.loading() && (!store.jobs().length || store.jobsCountry() !== country())) {
          <p class="py-16 text-center text-sm text-gray-500">{{ 'Loading jobs…' | t }}</p>
        } @else if (store.error()) {
          <div class="rounded-xl border border-red-200 bg-white p-6 text-center text-sm text-red-700" role="alert">
            {{ store.error() }}
            <button type="button" (click)="reload()" class="ml-2 font-semibold underline">{{ 'Try again' | t }}</button>
          </div>
        } @else {
          <p class="mb-3 text-sm text-gray-600" aria-live="polite">
            <strong class="text-navy">{{ results().length }}</strong>
            {{ (results().length === 1 ? 'job' : 'jobs') | t }}{{ (anyFilter() ? ' match your search' : ' open now') | t }}
            @if (anyFilter()) {
              · <a routerLink="/jobs/my" class="font-medium text-brand hover:underline">{{ 'Set a job alert' | t }}</a>
            }
          </p>

          @if (!results().length && !anyFilter() && !store.filteredJobs().length) {
            <!-- No jobs at all in the visitor's country (for example Cameroon, while the board starts there). -->
            <section class="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <h2 class="text-base font-bold text-navy">{{ 'No jobs in {country} yet' | t: { country: countryName() } }}</h2>
              <p class="mt-1 text-sm text-gray-600">{{ 'Jobs in {country} will appear here as soon as they are posted. Set a job alert to hear about them.' | t: { country: countryName() } }}</p>
              <div class="mt-4 flex justify-center">
                <a routerLink="/jobs/my" class="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
                  {{ 'Set a job alert' | t }}
                </a>
              </div>
            </section>
          } @else if (!results().length) {
            <section class="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <h2 class="text-base font-bold text-navy">{{ 'No jobs match yet' | t }}</h2>
              <p class="mt-1 text-sm text-gray-600">{{ 'Try fewer words or another location, or set a job alert to hear when one is posted.' | t }}</p>
              <div class="mt-4 flex justify-center gap-2">
                <button type="button" (click)="clear()" class="h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:border-brand">
                  {{ 'Clear search' | t }}
                </button>
                <a routerLink="/jobs/my" class="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
                  {{ 'Set a job alert' | t }}
                </a>
              </div>
            </section>
          } @else {
            <zb-filter-chips [shown]="results().length" [total]="store.filteredJobs().length" />
            @if (view() === 'list') {
              <!-- List: one compact row per job -->
              <ul class="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                @for (job of shown(); track job.id) {
                  <li class="flex items-center gap-2 px-3 py-2.5 transition hover:bg-gray-50 sm:px-4">
                    <a [routerLink]="['/jobs', job.id]" class="min-w-0 flex-1">
                      <span class="flex min-w-0 items-center gap-1.5">
                        <span class="truncate text-sm font-semibold text-navy sm:text-[15px]">{{ job.title }}</span>
                        @if (job.featured) {
                          <span class="shrink-0 rounded-full bg-brand/10 px-1.5 py-px text-[11px] font-semibold text-brand">{{ 'Featured' | t }}</span>
                        }
                        @if (isNew(job)) {
                          <span class="shrink-0 rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-semibold text-amber-800">{{ 'New' | t }}</span>
                        }
                      </span>
                      <span class="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs text-gray-600 sm:text-[13px]">
                        @if (job.organizationName) { <span [zbFilterValue]="{ field: 'company', fieldLabel: 'Company', value: job.organizationName }">{{ job.organizationName }}</span> · }
                        @if (place(job)) { <span [zbFilterValue]="{ field: 'place', fieldLabel: 'Location', value: place(job) }">{{ place(job) }}</span> · }
                        <span [zbFilterValue]="{ field: 'arrangement', fieldLabel: 'Work arrangement', value: job.workArrangement, valueLabel: arrangement(job) }">{{ arrangement(job) | t }}</span> ·
                        <span [zbFilterValue]="{ field: 'employment', fieldLabel: 'Employment type', value: job.employmentType, valueLabel: employment(job) }">{{ employment(job) | t }}</span>
                        @if (pay(job)) {
                          · <span class="font-medium text-gray-700">{{ pay(job) }}</span>
                        }
                      </span>
                    </a>
                    <span class="hidden shrink-0 text-xs text-gray-500 sm:block" [attr.title]="postedTitle(job)">{{ posted(job) }}</span>
                    <app-save-job-button [job]="job" [iconOnly]="true" />
                    <a
                      [routerLink]="['/jobs', job.id]"
                      class="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-brand sm:inline-flex"
                      [attr.aria-label]="'View {0}' | t: [job.title]"
                    >
                      <mat-icon aria-hidden="true">chevron_right</mat-icon>
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <!-- Cards: compact grid -->
              <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                @for (job of shown(); track job.id) {
                  <li>
                    <article class="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm transition hover:border-[#7ED6D1] hover:shadow-md">
                      <div class="flex flex-wrap items-center gap-1">
                        @if (job.featured) {
                          <span class="rounded-full bg-brand/10 px-1.5 py-px text-[11px] font-semibold text-brand">{{ 'Featured' | t }}</span>
                        }
                        @if (isNew(job)) {
                          <span class="rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-semibold text-amber-800">{{ 'New' | t }}</span>
                        }
                        <span class="rounded-full bg-gray-100 px-1.5 py-px text-[11px] font-medium text-gray-600" [zbFilterValue]="{ field: 'arrangement', fieldLabel: 'Work arrangement', value: job.workArrangement, valueLabel: arrangement(job) }">{{ arrangement(job) | t }}</span>
                        <span class="rounded-full bg-gray-100 px-1.5 py-px text-[11px] font-medium text-gray-600" [zbFilterValue]="{ field: 'employment', fieldLabel: 'Employment type', value: job.employmentType, valueLabel: employment(job) }">{{ employment(job) | t }}</span>
                      </div>
                      <h2 class="mt-1.5 line-clamp-2 text-[15px] font-bold leading-snug text-navy">
                        <a [routerLink]="['/jobs', job.id]" class="hover:text-brand">{{ job.title }}</a>
                      </h2>
                      <p class="mt-0.5 flex flex-wrap items-center gap-x-1 text-[13px] text-gray-600">
                        @if (job.organizationName) { <span [zbFilterValue]="{ field: 'company', fieldLabel: 'Company', value: job.organizationName }">{{ job.organizationName }}</span> }
                        @if (job.organizationName && place(job)) { · }
                        @if (place(job)) { <span [zbFilterValue]="{ field: 'place', fieldLabel: 'Location', value: place(job) }">{{ place(job) }}</span> }
                      </p>
                      @if (pay(job)) {
                        <p class="mt-0.5 text-[13px] font-medium text-gray-700">{{ pay(job) }}</p>
                      }
                      <div class="mt-auto flex items-center gap-1 pt-2">
                        <span class="mr-auto truncate text-xs text-gray-500" [attr.title]="postedTitle(job)">{{ posted(job) }}</span>
                        <app-save-job-button [job]="job" [iconOnly]="true" />
                        <a
                          [routerLink]="['/jobs', job.id]"
                          class="inline-flex h-9 items-center rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark"
                        >
                          {{ 'View' | t }}
                        </a>
                      </div>
                    </article>
                  </li>
                }
              </ul>
            }

            @if (results().length > shown().length) {
              <div class="mt-4 text-center">
                <button
                  type="button"
                  (click)="showMore()"
                  class="h-10 rounded-lg border border-gray-300 bg-white px-5 text-sm font-semibold text-gray-700 hover:border-brand hover:text-brand"
                >
                  {{ 'Show more ({0} left)' | t: [results().length - shown().length] }}
                </button>
              </div>
            }
          }
        }
        <p class="mt-8 text-center text-xs text-gray-500">
          {{ 'Free to use. Jobs are gathered from employers and job sites by the Zebron team; Apply opens the employer\\'s own site.' | t }}
        </p>
      </div>
    </main>
  `,
})
export class JobBoardComponent implements OnInit {
  protected readonly store = inject(JobStore);
  private readonly countryService = inject(CountryService);
  private readonly i18n = inject(I18nService);
  protected readonly country = this.countryService.country;
  protected readonly countryName = computed(() => {
    const country = this.countryService.current();
    return this.i18n.language() === 'fr' ? country.nameFr : country.name;
  });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly arrangements = Object.entries(ARRANGEMENT_LABELS).map(([value, label]) => ({ value, label }));
  protected readonly employmentTypes = Object.entries(EMPLOYMENT_LABELS).map(([value, label]) => ({ value, label }));

  protected readonly filters = signal<BoardFilters>(EMPTY);
  private readonly limit = signal(PAGE_SIZE);
  private typingTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * List or card view, remembered on this device. The server draws the list,
   * so the first drawing in the browser must too; the saved choice follows at once.
   */
  protected readonly view = signal<'list' | 'cards'>('list');
  private readonly useSavedView = afterNextRender(() => this.view.set(this.savedView()));

  protected readonly viewOptions: (PageViewOption & { value: 'list' | 'cards' })[] = [
    { value: 'list', label: 'List', icon: 'view_list' },
    { value: 'cards', label: 'Cards', icon: 'grid_view' },
  ];

  // Phones and tablets: also in the bottom bar's ⋯ menu, as on the other pages with views.
  private readonly offerViews = inject(PageViewOptionsService).offer({
    options: this.viewOptions,
    value: this.view,
    select: (value) => this.setView(value === 'cards' ? 'cards' : 'list'),
  });

  protected setView(view: 'list' | 'cards'): void {
    this.view.set(view);
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      // Storage can be unavailable (private mode, SSR): the choice lasts this visit.
    }
  }

  private savedView(): 'list' | 'cards' {
    try {
      return localStorage.getItem(VIEW_KEY) === 'cards' ? 'cards' : 'list';
    } catch {
      return 'list';
    }
  }

  /** Phones: keyword search opened with the search icon (always open while it has words). */
  private readonly keywordsOpen = signal(false);
  protected readonly searchOpen = computed(() => this.keywordsOpen() || this.filters().q.trim() !== '');

  protected readonly anyFilter = computed(() => Object.values(this.filters()).some((value) => value.trim() !== ''));

  /** Featured first, then newest. */
  protected readonly results = computed(() =>
    // Show matching / Filter out (the values' filter buttons).
    this.listFilter.apply([...this.store.filteredJobs()], (job, field) => this.jobField(job, field)).sort(
      (a, b) => Number(b.featured === true) - Number(a.featured === true) || this.postedMillis(b) - this.postedMillis(a),
    ),
  );

  // ---------- Show matching / Filter out (shared/list-filter) ----------
  protected readonly listFilter = inject(ListFilter);

  private jobField(job: Job, field: string): unknown {
    switch (field) {
      case 'company':
        return job.organizationName;
      case 'place':
        return this.place(job);
      case 'arrangement':
        return job.workArrangement;
      case 'employment':
        return job.employmentType;
      default:
        return '';
    }
  }

  protected readonly shown = computed(() => this.results().slice(0, this.limit()));

  ngOnInit(): void {
    // The address is the source of truth for the filters.
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const next: BoardFilters = {
        q: params.get('q') ?? '',
        location: params.get('location') ?? '',
        category: params.get('category') ?? '',
        type: params.get('type') ?? '',
        arrangement: params.get('arrangement') ?? '',
      };
      this.filters.set(next);
      this.limit.set(PAGE_SIZE);
      this.store.setSearchTerm(next.q);
      this.store.setLocation(next.location);
      this.store.setCategory(next.category);
      this.store.setEmploymentType(next.type);
      this.store.setWorkArrangement(next.arrangement);
    });

    this.loadFor(this.countryService.country());
  }

  /** The list holds one country's jobs: another country chosen in the header needs its own. */
  private readonly followCountry = effect(() => {
    const country = this.countryService.country();
    untracked(() => this.loadFor(country));
  });

  private askedFor: CountryCode | null = null;

  private loadFor(country: CountryCode): void {
    if (this.askedFor === country) return;
    this.askedFor = country;
    if (this.store.jobsCountry() !== country) void this.store.loadActiveJobs();
  }

  /** A filter as a pill: tinted when it is set. */
  protected chip(value: string): string {
    return (
      'h-8 min-w-0 cursor-pointer truncate rounded-full border py-0 pl-3 pr-8 text-sm max-sm:supports-[appearance:base-select]:px-2.5 focus:outline-none focus:ring-2 focus:ring-brand/40 ' +
      (value ? 'border-brand bg-brand/10 font-medium text-brand' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400')
    );
  }

  protected toggleSearch(input: HTMLInputElement): void {
    if (this.searchOpen()) {
      // Closing clears the words, so the field can hide.
      this.keywordsOpen.set(false);
      if (this.filters().q) {
        this.type('q', '');
        input.value = '';
      }
      return;
    }
    this.keywordsOpen.set(true);
    setTimeout(() => input.focus());
  }

  protected reload(): void {
    void this.store.loadActiveJobs();
  }

  /** Text boxes: update the address after a short pause in typing. */
  protected type(key: 'q' | 'location', value: string): void {
    this.filters.update((current) => ({ ...current, [key]: value }));
    if (this.typingTimer) {
      clearTimeout(this.typingTimer);
    }
    this.typingTimer = setTimeout(() => this.set(key, value), 300);
  }

  protected set(key: keyof BoardFilters, value: string): void {
    const next = { ...this.filters(), [key]: value };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.toParams(next),
      replaceUrl: true,
    });
  }

  protected clear(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  protected showMore(): void {
    this.limit.update((value) => value + PAGE_SIZE);
  }

  /** Employer · place, and in the list view also arrangement · job type. */
  protected meta(job: Job, withKind: boolean): string {
    return [job.organizationName, this.place(job), ...(withKind ? [this.arrangement(job), this.employment(job)] : [])]
      .filter(Boolean)
      .join(' · ');
  }

  protected employment(job: Job): string {
    return EMPLOYMENT_LABELS[job.employmentType] ?? job.employmentType;
  }

  protected arrangement(job: Job): string {
    return ARRANGEMENT_LABELS[job.workArrangement] ?? job.workArrangement;
  }

  protected place(job: Job): string {
    const location = job.location;
    if (!location) {
      return '';
    }
    return [location.city, location.state].filter(Boolean).join(', ') || location.country || '';
  }

  protected pay(job: Job): string {
    const pay = job.compensation;
    if (!pay || (pay.min == null && pay.max == null)) {
      return '';
    }
    const money = (value: number) =>
      new Intl.NumberFormat('en-US', { style: 'currency', currency: pay.currency || 'USD', maximumFractionDigits: 0 }).format(value);
    const range =
      pay.min != null && pay.max != null && pay.min !== pay.max
        ? `${money(pay.min)} to ${money(pay.max)}`
        : money((pay.min ?? pay.max) as number);
    return `${range}${pay.period === 'hour' ? ' an hour' : pay.period === 'month' ? ' a month' : pay.period === 'year' ? ' a year' : ''}`;
  }

  /** "Posted today", "Posted 3 days ago", or the date for older listings. */
  protected posted(job: Job): string {
    const millis = this.postedMillis(job);
    if (!millis) {
      return '';
    }
    const days = Math.floor((this.startOfToday() - this.startOfDay(millis)) / DAY_MS);
    if (days <= 0) {
      return 'Posted today';
    }
    if (days === 1) {
      return 'Posted yesterday';
    }
    if (days < 30) {
      return `Posted ${days} days ago`;
    }
    return `Posted ${new Date(millis).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  }

  /** Full date for the tooltip. */
  protected postedTitle(job: Job): string | null {
    const millis = this.postedMillis(job);
    return millis ? new Date(millis).toLocaleDateString('en-US', { dateStyle: 'long' }) : null;
  }

  private startOfDay(millis: number): number {
    const date = new Date(millis);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  }

  private startOfToday(): number {
    return this.startOfDay(Date.now());
  }

  /** Posted in the last 7 days. */
  protected isNew(job: Job): boolean {
    return Date.now() - this.postedMillis(job) < 7 * 24 * 60 * 60 * 1000;
  }

  private postedMillis(job: Job): number {
    return job.postedAt?.toMillis() ?? job.createdAt?.toMillis() ?? 0;
  }

  private toParams(filters: BoardFilters): Params {
    return Object.fromEntries(
      Object.entries(filters)
        .map(([key, value]) => [key, value.trim()])
        .filter(([, value]) => value !== ''),
    );
  }
}
