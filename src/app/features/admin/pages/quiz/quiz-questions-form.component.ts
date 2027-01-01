import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { Text2 } from '../../../quiz/quiz.model';
import { QuizService } from '../../../quiz/quiz.service';
import { EditedQuestion, PastQuestion, QuizLimits, matchesSearch, passChoices, passAfter } from './quiz-admin.model';

/** What the form starts with: a new object fills it again. */
export interface QuizFormStart { questions: EditedQuestion[]; pass: number; checkedBy: string; usedAt: number[]; limits: QuizLimits }
interface FormQuestion extends EditedQuestion { usedAt: number }

const empty = (): Text2 => ({ en: '', fr: '' });

/** The questions of a weekly quiz in English and in French: a draft, or a quiz corrected before anybody has played. The buttons come from the page. */
@Component({
  selector: 'app-quiz-questions-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, MatButtonModule, MatIconModule],
  template: `
    <div class="mt-3 space-y-6">
      @for (question of form(); track question; let q = $index) {
        <fieldset class="min-w-0 space-y-2 rounded-lg border border-gray-200 p-3" data-testid="quiz-form-question">
          <legend class="px-1 font-semibold text-[#032D42]">Question {{ q + 1 }}</legend>
          @if (question.usedAt) {
            <p class="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">Used in the quiz that closed on {{ question.usedAt | date: 'd MMMM y' }}: its answer is public. Refused when prizes are on.</p>
          }
          <div class="grid gap-2 sm:grid-cols-2">
            <textarea rows="2" [ngModelOptions]="alone" [(ngModel)]="question.text.en" maxlength="400" placeholder="Question in English" [attr.aria-label]="'Question ' + (q + 1) + ' in English'" class="w-full rounded-lg border border-gray-300 p-2 text-sm"></textarea>
            <textarea rows="2" [ngModelOptions]="alone" [(ngModel)]="question.text.fr" maxlength="400" placeholder="Question in French" [attr.aria-label]="'Question ' + (q + 1) + ' in French'" class="w-full rounded-lg border border-gray-300 p-2 text-sm"></textarea>
          </div>
          @for (choice of question.choices; track choice; let c = $index) {
            <div class="flex items-center gap-2">
              <input type="radio" [name]="'answer' + q" [checked]="question.answer === c" (change)="question.answer = c" [attr.aria-label]="'Choice ' + (c + 1) + ' is the right answer'" class="h-5 w-5 shrink-0" />
              <div class="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                <input [ngModelOptions]="alone" [(ngModel)]="choice.en" maxlength="160" [placeholder]="'Choice ' + (c + 1) + ' in English'" [attr.aria-label]="'Question ' + (q + 1) + ', choice ' + (c + 1) + ' in English'" class="h-10 w-full min-w-0 rounded-lg border border-gray-300 px-2 text-sm" />
                <input [ngModelOptions]="alone" [(ngModel)]="choice.fr" maxlength="160" [placeholder]="'Choice ' + (c + 1) + ' in French'" [attr.aria-label]="'Question ' + (q + 1) + ', choice ' + (c + 1) + ' in French'" class="h-10 w-full min-w-0 rounded-lg border border-gray-300 px-2 text-sm" />
              </div>
              @if (question.choices.length > start().limits.choices.min) {
                <button type="button" (click)="removeChoice(question, c)" [attr.aria-label]="'Remove choice ' + (c + 1) + ' of question ' + (q + 1)" class="grid h-10 w-10 shrink-0 place-items-center rounded-full text-gray-500 hover:bg-gray-100"><mat-icon aria-hidden="true">close</mat-icon></button>
              }
            </div>
          }
          <div class="flex flex-wrap gap-2">
            @if (question.choices.length < start().limits.choices.max) {
              <button mat-stroked-button type="button" (click)="addChoice(question)">Add a choice</button>
            }
            <button mat-stroked-button type="button" (click)="trueOrFalse(question)">True or false</button>
          </div>
          <div class="grid gap-2 sm:grid-cols-2">
            <textarea rows="2" [ngModelOptions]="alone" [(ngModel)]="question.explanation.en" maxlength="600" placeholder="Explanation in English" [attr.aria-label]="'Explanation ' + (q + 1) + ' in English'" class="w-full rounded-lg border border-gray-300 p-2 text-sm"></textarea>
            <textarea rows="2" [ngModelOptions]="alone" [(ngModel)]="question.explanation.fr" maxlength="600" placeholder="Explanation in French" [attr.aria-label]="'Explanation ' + (q + 1) + ' in French'" class="w-full rounded-lg border border-gray-300 p-2 text-sm"></textarea>
          </div>
          @if (form().length > start().limits.questions.min) {
            <button mat-stroked-button type="button" (click)="removeQuestion(q)">Remove question {{ q + 1 }}</button>
          }
        </fieldset>
      }

      <div class="flex flex-wrap items-center gap-2">
        @if (form().length < start().limits.questions.max) {
          <button mat-stroked-button type="button" (click)="addQuestion()"><mat-icon>add</mat-icon>Add a question</button>
        }
        <button mat-stroked-button type="button" (click)="togglePast()" [attr.aria-expanded]="pastOpen()"><mat-icon>history</mat-icon>Take from past quizzes</button>
        <span class="text-sm text-gray-600" data-testid="quiz-form-count">{{ form().length }} questions ({{ start().limits.questions.min }} to {{ start().limits.questions.max }})</span>
      </div>

      @if (pastOpen()) {
        <section class="rounded-lg border border-gray-200 bg-gray-50 p-3" data-testid="quiz-past-questions">
          @if (past(); as list) {
            <label class="block text-sm font-semibold text-[#032D42]">Search past questions
              <input type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" [ngModelOptions]="alone" class="mt-1 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 font-normal" />
            </label>
            <ul class="mt-2 max-h-96 divide-y divide-gray-200 overflow-y-auto text-sm">
              @for (item of shownPast(); track item) {
                <li class="flex items-start gap-3 py-2">
                  <span class="min-w-0 flex-1">
                    <span class="block font-semibold text-[#032D42]">{{ item.text.en }}</span>
                    <span class="block text-xs text-gray-600">{{ item.usedAt | date: 'd MMMM y' }} · {{ item.right }} of {{ item.took }} had it right{{ item.withdrawn ? ' · withdrawn: it was wrong' : '' }}</span>
                  </span>
                  <button mat-stroked-button type="button" (click)="take(item)">Take</button>
                </li>
              } @empty {
                <li class="py-2 text-gray-500">{{ list.length ? 'No question with these words.' : 'No quiz has finished yet.' }}</li>
              }
            </ul>
          } @else {
            <p class="text-sm text-gray-500" role="status">{{ pastFailure() || 'Loading…' }}</p>
          }
        </section>
      }

      <p class="text-sm text-gray-600">Mark the right answer with the round button. Each player sees the questions and choices in a different order; two choices keep their order.</p>
      <label class="block text-sm font-semibold text-[#032D42]">Right answers needed for the badge
        <select [ngModel]="pass()" (ngModelChange)="pass.set(+$event)" [ngModelOptions]="alone" class="mt-1 block h-10 rounded-lg border border-gray-300 bg-white px-3 font-normal" data-testid="quiz-form-pass">
          @for (count of passList(); track count) {
            <option [ngValue]="count">{{ count === form().length ? 'All ' + count : count + ' of ' + form().length }}</option>
          }
        </select>
        <span class="mt-1 block text-xs font-normal text-gray-500">With prizes on, it must be all.</span>
      </label>
      <label class="block text-sm font-semibold text-[#032D42]">Checked by (the teacher who checked the questions)
        <input [ngModelOptions]="alone" [(ngModel)]="checkedBy" maxlength="120" class="mt-1 h-10 w-full max-w-md rounded-lg border border-gray-300 px-3 font-normal" />
      </label>
      <ng-content />
    </div>
  `,
})
export class QuizQuestionsFormComponent {
  private readonly quiz = inject(QuizService);
  private readonly toast = inject(HotToastService);

