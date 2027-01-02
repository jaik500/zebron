import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';

import { LocalizationService } from '../../core/services/localization.service';
import { CountryService } from '../../core/country/country.service';
import { SeoService } from '../../core/services/seo.service';
import {
  KidsAges,
  KidsArea,
  KidsRound,
  ROUNDS_PER_GAME,
  gameBySlug,
  gamePath,
  kidsHomePath,
  kidsLanguage,
  makeRounds,
  readProgress,
  recordScore,
  starsFor,
} from './kids-games';
import { fill, kidsText } from './kids-games.i18n';
import { deviceStorage } from './kids-home.component';
import { KidsPuzzleComponent } from './kids-puzzle.component';
import { makeRiddleRounds, riddleOfTheDay, riddleRound } from './riddles';

/**
 * One Zebron Kids game (/kids/:game, /cm/jeux/:game): 10 questions, three
 * big answer buttons. A wrong answer only says "Try again"; the score counts
 * answers right on the first try. No timer, no sound, nothing sent: the best
 * score is kept on this device (kids-games.ts). The jigsaw puzzle has its
 * own component (kids-puzzle.component.ts). The riddles (riddles.ts) first
 * ask for the age group, offer a hint after a wrong answer, and explain. Rendered in the browser
 * (each game is random).
 */
