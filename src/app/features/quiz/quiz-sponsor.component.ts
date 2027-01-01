import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { QuizSponsor } from './quiz.model';

/** "Sponsored by …" with the logo. A link to the sponsor's site says that it leaves Zebron and is marked as paid. */
@Component({
  selector: 'app-quiz-sponsor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    <div class="my-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600" data-testid="quiz-sponsor">
      @if (sponsor().logo) {
        <img [src]="sponsor().logo" alt="" class="h-8 max-w-24 shrink-0 object-contain" />
      }
      <span class="min-w-0 break-words">{{ 'Sponsored by {name}' | t: { name: sponsor().name } }}</span>
      @if (link() && sponsor().url) {
        <a [href]="sponsor().url" target="_blank" rel="sponsored noopener noreferrer" class="inline-flex min-h-8 items-center gap-1 font-semibold text-brand hover:underline">{{ 'Visit the sponsor’s site' | t }}<mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">open_in_new</mat-icon></a>
      }
    </div>
  `,
})
export class QuizSponsorComponent {
  readonly sponsor = input.required<QuizSponsor>();
  /** No link inside another link, or beside the Play button. */
  readonly link = input(true);
}
