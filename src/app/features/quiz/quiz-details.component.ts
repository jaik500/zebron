import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { QuizMe } from './quiz.model';
import { QuizService } from './quiz.service';

/** "Your details for the prize": asked once, before the first pick. */
@Component({
  selector: 'app-quiz-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <form (ngSubmit)="save(false)" class="space-y-3" data-testid="quiz-details">
      <div>
        <h3 class="text-lg font-semibold text-navy">{{ 'Your details for the prize' | t }}</h3>
        <p class="mt-1 text-sm text-slate-600">{{ 'You give them once. Only Zebron sees your date of birth and your number.' | t }}</p>
      </div>
      <label class="block text-sm font-semibold text-navy">{{ 'Nickname (optional)' | t }}
        <input name="nickname" [(ngModel)]="nickname" maxlength="20" autocomplete="off" class="mt-1 h-11 w-full rounded-lg border border-brand-line bg-white px-3 font-normal" />
        <span class="mt-1 block text-xs font-normal text-slate-500">{{ 'If you win, other members see it. Do not use your full name or another person’s. Without a nickname you are shown as “Player” and a number.' | t }}</span>
      </label>
      @if (!me().birthDateGiven) {
        <label class="block text-sm font-semibold text-navy">{{ 'Date of birth' | t }}
          <input type="date" name="birthDate" [(ngModel)]="birthDate" required class="mt-1 h-11 w-full rounded-lg border border-brand-line bg-white px-3 font-normal" />
          <span class="mt-1 block text-xs font-normal text-slate-500">{{ 'Check it well: it cannot be changed afterwards.' | t }}</span>
        </label>
      }
      <fieldset>
        <legend class="text-sm font-semibold text-navy">{{ 'Your own MTN or Orange number in Cameroon' | t }}</legend>
        <div class="mt-1 flex gap-2">
          <select name="operator" [(ngModel)]="operator" class="h-11 rounded-lg border border-brand-line bg-white px-2" [attr.aria-label]="'Operator' | t">
            <option value="mtn">MTN</option>
            <option value="orange">Orange</option>
          </select>
          <input type="tel" name="payoutNumber" [(ngModel)]="payoutNumber" inputmode="tel" autocomplete="tel" class="h-11 min-w-0 flex-1 rounded-lg border border-brand-line bg-white px-3" [attr.aria-label]="'Mobile number' | t" />
        </div>
      </fieldset>
      <label class="flex items-start gap-3 text-sm text-slate-700">
        <input type="checkbox" name="acceptRules" [(ngModel)]="acceptRules" class="mt-1 h-5 w-5 shrink-0" />
        <span>{{ 'I accept the rules: I live in Cameroon, this is my own number, and I take part with one account only.' | t }}</span>
      </label>
      @if (error()) {
        <p class="rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ error() }}</p>
      }
      <div class="flex flex-wrap gap-2">
        <button type="submit" [disabled]="busy()" class="h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">{{ 'Save my details' | t }}</button>
        <button type="button" (click)="save(true)" [disabled]="busy()" class="h-11 rounded-full border border-brand-line px-5 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">{{ 'Use my details from Zebron rewards' | t }}</button>
      </div>
    </form>
  `,
})
export class QuizDetailsComponent {
  private readonly quiz = inject(QuizService);
  readonly me = input.required<QuizMe>();
  readonly saved = output<void>();

  protected nickname = '';
  protected birthDate = '';
  protected operator = 'mtn';
  protected payoutNumber = '';
  protected acceptRules = false;
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected async save(useRewards: boolean): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.quiz.member('saveDetails', {
        useRewards, nickname: this.nickname.trim() || this.me().nickname, acceptRules: this.acceptRules,
        birthDate: this.birthDate, operator: this.operator, payoutNumber: this.payoutNumber,
      });
      this.saved.emit();
    } catch (error) {
      this.error.set(this.quiz.message(error));
    } finally {
      this.busy.set(false);
    }
  }
}
