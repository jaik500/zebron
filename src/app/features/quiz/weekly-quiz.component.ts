import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { PastQuiz, QuizLists, QuizMe, QuizState, QuizView, Text2, quizTitle, timeLeft } from './quiz.model';
import { QuizDetailsComponent } from './quiz-details.component';
import { QuizListComponent } from './quiz-list.component';
import { QuizService } from './quiz.service';
import { QuizSponsorComponent } from './quiz-sponsor.component';
import { QuizWinnersComponent } from './quiz-winners.component';

/**
 * /community/quiz: the quiz to play now, or the list when there are several;
 * /community/quiz/all: always the list; /community/quiz/<id>: one quiz.
 * Questions answered once; after closing the right answers; when there are
 * prizes, picking a hidden number and the winners by nickname. ?quiz=<id> is
 * the old address of an earlier one.
 */
@Component({
  selector: 'app-weekly-quiz',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, NgTemplateOutlet, FormsModule, RouterLink, MatIconModule, LocalDatePipe, TranslatePipe, QuizDetailsComponent, QuizListComponent, QuizSponsorComponent, QuizWinnersComponent],
  template: `
    <div class="mt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="zb-page flex min-h-8 items-center justify-between gap-3 py-1">
          <h1 class="truncate text-[13px] font-medium text-white" data-testid="quiz-title">{{ lists() ? ('Quizzes' | t) : otherTitle() || ('Quiz of the Week' | t) }}</h1>
          <a routerLink="/rewards/me" class="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold text-brand hover:bg-teal-50">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">military_tech</mat-icon>{{ 'My points' | t }}
          </a>
        </div>
      </header>

      <div class="zb-page max-w-3xl space-y-4 py-4 sm:py-6">
        @if (loading()) {
          <p class="text-sm text-slate-500">{{ 'Loading…' | t }}</p>
        } @else if (failure()) {
          <div class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
            <p class="text-sm text-rose-800" role="alert">{{ failure() }}</p>
            <button type="button" (click)="load()" class="mt-3 h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand">{{ 'Try again' | t }}</button>
          </div>
        } @else if (lists(); as all) {
          <ng-container [ngTemplateOutlet]="ladderCard" />
          <app-quiz-list [quizzes]="all" />
        } @else {
          @if (next(); as coming) {
            <p class="rounded-2xl bg-brand-soft p-4 text-sm font-semibold text-brand-dark" data-testid="quiz-next">{{ 'The next quiz opens on {date}.' | t: { date: (coming.opensAt | date: 'EEEE d MMMM, HH:mm') } }}</p>
          }
          @if (quiz(); as q) {
            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="quiz-card">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Quiz of {date}' | t: { date: (q.opensAt | date: 'd MMMM y') } }}</p>
              @if (otherTitle()) {
                <p class="mt-1 break-words text-lg font-bold text-navy">{{ otherTitle() }}</p>
              }
              @if (q.sponsor) {
                <app-quiz-sponsor [sponsor]="q.sponsor" />
              }

              @switch (q.phase) {
                @case ('soon') {
                  <h2 class="mt-1 text-xl font-bold text-navy" data-testid="quiz-soon">{{ 'This quiz opens on {date}.' | t: { date: (q.opensAt | date: 'EEEE d MMMM, HH:mm') } }}</h2>
                }
                @case ('cancelled') {
                  <h2 class="mt-1 text-xl font-bold text-navy">{{ 'This quiz was cancelled.' | t }}</h2>
                }
                @case ('open') {
                  @if (q.answered) {
                    <h2 class="mt-1 text-xl font-bold text-navy" data-testid="quiz-received">{{ 'Received. Thank you!' | t }}</h2>
                    <p class="mt-2 text-sm text-slate-600">{{ 'The answers come out on {date}. Nobody sees a score or a total before then.' | t: { date: (q.closesAt | date: 'EEEE d MMMM, HH:mm') } }}</p>
                  } @else {
                    <h2 class="mt-1 text-xl font-bold text-navy">{{ '{n} questions, one try' | t: { n: q.total } }}</h2>
                    <p class="mt-1 text-sm font-semibold text-brand" role="timer">{{ left().text | t: left().params }}</p>
                    <ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
                      <li>{{ 'Your answers are sent only when you press Send my answers. After that they cannot be changed.' | t }}</li>
                      @if (q.kind === 'weekly') {
                        <li>{{ (q.pass === q.total ? 'All {n} answers right earn a badge. Weeks in a row make a streak.' : '{pass} right answers out of {n} earn a badge. Weeks in a row make a streak.') | t: { pass: q.pass, n: q.total } }}</li>
                      } @else {
                        <li>{{ (q.pass === q.total ? 'All {n} answers right earn a badge.' : '{pass} right answers out of {n} earn a badge.') | t: { pass: q.pass, n: q.total } }}</li>
                      }
                      @if (q.prizes; as p) {
                        <li>{{ 'With every answer right you may also pick a hidden number: {n} numbers win {points} points each (1 point = 1 FCFA).' | t: { n: p.numbers, points: (p.points | number) } }}</li>
                        <li>{{ 'To win a prize you must be 15 or older, live in Cameroon and have your own MTN or Orange number. Everyone can play and earn badges. Zebron staff cannot win.' | t }}</li>
                      }
                    </ul>

                    <ol class="mt-5 space-y-6">
                      @for (question of q.questions ?? []; track question.position) {
                        <li>
                          <fieldset>
                            <legend class="font-semibold text-navy">{{ question.position + 1 }}. {{ say(question.text) }}</legend>
                            <div class="mt-2 grid gap-2">
                              @for (choice of question.choices; track $index) {
                                <label class="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm" [class]="answers()[question.position] === $index ? 'border-brand bg-brand-soft font-semibold text-brand-dark' : 'border-brand-line-soft bg-white text-slate-700'">
                                  <input type="radio" class="h-5 w-5 shrink-0 accent-brand" [name]="'question' + question.position" [value]="$index" [checked]="answers()[question.position] === $index" (change)="choose(question.position, $index)" />
                                  <span class="min-w-0">{{ say(choice) }}</span>
                                </label>
                              }
                            </div>
                          </fieldset>
                        </li>
                      }
                    </ol>

                    @if (q.ask?.age) {
                      <fieldset class="mt-6">
                        <legend class="text-sm font-semibold text-navy">{{ 'Your age' | t }}</legend>
                        <div class="mt-2 flex flex-wrap gap-2">
                          <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-sm text-slate-700"><input type="radio" name="age" [value]="true" [(ngModel)]="ageOk" />{{ 'I am 15 or older' | t }}</label>
                          <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-sm text-slate-700"><input type="radio" name="age" [value]="false" [(ngModel)]="ageOk" />{{ 'I am younger' | t }}</label>
                        </div>
                      </fieldset>
                    }
                    @if (q.ask?.country) {
                      <fieldset class="mt-4">
                        <legend class="text-sm font-semibold text-navy">{{ 'Where you live' | t }}</legend>
                        <div class="mt-2 flex flex-wrap gap-2">
                          <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-sm text-slate-700"><input type="radio" name="country" [value]="true" [(ngModel)]="inCameroon" />{{ 'In Cameroon' | t }}</label>
                          <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-sm text-slate-700"><input type="radio" name="country" [value]="false" [(ngModel)]="inCameroon" />{{ 'In another country' | t }}</label>
                        </div>
                      </fieldset>
                    }
                    @if (error()) {
                      <p class="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ error() }}</p>
                    }
                    <button type="button" (click)="send()" [disabled]="busy()" class="mt-5 h-12 w-full rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-dark disabled:opacity-60 sm:w-auto" data-testid="quiz-send">{{ 'Send my answers' | t }}</button>
                  }
                }
                @case ('counting') {
                  <h2 class="mt-1 text-xl font-bold text-navy">{{ (q.review ? 'Picking is over' : 'The quiz is closed') | t }}</h2>
                  <p class="mt-2 text-sm text-slate-600">{{ (q.review ? 'The winners are shown here in about 10 minutes.' : 'The answers are being counted. Come back in about 10 minutes.') | t }}</p>
                }
                @default {
                  @if (q.review) {
                    @if (q.score === null || q.score === undefined) {
                      <h2 class="mt-1 text-xl font-bold text-navy">{{ 'The answers' | t }}</h2>
                      <p class="mt-1 text-sm text-slate-600">{{ 'You did not take part in this quiz.' | t }}</p>
                    } @else {
                      <h2 class="mt-1 text-2xl font-bold text-navy" data-testid="quiz-score">{{ (q.score >= q.pass ? '{n} out of {total}! You earned your badge.' : 'You had {n} out of {total}') | t: { n: q.score, total: q.total } }}</h2>
                    }
                    <p class="mt-1 text-sm text-slate-600">{{ '{took} people took part, {perfect} earned the badge.' | t: { took: (q.took | number), perfect: (q.perfect | number) } }}</p>
                  }
                }
              }
            </section>

            <!-- The pick -->
            @if (q.prizes && q.review && (q.score ?? 0) >= q.pass && (q.phase === 'checking' || q.phase === 'picking')) {
              <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="quiz-pick">
                @if (q.noPick) {
                  <p class="text-sm text-slate-700">{{ noPickText[q.noPick] | t }}</p>
                } @else if (q.phase === 'checking') {
                  <h2 class="text-lg font-semibold text-navy">{{ 'You may pick a number' | t }}</h2>
                  <p class="mt-1 text-sm text-slate-600">{{ 'The hidden numbers are ready on {date}. First we check the questions people reported.' | t: { date: (q.picksOpenAt | date: 'EEEE d MMMM, HH:mm') } }}</p>
                  @if (!me()?.details) {
                    <div class="mt-4 border-t border-brand-line-soft pt-4"><app-quiz-details [me]="me()!" (saved)="detailsSaved()" /></div>
                  }
                } @else if (q.pick; as board) {
                  @if (board.number) {
                    <p class="text-sm text-slate-500">{{ 'Your number: {n}' | t: { n: board.number } }}</p>
                    @if (board.won) {
                      <h2 class="mt-1 text-2xl font-bold text-brand" data-testid="quiz-won">{{ 'You won {points} points!' | t: { points: (q.prizes.points | number) } }}</h2>
                      <p class="mt-1 text-sm text-slate-600">{{ 'They are worth {points} FCFA and are on your points page now.' | t: { points: (q.prizes.points | number) } }}</p>
                      <a routerLink="/rewards/me" class="mt-3 inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white">{{ 'See my points' | t }}</a>
                    } @else {
                      <h2 class="mt-1 text-xl font-bold text-navy" data-testid="quiz-not-won">{{ 'Not this time.' | t }}</h2>
                      <p class="mt-1 text-sm text-slate-600">{{ (q.prizes.unpicked === 'draw' ? 'If winning numbers are left when picking closes on {date}, they are drawn among the people who picked.' : 'Try again next week!') | t: { date: (q.endsAt | date: 'EEEE d MMMM, HH:mm') } }}</p>
                    }
                  } @else {
                    <h2 class="text-xl font-bold text-navy">{{ 'Pick your number' | t }}</h2>
                    <p class="mt-1 text-sm text-slate-600">{{ '{n} numbers, {w} of them win {points} points each. Everyone has the same chance, first or last.' | t: { n: (board.numbers | number), w: board.winning, points: (q.prizes.points | number) } }}</p>
                    <p class="mt-1 text-sm font-semibold text-brand">{{ 'Open until {date}' | t: { date: (q.endsAt | date: 'EEEE d MMMM, HH:mm') } }}</p>
                    @if (!me()?.details) {
                      <div class="mt-4 border-t border-brand-line-soft pt-4"><app-quiz-details [me]="me()!" (saved)="detailsSaved()" /></div>
                    } @else {
                      <p class="mt-2 text-xs text-slate-500">{{ 'If you win, other members see you as {name}.' | t: { name: shownName() } }}</p>
                      @if (board.numbers > shownNumbers().length || board.numbers > 100) {
                        <label class="mt-3 block text-sm font-semibold text-navy">{{ 'Or type a number from 1 to {n}' | t: { n: board.numbers } }}
                          <input type="number" min="1" [max]="board.numbers" [ngModel]="chosen() || null" (ngModelChange)="chosen.set($event ?? 0)" class="mt-1 block h-11 w-32 rounded-lg border border-brand-line px-3 font-normal" />
                        </label>
                      }
                      <div class="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10" role="group" [attr.aria-label]="'Pick your number' | t">
                        @for (n of shownNumbers(); track n) {
                          <button type="button" [disabled]="taken().has(n) || busy()" [attr.aria-pressed]="chosen() === n" (click)="chosen.set(n)" class="h-12 rounded-xl border text-base font-semibold disabled:border-transparent disabled:bg-canvas disabled:text-slate-400 disabled:line-through" [class]="chosen() === n ? 'border-brand bg-brand text-white' : 'border-brand-line bg-white text-navy'">{{ n }}</button>
                        }
                      </div>
                      @if (error()) {
                        <p class="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ error() }}</p>
                      }
                      <button type="button" (click)="pick()" [disabled]="!chosen() || busy()" class="mt-4 h-12 w-full rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-dark disabled:opacity-60 sm:w-auto" data-testid="quiz-pick-send">{{ (chosen() ? 'Take number {n}' : 'Choose a number first') | t: { n: chosen() } }}</button>
                      <p class="mt-2 text-xs text-slate-500">{{ 'You pick once. It cannot be changed.' | t }}</p>
                    }
                  }
                }
              </section>
            }

            <!-- The winners -->
            @if (q.outcome; as end) {
              <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="quiz-outcome">
                @if (end.wonDraw || end.won) {
                  <h2 class="text-2xl font-bold text-brand">{{ 'You won {points} points!' | t: { points: (q.prizes!.points | number) } }}</h2>
                  @if (end.wonDraw) {
                    <p class="mt-1 text-sm text-slate-600">{{ 'Nobody had picked one of the winning numbers, and the draw gave it to you.' | t }}</p>
                  }
                } @else if (end.number) {
                  <h2 class="text-lg font-semibold text-navy">{{ 'Your number: {n}' | t: { n: end.number } }} · {{ 'Not this time. Try again next week!' | t }}</h2>
                }
                <h3 class="mt-3 font-semibold text-navy">{{ 'Winners' | t }}</h3>
                <app-quiz-winners [winners]="end.winners" [winningNumbers]="end.winningNumbers" [points]="q.prizes?.points ?? 0" (report)="reportName(q.weekId, $event)" />
                @if (end.toNext) {
                  <p class="mt-2 text-sm text-slate-600">{{ 'Prizes that go to the next quiz: {n}' | t: { n: end.toNext } }}</p>
                }
                @if (end.redeemed) {
                  <p class="mt-2 text-sm text-slate-600">{{ 'Redeemed by winners so far: {amount} FCFA' | t: { amount: (end.redeemed | number) } }}</p>
                }
                <details class="mt-3 text-sm text-slate-600">
                  <summary class="cursor-pointer font-semibold text-brand">{{ 'How the winning numbers can be checked' | t }}</summary>
                  <p class="mt-2">{{ 'The winning numbers were fixed before the first pick, from a secret code. Its fingerprint was published before the quiz opened. The code is published now, so anyone can repeat the calculation.' | t }}</p>
                  <dl class="mt-2 space-y-1 break-all font-mono text-xs">
                    <div><dt class="inline font-semibold">{{ 'Fingerprint' | t }}: </dt><dd class="inline">{{ q.fingerprint }}</dd></div>
                    <div><dt class="inline font-semibold">{{ 'Secret code' | t }}: </dt><dd class="inline">{{ end.seed }}</dd></div>
                    <div><dt class="inline font-semibold">{{ 'List of people' | t }}: </dt><dd class="inline">{{ end.list }}</dd></div>
                  </dl>
                </details>
              </section>
            }

            <!-- The answers -->
            @if (q.review; as review) {
              <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-navy">{{ 'Questions and answers' | t }}</h2>
                <ol class="mt-3 space-y-5">
                  @for (item of review; track $index; let i = $index) {
                    <li class="text-sm" data-testid="quiz-review">
                      <p class="font-semibold text-navy">{{ i + 1 }}. {{ say(item.text) }}</p>
                      @if (item.withdrawn) {
                        <p class="mt-1 rounded-lg bg-amber-50 p-2 text-amber-900">{{ 'This question was wrong and counts as right for everyone.' | t }}</p>
                      }
                      <p class="mt-1 flex items-start gap-1 text-emerald-800"><mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] !leading-none">check_circle</mat-icon><span><span class="sr-only">{{ 'Right answer' | t }}: </span>{{ say(item.choices[item.answer]) }}</span></p>
                      @if (item.mine >= 0 && item.mine !== item.answer) {
                        <p class="mt-1 text-slate-600">{{ 'Your answer: {answer}' | t: { answer: say(item.choices[item.mine]) } }}</p>
                      }
                      <p class="mt-1 text-slate-600">{{ say(item.explanation) }}</p>
                      <button type="button" (click)="reportQuestion(q.weekId, i)" class="mt-1 min-h-8 text-xs font-semibold text-slate-500 underline">{{ 'Report this question' | t }}</button>
                    </li>
                  }
                </ol>
              </section>
            }
          } @else if (!next()) {
            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6 text-center" data-testid="quiz-none">
              <mat-icon aria-hidden="true" class="!h-10 !w-10 !text-[40px] text-brand">quiz</mat-icon>
              <h2 class="mt-2 text-lg font-semibold text-navy">{{ 'No quiz at the moment' | t }}</h2>
              <p class="mt-1 text-sm text-slate-600">{{ 'A new quiz is announced in RondConnect: a few questions, one try, and a badge.' | t }}</p>
            </section>
          }

          <ng-container [ngTemplateOutlet]="ladderCard" />
          <a routerLink="/community/quiz/all" class="inline-flex min-h-8 items-center text-sm font-semibold text-brand hover:underline" data-testid="quiz-all">{{ 'All quizzes' | t }}</a>
          @if (quiz()?.kind === 'weekly') {
            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
              @if (history(); as weeks) {
                <h2 class="text-lg font-semibold text-navy">{{ 'Earlier weeks' | t }}</h2>
                @for (week of weeks; track week.weekId) {
                  <details class="border-t border-brand-line-soft py-2 first-of-type:mt-2">
                    <summary class="cursor-pointer text-sm font-semibold text-navy">{{ week.closesAt | date: 'd MMMM y' }} · {{ '{n} earned the badge' | t: { n: (week.perfect | number) } }}</summary>
                    @if (week.winningNumbers.length) {
                      <div class="mt-2"><app-quiz-winners [winners]="week.winners" [winningNumbers]="week.winningNumbers" [points]="week.points" (report)="reportName(week.weekId, $event)" /></div>
                    }
                    <a [routerLink]="['/community/quiz', week.weekId]" class="mt-1 inline-block py-1 text-sm font-semibold text-brand">{{ 'Questions and answers' | t }}</a>
                  </details>
                } @empty {
                  <p class="mt-1 text-sm text-slate-500">{{ 'There are no earlier quizzes yet.' | t }}</p>
                }
              } @else {
                <button type="button" (click)="loadHistory()" [disabled]="busy()" class="h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft">{{ 'Earlier weeks' | t }}</button>
              }
            </section>
          }
        }
      </div>
    </div>

    <ng-template #ladderCard>
      @if (ladder()) {
        <a routerLink="/community/risk-it" class="flex items-center gap-3 rounded-2xl border border-brand-line-soft bg-white p-4 hover:bg-brand-soft" data-testid="quiz-ladder">
          <mat-icon aria-hidden="true" class="shrink-0 !text-brand">trending_up</mat-icon>
          <span class="min-w-0 flex-1">
            <span class="block font-semibold text-navy">{{ 'Risk It or Keep It' | t }}</span>
            <span class="block text-sm text-slate-600">{{ 'Eight questions. After each right answer, keep your points or risk them all.' | t }}</span>
          </span>
          <mat-icon aria-hidden="true" class="shrink-0 text-slate-400">chevron_right</mat-icon>
        </a>
      }
    </ng-template>
  `,
})
export class WeeklyQuizComponent {
  private readonly service = inject(QuizService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly router = inject(Router);
  /** From the address: a quiz, "all" for the list, or nothing. */
  readonly weekId = input<string>();
  private readonly pastId = toSignal(inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get('quiz') ?? '')), { initialValue: '' });
  private readonly wanted = computed(() => this.weekId() || this.pastId());

  protected readonly noPickText: Record<string, string> = {
    young: 'You can pick a number from the day you turn 15. Your badge stays.',
    abroad: 'Prizes are for members in Cameroon. Your badge and your streak are yours.',
    staff: 'Zebron staff cannot win prizes. Your badge and your streak are yours.',
  };

  protected readonly loading = signal(true);
  protected readonly failure = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly quiz = signal<QuizView | null>(null);
  protected readonly lists = signal<QuizLists | null>(null);
  /** Risk It or Keep It is open. */
  protected readonly ladder = signal(false);
  /** The title of a quiz that is not the Quiz of the Week. */
  protected readonly otherTitle = computed(() => {
    const quiz = this.quiz();
    return quiz ? quizTitle(quiz, this.i18n.language()) : '';
  });
  protected readonly next = signal<QuizState['next']>(null);
  protected readonly me = signal<QuizMe | null>(null);
  protected readonly history = signal<PastQuiz[] | null>(null);
  protected readonly answers = signal<number[]>([]);
  protected readonly chosen = signal(0);
  protected ageOk: boolean | null = null;
  protected inCameroon: boolean | null = null;

  /** The server's clock, so that a wrong clock on the phone changes nothing. */
  private readonly clockDifference = signal(0);
  private readonly tick = signal(Date.now());
  protected readonly left = computed(() => timeLeft((this.quiz()?.closesAt ?? 0) - this.tick() - this.clockDifference()));
  protected readonly taken = computed(() => new Set(this.quiz()?.pick?.taken ?? []));
  /** At most 100 buttons; with more numbers the member can also type one. */
  protected readonly shownNumbers = computed(() => Array.from({ length: Math.min(100, this.quiz()?.pick?.numbers ?? 0) }, (_, i) => i + 1));
  protected readonly shownName = computed(() => this.me()?.nickname || this.i18n.t('Player {n}', { n: this.me()?.neutral ?? 0 }));

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      this.wanted();
      if (uid) untracked(() => void this.load());
    });
    if (typeof window !== 'undefined') {
      const timer = window.setInterval(() => this.tick.set(Date.now()), 20000);
      inject(DestroyRef).onDestroy(() => window.clearInterval(timer));
    }
  }

  protected say(text: Text2 | undefined): string {
    return (this.i18n.language() === 'fr' ? text?.fr : text?.en) ?? '';
  }

  protected choose(position: number, choice: number): void {
    this.answers.update((list) => list.map((value, index) => (index === position ? choice : value)));
  }

  /** Also when another quiz is opened on this same page. */
  protected async load(): Promise<void> {
    this.loading.set(true);
    this.failure.set('');
    this.error.set('');
    this.quiz.set(null);
    this.lists.set(null);
    this.history.set(null);
    this.chosen.set(0);
    this.answers.set([]);
    await this.refresh();
    this.loading.set(false);
  }

  private async refresh(fresh = false): Promise<void> {
    const wanted = this.wanted();
    // After the first load it is this quiz, also when another one has opened meanwhile.
    const weekId = wanted || this.quiz()?.weekId;
    try {
      const reply = wanted === 'all' ? { quizzes: await this.service.list() } : weekId ? await this.service.one(weekId, fresh) : await this.service.home();
      // The member has opened another quiz in the meantime.
      if (wanted !== this.wanted()) return;
      this.ladder.set(('quizzes' in reply && reply.quizzes.ladder) || reply.ladder === true);
      if ('quizzes' in reply) {
        this.lists.set(reply.quizzes);
        return;
      }
      const state: QuizState = reply;
      const shown = this.quiz();
      if (state.quiz?.questions && (shown?.weekId !== state.quiz.weekId || shown.version !== state.quiz.version || !this.answers().length)) {
        this.answers.set(state.quiz.questions.map(() => -1));
      }
      this.clockDifference.set(state.now - Date.now());
      this.tick.set(Date.now());
      this.quiz.set(state.quiz);
      this.next.set(state.next);
      this.me.set(state.me);
    } catch (error) {
      if (wanted === this.wanted()) this.failure.set(this.service.message(error));
    }
  }

  protected async send(): Promise<void> {
    const quiz = this.quiz();
    if (!quiz || this.busy()) return;
    if (this.answers().includes(-1)) return this.error.set(this.i18n.t('Answer all the questions first.'));
    if ((quiz.ask?.age && this.ageOk === null) || (quiz.ask?.country && this.inCameroon === null)) {
      return this.error.set(this.i18n.t('Say whether you are 15 or older, and whether you live in Cameroon.'));
    }
    await this.act(async () => {
      try {
        await this.service.member('submit', { weekId: quiz.weekId, version: quiz.version, answers: this.answers(), ageOk: this.ageOk ?? undefined, inCameroon: this.inCameroon ?? undefined, language: this.i18n.language() });
      } catch (error) {
        // Corrected by Zebron a moment ago: show the new questions.
        if (this.service.code(error) === '053') await this.refresh(true);
        throw error;
      }
      await this.refresh();
      // The page is much shorter now: show "Received" and not its end.
      window.scrollTo({ top: 0 });
    });
  }

  protected async pick(): Promise<void> {
    const quiz = this.quiz();
    if (!quiz || !this.chosen()) return;
    await this.act(async () => {
      try {
        await this.service.member('pick', { weekId: quiz.weekId, number: this.chosen() });
      } catch (error) {
        // Taken a moment ago: show the board again.
        if (this.service.code(error) === '021') {
          this.chosen.set(0);
          await this.refresh();
        }
        throw error;
      }
      await this.refresh();
      window.scrollTo({ top: 0 });
    });
  }

  protected async detailsSaved(): Promise<void> {
    this.toast.success(this.i18n.t('Your details are saved.'));
    await this.refresh();
  }

  protected async loadHistory(): Promise<void> {
    await this.act(async () => this.history.set(await this.service.history()));
    if (this.error()) this.toast.error(this.error());
  }

  protected reportQuestion(weekId: string, question: number): void {
    const text = window.prompt(this.i18n.t('What is wrong with this question?'))?.trim();
    if (text) void this.report({ weekId, what: 'question', question, text });
  }

  protected reportName(weekId: string, number: number): void {
    const text = window.prompt(this.i18n.t('What is wrong with this nickname?'))?.trim();
    if (text) void this.report({ weekId, what: 'name', number, text });
  }

  private async report(data: Record<string, unknown>): Promise<void> {
    try {
      await this.service.member('report', data);
      this.toast.success(this.i18n.t('Thank you. Zebron will look at it.'));
    } catch (error) {
      this.toast.error(this.service.message(error));
    }
  }

  private async act(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
    } catch (error) {
      this.error.set(this.service.message(error));
    } finally {
      this.busy.set(false);
    }
  }
}
