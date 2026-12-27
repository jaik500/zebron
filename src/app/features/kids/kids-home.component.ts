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
import { HeaderSearchComponent } from './header-search.component';
import { filterGames } from './kids-filter';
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
  imports: [RouterLink, MatIconModule, HeaderSearchComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mt-16 bg-amber-50" [attr.lang]="language()">
      <header class="bg-navy text-white">
        <div class="zb-page py-2.5 sm:py-3">
          <div class="flex items-center gap-2 sm:gap-3">
            <h1 class="text-xl font-black leading-tight sm:text-2xl" [class]="searching() ? 'max-sm:sr-only' : ''">{{ t().title }}</h1>
            <app-header-search [label]="t().search" [closeLabel]="t().searchClose" testId="kids-search" [(query)]="query" [(searching)]="searching" />
            <button
              type="button"
              (click)="switchLanguage()"
              class="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-4 text-sm font-semibold text-white transition hover:bg-always-white/10 max-sm:px-3"
              [attr.lang]="language() === 'fr' ? 'en' : 'fr'"
              [attr.aria-label]="t().otherLanguage"
              data-testid="kids-language"
            >
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">translate</mat-icon>
              <span class="sm:hidden">{{ t().otherLanguageShort }}</span>
              <span class="max-sm:hidden">{{ t().otherLanguage }}</span>
            </button>
          </div>
          <p class="mt-1 text-sm leading-snug text-white/85">{{ t().intro }} <strong class="text-white">{{ t().promises }}</strong></p>
        </div>
      </header>

      <!-- ======================= GAMES BY AGE ======================= -->
      <div class="zb-page py-3 sm:py-5">
        <p class="sr-only" role="status">{{ query().trim() && games().length ? found() : '' }}</p>
        @if (!games().length) {
          <p class="rounded-2xl border border-slate-200 bg-white p-4 text-base text-slate-700" role="status" data-testid="kids-none">{{ t().noGame }}</p>
        }
        <div class="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-2">
          @for (band of bands(); track band.ages) {
            <section class="min-w-0" [attr.aria-labelledby]="'kids-band-' + band.ages">
              <h2 [id]="'kids-band-' + band.ages" class="flex flex-wrap items-baseline gap-x-2 text-lg font-black leading-tight text-navy sm:text-xl">
                {{ t().agesTitle[band.ages] }}
                <span class="text-sm font-bold text-brand">{{ t().ages[band.ages] }}</span>
              </h2>
              <div class="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                @for (game of band.games; track game.key) {
                  <a
                    [routerLink]="link(game)"
                    class="group flex min-w-0 items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand hover:shadow-md focus-visible:border-brand"
                    data-testid="kids-game-card"
                  >
                    <span aria-hidden="true" class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl {{ tile[band.ages] }}">{{ game.emoji }}</span>
                    <span class="min-w-0 flex-1">
                      <span class="block text-lg font-black leading-tight text-navy">{{ t().games[game.key].title }}</span>
                      <span class="mt-0.5 block text-sm leading-snug text-slate-700">{{ t().games[game.key].text }}</span>
                      <span class="mt-1 flex items-center" role="img" [attr.aria-label]="starsLabel(game)">
                        @for (i of [0, 1, 2]; track i) {
                          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]" [class]="i < stars(game) ? '!text-amber-500' : '!text-slate-300'">{{ i < stars(game) ? 'star' : 'star_border' }}</mat-icon>
                        }
                      </span>
                    </span>
                    <span class="inline-flex h-12 min-w-12 shrink-0 items-center justify-center gap-1 rounded-full bg-brand text-base font-bold text-white transition group-hover:bg-navy lg:px-4">
                      <span class="max-lg:sr-only">{{ t().play }}</span>
                      <mat-icon aria-hidden="true">play_arrow</mat-icon>
                    </span>
                  </a>
                }
              </div>
            </section>
          }
        </div>
      </div>

      @if (storiesPath) {
        <div class="zb-page pb-4">
          <a [routerLink]="storiesPath" class="flex min-w-0 items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand" data-testid="kids-stories">
            <span aria-hidden="true" class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-3xl">📖</span>
            <span class="min-w-0 flex-1">
              <span class="block text-lg font-black leading-tight text-navy">{{ stories().kidsTitle }}</span>
              <span class="mt-0.5 block text-sm leading-snug text-slate-700">{{ stories().kidsText }}</span>
            </span>
            <mat-icon aria-hidden="true" class="shrink-0 text-brand">arrow_forward</mat-icon>
          </a>
        </div>
      }

      <!-- ======================= PARENTS ======================= -->
      <section class="zb-page pb-8" aria-labelledby="kids-parents">
        <div class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 id="kids-parents" class="flex items-center gap-2 text-lg font-black text-navy">
            <mat-icon aria-hidden="true" class="text-brand">family_restroom</mat-icon>
            {{ t().parentsTitle }}
          </h2>
          <p class="mt-1 max-w-3xl text-base leading-relaxed text-slate-700">{{ t().parentsText }}</p>
          <div class="mt-3 flex flex-wrap items-center gap-3">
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
  protected readonly tile = BAND_TILE;
  protected readonly language = computed(() => kidsLanguage(this.localization.language()));
  protected readonly t = computed(() => kidsText(this.language()));
  protected readonly searching = signal(false);
  protected readonly query = signal('');
  protected readonly games = computed(() => filterGames(KIDS_GAMES, this.query()));
  protected readonly found = computed(() => fill(this.t().found, { n: this.games().length }));
  /** The age bands that have a game to show. */
  protected readonly bands = computed(() =>
    AGE_BANDS.map((ages) => ({ ages, games: this.games().filter((game) => game.ages === ages || game.alsoAges === ages) })).filter((band) => band.games.length > 0),
  );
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
