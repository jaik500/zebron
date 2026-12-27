import { ChangeDetectionStrategy, Component, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { LocalizationService } from '../../core/services/localization.service';
import { CountryService } from '../../core/country/country.service';
import { SeoService } from '../../core/services/seo.service';
import {
  KIDS_GAMES,
  KidsAges,
  KidsArea,
  KidsGame,
  KidsProgress,
  clearProgress,
  gamePath,
  kidsHomePath,
  kidsLanguage,
  readProgress,
  starsFor,
} from './kids-games';
import { fill, kidsText } from './kids-games.i18n';
import { shelfPath, storiesOpen } from '../stories/stories';
import { storiesText } from '../stories/stories.i18n';

const AGE_BANDS: KidsAges[] = ['4-7', '8-12'];

/** Card colours by age band (full class names: Tailwind only keeps those it sees). */
const BAND_TILE: Record<KidsAges, string> = {
  '4-7': 'bg-amber-100',
  '8-12': 'bg-emerald-100',
};

/** localStorage, or null on the server or when the browser blocks it. */
export function deviceStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Zebron Kids landing page: /kids (site language) and /cm/jeux (French
 * first). Lists the games by age band with the stars won on this device.
 * Rendered on the server; the stars are read in the browser only.
 */
@Component({
  selector: 'app-kids-home',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mt-16 bg-amber-50">
      <!-- ======================= HERO ======================= -->
      <section class="relative overflow-hidden bg-navy text-white">
        <div aria-hidden="true" class="pointer-events-none absolute inset-0">
          <div class="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#FCD116]/20"></div>
          <div class="absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-[#12BFC3]/20"></div>
        </div>
        <div class="zb-page relative py-10 sm:py-14">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="inline-flex items-center gap-2 rounded-full bg-always-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FCD116]">
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">sports_esports</mat-icon>
              {{ t().eyebrow }}
            </p>
            <button
              type="button"
              (click)="switchLanguage()"
              class="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/25 px-4 text-sm font-semibold text-white transition hover:bg-always-white/10"
            >
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">translate</mat-icon>
              {{ t().otherLanguage }}
            </button>
          </div>
          <h1 class="mt-5 text-4xl font-black leading-tight sm:text-5xl">{{ t().title }}</h1>
          <p class="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">{{ t().intro }}</p>
          <ul class="mt-6 flex flex-wrap gap-2" role="list">
            @for (promise of promises(); track promise) {
              <li class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-navy">
                <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] text-brand">check_circle</mat-icon>
                {{ promise }}
              </li>
            }
          </ul>
        </div>
      </section>

      <!-- ======================= GAMES BY AGE ======================= -->
      @for (band of bands; track band) {
        <section class="zb-page py-8 sm:py-10" [attr.aria-labelledby]="'kids-band-' + band">
          <h2 [id]="'kids-band-' + band" class="flex flex-wrap items-baseline gap-x-3 text-2xl font-black text-navy">
            {{ t().agesTitle[band] }}
            <span class="text-base font-bold text-brand">{{ t().ages[band] }}</span>
          </h2>
          <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (game of gamesFor(band); track game.key) {
              <a
                [routerLink]="link(game)"
                class="group flex min-w-0 flex-col rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand hover:shadow-md focus-visible:border-brand"
              >
                <span class="flex items-center gap-4">
                  <span aria-hidden="true" class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl {{ tile[band] }}">{{ game.emoji }}</span>
                  <span class="min-w-0 text-xl font-black leading-tight text-navy">{{ t().games[game.key].title }}</span>
                </span>
                <span class="mt-3 flex-1 text-base leading-relaxed text-slate-700">{{ t().games[game.key].text }}</span>
                <span class="mt-4 flex items-center justify-between gap-3">
                  <span class="flex items-center" role="img" [attr.aria-label]="starsLabel(game)">
                    @for (i of [0, 1, 2]; track i) {
                      <mat-icon aria-hidden="true" [class.text-amber-500]="i < stars(game)" [class.text-slate-300]="i >= stars(game)">{{ i < stars(game) ? 'star' : 'star_border' }}</mat-icon>
                    }
                  </span>
                  <span class="inline-flex min-h-12 items-center gap-1 rounded-full bg-brand px-5 text-base font-bold text-white transition group-hover:bg-navy">
                    {{ t().play }}
                    <mat-icon aria-hidden="true">play_arrow</mat-icon>
                  </span>
                </span>
              </a>
            }
          </div>
        </section>
      }

      @if (storiesPath) {
        <div class="zb-page pb-8">
          <a [routerLink]="storiesPath" class="flex min-w-0 items-center gap-4 rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand" data-testid="kids-stories">
            <span aria-hidden="true" class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-4xl">📖</span>
            <span class="min-w-0 flex-1">
              <span class="block text-xl font-black leading-tight text-navy">{{ stories().kidsTitle }}</span>
              <span class="mt-1 block text-base text-slate-700">{{ stories().kidsText }}</span>
            </span>
            <mat-icon aria-hidden="true" class="shrink-0 text-brand">arrow_forward</mat-icon>
          </a>
        </div>
      }

      <!-- ======================= PARENTS ======================= -->
      <section class="zb-page pb-12 pt-2" aria-labelledby="kids-parents">
        <div class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 id="kids-parents" class="flex items-center gap-2 text-lg font-black text-navy">
            <mat-icon aria-hidden="true" class="text-brand">family_restroom</mat-icon>
            {{ t().parentsTitle }}
          </h2>
          <p class="mt-2 max-w-3xl text-base leading-relaxed text-slate-700">{{ t().parentsText }}</p>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              (click)="clearStars()"
              class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:border-brand hover:text-brand"
            >
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">delete_outline</mat-icon>
              {{ t().clearStars }}
            </button>
            <p class="text-sm text-slate-600" role="status">{{ cleared() ? t().starsCleared : '' }}</p>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class KidsHomeComponent {
  private readonly localization = inject(LocalizationService);
  private readonly country = inject(CountryService);
  private readonly seo = inject(SeoService);
  private readonly area: KidsArea = inject(ActivatedRoute).snapshot.data['kidsArea'] === 'cm' ? 'cm' : 'kids';

  /** The shelf of stories; null while the stories are not open on this site. */
  protected readonly storiesPath = storiesOpen() ? shelfPath(this.area === 'cm' ? 'cm' : 'stories') : null;
  protected readonly stories = computed(() => storiesText(this.language()));
  protected readonly bands = AGE_BANDS;
  protected readonly tile = BAND_TILE;
  protected readonly language = computed(() => kidsLanguage(this.localization.language()));
  protected readonly t = computed(() => kidsText(this.language()));
  protected readonly promises = computed(() => [this.t().promiseNoAccount, this.t().promiseNoAds, this.t().promiseNothingSent]);
  /** Best scores on this device (read in the browser after the first render). */
  protected readonly progress = signal<KidsProgress>({});
  protected readonly cleared = signal(false);

  constructor() {
    if (this.area === 'cm') {
      // Like /cm: Cameroon and French for this visit, unless the person chose otherwise.
      this.country.useForVisit('CM');
      this.localization.useLanguageForVisit('fr');
    }
    afterNextRender(() => this.progress.set(readProgress(deviceStorage())));

    effect(() => {
      const text = this.t();
      const path = kidsHomePath(this.area);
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
          audience: { '@type': 'PeopleAudience', suggestedMinAge: 4, suggestedMaxAge: 12 },
          isAccessibleForFree: true,
        },
      });
    });
  }

  protected gamesFor(band: KidsAges): KidsGame[] {
    return KIDS_GAMES.filter((game) => game.ages === band);
  }

  protected link(game: KidsGame): string {
    return gamePath(game, this.area);
  }

  protected stars(game: KidsGame): number {
    const best = this.progress()[game.key];
    return best === undefined ? 0 : starsFor(best);
  }

  protected starsLabel(game: KidsGame): string {
    return fill(this.t().starsLabel, { n: this.stars(game) });
  }

  protected switchLanguage(): void {
    this.localization.chooseLanguage(this.language() === 'fr' ? 'en-US' : 'fr');
  }

  protected clearStars(): void {
    clearProgress(deviceStorage());
    this.progress.set({});
    this.cleared.set(true);
  }
}
