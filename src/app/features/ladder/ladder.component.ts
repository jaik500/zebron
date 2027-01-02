import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { Text2 } from '../quiz/quiz.model';
import { QuizService } from '../quiz/quiz.service';
import { LadderRankingComponent } from './ladder-ranking.component';
import { LadderHome, LadderMe, LadderState, ROUNDS, SECONDS, STEPS } from './ladder.model';
import { LadderService } from './ladder.service';

/**
 * /community/risk-it, Risk It or Keep It (ZEB-PLT-STR-003, section 5): eight
 * questions, each harder. After a right answer the player keeps the points or
 * risks them all. The server decides; this page shows. The two buttons look
 * the same on purpose, so that the page does not push people to risk.
 */
@Component({
  selector: 'app-ladder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatIconModule, LocalDatePipe, TranslatePipe, LadderRankingComponent],
  template: `
    <div class="mt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="zb-page flex min-h-8 items-center justify-between gap-3 py-1">
          <h1 class="truncate text-[13px] font-medium text-white">{{ 'Risk It or Keep It' | t }}</h1>
          <a routerLink="/community/quiz/all" class="inline-flex h-8 shrink-0 items-center rounded-full bg-white px-4 text-sm font-semibold text-brand hover:bg-teal-50">{{ 'Quizzes' | t }}</a>
        </div>
      </header>

      <div class="zb-page max-w-3xl space-y-4 py-4 sm:py-6">
        @if (!state() && !failure()) {
          <p class="text-sm text-slate-500" role="status">{{ 'Loading…' | t }}</p>
        } @else if (!state()) {
          <div class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
            <p class="text-sm text-rose-800" role="alert">{{ failure() }}</p>
            <button type="button" (click)="load()" class="mt-3 h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand">{{ 'Try again' | t }}</button>
          </div>
        } @else {
          <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="ladder-card">
            @if (game(); as g) {
              <div class="flex items-end justify-between gap-3">
                <p class="text-sm font-semibold text-slate-600">{{ 'Question {n} of {total}' | t: { n: g.round, total: rounds } }}</p>
                <div class="flex h-9 items-end gap-1" aria-hidden="true">
                  @for (step of steps; track step; let i = $index) {
                    <span class="w-3 rounded-sm" [style.height.%]="20 + i * 11" [class]="i < reached() ? 'bg-brand' : i === g.round - 1 && g.state === 'question' ? 'border-2 border-brand bg-white' : 'bg-slate-200'"></span>
                  }
                </div>
              </div>
            }

            @if (game()?.state === 'question' && game()?.question; as q) {
              <p class="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ say(q.subject) }}</p>
              <div class="mt-2 flex items-center gap-3">
                <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div class="h-full rounded-full bg-brand" [style.width.%]="(left() / seconds) * 100"></div></div>
                <p class="w-12 shrink-0 text-right text-sm font-semibold text-navy" role="timer" data-testid="ladder-time">{{ '{n} s' | t: { n: left() } }}</p>
              </div>
              <fieldset class="mt-3">
                <legend class="text-balance text-lg font-semibold text-navy" data-testid="ladder-question">{{ say(q.text) }}</legend>
                <div class="mt-3 grid gap-2">
                  @for (choice of q.choices; track $index) {
                    <label class="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm" [class]="chosen() === $index ? 'border-brand bg-brand-soft font-semibold text-brand-dark' : 'border-brand-line-soft bg-white text-slate-700'">
                      <input type="radio" name="choice" class="h-5 w-5 shrink-0 accent-brand" [checked]="chosen() === $index" (change)="chosen.set($index)" />
                      <span class="min-w-0">{{ say(choice) }}</span>
                    </label>
                  }
                </div>
              </fieldset>
              <button type="button" (click)="answer(chosen())" [disabled]="chosen() < 0 || busy()" class="mt-4 h-12 w-full scroll-mb-28 rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-dark disabled:opacity-60" data-testid="ladder-answer">{{ 'This is my answer' | t }}</button>
            } @else {
              <div aria-live="polite">
                @if (game(); as g) {
                  @if (g.state === 'choice') {
                    <p class="mt-3 flex items-center gap-1 text-sm font-semibold text-emerald-800"><mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">check_circle</mat-icon>{{ 'Right!' | t }}</p>
                    <h2 class="text-3xl font-bold text-navy" data-testid="ladder-points">{{ '{n} points' | t: { n: num(g.points) } }}</h2>
                  } @else if (g.end === 'lost') {
                    <h2 class="mt-3 text-xl font-bold text-navy" data-testid="ladder-over">{{ (g.last?.mine === -1 ? 'The time is over' : 'That was not the right answer') | t }}</h2>
                    <p class="mt-1 text-sm text-slate-600">{{ 'The points of this game are lost. Points of your other games stay.' | t }}</p>
                  } @else {
                    <h2 class="mt-3 text-2xl font-bold text-navy" data-testid="ladder-over">{{ (g.end === 'top' ? 'All eight right: {n} points!' : 'You keep {n} points') | t: { n: num(g.points) } }}</h2>
                  }
                  @if (!g.ranked) {
                    <p class="mt-1 text-sm text-slate-600">{{ 'You have seen the questions in Admin, so your games have no place in the ranking.' | t }}</p>
                  }
                }
              </div>

              @if (game()?.next; as next) {
                <div class="mt-3 rounded-xl bg-canvas p-3 text-sm text-slate-700">
                  <p><span class="font-semibold text-navy">{{ 'Next: {subject}' | t: { subject: say(next.subject) } }}</span> · {{ 'difficulty {n} of {total}' | t: { n: game()!.round + 1, total: rounds } }}</p>
                  <p class="mt-1">{{ 'Right: {n} points. Wrong or too late: 0.' | t: { n: num(next.points) } }}</p>
                </div>
                <div class="mt-3 grid gap-2 sm:grid-cols-2">
                  <button type="button" (click)="act('keep')" [disabled]="busy()" [class]="choiceButton" data-testid="ladder-keep">{{ 'Keep my {n} points' | t: { n: num(game()!.points) } }}</button>
                  <button type="button" (click)="act('risk')" [disabled]="busy()" [class]="choiceButton" data-testid="ladder-risk">{{ 'Risk it for {n}' | t: { n: num(next.points) } }}</button>
                </div>
                <p class="mt-2 text-xs text-slate-500">{{ 'Take your time: there is no clock here. If you leave now, your points are kept.' | t }}</p>
              }

              @if (!game() || game()?.state === 'over') {
                @if (!open()) {
                  <h2 class="mt-3 text-lg font-semibold text-navy" data-testid="ladder-closed">{{ 'The game is not open at the moment.' | t }}</h2>
                } @else if (me()?.ageOk === false) {
                  <h2 class="mt-3 text-lg font-semibold text-navy">{{ 'This game is for people of 15 and over.' | t }}</h2>
                } @else {
                  @if (!game()) {
                    <h2 class="text-xl font-bold text-navy">{{ 'How far will you go?' | t }}</h2>
                    <ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                      <li>{{ 'Eight questions, each harder than the one before. You have 30 seconds for each.' | t }}</li>
                      <li>{{ 'You begin with 100 points. Each right answer doubles them.' | t }}</li>
                      <li>{{ 'After each right answer you choose: keep your points and stop, or risk them all for the next question.' | t }}</li>
                      <li>{{ 'Three games a day. Your best game of the day counts, and your four best days make your points of the week.' | t }}</li>
                      <li>{{ 'It is free. The points are for the ranking only: they are worth no money.' | t }}</li>
                    </ul>
                  }
                  @if (me()?.ageOk === null) {
                    <fieldset class="mt-4">
                      <legend class="text-sm font-semibold text-navy">{{ 'Your age' | t }}</legend>
                      <div class="mt-2 flex flex-wrap gap-2">
                        <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-sm text-slate-700"><input type="radio" name="age" [value]="true" [(ngModel)]="ageOk" />{{ 'I am 15 or older' | t }}</label>
                        <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-sm text-slate-700"><input type="radio" name="age" [value]="false" [(ngModel)]="ageOk" />{{ 'I am younger' | t }}</label>
                      </div>
                    </fieldset>
                  }
                  @if (state()!.gamesLeft) {
                    <button type="button" (click)="start()" [disabled]="busy()" class="mt-4 h-12 w-full rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-dark disabled:opacity-60" data-testid="ladder-start">{{ (game() ? 'Play again' : 'Start the game') | t }}</button>
                    <p class="mt-2 text-center text-xs text-slate-500">{{ (state()!.gamesLeft === 1 ? '1 game left today. The clock starts at once.' : '{n} games left today. The clock starts at once.') | t: { n: state()!.gamesLeft } }}</p>
                  } @else {
                    <p class="mt-4 rounded-xl bg-canvas p-3 text-sm font-semibold text-navy" data-testid="ladder-tomorrow">{{ 'You have played your 3 games of today. Come back tomorrow.' | t }}</p>
                  }
                }
              }

              @if (game()?.last; as last) {
                <div class="mt-4 border-t border-brand-line-soft pt-3 text-sm" data-testid="ladder-last">
                  <p class="font-semibold text-navy">{{ say(last.text) }}</p>
                  <p class="mt-1 flex items-start gap-1 text-emerald-800"><mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] !leading-none">check_circle</mat-icon><span><span class="sr-only">{{ 'Right answer' | t }}: </span>{{ say(last.choices[last.answer]) }}</span></p>
                  @if (last.mine >= 0 && !last.right) {
                    <p class="mt-1 text-slate-600">{{ 'Your answer: {answer}' | t: { answer: say(last.choices[last.mine]) } }}</p>
                  }
                  <p class="mt-1 text-slate-600">{{ say(last.why) }}</p>
                  <button type="button" (click)="report(last.id)" class="mt-1 min-h-9 text-xs font-semibold text-slate-500 underline">{{ 'Report this question' | t }}</button>
                </div>
              }
            }
            @if (error()) {
              <div class="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">
                <p>{{ error() }}</p>
                @if (again(); as repeat) {
                  <button type="button" (click)="repeat()" [disabled]="busy()" class="mt-2 h-10 rounded-full border border-rose-300 bg-white px-4 font-semibold">{{ 'Try again' | t }}</button>
                }
              </div>
            }
          </section>

          @if (game()?.state !== 'question') {
            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="ladder-week">
              <h2 class="text-lg font-semibold text-navy">{{ 'My week: {n} points' | t: { n: num(state()!.week.points) } }}</h2>
              @if (state()!.week.days.length) {
                <ul class="mt-2 flex flex-wrap gap-2 text-sm">
                  @for (day of state()!.week.days; track day.day) {
                    <li class="rounded-full bg-canvas px-3 py-1 text-slate-700">{{ day.day + 'T12:00' | date: 'EEE' }} <span class="font-semibold text-navy">{{ num(day.points) }}</span></li>
                  }
                </ul>
              } @else {
                <p class="mt-1 text-sm text-slate-600">{{ 'Keep your points at least once to enter the ranking.' | t }}</p>
              }
              @if (me(); as person) {
                <p class="mt-3 text-sm text-slate-600">{{ (shownName() ? 'In the ranking other members see you as {name}.' : 'In the ranking other members see a player number, not your name.') | t: { name: shownName() } }}</p>
                @if (canRename()) {
                  @if (naming()) {
                    <form (ngSubmit)="rename()" class="mt-2 flex flex-wrap gap-2">
                      <input name="nickname" [(ngModel)]="nickname" maxlength="20" autocomplete="off" [attr.aria-label]="'Nickname' | t" class="h-11 min-w-0 flex-1 rounded-lg border border-brand-line bg-white px-3 text-sm" />
                      <button type="submit" [disabled]="busy()" class="h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white disabled:opacity-60">{{ 'Save' | t }}</button>
                    </form>
                    <p class="mt-1 text-xs text-slate-500">{{ '3 to 20 letters or digits. Do not use your full name or another person’s. You can change it once in 30 days.' | t }}</p>
                  } @else {
                    <button type="button" (click)="nickname = person.nickname; naming.set(true)" class="min-h-9 text-sm font-semibold text-brand hover:underline">{{ (person.nickname ? 'Change my nickname' : 'Choose a nickname') | t }}</button>
                  }
                }
              }
            </section>
            <app-ladder-ranking [version]="listVersion()" />
          }
        }
      </div>
    </div>
  `,
})
export class LadderComponent {
  private readonly service = inject(LadderService);
  private readonly quiz = inject(QuizService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);

