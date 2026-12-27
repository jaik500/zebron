import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { CountryService } from '../../core/country/country.service';
import { LocalizationService } from '../../core/services/localization.service';
import { SeoService } from '../../core/services/seo.service';
import { kidsLanguage } from '../kids/kids-games';
import { BOOKLETS, STORIES, StoriesArea, shelfPath, storyPath } from './stories';
import { STORIES_CONTENT } from './stories-content';
import { filterStories } from './stories-filter';
import { storiesText } from './stories.i18n';

/** The shelf of Zebron Stories: /stories (site language) and /cm/histoires (French first). */
@Component({
  selector: 'app-stories-shelf',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mt-16 min-h-[70vh] bg-amber-50" [attr.lang]="language()">
      <header class="bg-navy text-white">
        <div class="zb-page py-2.5 sm:py-3">
          <div class="flex items-center gap-2 sm:gap-3">
            <h1 class="text-xl font-black leading-tight sm:text-2xl" [class]="searching() ? 'max-sm:sr-only' : ''">{{ t().title }}</h1>
            <!-- On a phone the line has no room for the box: the magnifier opens it over the title. -->
            <button
              #openSearch
              type="button"
              (click)="startSearch()"
              class="ml-auto h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 text-white hover:bg-always-white/10 sm:hidden"
              [class]="searching() ? 'hidden' : 'inline-flex'"
              [attr.aria-label]="t().search"
              aria-expanded="false"
              data-testid="stories-search-open"
            >
              <mat-icon aria-hidden="true">search</mat-icon>
            </button>
            <form
              role="search"
              (submit)="$event.preventDefault(); box.blur()"
              class="relative min-w-0 flex-1 sm:ml-auto sm:block sm:max-w-72"
              [class.hidden]="!searching()"
            >
              <mat-icon aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-white/85">search</mat-icon>
              <input
                #box
                type="text"
                inputmode="search"
                enterkeyhint="search"
                autocomplete="off"
                maxlength="60"
                [value]="query()"
                (input)="query.set(box.value)"
                (keydown.escape)="endSearch()"
                [placeholder]="t().search"
                [attr.aria-label]="t().search"
                class="h-11 w-full rounded-full border border-white/25 bg-always-white/10 pl-10 pr-11 text-base text-white placeholder:text-white/75 focus:border-white focus:outline-none focus:ring-1 focus:ring-white"
                data-testid="stories-search"
              />
              <button
                type="button"
                (click)="endSearch()"
                class="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-always-white/10"
                [class]="query() ? '' : 'sm:hidden'"
                [attr.aria-label]="t().searchClose"
                data-testid="stories-search-close"
              >
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">close</mat-icon>
              </button>
            </form>
            <button
              type="button"
              (click)="switchLanguage()"
              class="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-4 text-sm font-semibold text-white transition hover:bg-always-white/10 max-sm:px-3"
              [attr.lang]="language() === 'fr' ? 'en' : 'fr'"
              [attr.aria-label]="t().otherLanguage"
              data-testid="stories-language"
            >
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">translate</mat-icon>
              <span class="sm:hidden">{{ t().otherLanguageShort }}</span>
              <span class="max-sm:hidden">{{ t().otherLanguage }}</span>
            </button>
          </div>
          <p class="mt-1 text-sm leading-snug text-white/85">{{ t().kidsText }} <strong class="text-white">{{ t().promises }}</strong></p>
        </div>
      </header>

      <div class="zb-page py-4 sm:py-6">
        <p class="sr-only" role="status">{{ query().trim() && stories().length ? found() : '' }}</p>
        @if (!stories().length) {
          <p class="rounded-3xl border border-slate-200 bg-white p-5 text-base text-slate-700" role="status" data-testid="stories-none">{{ t().noStory }}</p>
        }
        <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
          @for (story of stories(); track story.key) {
            <li class="flex">
              <a
                [routerLink]="story.link"
                class="group flex min-w-0 flex-1 flex-col rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand hover:shadow-md focus-visible:border-brand"
                data-testid="story-card"
              >
                <span class="flex items-center gap-4">
                  <span aria-hidden="true" class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-4xl">{{ story.emoji }}</span>
                  <span class="min-w-0">
                    <span class="block text-xl font-black leading-tight text-navy">{{ story.title }}</span>
                    <span class="mt-1 block text-sm text-slate-600">{{ story.place }}</span>
                  </span>
                </span>
                <span class="mt-3 flex-1 text-base leading-relaxed text-slate-700">{{ story.teaser }}</span>
                <span class="mt-4 flex items-center justify-between gap-3">
                  <span class="text-sm text-slate-600">{{ story.time }}</span>
                  <span class="inline-flex min-h-12 items-center gap-1 rounded-full bg-brand px-5 text-base font-bold text-white transition group-hover:bg-navy">
                    {{ t().read }}
                    <mat-icon aria-hidden="true">menu_book</mat-icon>
                  </span>
                </span>
              </a>
            </li>
          }
        </ul>

        <section class="mt-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="stories-booklet">
          <h2 id="stories-booklet" class="text-lg font-black text-navy">{{ t().bookletTitle }}</h2>
          <p class="mt-1 max-w-3xl text-base leading-relaxed text-slate-700">{{ t().bookletText }}</p>
          <ul class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2" role="list">
            @for (booklet of booklets(); track booklet.href) {
              <li class="flex">
                <a
                  [href]="booklet.href"
                  target="_blank"
                  rel="noopener"
                  class="flex min-w-0 flex-1 items-start gap-2 rounded-xl border border-slate-300 px-4 py-3 text-slate-700 transition hover:border-brand hover:text-brand"
                  data-testid="stories-booklet"
                >
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px]">picture_as_pdf</mat-icon>
                  <span class="min-w-0">
                    <span class="block text-sm font-semibold">{{ booklet.label }}</span>
                    @for (title of booklet.titles; track title) {
                      <span class="mt-0.5 block text-sm leading-snug text-slate-600">{{ title }}</span>
                    }
                  </span>
                </a>
              </li>
            }
          </ul>
          <h2 class="mt-6 text-lg font-black text-navy">{{ t().parentsTitle }}</h2>
          <p class="mt-1 max-w-3xl text-base leading-relaxed text-slate-700">{{ t().parentsText }}</p>
          <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">{{ t().about }}</p>
          <a [routerLink]="gamesPath" class="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">sports_esports</mat-icon>
            {{ t().games }}
          </a>
        </section>
      </div>
    </div>
  `,
})
export class StoriesShelfComponent {
  private readonly localization = inject(LocalizationService);
  private readonly seo = inject(SeoService);
  private readonly area: StoriesArea = inject(ActivatedRoute).snapshot.data['storiesArea'] === 'cm' ? 'cm' : 'stories';

  protected readonly gamesPath = this.area === 'cm' ? '/cm/jeux' : '/kids';
  protected readonly language = computed(() => kidsLanguage(this.localization.language()));
  protected readonly t = computed(() => storiesText(this.language()));
  protected readonly booklets = computed(() =>
    BOOKLETS.map((files, index) => ({
      href: files[this.language()],
      label: this.t().bookletLink.replace('{n}', String(index + 1)),
      titles: STORIES.filter((story) => story.booklet === index + 1).map((story) => story.titles[this.language()]),
    })),
  );
  protected readonly searching = signal(false);
  protected readonly query = signal('');
  protected readonly found = computed(() => this.t().found.replace('{n}', String(this.stories().length)));
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly openSearch = viewChild.required<ElementRef<HTMLButtonElement>>('openSearch');
  protected readonly stories = computed(() =>
    filterStories(STORIES, this.query(), this.language()).map((story) => {
      const { title, place } = STORIES_CONTENT[story.key][this.language()];
      return {
        key: story.key, emoji: story.emoji, title, place,
        link: storyPath(story, this.area),
        teaser: this.t().teasers[story.key],
        time: this.t().minutes.replace('{n}', String(story.minutes)),
      };
    }),
  );

  constructor() {
    if (this.area === 'cm') {
      // Like /cm: Cameroon and French for this visit, unless the person chose otherwise.
      inject(CountryService).useForVisit('CM');
      this.localization.useLanguageForVisit('fr');
    }
    effect(() => {
      const text = this.t();
      const path = shelfPath(this.area);
      this.seo.setPage({
        title: text.seoTitle,
        description: text.seoDescription,
        path,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: text.seoTitle,
          description: text.seoDescription,
          url: `https://zebron.org${path}`,
          inLanguage: this.language(),
          audience: { '@type': 'PeopleAudience', suggestedMinAge: 7, suggestedMaxAge: 12 },
          isAccessibleForFree: true,
        },
      });
    });
  }

  protected startSearch(): void {
    this.searching.set(true);
    // Once the box is shown.
    setTimeout(() => this.box().nativeElement.focus());
  }

  /** Empties the box; on a phone, closes it too. */
  protected endSearch(): void {
    const phone = this.searching();
    this.query.set('');
    this.searching.set(false);
    setTimeout(() => (phone ? this.openSearch() : this.box()).nativeElement.focus());
  }

  protected switchLanguage(): void {
    this.localization.chooseLanguage(this.language() === 'fr' ? 'en-US' : 'fr');
  }
}
