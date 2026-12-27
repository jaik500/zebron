import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { QuizWinner } from './quiz.model';

/** The winners of one quiz: nickname, never the real name. */
@Component({
  selector: 'app-quiz-winners',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, MatIconModule, TranslatePipe],
  template: `
    @if (winningNumbers().length) {
      <p class="text-sm text-slate-600">{{ 'Winning numbers: {numbers}' | t: { numbers: winningNumbers().join(' · ') } }}</p>
    }
    <ul class="mt-2 divide-y divide-brand-line-soft" data-testid="quiz-winners">
      @for (winner of winners(); track winner.number) {
        <li class="flex items-center gap-3 py-2 text-sm">
          <span class="w-14 shrink-0 text-slate-500">{{ 'No. {n}' | t: { n: winner.number } }}</span>
          <span class="min-w-0 flex-1">
            <span class="block truncate font-semibold text-navy">{{ name(winner) }}</span>
            <span class="block text-xs text-slate-500">
              @if (winner.cancelled) {
                {{ 'The prize goes to the next quiz' | t }}
              } @else {
                {{ '{points} points added' | t: { points: (points() | number) } }}{{ winner.how === 'draw' ? ' · ' + i18n.t('from the draw') : '' }}
              }
            </span>
          </span>
          @if (winner.nickname && !winner.cancelled) {
            <button type="button" (click)="report.emit(winner.number)" class="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-canvas hover:text-slate-600" [attr.aria-label]="'Report this nickname' | t">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">flag</mat-icon>
            </button>
          }
        </li>
      } @empty {
        <li class="py-2 text-sm text-slate-500">{{ 'Nobody won a prize in this quiz.' | t }}</li>
      }
    </ul>
  `,
})
export class QuizWinnersComponent {
  protected readonly i18n = inject(I18nService);
  readonly winners = input.required<QuizWinner[]>();
  readonly winningNumbers = input.required<number[]>();
  readonly points = input.required<number>();
  /** The number whose nickname is reported. */
  readonly report = output<number>();

  protected name(winner: QuizWinner): string {
    if (winner.cancelled) return this.i18n.t('Win cancelled');
    if (winner.former) return this.i18n.t('Former player');
    if (winner.nickname) return winner.nickname;
    return winner.neutral ? this.i18n.t('Player {n}', { n: winner.neutral }) : this.i18n.t('A player');
  }
}