  protected readonly rounds = ROUNDS;
  protected readonly steps = STEPS;
  protected readonly seconds = SECONDS;
  protected readonly choiceButton = 'min-h-14 rounded-2xl border-2 border-brand bg-white px-4 py-2 text-base font-semibold text-brand hover:bg-brand-soft disabled:opacity-60';

  protected readonly state = signal<LadderState | null>(null);
  protected readonly open = signal(false);
  protected readonly me = signal<LadderMe | null>(null);
  protected readonly failure = signal('');
  protected readonly error = signal('');
  /** Sends the same thing again after the connection failed. */
  protected readonly again = signal<(() => void) | null>(null);
  protected readonly busy = signal(false);
  protected readonly chosen = signal(-1);
  protected readonly naming = signal(false);
  protected readonly listVersion = signal(0);
  protected nickname = '';
  protected ageOk: boolean | null = null;

  protected readonly game = computed(() => this.state()?.game ?? null);
  /** Steps done in this game. */
  protected readonly reached = computed(() => {
    const game = this.game();
    return !game || game.end === 'lost' ? 0 : game.state === 'question' ? game.round - 1 : game.round;
  });
  protected readonly shownName = computed(() => this.me()?.nickname || (this.me()?.neutral ? this.i18n.t('Player {n}', { n: this.me()!.neutral }) : ''));
  protected readonly canRename = computed(() => (this.me()?.nicknameChangeAt ?? 0) <= (this.state()?.now ?? 0));