  readonly start = input.required<QuizFormStart>();
  protected readonly alone = { standalone: true };
  protected readonly form = signal<FormQuestion[]>([]);
  protected readonly pass = signal(0);
  protected readonly passList = computed(() => passChoices(this.form().length));
  protected checkedBy = '';

  protected readonly pastOpen = signal(false);
  protected readonly past = signal<PastQuestion[] | null>(null);
  protected readonly pastFailure = signal('');
  protected readonly search = signal('');
  protected readonly shownPast = computed(() => (this.past() ?? []).filter((item) => matchesSearch(item, this.search())).slice(0, 50));

  constructor() {
    effect(() => {
      const start = this.start();
      untracked(() => {
        this.form.set(structuredClone(start.questions).map((question, index) => ({ ...question, usedAt: start.usedAt[index] ?? 0 })));
        this.pass.set(start.pass);
        this.checkedBy = start.checkedBy;
      });
    });
  }

  /** What is sent to the server. */
  value(): { questions: Pick<EditedQuestion, 'text' | 'choices' | 'answer' | 'explanation'>[]; pass: number; checkedBy: string } {
    return { questions: this.form().map(({ text, choices, answer, explanation }) => ({ text, choices, answer, explanation })), pass: this.pass(), checkedBy: this.checkedBy };
  }

