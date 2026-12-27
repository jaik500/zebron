import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageTitleService } from '../../core/services/page-title.service';
import { SiteSearchKind, SiteSearchResult, SiteSearchService } from './site-search.service';

interface KindInfo {
  label: string;
  plural: string;
  icon: string;
  tone: string;
}

const KINDS: Record<SiteSearchKind, KindInfo> = {
  tool: { label: 'Tool', plural: 'Tools and pages', icon: 'apps', tone: 'bg-amber-50 text-amber-700' },
  story: { label: 'Story', plural: 'Stories for children', icon: 'menu_book', tone: 'bg-orange-50 text-orange-700' },
  resource: { label: 'Resource', plural: 'Resources', icon: 'volunteer_activism', tone: 'bg-teal-50 text-brand' },
  bootcamp: { label: 'Bootcamp', plural: 'Bootcamps', icon: 'rocket_launch', tone: 'bg-sky-50 text-sky-700' },
  course: { label: 'Course', plural: 'Courses', icon: 'school', tone: 'bg-indigo-50 text-indigo-700' },
  blog: { label: 'Blog post', plural: 'Blog posts', icon: 'article', tone: 'bg-rose-50 text-rose-700' },
  help: { label: 'Help article', plural: 'Help articles', icon: 'help', tone: 'bg-slate-100 text-slate-700' },
};

const KIND_ORDER: SiteSearchKind[] = ['tool', 'story', 'resource', 'bootcamp', 'course', 'blog', 'help'];

/**
 * /search?q=… : search everything on the public side of Zebron (tools,
 * stories, resources, bootcamps, courses, blog posts and help articles), as the
 * visitor's role allows. The home page search opens it.
 */