  /** The server's clock, so that a wrong clock on the phone changes nothing. */
  private difference = 0;
  private readonly tick = signal(Date.now());
  protected readonly left = computed(() => {
    const ends = this.game()?.question?.endsAt ?? 0;
    return Math.max(0, Math.min(SECONDS, Math.ceil((ends - this.tick() - this.difference) / 1000)));
  });

  constructor() {
    effect(() => {
      if (this.auth.firebaseUser()?.uid) untracked(() => void this.load());
    });
    if (typeof window !== 'undefined') {
      const timer = window.setInterval(() => this.watch(), 250);
      inject(DestroyRef).onDestroy(() => window.clearInterval(timer));
    }
  }

  /** 3,200 in English, 3 200 in French. */
  protected num(value: number): string {
    return value.toLocaleString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US');
  }

  protected say(text: Text2 | undefined): string {
    return (this.i18n.language() === 'fr' ? text?.fr : text?.en) ?? '';
  }

  /** When the time is over the page sends what was chosen, or nothing. */
  private watch(): void {
    if (this.game()?.state !== 'question') return;
    this.tick.set(Date.now());
    if (!this.left() && !this.busy() && !this.error()) this.answer(this.chosen());
  }

  protected async load(): Promise<void> {
    this.failure.set('');
    try {
      const home: LadderHome = await this.service.home();
      this.open.set(home.open);
      this.me.set(home.me);
      this.show(home);
    } catch (error) {
      this.failure.set(this.quiz.message(error));
    }
  }

