import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { QuizService } from '../quiz/quiz.service';
import { LadderPlace, LadderRanking } from './ladder.model';
import { LadderService } from './ladder.service';

/** The ranking of this week or the week before: the first 50, by nickname. */
@Component({
  selector: 'app-ladder-ranking',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, TranslatePipe],
  template: `
    <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="ladder-ranking">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-semibold text-navy">{{ 'Ranking' | t }}</h2>
        <div class="flex gap-1">
          @for (choice of [false, true]; track choice) {
            <button type="button" (click)="earlier.set(choice)" [attr.aria-pressed]="earlier() === choice" class="h-9 whitespace-nowrap rounded-full border px-3 text-sm font-semibold" [class]="earlier() === choice ? 'border-brand bg-brand text-white' : 'border-brand-line bg-white text-brand'">{{ (choice ? 'Last week' : 'This week') | t }}</button>
          }
        </div>
      </div>
      @if (failure()) {
        <p class="mt-3 text-sm text-rose-800" role="alert">{{ failure() }}</p>
      } @else if (ranking(); as r) {
        <p class="mt-1 text-sm text-slate-600">{{ (earlier() ? 'It ended on {date}.' : 'It ends on {date}.') | t: { date: (r.endsAt | date: 'EEEE d MMMM, HH:mm') } }}{{ earlier() ? '' : ' ' + ('The list can be half a minute behind.' | t) }}</p>
        <ol class="mt-2 divide-y divide-brand-line-soft">
          @for (item of r.places; track item.line) {
            <li class="flex min-h-11 items-center gap-3 py-1 text-sm" [class]="item.me ? 'rounded-lg bg-brand-soft px-2 font-semibold' : ''">
              <span class="w-7 shrink-0 text-right font-semibold text-slate-500">{{ item.place }}</span>
              <span class="min-w-0 flex-1 truncate text-navy">{{ item.nickname || ('Player {n}' | t: { n: item.neutral }) }}{{ item.me ? ' · ' + ('you' | t) : '' }}</span>
              <span class="shrink-0 font-semibold text-navy">{{ num(item.points) }}</span>
              @if (item.nickname && !item.me) {
                <button type="button" (click)="report(item)" class="min-h-9 shrink-0 text-xs text-slate-500 underline" [attr.aria-label]="('Report this nickname' | t) + ': ' + item.nickname">{{ 'Report' | t }}</button>
              }
            </li>
          } @empty {
            <li class="py-2 text-sm text-slate-600">{{ (earlier() ? 'Nobody had points in that week.' : 'Nobody has points yet this week.') | t }}</li>
          }
        </ol>
      } @else {
        <p class="mt-3 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      }
    </section>
  `,
})
export class LadderRankingComponent {
  private readonly service = inject(LadderService);
  private readonly quiz = inject(QuizService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);

  /** Changes when the player's points or name change, so that the list is read again. */
  readonly version = input(0);
  protected readonly earlier = signal(false);
  protected readonly ranking = signal<LadderRanking | null>(null);
  protected readonly failure = signal('');

  constructor() {
    effect(() => {
      this.version();
      const earlier = this.earlier();
      untracked(() => void this.load(earlier));
    });
  }

  /** 3,200 in English, 3 200 in French. */
  protected num(value: number): string {
    return value.toLocaleString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US');
  }

  private async load(earlier: boolean): Promise<void> {
    this.failure.set('');
    try {
      const ranking = await this.service.ranking(earlier);
      if (earlier === this.earlier()) this.ranking.set(ranking);
    } catch (error) {
      this.failure.set(this.quiz.message(error));
    }
  }

  protected async report(item: LadderPlace): Promise<void> {
    const text = window.prompt(this.i18n.t('What is wrong with this nickname?'))?.trim();
    if (!text) return;
    try {
      await this.service.member('report', { what: 'name', line: item.line, earlier: this.earlier(), text });
      this.toast.success(this.i18n.t('Thank you. Zebron will look at it.'));
    } catch (error) {
      this.toast.error(this.quiz.message(error));
    }
  }
}