@Component({
  selector: 'app-site-search',
  // Below the fixed global header, like every page (mt-16).
  host: { class: 'block mt-16' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <main class="min-h-screen bg-slate-50">
      <section class="bg-navy px-4 pb-8 pt-10 text-white sm:px-6">
        <div class="mx-auto max-w-4xl">
          <h1 class="text-2xl font-bold sm:text-3xl">{{ 'Search Zebron' | t }}</h1>
          <p class="mt-2 text-white/80">{{ 'Resources, bootcamps, courses, blog posts, free tools and help, in one search.' | t }}</p>
          <form role="search" (submit)="submit($event, box.value)" class="mt-5 flex items-center gap-2 rounded-2xl bg-white p-1.5 shadow-lg">
            <mat-icon aria-hidden="true" class="ml-2 shrink-0 !h-5 !w-5 !text-[20px] text-gray-400">search</mat-icon>
            <label for="site-search" class="sr-only">{{ 'Search Zebron' | t }}</label>
            <input
              #box
              id="site-search"
              type="search"
              autocomplete="off"
              [value]="query()"
              [placeholder]="'Try “Messi”, “rent help” or “tax calculator”' | t"
              class="min-w-0 flex-1 bg-transparent py-2 text-base text-navy placeholder:text-gray-400 focus:outline-none"
            />
            <button type="submit" class="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand">
              {{ 'Search' | t }}
            </button>
          </form>
        </div>
      </section>

      <div class="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        @if (!query()) {
          <p class="text-slate-600">{{ 'Type what you are looking for above.' | t }}</p>
        } @else if (loading()) {
          <p class="flex items-center gap-2 text-slate-600" role="status">
            <mat-icon class="animate-spin" aria-hidden="true">progress_activity</mat-icon>
            {{ 'Searching…' | t }}
          </p>
        } @else {
          <p class="text-sm text-slate-600" role="status" aria-live="polite">
            {{ results().length }} {{ (results().length === 1 ? 'result for' : 'results for') | t }} “{{ query() }}”
          </p>

          @if (results().length) {
            <div class="mt-3 flex flex-wrap gap-2" role="group" [attr.aria-label]="'Show' | t">
              <button type="button" (click)="filter.set(null)" [attr.aria-pressed]="filter() === null"
                class="min-h-9 rounded-full border px-3 text-sm font-semibold"
                [class]="filter() === null ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'">
                {{ 'All' | t }} ({{ results().length }})
              </button>
              @for (group of groups(); track group.kind) {
                <button type="button" (click)="filter.set(group.kind)" [attr.aria-pressed]="filter() === group.kind"
                  class="min-h-9 rounded-full border px-3 text-sm font-semibold"
                  [class]="filter() === group.kind ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'">
                  {{ kinds[group.kind].plural | t }} ({{ group.items.length }})
                </button>
              }
            </div>

            <ol class="mt-4 space-y-3">
              @for (result of shown(); track result.route) {
                <li>
                  <a [routerLink]="result.route" class="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg {{ kinds[result.kind].tone }}">
                      <mat-icon aria-hidden="true">{{ kinds[result.kind].icon }}</mat-icon>
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ kinds[result.kind].label | t }}</span>
                      @if (result.note) {
                        <span class="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{{ result.note | t }}</span>
                      }
                      <span class="mt-0.5 block font-semibold text-navy">{{ result.title }}</span>
                      @if (result.snippet) {
                        <span class="mt-1 block text-sm text-slate-600">{{ result.snippet }}</span>
                      } @else if (result.summary) {
                        <span class="mt-1 line-clamp-2 block text-sm text-slate-600">{{ result.summary }}</span>
                      }
                    </span>
                  </a>
                </li>
              }
            </ol>
          } @else {
            <div class="mt-4 rounded-xl border border-slate-200 bg-white p-6 text-slate-700">
              <p class="font-semibold">{{ 'Nothing matched every word.' | t }}</p>
              <p class="mt-1 text-sm">{{ 'Try fewer or different words.' | t }}</p>
            </div>
          }

          <div class="mt-6 flex flex-wrap gap-3 text-sm">
            <a routerLink="/jobs" [queryParams]="{ q: query() }" class="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 font-semibold text-slate-700 hover:border-brand">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[18px]">work</mat-icon>
              {{ 'Search jobs for' | t }} “{{ query() }}”
            </a>
            <a routerLink="/resources" [queryParams]="{ q: query(), all: '1' }" class="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 font-semibold text-slate-700 hover:border-brand">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[18px]">tune</mat-icon>
              {{ 'Filter resources by place and type' | t }}
            </a>
          </div>
        }
      </div>
    </main>
  `,
})
export class SiteSearchComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly searchService = inject(SiteSearchService);

  protected readonly kinds = KINDS;
  protected readonly query = signal('');
  protected readonly loading = signal(false);
  protected readonly results = signal<SiteSearchResult[]>([]);
  protected readonly filter = signal<SiteSearchKind | null>(null);

  protected readonly groups = computed(() =>
    KIND_ORDER.map((kind) => ({ kind, items: this.results().filter((result) => result.kind === kind) })).filter((group) => group.items.length),
  );
  protected readonly shown = computed(() => {
    const kind = this.filter();
    return kind ? this.results().filter((result) => result.kind === kind) : this.results();
  });

  private searchId = 0;

  constructor() {
    inject(PageTitleService).setDocumentTitle('Search');
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      void this.run((params.get('q') ?? '').trim());
    });
  }

  protected submit(event: Event, text: string): void {
    event.preventDefault();
    const q = text.trim();
    void this.router.navigate(['/search'], { queryParams: q ? { q } : {} });
  }

  private async run(query: string): Promise<void> {
    const id = ++this.searchId;
    this.query.set(query);
    this.filter.set(null);
    if (!query) {
      this.results.set([]);
      return;
    }
    this.loading.set(true);
    try {
      const results = await this.searchService.search(query);
      if (id === this.searchId) {
        this.results.set(results);
      }
    } finally {
      if (id === this.searchId) {
        this.loading.set(false);
      }
    }
  }
}
