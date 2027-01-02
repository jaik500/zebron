import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { KnowledgeArticle } from '../../core/models/knowledge-article.model';
import { AuthService } from '../../core/services/auth.service';
import { PageTitleService } from '../../core/services/page-title.service';
import { PUBLIC_KNOWLEDGE_TYPE_LABELS, PublicKnowledgeService } from './public-knowledge.service';
import { PageViewOptionsService } from '../../shared/page-view/page-view-options.service';

type KnowledgeView = 'cards' | 'list';
const VIEW_KEY = 'zebron:knowledge-view';

/**
 * Public Knowledge Center (/knowledge): Zebron's published guides,
 * how-tos, troubleshooting and FAQs, for everyone.
 *
 * Cards or List view: buttons above the articles on computers, the bottom
 * bar's ⋯ menu on phones and tablets (PageViewOptionsService). The choice
 * is remembered on this device.
 */
@Component({
  selector: 'app-public-knowledge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <section class="relative overflow-hidden bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
      <div class="relative mx-auto max-w-7xl px-2 pb-1.5 pt-[4.375rem] sm:px-6 sm:pb-2 sm:pt-[4.5rem] lg:px-8">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div class="flex min-w-0 items-center justify-between gap-3">
            <h1 class="text-xl font-bold tracking-tight sm:text-2xl">{{ 'Find articles, guides and answers' | t }}</h1>
            <!-- Phones and tablets: the search box opens from this icon (computers always show it). -->
            <button
              type="button"
              (click)="toggleSearch()"
              class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/90 transition hover:bg-always-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 lg:hidden"
              [attr.aria-label]="(searchOpen() ? 'Close search' : 'Search articles') | t"
              [attr.aria-expanded]="searchOpen()"
              aria-controls="knowledge-search"
            >
              <mat-icon aria-hidden="true">{{ searchOpen() ? 'close' : 'search' }}</mat-icon>
            </button>
          </div>
          <div id="knowledge-search" class="relative w-full shrink-0 lg:w-[26rem]" [class.max-lg:hidden]="!searchOpen()">
            <mat-icon class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 !text-slate-400" aria-hidden="true">search</mat-icon>
            <input
              #box
              type="search"
              (keydown.escape)="closeSearch()"
              class="h-10 w-full rounded-lg border-0 bg-white pl-10 pr-3 text-sm text-slate-900 shadow outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-[#89D7B7]/50"
              [placeholder]="'Search articles' | t"
              [attr.aria-label]="'Search articles' | t"
              [value]="search()"
              (input)="search.set(box.value)"
            />
          </div>
        </div>

        @if (categories().length) {
          <!--
            Mobile: one line of chips, most popular first; chips that don't
            fit wrap onto a hidden second line. "More" shows them all.
            Desktop: every category, alphabetical.
          -->
          <div class="mt-1 flex items-start gap-1.5 sm:mt-2">
            <nav
              [class]="'flex min-w-0 flex-1 flex-wrap gap-1.5' + (showAllCategories() ? '' : ' max-sm:h-[26px] max-sm:overflow-hidden')"
              [attr.aria-label]="'Categories' | t"
            >
              <button
                type="button"
                (click)="category.set('')"
                [class]="chipClass(!category())"
              >
                {{ 'All' | t }}
              </button>
              @for (item of categories(); track item) {
                <button
                  type="button"
                  (click)="category.set(item)"
                  [style.--rank]="rankOf(item)"
                  [class]="chipClass(category() === item) + ' max-sm:[order:var(--rank)]'"
                >
                  {{ item | t }}
                </button>
              }
            </nav>
            @if (categories().length > 2) {
              <button
                type="button"
                (click)="showAllCategories.set(!showAllCategories())"
                [attr.aria-expanded]="showAllCategories()"
                class="inline-flex shrink-0 items-center rounded-full border border-white/40 px-2.5 py-1 text-xs leading-4 text-white hover:bg-always-white/15 sm:hidden"
              >
                {{ (showAllCategories() ? 'Less' : 'More') | t }}
              </button>
            }
          </div>
        } @else if (loading()) {
          <!-- Keeps the place of the categories, so the page does not move down when they come. -->
          <div class="mt-1 h-[26px] sm:mt-2" aria-hidden="true"></div>
        }
      </div>
    </section>

    <div class="bg-slate-50">
      <div class="mx-auto max-w-7xl px-2 pb-8 pt-2 sm:px-6 sm:pt-3 lg:px-8">
        @if (loading()) {
          <!-- Grey cards fill the screen until the articles come, so nothing below jumps (layout shift). -->
          <p class="mb-2 text-sm text-slate-500 sm:mb-3" role="status">{{ 'Loading articles…' | t }}</p>
          <div [class]="view() === 'list' ? 'grid gap-2' : 'grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3'" aria-hidden="true">
            @for (card of placeholders; track card) {
              <div class="rounded-2xl border border-slate-200 bg-white" [class]="view() === 'list' ? 'h-[4.5rem]' : 'h-44'">
                <div class="m-4 h-4 w-1/3 rounded bg-slate-200"></div>
                @if (view() === 'cards') {
                  <div class="mx-4 mt-5 h-5 w-3/4 rounded bg-slate-200"></div>
                  <div class="mx-4 mt-4 h-12 rounded bg-slate-100"></div>
                }
              </div>
            }
          </div>
        } @else if (filtered().length === 0) {
          <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <mat-icon class="!text-slate-400" aria-hidden="true">search_off</mat-icon>
            <p class="mt-2 font-semibold text-slate-900">
              {{ (articles().length ? 'No articles match your search.' : 'No articles have been published yet.') | t }}
            </p>
            @if (!signedIn()) {
              <p class="mt-1 text-sm text-slate-500">
                <a routerLink="/login" class="font-semibold text-brand hover:underline">{{ 'Sign in' | t }}</a>
                {{ 'to see more articles.' | t }}
              </p>
            }
          </div>
        } @else {
          <div class="mb-2 flex items-center justify-between gap-3 sm:mb-3">
            <p class="text-sm text-slate-500">{{ '{0} articles' | t: [filtered().length] }}</p>
            <!-- Computers: Cards / List here. Phones and tablets: the bottom bar's ⋯ menu. -->
            <div class="hidden rounded-lg bg-slate-200/70 p-0.5 lg:inline-flex" role="radiogroup" [attr.aria-label]="'View' | t">
              @for (option of viewOptions; track option.value) {
                <button
                  type="button"
                  role="radio"
                  [attr.aria-checked]="view() === option.value"
                  (click)="setView(option.value)"
                  [class]="view() === option.value
                    ? 'inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 shadow-sm'
                    : 'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-sm font-medium text-slate-600 hover:text-slate-900'"
                >
                  <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">{{ option.icon }}</mat-icon>
                  {{ option.label | t }}
                </button>
              }
            </div>
          </div>
          @if (view() === 'list') {
            <ul class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              @for (article of filtered(); track article.id) {
                <li>
                  <a
                    [routerLink]="['/knowledge', article.id]"
                    class="group flex min-w-0 items-center gap-2 px-3 py-3 transition sm:gap-3 sm:px-4 hover:bg-brand-faint focus:outline-none focus-visible:bg-brand-faint"
                  >
                    <span class="min-w-0 flex-1">
                      <span class="block break-words text-[15px] font-semibold text-navy group-hover:text-brand">{{ article.title }}</span>
                      @if (article.summary) {
                        <span class="mt-0.5 hidden truncate text-sm text-slate-600 sm:block">{{ article.summary }}</span>
                      }
                      <span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span class="font-medium text-brand-dark">{{ typeLabel(article) | t }}</span>
                        @if (article.category) {
                          <span aria-hidden="true">·</span>
                          <span>{{ article.category | t }}</span>
                        }
                        <span aria-hidden="true">·</span>
                        <span>{{ (article.updatedAt | date: 'mediumDate') }}</span>
                      </span>
                    </span>
                    <mat-icon class="shrink-0 !text-slate-300 group-hover:!text-brand" aria-hidden="true">chevron_right</mat-icon>
                  </a>
                </li>
              }
            </ul>
          } @else {
          <div class="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            @for (article of filtered(); track article.id) {
              <a
                [routerLink]="['/knowledge', article.id]"
                class="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition sm:p-5 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md"
              >
                <div class="flex flex-wrap items-center gap-1.5 text-xs">
                  <span class="rounded-full bg-brand/10 px-2 py-0.5 font-medium text-brand-dark">{{ typeLabel(article) | t }}</span>
                  @if (article.category) {
                    <span class="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{{ article.category | t }}</span>
                  }
                </div>
                <h2 class="mt-3 text-lg font-bold text-navy group-hover:text-brand">{{ article.title }}</h2>
                @if (article.summary) {
                  <p class="mt-1.5 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">{{ article.summary }}</p>
                }
                <p class="mt-4 text-xs text-slate-400">{{ 'Updated {0}' | t: [(article.updatedAt | date: 'mediumDate')] }}</p>
              </a>
            }
          </div>
          }
        }

        @if (!loading() && !signedIn()) {
          <p class="mt-8 text-center text-sm text-slate-500">
            {{ 'Members of an organization on Zebron also have their organization\\u0027s own Knowledge Center in the Partner Portal.' | t }}
          </p>
        }
      </div>
    </div>
  `,
})
export class PublicKnowledgeComponent {
  private readonly knowledge = inject(PublicKnowledgeService);
  private readonly auth = inject(AuthService);
  private readonly pageTitle = inject(PageTitleService);

  protected readonly articles = signal<KnowledgeArticle[]>([]);
  protected readonly loading = signal(true);
  /** Grey cards while loading: enough to fill a phone and a computer screen. */
  protected readonly placeholders = Array.from({ length: 12 }, (_, index) => index);
  protected readonly search = signal('');

  // ---------- Search box on phones and tablets ----------
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('box');
  /** Opened with the search icon; always open while it holds words. */
  private readonly searchToggled = signal(false);
  protected readonly searchOpen = computed(() => this.searchToggled() || this.search().trim() !== '');

  protected toggleSearch(): void {
    if (this.searchOpen()) {
      this.closeSearch();
      return;
    }
    this.searchToggled.set(true);
    // Show the box and put the cursor in it right away, still inside the tap,
    // so phones (iPhone too) open the keyboard. Angular's class binding then
    // agrees with what was done here.
    const box = this.searchBox()?.nativeElement;
    box?.parentElement?.classList.remove('max-lg:hidden');
    box?.focus();
  }

  /** Close: clears the words too, so every article shows again. */
  protected closeSearch(): void {
    this.search.set('');
    this.searchToggled.set(false);
  }
  protected readonly category = signal('');

  protected readonly signedIn = computed(() => !!this.auth.firebaseUser());

  // ---------- Cards / List ----------
  protected readonly viewOptions: { value: KnowledgeView; label: string; icon: string }[] = [
    { value: 'cards', label: 'Cards', icon: 'grid_view' },
    { value: 'list', label: 'List', icon: 'view_list' },
  ];
  protected readonly view = signal<KnowledgeView>(readView());

  protected setView(value: string): void {
    const view: KnowledgeView = value === 'list' ? 'list' : 'cards';
    this.view.set(view);
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      // Private mode or storage off: the choice lasts for this visit.
    }
  }

  /** Mobile: show every category chip instead of one line. */
  protected readonly showAllCategories = signal(false);

  /**
   * Mobile order of the category chips: the selected category first,
   * then by number of articles (most popular), then alphabetical.
   */
  private readonly categoryRanks = computed(() => {
    const counts = new Map<string, number>();
    for (const article of this.articles()) {
      if (article.category) {
        counts.set(article.category, (counts.get(article.category) ?? 0) + 1);
      }
    }
    const selected = this.category();
    const ordered = [...counts.keys()].sort((a, b) =>
      (b === selected ? 1 : 0) - (a === selected ? 1 : 0) ||
      (counts.get(b) ?? 0) - (counts.get(a) ?? 0) ||
      a.localeCompare(b),
    );
    return new Map(ordered.map((category, index) => [category, index + 1]));
  });

  protected readonly categories = computed(() =>
    [...new Set(this.articles().map((article) => article.category).filter(Boolean))].sort(),
  );

  protected readonly filtered = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const category = this.category();
    return this.articles().filter((article) => {
      if (category && article.category !== category) {
        return false;
      }
      const text = [article.title, article.summary, article.category, article.content, ...article.tags]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return words.every((word) => text.includes(word));
    });
  });

  constructor() {
    this.pageTitle.setTitle('Knowledge Center');

    // Phones and tablets: Cards / List in the bottom bar's ⋯ menu.
    inject(PageViewOptionsService).offer({
      options: this.viewOptions,
      value: this.view,
      select: (value) => this.setView(value),
    });

    // Load once sign-in is known, and again if it changes.
    effect(() => {
      if (this.auth.isLoading()) {
        return;
      }
      const signedIn = this.signedIn();
      untracked(() => void this.load(signedIn));
    });
  }

  private async load(signedIn: boolean): Promise<void> {
    this.loading.set(true);
    try {
      this.articles.set(await this.knowledge.list(signedIn));
    } catch (error) {
      console.info('[Knowledge Center] Articles not available.', error);
      this.articles.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  protected rankOf(category: string): number {
    return this.categoryRanks().get(category) ?? 999;
  }

  protected chipClass(active: boolean): string {
    return active
      ? 'shrink-0 rounded-full border border-card bg-white px-2.5 py-1 text-xs font-semibold leading-4 text-brand-dark'
      : 'shrink-0 rounded-full border border-white/30 bg-always-white/10 px-2.5 py-1 text-xs leading-4 text-white hover:bg-always-white/20';
  }

  protected typeLabel(article: KnowledgeArticle): string {
    return PUBLIC_KNOWLEDGE_TYPE_LABELS[article.contentType] ?? article.contentType;
  }
}

/** The view chosen on this device (cards when none, or outside a browser). */
function readView(): KnowledgeView {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'cards';
  } catch {
    return 'cards';
  }
}
