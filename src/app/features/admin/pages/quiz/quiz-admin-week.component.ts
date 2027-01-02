import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { firstValueFrom } from 'rxjs';

import { QuizKind, QuizPhase, QuizWinner, Text2 } from '../../../quiz/quiz.model';
import { QuizService } from '../../../quiz/quiz.service';
import { csvCell } from '../../../rewards/rewards.model';
import { QuizAboutFormComponent } from './quiz-about-form.component';
import { EditedQuestion, PERSON_STATE, PHASE_LABEL, QuizAbout, QuizAboutSponsor, QuizLimits, postText, sponsorTotals } from './quiz-admin.model';
import { QuizImportData, QuizImportDialogComponent, QuizImportResult } from './quiz-import-dialog.component';
import { QuizFormStart, QuizQuestionsFormComponent } from './quiz-questions-form.component';

interface Page {
  weekId: string;
  kind: QuizKind;
  title: Text2;
  openHours: number;
  sponsor: QuizAboutSponsor | null;
  logoMax: number;
  aboutEditable: boolean;
  phase: QuizPhase;
  opensAt: number;
  closesAt: number;
  picksOpenAt: number;
  endsAt: number;
  settings: { prizesOn: boolean; winners: number; prizePoints: number };
  checkedBy: string;
  preparer: boolean;
  /** Scheduled or open, nobody has sent answers, and this person knows the answers. */
  editable: boolean;
  pass: number;
  total: number;
  limits: QuizLimits;
  usedAt: number[];
  preparers: { uid: string; name: string }[];
  revealed: { uid: string; name: string; at: number; reason: string }[];
  fingerprint: string;
  cancelReason: string;
  withdrawn: number[];
  /** opened: only for a quiz with a sponsor. */
  steps: { opened: number | null; took: number; perfect: number | null; mayPick: number | null; picked: number | null; won: number | null };
  questions: EditedQuestion[] | null;
  problems: string[];
  outcome: { numbers: number; winning: number[]; toNext: number; seed: string; winners: (QuizWinner & { uid: string })[] } | null;
}
interface Person { uid: string; name: string; answeredAt: number; state: string; pickedAt: number; number: number; won: string }
type View = 'questions' | 'qualified' | 'picked' | 'winners';

