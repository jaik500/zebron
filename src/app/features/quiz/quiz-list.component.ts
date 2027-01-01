import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { QuizCard, QuizLists, quizTitle } from './quiz.model';
import { QuizSponsorComponent } from './quiz-sponsor.component';

/** The Quizzes page: open now (the Quiz of the Week first), coming soon, and finished with the member's own result. */
@Component({
  selector: 'app-quiz-list',
  host: { class: 'block space-y-4' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, MatIconModule, LocalDatePipe, TranslatePipe, QuizSponsorComponent],
  template: `
    <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="quizzes-open">
      <h2 class="text-lg font-semibold text-navy">{{ 'Quizzes open now' | t }}</h2>
      <ul class="mt-1 divide-y divide-brand-line-soft">
        @for (quiz of quizzes().open; track quiz.weekId) {
          <li class="flex items-center gap-3 py-3" data-testid="quizzes-item">
            <ng-container [ngTemplateOutlet]="about" [ngTemplateOutletContext]="{ $implicit: quiz }" />
            @if (quiz.mayPick) {
              <a [routerLink]="['/community/quiz', quiz.weekId]" class="inline-flex h-10 shrink-0 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">{{ 'Pick your number' | t }}</a>
            } @else if (quiz.answered || quiz.phase !== 'open') {
              <a [routerLink]="['/community/quiz', quiz.weekId]" class="inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft">
                @if (quiz.answered) {
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">check</mat-icon>{{ 'Done' | t }}
                } @else {
                  {{ 'See the answers' | t }}
                }
              </a>
            } @else {
              <a [routerLink]="['/community/quiz', quiz.weekId]" class="inline-flex h-10 shrink-0 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark" data-testid="quizzes-play">{{ 'Play the quiz' | t }}</a>
            }
          </li>
        } @empty {
          <li class="py-3 text-sm text-slate-600">{{ 'No quiz is open at the moment.' | t }}</li>
        }
      </ul>
    </section>

    @if (quizzes().soon.length) {
      <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="quizzes-soon">
        <h2 class="text-lg font-semibold text-navy">{{ 'Quizzes coming soon' | t }}</h2>
        <ul class="mt-1 divide-y divide-brand-line-soft">
          @for (quiz of quizzes().soon; track quiz.weekId) {
            <li class="flex items-center gap-3 py-3"><ng-container [ngTemplateOutlet]="about" [ngTemplateOutletContext]="{ $implicit: quiz }" /></li>
          }
        </ul>
      </section>
    }

    @if (quizzes().finished.length) {
      <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="quizzes-finished">
        <h2 class="text-lg font-semibold text-navy">{{ 'Finished quizzes: my results' | t }}</h2>
        <ul class="mt-1 divide-y divide-brand-line-soft">
          @for (quiz of quizzes().finished; track quiz.weekId) {
            <li>
              <a [routerLink]="['/community/quiz', quiz.weekId]" class="flex items-center gap-3 py-3 hover:bg-canvas">
                <ng-container [ngTemplateOutlet]="about" [ngTemplateOutletContext]="{ $implicit: quiz }" />
                @if (quiz.score !== null) {
                  <span class="shrink-0 text-sm font-semibold" [class]="quiz.score >= quiz.pass ? 'text-brand' : 'text-slate-600'">{{ quiz.score }} / {{ quiz.total }}</span>
                }
                <mat-icon aria-hidden="true" class="shrink-0 text-slate-400">chevron_right</mat-icon>
              </a>
            </li>
          }
        </ul>
      </section>
    }

    <ng-template #about let-quiz>
      <div class="min-w-0 flex-1">
        <p class="break-words font-semibold text-navy">{{ title(quiz) }}</p>
        @if (quiz.sponsor) {
          <app-quiz-sponsor [sponsor]="quiz.sponsor" [link]="false" />
        }
        <p class="text-sm text-slate-600">{{ when(quiz).text | t: { n: quiz.total, date: (when(quiz).at | date: 'EEEE d MMMM, HH:mm') } }}</p>
      </div>
    </ng-template>
  `,
})
export class QuizListComponent {
  private readonly i18n = inject(I18nService);
  readonly quizzes = input.required<QuizLists>();

  protected title(quiz: QuizCard): string {
    return quizTitle(quiz, this.i18n.language()) || this.i18n.t('Quiz of the Week');
  }

  protected when(quiz: QuizCard): { text: string; at: number } {
    switch (quiz.phase) {
      case 'soon': return { text: 'Opens on {date}', at: quiz.opensAt };
      case 'open': return { text: '{n} questions, closes on {date}', at: quiz.closesAt };
      case 'picking': return { text: 'Picking is open until {date}', at: quiz.endsAt };
      case 'counting': return { text: 'The answers are being counted.', at: quiz.closesAt };
      default: return { text: 'Closed on {date}', at: quiz.closesAt };
    }
  }
}