@Component({
  selector: 'app-kids-game',
  imports: [RouterLink, MatIconModule, KidsPuzzleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mt-16 min-h-[calc(100vh-4rem)] bg-amber-50">
      @if (game(); as g) {
        <div class="zb-page py-4 sm:py-6" [class]="g.key === 'puzzle' ? 'max-w-5xl' : 'max-w-3xl'">
          <!-- Top bar: back to the games, title, question number -->
          <div class="flex items-center justify-between gap-3" [class.max-md:hidden]="playing()">
            <a
              [routerLink]="homePath"
              class="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-bold text-brand hover:bg-white hover:underline"
            >
              <mat-icon aria-hidden="true">arrow_back</mat-icon>
              {{ t().backToGames }}
            </a>
            @if (!finished() && g.key !== 'puzzle' && !choosing() && !ofTheDay()) {
              <p class="text-sm font-bold text-slate-600">{{ questionLabel() }}</p>
            }
          </div>
          <h1 class="mt-2 flex items-center gap-2 text-2xl font-black text-navy sm:text-3xl" [class]="playing() ? 'max-md:sr-only' : ''">
            <span aria-hidden="true">{{ g.emoji }}</span>
            {{ t().games[g.key].title }}
          </h1>

          @if (g.key === 'puzzle') {
            <app-kids-puzzle [language]="language()" [homePath]="homePath" (playing)="playing.set($event)" />
          } @else if (choosing()) {
            <!-- Riddles: which age, ten of them or the one of the day -->
            <h2 class="mt-4 text-xl font-black text-navy">{{ t().riddles.chooseAge }}</h2>
            <div class="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              @for (ages of ageBands; track ages) {
                <section class="rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-sm" [attr.aria-label]="t().ages[ages]" data-testid="riddles-age">
                  <h3 class="text-center text-2xl font-black text-navy">{{ t().ages[ages] }}</h3>
                  <div class="mt-3 grid gap-3">
                    <button type="button" (click)="startRiddles(ages)" class="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-brand px-5 text-lg font-bold text-white transition hover:bg-navy">
                      <mat-icon aria-hidden="true">play_arrow</mat-icon>
                      {{ t().riddles.ten }}
                    </button>
                    <button type="button" (click)="startRiddles(ages, true)" class="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border-2 border-brand px-5 text-lg font-bold text-brand transition hover:bg-brand-soft">
                      <mat-icon aria-hidden="true">today</mat-icon>
                      {{ t().riddles.day }}
                    </button>
                  </div>
                </section>
              }
            </div>
          } @else {
          @if (ofTheDay()) {
            <p class="mt-2 text-lg font-bold text-brand">{{ t().riddles.day }}</p>
          } @else {
          <!-- Progress: one dot per question (green right first try, yellow right later) -->
          <ol class="mt-3 flex gap-1.5" [attr.aria-label]="t().progressLabel">
            @for (result of results(); track $index) {
              <li
                class="h-2.5 flex-1 rounded-full"
                [class.bg-emerald-500]="result === 'first'"
                [class.bg-amber-400]="result === 'later'"
                [class.bg-slate-700]="result === 'current'"
                [class.bg-slate-200]="result === 'todo'"
              ></li>
            }
          </ol>
          }

          @if (!finished()) {
            @if (round(); as r) {
              <section class="mt-5 rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <h2 class="text-balance text-center text-xl font-black leading-snug text-navy sm:text-2xl">{{ r.prompt }}</h2>

                <!-- The picture: repeated for counting, once otherwise -->
                <div
                  class="mx-auto mt-4 flex max-w-md flex-wrap items-center justify-center gap-2 sm:gap-3"
                  [attr.role]="r.pictureLabel ? 'img' : null"
                  [attr.aria-label]="r.pictureLabel || null"
                >
                  @if (r.pictures) {
                    @for (p of r.pictures; track $index) {
                      <span aria-hidden="true" class="text-6xl leading-none">{{ p }}</span>
                    }
                  } @else {
                    @for (i of pictureSlots(); track i) {
                      <span aria-hidden="true" class="leading-none" [class.text-5xl]="r.pictureCount > 1" [class.text-7xl]="r.pictureCount === 1">{{ solved() && r.foundPicture ? r.foundPicture : r.picture }}</span>
                    }
                  }
                </div>
                @if (r.word) {
                  <p class="mt-4 text-center text-4xl font-black tracking-[0.2em] text-navy" aria-hidden="true">{{ r.word }}</p>
                }

                <!-- The answers -->
                <div class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  @for (choice of r.choices; track choice) {
                    <button
                      type="button"
                      (click)="answer(choice)"
                      [disabled]="solved() || wrong().includes(choice)"
                      class="flex min-h-16 items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-center font-black transition"
                      [class.text-3xl]="r.choices[0].length <= 2"
                      [class.text-lg]="r.choices[0].length > 2"
                      [class.border-teal-700]="!isWrong(choice) && !isRight(choice)"
                      [class.bg-white]="!isWrong(choice) && !isRight(choice)"
                      [class.text-slate-900]="!isWrong(choice) && !isRight(choice)"
                      [class.hover:bg-teal-50]="!solved() && !isWrong(choice)"
                      [class.border-emerald-600]="isRight(choice)"
                      [class.bg-emerald-50]="isRight(choice)"
                      [class.text-emerald-800]="isRight(choice)"
                      [class.border-slate-200]="isWrong(choice)"
                      [class.bg-slate-100]="isWrong(choice)"
                      [class.text-slate-400]="isWrong(choice)"
                    >
                      @if (isRight(choice)) {
                        <mat-icon aria-hidden="true">check_circle</mat-icon>
                      } @else if (isWrong(choice)) {
                        <mat-icon aria-hidden="true">close</mat-icon>
                      }
                      @if (r.choicePictures?.[choice]; as picture) {
                        <span aria-hidden="true" class="text-4xl leading-none">{{ picture }}</span>
                      }
                      <span class="min-w-0">{{ choice }}</span>
                    </button>
                  }
                </div>

                <!-- Feedback (read by screen readers) and Next -->
                <div class="mt-5 flex min-h-14 flex-wrap items-center justify-center gap-4">
                  <p class="text-center text-xl font-black" [class.text-emerald-700]="solved()" [class.text-amber-700]="!solved()" aria-live="polite">
                    {{ feedback() }}
                    @if (solved() && r.why) {
                      <span class="mt-1 block text-lg font-semibold leading-snug text-slate-700">{{ r.why }}</span>
                    } @else if (hintShown() && r.hint) {
                      <span class="mt-1 block text-lg font-semibold leading-snug text-slate-700">{{ r.hint }}</span>
                    }
                  </p>
                  @if (r.hint && !solved() && wrong().length && !hintShown()) {
                    <button type="button" (click)="hintShown.set(true)" class="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-amber-500 bg-white px-5 text-lg font-bold text-amber-800 transition hover:bg-amber-50">
                      <mat-icon aria-hidden="true">lightbulb</mat-icon>
                      {{ t().riddles.hint }}
                    </button>
                  }
                  @if (solved()) {
                    <button
                      #nextButton
                      type="button"
                      (click)="next()"
                      class="inline-flex min-h-14 scroll-mb-28 items-center gap-2 rounded-full bg-navy px-6 text-lg font-bold text-white transition hover:bg-brand"
                    >
                      {{ ofTheDay() ? t().riddles.other : index() + 1 < rounds().length ? t().next : t().seeScore }}
                      <mat-icon aria-hidden="true">arrow_forward</mat-icon>
                    </button>
                  }
                </div>
              </section>
            }
          } @else {
            <!-- End of the game -->
            <section class="mt-5 rounded-3xl border-2 border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8" aria-live="polite">
              <p class="text-6xl" aria-hidden="true">🎉</p>
              <h2 class="mt-3 text-3xl font-black text-navy">{{ t().doneTitle }}</h2>
              <p class="mt-2 text-lg text-slate-700">{{ doneText() }}</p>
              <p class="mt-4 flex justify-center" role="img" [attr.aria-label]="finalStarsLabel()">
                @for (i of [0, 1, 2]; track i) {
                  <mat-icon aria-hidden="true" class="!h-12 !w-12 !text-[48px]" [class]="i < finalStars() ? '!text-amber-500' : '!text-slate-300'">{{ i < finalStars() ? 'star' : 'star_border' }}</mat-icon>
                }
              </p>
              @if (newBest()) {
                <p class="mt-2 font-bold text-emerald-700">{{ t().newBest }}</p>
              }
              <div class="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  (click)="again()"
                  class="inline-flex min-h-14 items-center gap-2 rounded-full bg-brand px-6 text-lg font-bold text-white transition hover:bg-navy"
                >
                  <mat-icon aria-hidden="true">replay</mat-icon>
                  {{ t().playAgain }}
                </button>
                <a
                  [routerLink]="homePath"
                  class="inline-flex min-h-14 items-center gap-2 rounded-full border-2 border-brand px-6 text-lg font-bold text-brand transition hover:bg-brand-soft"
                >
                  <mat-icon aria-hidden="true">apps</mat-icon>
                  {{ t().otherGames }}
                </a>
              </div>
            </section>
          }
          }
        </div>
      }
    </div>
  `,
})
export class KidsGameComponent {
  private readonly localization = inject(LocalizationService);
  private readonly country = inject(CountryService);
  private readonly seo = inject(SeoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly area: KidsArea = this.route.snapshot.data['kidsArea'] === 'cm' ? 'cm' : 'kids';
  private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextButton');

  protected readonly homePath = kidsHomePath(this.area);
  protected readonly game = toSignal(this.route.paramMap.pipe(map((params) => gameBySlug(params.get('game')))), {
    initialValue: gameBySlug(this.route.snapshot.paramMap.get('game')),
  });
  protected readonly language = computed(() => kidsLanguage(this.localization.language()));
  protected readonly t = computed(() => kidsText(this.language()));

  protected readonly rounds = signal<KidsRound[]>([]);
  protected readonly index = signal(0);
  /** Wrong choices tried on this question. */
  protected readonly wrong = signal<string[]>([]);
  protected readonly solved = signal(false);
  /** Per question: right on the first try or not (answered questions only). */
  private readonly firstTry = signal<boolean[]>([]);
  protected readonly finished = signal(false);
  /** A jigsaw puzzle is open: on a phone it needs the whole screen. */
  protected readonly playing = signal(false);
  protected readonly newBest = signal(false);
  /** Riddles: the age group is still to be chosen. */
  protected readonly choosing = signal(false);
  protected readonly ofTheDay = signal(false);
  protected readonly hintShown = signal(false);
  protected readonly ageBands: readonly KidsAges[] = ['4-7', '8-12'];
  private riddleAges: KidsAges = '4-7';

  protected readonly round = computed(() => this.rounds()[this.index()]);
  protected readonly score = computed(() => this.firstTry().filter(Boolean).length);
  protected readonly finalStars = computed(() => starsFor(this.score()));
  protected readonly pictureSlots = computed(() => Array.from({ length: this.round()?.pictureCount ?? 0 }, (_, i) => i));
  protected readonly questionLabel = computed(() =>
    fill(this.t().question, { n: this.index() + 1, total: this.rounds().length || ROUNDS_PER_GAME }),
  );
  protected readonly results = computed(() =>
    Array.from({ length: ROUNDS_PER_GAME }, (_, i) => {
      const done = this.firstTry()[i];
      if (done !== undefined) return done ? 'first' : 'later';
      return i === this.index() && !this.finished() ? 'current' : 'todo';
    }),
  );
  protected readonly feedback = computed(() => {
    const r = this.round();
    if (this.solved() && r) return r.pictureCount > 1 || r.word || r.why ? this.t().right : fill(this.t().rightAnswerIs, { answer: r.answer });
    return this.wrong().length ? this.t().tryAgain : '';
  });
  protected readonly doneText = computed(() => fill(this.t().doneText, { score: this.score(), total: ROUNDS_PER_GAME }));
  protected readonly finalStarsLabel = computed(() => fill(this.t().starsLabel, { n: this.finalStars() }));

  constructor() {
    if (this.area === 'cm') {
      this.country.useForVisit('CM');
      this.localization.useLanguageForVisit('fr');
    }

    // A new game when the game or the language changes.
    effect(() => {
      const game = this.game();
      this.language();
      untracked(() => {
        if (!game) {
          void this.router.navigateByUrl(this.homePath, { replaceUrl: true });
          return;
        }
        this.start();
      });
    });

    effect(() => {
      const game = this.game();
      if (!game) return;
      const text = this.t();
      this.seo.setPage({
        title: `${text.games[game.key].title} | ${text.eyebrow}`,
        description: text.games[game.key].text,
        path: gamePath(game, this.area),
      });
    });

    // Keyboard and screen-reader users land on Next once the answer is found.
    effect(() => {
      this.nextButton()?.nativeElement.focus();
    });
  }

  protected start(): void {
    const game = this.game();
    if (!game || game.key === 'puzzle') return;
    this.choosing.set(game.key === 'riddles');
    this.ofTheDay.set(false);
    this.play(game.key === 'riddles' ? [] : makeRounds(game.key, this.language()));
  }

  /** "Play again": riddles go on with the same age group. */
  protected again(): void {
    if (this.game()?.key === 'riddles') this.startRiddles(this.riddleAges);
    else this.start();
  }

  protected startRiddles(ages: KidsAges, ofTheDay = false): void {
    this.riddleAges = ages;
    this.choosing.set(false);
    this.ofTheDay.set(ofTheDay);
    this.play(
      ofTheDay ? [riddleRound(riddleOfTheDay(ages, new Date()), this.language(), Math.random)] : makeRiddleRounds(ages, this.language()),
    );
  }

  private play(rounds: KidsRound[]): void {
    this.rounds.set(rounds);
    this.index.set(0);
    this.wrong.set([]);
    this.solved.set(false);
    this.hintShown.set(false);
    this.firstTry.set([]);
    this.finished.set(false);
    this.newBest.set(false);
  }

  protected isRight(choice: string): boolean {
    return this.solved() && choice === this.round()?.answer;
  }

  protected isWrong(choice: string): boolean {
    return this.wrong().includes(choice);
  }

  protected answer(choice: string): void {
    const r = this.round();
    if (!r || this.solved()) return;
    if (choice === r.answer) {
      this.solved.set(true);
      this.firstTry.update((list) => [...list, this.wrong().length === 0]);
    } else if (!this.wrong().includes(choice)) {
      this.wrong.update((list) => [...list, choice]);
    }
  }

  protected next(): void {
    if (this.ofTheDay()) {
      this.start();
      return;
    }
    if (this.index() + 1 < this.rounds().length) {
      this.index.update((i) => i + 1);
      this.wrong.set([]);
      this.solved.set(false);
      this.hintShown.set(false);
      return;
    }
    const game = this.game();
    if (game) {
      const storage = deviceStorage();
      const before = readProgress(storage)[game.key];
      recordScore(storage, game.key, this.score());
      this.newBest.set(before !== undefined && this.score() > before);
    }
    this.finished.set(true);
  }
}
