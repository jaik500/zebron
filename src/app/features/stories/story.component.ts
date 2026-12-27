import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, effect, inject, input } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { CountryService } from '../../core/country/country.service';
import { LocalizationService } from '../../core/services/localization.service';
import { SeoService, ZEBRON_ORGANIZATION } from '../../core/services/seo.service';
import { kidsLanguage } from '../kids/kids-games';
import { STORIES, StoriesArea, nextStory, shelfPath, storyBySlug, storyPath } from './stories';
import { STORIES_CONTENT } from './stories-content';
import { storiesText } from './stories.i18n';
import { StoryListenComponent } from './story-listen.component';

/**
 * One story, to read. The text comes from our own booklets
 * (stories-content.ts), so it is shown as HTML. Its styles start with
 * zb-story and are global because Angular cannot scope HTML it did not
 * compile.
 */
@Component({
  selector: 'app-story',
  imports: [RouterLink, MatIconModule, StoryListenComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: `
    .zb-story { font-family: Georgia, 'Times New Roman', serif; font-size: 1.1875rem; line-height: 1.75; }
    .zb-story p { margin: 0 0 1em; }
    .zb-story hr { width: 4rem; margin: 1.75rem auto; border: 0; border-top: 3px dotted currentColor; opacity: 0.45; }
    .zb-story em { font-style: italic; }
    .zb-story h3 { margin: 1.25rem 0 0.5rem; font-size: 1.1875rem; font-weight: 800; }
    .zb-story h3:first-child { margin-top: 0; }
    .zb-story ol { margin: 0; padding-left: 1.5rem; list-style: decimal; }
    .zb-story li { margin-bottom: 0.5rem; }
    .zb-story table { width: 100%; border-collapse: collapse; }
    .zb-story th, .zb-story td { width: 50%; padding: 0.375rem 0; border-bottom: 1px solid rgb(100 116 139 / 0.35); text-align: left; }
    ::highlight(zb-story-aloud) { background-color: rgb(0 121 121 / 0.28); }
  `,
  template: `
    <div class="mt-16 min-h-[70vh] bg-amber-50" [attr.lang]="language()">
      <header class="bg-navy text-white">
        <div class="mx-auto max-w-2xl px-5 py-4 sm:py-6">
          <div class="flex items-center justify-between gap-3">
            <a [routerLink]="shelf" class="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-white hover:bg-always-white/10" data-testid="story-back">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">arrow_back</mat-icon>
              {{ t().allStories }}
            </a>
            <button
              type="button"
              (click)="switchLanguage()"
              class="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-4 text-sm font-semibold text-white transition hover:bg-always-white/10"
              [attr.lang]="language() === 'fr' ? 'en' : 'fr'"
              data-testid="story-language"
            >
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">translate</mat-icon>
              {{ t().otherLanguage }}
            </button>
          </div>
          <div class="mt-3 flex items-center gap-4">
            <span aria-hidden="true" class="text-5xl">{{ story().emoji }}</span>
            <div class="min-w-0">
              <h1 class="text-2xl font-black leading-tight sm:text-3xl">{{ content().title }}</h1>
              <p class="mt-1 text-sm text-white/85">{{ content().place }} · {{ time() }}</p>
            </div>
          </div>
        </div>
      </header>

      <article class="mx-auto max-w-2xl px-5 py-6 text-slate-900 sm:py-8">
        @if (content().picture; as picture) {
          <img [src]="picture.src" [alt]="picture.alt" width="800" height="480" class="mb-4 block h-auto w-full rounded-3xl" data-testid="story-picture" />
        }
        <app-story-listen [root]="text" [storyKey]="story().key" [language]="language()" />
        <div #text class="zb-story" [innerHTML]="content().body" data-testid="story-text"></div>
        <section class="zb-story mt-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" [innerHTML]="content().talk" data-testid="story-talk"></section>
        <p class="mt-5 text-sm leading-relaxed text-slate-600">{{ t().about }}</p>
        <a
          [routerLink]="next().link"
          class="mt-5 flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-brand px-5 py-3 text-white transition hover:bg-brand-dark"
          data-testid="story-next"
        >
          <span class="min-w-0">
            <span class="block text-sm">{{ t().next }}</span>
            <span class="block text-lg font-bold leading-tight">{{ next().title }}</span>
          </span>
          <mat-icon aria-hidden="true">arrow_forward</mat-icon>
        </a>
      </article>
    </div>
  `,
})
export class StoryComponent {
  private readonly localization = inject(LocalizationService);
  private readonly seo = inject(SeoService);
  private readonly area: StoriesArea = inject(ActivatedRoute).snapshot.data['storiesArea'] === 'cm' ? 'cm' : 'stories';

  /** The address, from the route (storyExists has checked it). */
  readonly slug = input.required<string>();

  protected readonly shelf = shelfPath(this.area);
  protected readonly language = computed(() => kidsLanguage(this.localization.language()));
  protected readonly t = computed(() => storiesText(this.language()));
  protected readonly story = computed(() => storyBySlug(this.slug()) ?? STORIES[0]);
  protected readonly content = computed(() => STORIES_CONTENT[this.story().key][this.language()]);
  protected readonly time = computed(() => this.t().minutes.replace('{n}', String(this.story().minutes)));
  protected readonly next = computed(() => {
    const story = nextStory(this.story());
    return { link: storyPath(story, this.area), title: STORIES_CONTENT[story.key][this.language()].title };
  });

  constructor() {
    if (this.area === 'cm') {
      inject(CountryService).useForVisit('CM');
      this.localization.useLanguageForVisit('fr');
    }
    effect(() => {
      const story = this.story();
      const { title } = this.content();
      const text = this.t();
      const path = storyPath(story, this.area);
      this.seo.setPage({
        title: `${title} | ${text.title}`,
        description: text.teasers[story.key],
        path,
        type: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'ShortStory',
          name: title,
          description: text.teasers[story.key],
          url: `https://zebron.org${path}`,
          inLanguage: this.language(),
          publisher: ZEBRON_ORGANIZATION,
          audience: { '@type': 'PeopleAudience', suggestedMinAge: 7, suggestedMaxAge: 12 },
          isAccessibleForFree: true,
        },
      });
    });
  }

  protected switchLanguage(): void {
    this.localization.chooseLanguage(this.language() === 'fr' ? 'en-US' : 'fr');
  }
}