/** Admin → Pick a Number → one quiz (/admin/quiz/:weekId): prepare it, follow it, and see who qualified, picked and won. */
@Component({
  selector: 'app-quiz-admin-week',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, MatButtonModule, MatIconModule, QuizAboutFormComponent, QuizQuestionsFormComponent],
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex min-h-8 max-w-5xl items-center justify-between gap-3 px-4 py-1 sm:px-6">
          <h1 class="truncate text-[13px] font-medium text-white">{{ page()?.title?.en || (page()?.opensAt ? 'Quiz of ' + (page()!.opensAt | date: 'd MMMM y') : page()?.kind === 'other' ? 'Another quiz' : 'New Quiz of the Week') }}</h1>
          <a mat-stroked-button class="zb-back-nav !border-white/40 !text-white" routerLink="/admin/quiz"><mat-icon>arrow_back</mat-icon>Pick a Number</a>
        </div>
      </header>

      <main class="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6">
        @if (!page()) {
          <p class="text-sm text-gray-500" role="status">{{ failure() || 'Loading…' }}</p>
        } @else {
          @let p = page()!;
          <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
            <div class="flex items-start justify-between gap-3">
              <p class="min-w-0 font-semibold text-[#032D42]" data-testid="quiz-phase">{{ phaseLabel[p.phase] }}{{ p.phase === 'cancelled' ? ': ' + p.cancelReason : '' }}</p>
              @if (p.phase === 'draft' && p.preparer && p.questions) {
                <button type="button" (click)="importQuestions()" [disabled]="busy()" aria-label="Import questions" title="Import questions" data-testid="quiz-import" class="inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-2 text-sm font-semibold text-brand-dark hover:bg-gray-50 disabled:opacity-50 sm:px-4">
                  <mat-icon aria-hidden="true">upload_file</mat-icon><span class="hidden sm:inline">Import questions</span>
                </button>
              }
            </div>
            @if (p.sponsor) {
              <p class="text-sm text-gray-600" data-testid="quiz-admin-sponsor">Sponsored by {{ p.sponsor.name || '…' }}. Agreement: {{ p.sponsor.agreement || 'missing' }}.</p>
            }
            @if (p.opensAt) {
              <p class="text-sm text-gray-600">
                Open {{ p.opensAt | date: 'EEE d MMM, HH:mm' }} to {{ p.closesAt | date: 'EEE d MMM, HH:mm' }}{{ p.settings.prizesOn ? '. Picking ' : '. Finished ' }}{{ p.picksOpenAt | date: 'EEE d MMM, HH:mm' }}{{ p.settings.prizesOn ? ' to ' + (p.endsAt | date: 'EEE d MMM, HH:mm') : '' }}.
                {{ p.settings.prizesOn ? p.settings.winners + ' numbers win ' + p.settings.prizePoints + ' points each.' : 'Badges only, no prizes.' }}
              </p>
            }
            @if (p.phase !== 'draft') {
              <ol class="mt-4 flex gap-2 overflow-x-auto" data-testid="quiz-steps">
                @for (step of steps(p); track step.label) {
                  <li class="min-w-24 flex-1 rounded-lg bg-gray-50 p-3"><p class="text-xs text-gray-500">{{ step.label }}</p><p class="text-xl font-bold text-[#032D42]">{{ step.value === null ? '–' : (step.value | number) }}</p></li>
                }
              </ol>
              @if (p.phase === 'picking') {
                <p class="mt-2 text-xs text-gray-500">Nobody can see the winning numbers or how many prizes are left until the picking closes. Administrators cannot either.</p>
              }
            }
            <div class="mt-3 flex flex-wrap gap-2">
              @if (p.phase === 'soon' || p.phase === 'open') {
                <button mat-flat-button type="button" (click)="copyPost()"><mat-icon>content_copy</mat-icon>Copy the RondConnect post</button>
              }
              @if (p.editable && !editing()) {
                <button mat-stroked-button type="button" (click)="edit()" [disabled]="busy()"><mat-icon>edit</mat-icon>Edit questions</button>
              }
              @if (p.aboutEditable && p.kind === 'other' && p.phase !== 'draft' && !aboutOpen()) {
                <button mat-stroked-button type="button" (click)="aboutOpen.set(true)" [disabled]="busy()">Edit title and sponsor</button>
              }
              @if (p.sponsor && p.steps.perfect !== null) {
                <button mat-flat-button type="button" (click)="copyTotals()"><mat-icon>content_copy</mat-icon>Copy the totals for the sponsor</button>
              }
              @if (p.phase === 'done' || p.phase === 'cancelled') {
                <button mat-stroked-button type="button" (click)="useAgain()" [disabled]="busy()"><mat-icon>replay</mat-icon>Use again</button>
              }
              @if (p.phase === 'soon' && p.preparer) {
                <button mat-stroked-button type="button" (click)="act('backToDraft', {}, 'Back to a draft.')" [disabled]="busy()">Back to draft</button>
              }
              @if (p.phase === 'open') {
                <button mat-stroked-button type="button" (click)="extend()" [disabled]="busy()">Keep open longer</button>
              }
              @if (p.phase === 'soon' || p.phase === 'open') {
                <button mat-stroked-button type="button" (click)="cancel()" [disabled]="busy()">Cancel this quiz</button>
              }
            </div>
            @if (p.editable) {
              <p class="mt-3 rounded-lg bg-brand-soft p-3 text-sm text-brand-dark" data-testid="quiz-editable">Nobody has played yet: you can still change the questions. The opening and closing times stay.</p>
            } @else if (p.phase === 'open' && p.steps.took && p.questions) {
              <p class="mt-3 text-sm text-gray-600">{{ p.steps.took === 1 ? 'One person has' : (p.steps.took | number) + ' people have' }} sent answers, so the questions can no longer be changed. A wrong question can be withdrawn.</p>
            }
            <p class="mt-3 text-xs text-gray-500">Prepared by {{ names(p.preparers) }}{{ p.checkedBy ? '. Questions checked by ' + p.checkedBy : '' }}.</p>
            @for (person of p.revealed; track person.uid) {
              <p class="text-xs text-amber-800">{{ person.name }} opened the answers early on {{ person.at | date: 'd MMM, HH:mm' }}: {{ person.reason }}</p>
            }
          </section>

          @if (p.kind === 'other' && p.aboutEditable && (p.phase === 'draft' || aboutOpen())) {
            <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
              <h2 class="text-lg font-semibold text-[#032D42]">Title and sponsor</h2>
              @if (aboutStart(); as from) {
                <app-quiz-about-form [start]="from" [draft]="p.phase === 'draft'" [logoMax]="p.logoMax">
                  @if (p.phase !== 'draft') {
                    <div class="flex flex-wrap gap-2">
                      <button mat-flat-button type="button" (click)="saveAbout()" [disabled]="busy()">Save title and sponsor</button>
                      <button mat-stroked-button type="button" (click)="closeAbout()" [disabled]="busy()">Leave without saving</button>
                    </div>
                    @if (problems().length && !editing()) {
                      <ul class="list-disc rounded-lg bg-amber-50 py-3 pl-8 pr-3 text-amber-950">
                        @for (problem of problems(); track problem) {
                          <li>{{ problem }}</li>
                        }
                      </ul>
                    }
                  } @else {
                    <p class="text-xs text-gray-500">Saved together with the questions, by Save draft or Save and schedule.</p>
                  }
                </app-quiz-about-form>
              }
            </section>
          }

          @if (p.phase !== 'draft') {
            <nav class="flex gap-2 overflow-x-auto" aria-label="Quiz">
              @for (item of views; track item.key) {
                <button type="button" (click)="show(item.key)" [attr.aria-current]="view() === item.key ? 'page' : null" class="h-10 shrink-0 rounded-full border px-4 text-sm font-semibold" [class]="view() === item.key ? 'border-brand bg-brand text-white' : 'border-gray-300 bg-white text-gray-700'">{{ item.label }}</button>
              }
            </nav>
          }

          @switch (view()) {
            @case ('questions') {
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                @if (!p.questions) {
                  <h2 class="text-lg font-semibold text-[#032D42]">Questions are hidden</h2>
                  <p class="mt-1 text-sm text-gray-600">Until the quiz closes, only the people who prepare it see the questions and answers.</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    @if (p.preparers.length < 2 && (p.phase === 'draft' || p.phase === 'soon')) {
                      <button mat-flat-button type="button" (click)="act('prepare', {}, 'You now prepare this quiz.')" [disabled]="busy()">Help to prepare it</button>
                    }
                    <button mat-stroked-button type="button" (click)="reveal()" [disabled]="busy()">Show answers now</button>
                  </div>
                  <p class="mt-2 text-xs text-gray-500">Whoever has seen the answers cannot take part in this quiz.</p>
                } @else if (p.phase === 'draft' && p.preparer || editing()) {
                  <h2 class="text-lg font-semibold text-[#032D42]">{{ editing() ? 'Correct the questions' : 'Questions, in English and in French' }}</h2>
                  @if (start(); as from) {
                    <app-quiz-questions-form [start]="from">
                      @if (editing()) {
                        <p class="text-sm text-gray-600">Write again who checked the questions. If someone sends answers before you save, the change is refused.</p>
                        <div class="flex flex-wrap gap-2">
                          <button mat-flat-button type="button" (click)="saveEdit()" [disabled]="busy()">Save the corrected quiz</button>
                          <button mat-stroked-button type="button" (click)="editing.set(false)" [disabled]="busy()">Leave without saving</button>
                        </div>
                      } @else {
                        <div class="flex flex-wrap gap-2">
                          <button mat-stroked-button type="button" (click)="saveDraft()" [disabled]="busy()">Save draft</button>
                          <button mat-stroked-button type="button" (click)="deleteDraft()" [disabled]="busy()">Delete draft</button>
                        </div>
                        <div class="border-t border-gray-200 pt-4">
                          <label class="block text-sm font-semibold text-[#032D42]">Opens (your computer’s time)
                            <input type="datetime-local" name="opensAt" [(ngModel)]="opensAt" class="mt-1 block h-10 rounded-lg border border-gray-300 px-3 font-normal" />
                          </label>
                          <button mat-flat-button type="button" class="!mt-3" (click)="schedule()" [disabled]="busy()">Save and schedule</button>
                        </div>
                      }
                      @if (problems().length) {
                        <ul class="list-disc rounded-lg bg-amber-50 py-3 pl-8 pr-3 text-sm text-amber-950" data-testid="quiz-problems">
                          @for (problem of problems(); track problem) {
                            <li>{{ problem }}</li>
                          }
                        </ul>
                      }
                    </app-quiz-questions-form>
                  }
                } @else {
                  <h2 class="text-lg font-semibold text-[#032D42]">Questions and answers</h2>
                  <ol class="mt-3 space-y-5 text-sm">
                    @for (question of p.questions; track $index; let q = $index) {
                      <li>
                        <p class="font-semibold text-[#032D42]">{{ q + 1 }}. {{ question.text.en }}</p>
                        <p class="text-gray-500">{{ question.text.fr }}</p>
                        <ul class="mt-1 space-y-1">
                          @for (choice of question.choices; track $index; let c = $index) {
                            <li class="flex items-center gap-2" [class.font-semibold]="c === question.answer" [class.text-emerald-800]="c === question.answer">
                              <mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] !leading-none">{{ c === question.answer ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                              <span class="min-w-0 flex-1">{{ choice.en }} / {{ choice.fr }}{{ c === question.answer ? ' (right answer)' : '' }}</span>
                              @if (question.counts?.length) {
                                <span class="shrink-0 text-gray-600">{{ question.counts![c] | number }} chose it</span>
                              }
                            </li>
                          }
                        </ul>
                        <p class="mt-1 text-gray-600">{{ question.explanation.en }}</p>
                        @if (p.withdrawn.includes(q)) {
                          <p class="mt-1 rounded bg-amber-50 p-2 text-amber-900">Withdrawn: it counts as right for everyone.</p>
                        } @else if (p.phase === 'open' || p.phase === 'checking') {
                          <button mat-stroked-button type="button" class="!mt-2" (click)="withdraw(q)" [disabled]="busy()">Withdraw this question</button>
                        }
                      </li>
                    }
                  </ol>
                }
              </section>
            }

            @case ('winners') {
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-[#032D42]">Winners</h2>
                @if (p.outcome; as end) {
                  <p class="mt-1 text-sm text-gray-600">Winning numbers: {{ end.winning.join(', ') }} of {{ end.numbers }}. Prizes that go to the next quiz: {{ end.toNext }}.</p>
                  <ul class="mt-3 divide-y divide-gray-100 text-sm" data-testid="quiz-admin-winners">
                    @for (winner of end.winners; track winner.number) {
                      <li class="flex flex-wrap items-center gap-3 py-2">
                        <span class="min-w-0 flex-1">No. {{ winner.number }} · {{ winner.cancelled ? 'Win cancelled' : winner.former ? 'Former player' : winner.nickname || 'Player ' + winner.neutral }}{{ winner.how === 'draw' ? ' · from the draw' : '' }}
                          @if (winner.uid) {
                            · <a class="text-brand underline" [routerLink]="['/community/users', winner.uid]">account</a>
                          }
                        </span>
                        @if (!winner.cancelled && winner.uid) {
                          <button mat-stroked-button type="button" (click)="cancelWin(winner.number)" [disabled]="busy()">Cancel this win</button>
                        }
                      </li>
                    } @empty {
                      <li class="py-2 text-gray-500">Nobody won.</li>
                    }
                  </ul>
                } @else {
                  <p class="mt-1 text-sm text-gray-600">{{ p.settings.prizesOn ? 'The winners are shown when the picking has closed.' : 'This quiz has no prizes.' }}</p>
                }
              </section>
            }

            @default {
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="text-lg font-semibold text-[#032D42]">{{ view() === 'picked' ? 'Picked a number' : 'Earned the badge' }}</h2>
                  <button mat-stroked-button type="button" (click)="exportCsv()" [disabled]="busy() || !people().length"><mat-icon>download</mat-icon>Export CSV</button>
                </div>
                <ul class="mt-3 divide-y divide-gray-100 text-sm" data-testid="quiz-people">
                  @for (person of shownPeople(); track person.uid) {
                    <li class="flex flex-wrap items-center gap-x-3 py-2">
                      <a class="min-w-0 flex-1 truncate font-semibold text-brand" [routerLink]="['/community/users', person.uid]">{{ person.name }}</a>
                      <span class="text-gray-600">{{ stateLabel(person) }}{{ person.number ? ' · No. ' + person.number + ' · ' + (person.pickedAt | date: 'EEE d MMM, HH:mm') : '' }}</span>
                    </li>
                  } @empty {
                    <li class="py-2 text-gray-500">{{ p.phase === 'soon' || p.phase === 'open' || p.phase === 'counting' ? 'Known when the quiz has closed.' : 'Nobody here.' }}</li>
                  }
                </ul>
                @if (nextPage()) {
                  <button mat-stroked-button type="button" (click)="morePeople()" [disabled]="busy()">Show more</button>
                }
              </section>
            }
          }
        }
      </main>
    </div>
  `,
})
export class QuizAdminWeekComponent {
  private readonly quiz = inject(QuizService);
  private readonly toast = inject(HotToastService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly weekId = input.required<string>();
  protected readonly phaseLabel = PHASE_LABEL;
  protected readonly views: { key: View; label: string }[] = [
    { key: 'questions', label: 'Questions and answers' }, { key: 'qualified', label: 'Qualified' }, { key: 'picked', label: 'Picked' }, { key: 'winners', label: 'Winners' },
  ];
  protected readonly page = signal<Page | null>(null);
  protected readonly failure = signal('');
  protected readonly busy = signal(false);
  protected readonly view = signal<View>('questions');
  protected readonly people = signal<Person[]>([]);
  protected readonly nextPage = signal('');
  protected readonly problems = signal<string[]>([]);
  /** What the question form starts with, and whether a scheduled or open quiz is being corrected. */
  protected readonly start = signal<QuizFormStart | null>(null);
  protected readonly editing = signal(false);
  /** The title and the sponsor of a quiz that is not the Quiz of the Week. */
  protected readonly aboutStart = signal<QuizAbout | null>(null);
  protected readonly aboutOpen = signal(false);
  private readonly aboutForm = viewChild(QuizAboutFormComponent);
  private readonly questionsForm = viewChild(QuizQuestionsFormComponent);
  protected opensAt = '';

  constructor() {
    // "Use again" opens another quiz on this same page.
    effect(() => {
      this.weekId();
      untracked(() => {
        this.page.set(null);
        this.view.set('questions');
        this.problems.set([]);
        void this.load();
      });
    });
  }

  private async load(): Promise<void> {
    try {
      const page = await this.quiz.admin<Page>('quiz', { weekId: this.weekId() });
      this.editing.set(false);
      this.start.set(this.startOf(page, page.checkedBy));
      this.aboutOpen.set(false);
      this.aboutStart.set(this.aboutOf(page));
      this.page.set(page);
    } catch (error) {
      this.failure.set(this.quiz.message(error));
    }
  }

  protected steps(page: Page): { label: string; value: number | null }[] {
    const all = [...(page.steps.opened === null ? [] : [{ label: 'Opened it', value: page.steps.opened as number | null }]), { label: 'Took part', value: page.steps.took as number | null }, { label: 'Earned the badge', value: page.steps.perfect }];
    return page.settings.prizesOn ? [...all, { label: 'May pick', value: page.steps.mayPick }, { label: 'Picked', value: page.steps.picked }, { label: 'Won', value: page.steps.won }] : all;
  }

  protected names(people: { name: string }[]): string {
    return people.map((person) => person.name).join(' and ');
  }

  protected async show(view: View): Promise<void> {
    this.view.set(view);
    if (view !== 'qualified' && view !== 'picked') return;
    this.people.set([]);
    this.nextPage.set('');
    await this.morePeople();
  }

  protected shownPeople(): Person[] {
    return this.view() === 'picked' ? this.people().filter((person) => person.number) : this.people();
  }

  protected stateLabel(person: Person): string {
    const won: Record<string, string> = { pick: ' · won', draw: ' · won in the draw', cancelled: ' · win cancelled' };
    return `${PERSON_STATE[person.state] ?? person.state}${won[person.won] ?? ''}`;
  }

  protected async morePeople(): Promise<void> {
    await this.work(async () => {
      const result = await this.quiz.admin<{ rows: Person[]; next: string }>('people', { weekId: this.weekId(), after: this.nextPage() });
      this.people.update((list) => [...list, ...result.rows]);
      this.nextPage.set(result.next);
    });
  }

  private startOf(page: Page, checkedBy: string): QuizFormStart {
    return { questions: page.questions ?? [], pass: page.pass, checkedBy, usedAt: page.usedAt, limits: page.limits };
  }

  private aboutOf(page: Page): QuizAbout {
    return { kind: page.kind, title: page.title, openHours: page.openHours, sponsor: page.sponsor };
  }

  /** Only for a quiz that is not the Quiz of the Week: that one has no title and no sponsor. */
  private async sendAbout(): Promise<void> {
    const form = this.aboutForm();
    const kind = this.page()?.kind;
    if (form && kind === 'other') await this.quiz.admin('saveAbout', { weekId: this.weekId(), kind, ...form.value() });
  }

  protected closeAbout(): void {
    const page = this.page();
    if (page) this.aboutStart.set(this.aboutOf(page));
    this.problems.set([]);
    this.aboutOpen.set(false);
  }

  protected async saveAbout(): Promise<void> {
    await this.work(async () => {
      try {
        await this.sendAbout();
      } catch (error) {
        this.problems.set(this.quiz.problems(error));
        throw error;
      }
      this.problems.set([]);
      this.toast.success('The title and the sponsor are saved.');
      await this.load();
    });
  }

  protected async copyTotals(): Promise<void> {
    const page = this.page();
    if (!page) return;
    const { opened, took, perfect } = page.steps;
    await this.copy(sponsorTotals({ ...page, opened: opened ?? 0, took, perfect: perfect ?? 0 }), 'Copied. The sponsor receives these totals only, never names.');
  }

  /** Sends the draft as it is typed now. */
  private async sendDraft(): Promise<string[]> {
    await this.sendAbout();
    const result = await this.quiz.admin<{ problems: string[]; usedAt: number[] }>('saveDraft', { weekId: this.weekId(), ...this.questionsForm()?.value() });
    this.questionsForm()?.markUsed(result.usedAt);
    this.problems.set(result.problems);
    return result.problems;
  }

  /** Fills the form from a spreadsheet. The draft itself changes only with "Save draft". */
  protected async importQuestions(): Promise<void> {
    const form = this.questionsForm();
    const start = this.start();
    if (!form || !start) return;
    const data: QuizImportData = { current: form.current(), limits: start.limits };
    const result = await firstValueFrom(this.dialog.open<QuizImportDialogComponent, QuizImportData, QuizImportResult>(QuizImportDialogComponent, { data, width: '640px', maxWidth: '95vw' }).afterClosed());
    if (!result) return;
    form.fill(result.questions);
    this.problems.set([]);
    this.toast.success(`${result.added === 1 ? '1 question' : result.added + ' questions'} imported. Press Save draft to keep ${result.added === 1 ? 'it' : 'them'}.`);
  }

  protected async saveDraft(): Promise<void> {
    await this.work(async () => {
      const problems = await this.sendDraft();
      this.toast.success(problems.length ? 'Draft saved. Some parts are still missing.' : 'Draft saved. It is complete.');
    });
  }

  /** The teacher's name is asked again: the questions are no longer the ones they checked. */
  protected edit(): void {
    const page = this.page();
    if (!page) return;
    this.problems.set([]);
    this.start.set(this.startOf(page, ''));
    this.view.set('questions');
    this.editing.set(true);
  }

  protected async saveEdit(): Promise<void> {
    await this.work(async () => {
      try {
        await this.quiz.admin('editQuiz', { weekId: this.weekId(), ...this.questionsForm()?.value() });
      } catch (error) {
        this.problems.set(this.quiz.problems(error));
        throw error;
      }
      this.problems.set([]);
      this.toast.success('The quiz is corrected.');
      await this.load();
    });
  }

  protected async useAgain(): Promise<void> {
    await this.work(async () => {
      const { weekId } = await this.quiz.admin<{ weekId: string }>('createQuiz', { from: this.weekId() });
      await this.router.navigate(['/admin/quiz', weekId]);
      this.toast.success('A new draft with the same questions.');
    });
  }

  protected async schedule(): Promise<void> {
    const opensAt = Date.parse(this.opensAt);
    if (!Number.isFinite(opensAt)) return void this.toast.error('Choose when the quiz opens.');
    await this.work(async () => {
      await this.sendDraft();
      try {
        await this.quiz.admin('schedule', { weekId: this.weekId(), opensAt });
      } catch (error) {
        const problems = this.quiz.problems(error);
        if (problems.length) this.problems.set(problems);
        throw error;
      }
      this.problems.set([]);
      this.toast.success('The quiz is scheduled.');
      await this.load();
    });
  }

  protected async deleteDraft(): Promise<void> {
    if (!window.confirm('Delete this draft with its questions? This cannot be undone.')) return;
    await this.work(async () => {
      await this.quiz.admin('deleteDraft', { weekId: this.weekId() });
      await this.router.navigate(['/admin/quiz']);
    });
  }

  protected async act(action: string, data: Record<string, unknown>, done: string): Promise<void> {
    await this.work(async () => {
      await this.quiz.admin(action, { weekId: this.weekId(), ...data });
      this.toast.success(done);
      await this.load();
    });
  }

  protected async reveal(): Promise<void> {
    const reason = window.prompt('Why do you need the answers before the quiz closes? Your name, the time and the reason are kept, and the other administrators see them.')?.trim();
    if (reason) await this.act('reveal', { reason }, 'The answers are shown.');
  }

  protected async cancel(): Promise<void> {
    const reason = window.prompt('Cancel this quiz for everyone? Answers already sent no longer count. Why?')?.trim();
    if (reason) await this.act('cancel', { reason }, 'The quiz is cancelled.');
  }

  protected async extend(): Promise<void> {
    const hours = Number(window.prompt('How many more hours should it stay open? (1 to 48)', '2'));
    if (!hours) return;
    const reason = window.prompt('Why? (for example: Zebron was down)')?.trim();
    if (reason) await this.act('extend', { hours, reason }, 'The quiz stays open longer.');
  }

  protected async withdraw(question: number): Promise<void> {
    const reason = window.prompt(`Withdraw question ${question + 1}? It then counts as right for everyone. Why?`)?.trim();
    if (reason) await this.act('withdraw', { question, reason }, 'The question is withdrawn.');
  }

  protected async cancelWin(number: number): Promise<void> {
    const reason = window.prompt('Cancel this win? The points not yet redeemed are taken back and the prize goes to the next quiz. The member sees the reason:')?.trim();
    if (reason) await this.act('cancelWin', { number, reason }, 'The win is cancelled.');
  }

  protected async copyPost(): Promise<void> {
    const page = this.page();
    if (!page) return;
    const text = postText({ opensAt: page.opensAt, closesAt: page.closesAt, prizes: page.settings.prizesOn, winners: page.settings.winners, points: page.settings.prizePoints, total: page.total, pass: page.pass, title: page.title, sponsor: page.sponsor?.name }, `${location.origin}/community/quiz/${page.weekId}`);
    await this.copy(text, 'Copied. Paste it as a post in RondConnect.');
  }

  private async copy(text: string, done: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toast.success(done);
    } catch {
      window.prompt('Copy this text:', text);
    }
  }

  protected async exportCsv(): Promise<void> {
    await this.work(async () => {
      const { rows } = await this.quiz.admin<{ rows: Person[] }>('export', { weekId: this.weekId() });
      const when = (value: number) => (value ? new Date(value).toISOString() : '');
      const lines = rows.map((row) => [row.name, this.stateLabel(row), when(row.answeredAt), row.number || '', when(row.pickedAt)].map((cell) => csvCell(cell)).join(','));
      const url = URL.createObjectURL(new Blob([['nickname,state,answered_at,number,picked_at', ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `zebron-quiz-${new Date(this.page()?.opensAt ?? 0).toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  private async work(task: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await task();
    } catch (error) {
      this.toast.error(this.quiz.message(error));
    } finally {
      this.busy.set(false);
    }
  }
}