  /** The questions as they are typed now. */
  current(): EditedQuestion[] {
    return this.form();
  }

  /** The questions after an import. Their check by a teacher starts again. */
  fill(questions: EditedQuestion[]): void {
    this.setForm(structuredClone(questions).map((question) => ({ ...question, usedAt: (question as Partial<FormQuestion>).usedAt ?? 0 })));
    this.checkedBy = '';
  }

  /** After saving: which questions were used before, without losing what is typed. */
  markUsed(usedAt: number[]): void {
    this.form.update((list) => {
      list.forEach((question, index) => (question.usedAt = usedAt[index] ?? 0));
      return [...list];
    });
  }

  private setForm(list: FormQuestion[]): void {
    this.pass.set(passAfter(this.pass(), this.form().length, list.length));
    this.form.set(list);
  }

  protected addQuestion(): void {
    const { choices } = this.start().limits;
    this.setForm([...this.form(), { text: empty(), choices: Array.from({ length: choices.start }, empty), answer: -1, explanation: empty(), usedAt: 0 }]);
  }

  protected removeQuestion(index: number): void {
    const { text, explanation, choices } = this.form()[index];
    const typed = [text, explanation, ...choices].some((item) => item.en || item.fr);
    if (typed && !window.confirm(`Remove question ${index + 1} with its choices?`)) return;
    this.setForm(this.form().filter((_, i) => i !== index));
  }

  protected addChoice(question: FormQuestion): void {
    question.choices = [...question.choices, empty()];
  }

  protected removeChoice(question: FormQuestion, index: number): void {
    question.choices = question.choices.filter((_, i) => i !== index);
    if (question.answer === index) question.answer = -1;
    else if (question.answer > index) question.answer--;
  }

  protected trueOrFalse(question: FormQuestion): void {
    if (question.choices.some((choice) => choice.en || choice.fr) && !window.confirm('Replace the choices of this question with True and False?')) return;
    question.choices = [{ en: 'True', fr: 'Vrai' }, { en: 'False', fr: 'Faux' }];
    question.answer = -1;
  }

  protected async togglePast(): Promise<void> {
    this.pastOpen.update((open) => !open);
    if (!this.pastOpen() || this.past()) return;
    try {
      this.pastFailure.set('');
      this.past.set((await this.quiz.admin<{ questions: PastQuestion[] }>('pastQuestions')).questions);
    } catch (error) {
      this.pastFailure.set(this.quiz.message(error));
    }
  }

  /** Fills the first empty question, or adds one. */
  protected take(item: PastQuestion): void {
    const { text, choices, answer, explanation, usedAt } = structuredClone(item);
    const question: FormQuestion = { text, choices, answer, explanation, usedAt };
    const list = this.form();
    if (list.some((other) => other.text.en === text.en)) return void this.toast.info('This question is already in the quiz.');
    const free = list.findIndex((other) => !other.text.en && !other.text.fr);
    if (free < 0 && list.length >= this.start().limits.questions.max) return void this.toast.error(`A quiz has ${list.length} questions at most.`);
    this.setForm(free < 0 ? [...list, question] : list.map((other, index) => (index === free ? question : other)));
    this.toast.success(`Added as question ${(free < 0 ? list.length : free) + 1}.`);
  }
}