  private show(state: LadderState): void {
    this.difference = state.now - Date.now();
    this.tick.set(Date.now());
    const before = this.state();
    this.chosen.set(-1);
    this.state.set(state);
    if (before && before.week.points !== state.week.points) this.listVersion.update((value) => value + 1);
  }

  protected start(): void {
    if (this.me()?.ageOk === null && this.ageOk === null) {
      this.again.set(null);
      return this.error.set(this.i18n.t('Say whether you are 15 or older.'));
    }
    void this.send('start', { ageOk: this.ageOk ?? undefined });
  }

  protected answer(choice: number): void {
    void this.send('answer', { round: this.game()?.round, choice });
  }

  protected act(action: 'keep' | 'risk'): void {
    void this.send(action, { round: this.game()?.round });
  }

  private async send(action: 'start' | 'answer' | 'risk' | 'keep', data: Record<string, unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.again.set(null);
    try {
      this.show(await this.service.step(action, data));
      // The age and the player number are known now.
      if (action === 'start' && (this.me()?.ageOk === null || !this.me()?.neutral)) this.me.update((me) => me && { ...me, ageOk: true });
      window.scrollTo({ top: 0 });
    } catch (error) {
      const code = (error as { details?: { id?: string } } | null)?.details?.id ?? '';
      if (code === 'ZPLT-RSK-004') this.me.update((me) => me && { ...me, ageOk: false });
      // Another page or phone has moved the game on: show where it stands.
      else if (code === 'ZPLT-RSK-007') await this.load();
      else this.error.set(this.quiz.message(error));
      if (!code) this.again.set(() => void this.send(action, data));
    } finally {
      this.busy.set(false);
    }
  }

  protected async rename(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.quiz.member('setNickname', { nickname: this.nickname });
      this.naming.set(false);
      await this.load();
      this.listVersion.update((value) => value + 1);
    } catch (error) {
      this.toast.error(this.quiz.message(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async report(question: string): Promise<void> {
    const text = window.prompt(this.i18n.t('What is wrong with this question?'))?.trim();
    if (!text) return;
    try {
      await this.service.member('report', { what: 'question', question, text });
      this.toast.success(this.i18n.t('Thank you. Zebron will look at it.'));
    } catch (error) {
      this.toast.error(this.quiz.message(error));
    }
  }
}
