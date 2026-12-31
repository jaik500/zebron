import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { QuizPoints, recordLabel } from '../quiz/quiz.model';
import { QuizService } from '../quiz/quiz.service';

/**
 * The quiz part of My points: badges and streak for everyone, and the prize
 * points (1 point = 1 FCFA) of people who have won. It works whether or not
 * the rewards campaign is on.
 */
@Component({
  selector: 'app-quiz-points',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, FormsModule, RouterLink, MatIconModule, LocalDatePipe, TranslatePipe],
  template: `
    @if (data(); as d) {
      <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="quiz-badges">
          <h2 class="text-lg font-semibold text-navy">{{ 'Quiz of the Week' | t }}</h2>
          @if (d.me.badges) {
            <dl class="mt-3 grid grid-cols-3 gap-2 text-center">
              <div class="rounded-xl bg-canvas p-3"><dd class="text-2xl font-bold text-brand">{{ d.me.badges | number }}</dd><dt class="text-xs text-slate-600">{{ 'Badges' | t }}</dt></div>
              <div class="rounded-xl bg-canvas p-3"><dd class="text-2xl font-bold text-brand">{{ d.me.streak | number }}</dd><dt class="text-xs text-slate-600">{{ 'Weeks in a row' | t }}</dt></div>
              <div class="rounded-xl bg-canvas p-3"><dd class="text-2xl font-bold text-brand">{{ d.me.bestStreak | number }}</dd><dt class="text-xs text-slate-600">{{ 'Best streak' | t }}</dt></div>
            </dl>
          } @else {
            <p class="mt-1 text-sm text-slate-600">{{ 'The quiz says how many right answers earn a badge. Weeks in a row make a streak.' | t }}</p>
          }
          <a routerLink="/community/quiz" class="mt-3 inline-flex h-10 items-center gap-1 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">quiz</mat-icon>{{ 'Go to the quiz' | t }}
          </a>
          @if (d.me.details || d.me.nickname) {
            <p class="mt-4 text-sm text-slate-600">
              {{ 'Other members see you as {name}.' | t: { name: d.me.nickname || i18n.t('Player {n}', { n: d.me.neutral }) } }}
              @if (mayRename()) {
                <button type="button" (click)="rename()" class="min-h-8 font-semibold text-brand hover:underline">{{ 'Change my nickname' | t }}</button>
              }
            </p>
          }
        </section>

        @if (d.records.length) {
          <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="prize-points">
            <h2 class="text-lg font-semibold text-navy">{{ 'Prize points' | t }}</h2>
            <p class="mt-1 text-3xl font-bold text-brand">{{ '{n} points = {n} FCFA' | t: { n: (d.me.balance | number) } }}</p>
            @if (d.me.asked) {
              <p class="mt-1 text-sm text-slate-600">{{ '{n} points are waiting to be paid.' | t: { n: (d.me.asked | number) } }}</p>
            }
            <p class="mt-1 text-xs text-slate-500">{{ 'You can save your points as long as you like. They do not expire.' | t }}</p>
            @if (d.frozen) {
              <p class="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">{{ 'Your account is being checked. Write to Zebron support.' | t }}</p>
            } @else if (d.me.balance >= d.minRedeem) {
              <form (ngSubmit)="redeem()" class="mt-3 flex flex-wrap items-end gap-2">
                <label class="text-sm font-semibold text-navy">{{ 'Points to redeem' | t }}
                  <input type="number" name="amount" [(ngModel)]="amount" [min]="d.minRedeem" [max]="d.me.balance" class="mt-1 block h-11 w-36 rounded-lg border border-brand-line px-3 font-normal" />
                </label>
                <button type="submit" [disabled]="busy()" class="h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60" data-testid="redeem">{{ 'Redeem' | t }}</button>
              </form>
              <p class="mt-2 text-xs text-slate-500">{{ (d.minor ? 'Zebron pays by hand in airtime or data, to your number ending in {end}.' : 'Zebron pays by hand to your number ending in {end}, airtime first.') | t: { end: d.me.payoutEnding } }}</p>
            } @else {
              <p class="mt-3 text-sm text-slate-600">{{ 'You can redeem from {n} points.' | t: { n: (d.minRedeem | number) } }}</p>
            }
            @if (error()) {
              <p class="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ error() }}</p>
            }
            <ul class="mt-4 divide-y divide-brand-line-soft">
              @for (record of d.records; track record.id) {
                <li class="flex items-start justify-between gap-3 py-2 text-sm">
                  <span class="min-w-0">
                    <span class="block text-navy">{{ label(record) | t }}</span>
                    <span class="block text-xs text-slate-500">{{ record.at | date: 'mediumDate' }}{{ record.reason ? ' · ' + record.reason : '' }}</span>
                  </span>
                  <span class="shrink-0 font-semibold text-navy">{{ (record.type !== 'ask' ? record.points : record.state === 'refused' ? 0 : -record.points) | number }}</span>
                </li>
              }
            </ul>
          </section>
        }
      </div>
    }
  `,
})
export class QuizPointsComponent {
  private readonly quiz = inject(QuizService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(HotToastService);
  protected readonly i18n = inject(I18nService);

  protected readonly data = signal<QuizPoints | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly label = recordLabel;
  protected readonly mayRename = computed(() => Date.now() >= (this.data()?.me.nicknameChangeAt ?? 0));
  protected amount: number | null = null;
  /** The same request sent twice is one request. */
  private requestId = newRequestId();

  constructor() {
    effect(() => {
      if (this.auth.firebaseUser()?.uid) untracked(() => void this.load());
    });
  }

  private async load(): Promise<void> {
    try {
      const data = await this.quiz.points();
      this.data.set(data);
      this.amount = data.me.balance >= data.minRedeem ? data.me.balance : null;
    } catch (error) {
      // The campaign below still shows.
      console.warn('[Quiz] points not loaded', error);
    }
  }

  protected async redeem(): Promise<void> {
    if (this.busy()) return;
    const points = this.amount ?? 0;
    if (!window.confirm(this.i18n.t('Redeem {n} points for {n} FCFA?', { n: points }))) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.quiz.member('redeem', { points, requestId: this.requestId });
      this.requestId = newRequestId();
      this.toast.success(this.i18n.t('Your request is sent. Zebron pays within 14 days.'));
      await this.load();
    } catch (error) {
      this.error.set(this.quiz.message(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async rename(): Promise<void> {
    const nickname = window.prompt(this.i18n.t('Your new nickname (you can change it once in 30 days):'), this.data()?.me.nickname ?? '')?.trim();
    if (!nickname) return;
    try {
      await this.quiz.member('setNickname', { nickname });
      this.toast.success(this.i18n.t('Your nickname is changed.'));
      await this.load();
    } catch (error) {
      this.toast.error(this.quiz.message(error));
    }
  }
}

const newRequestId = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
