import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { LadderService } from '../../../ladder/ladder.service';
import { QuizService } from '../../../quiz/quiz.service';
import { readText } from '../quiz/quiz-import';
import { BankQuestion, SUBJECT_NAMES, bankFile, readBank } from './ladder-file';

interface Week { week: string; games: number; people: number; newPeople: number; kept: number[]; lost: number[]; top: number }
interface Report { id: string; what: 'question' | 'name'; question: string; about: string; nickname: string; text: string; at: number; asks: string }
interface Overview { open: boolean; checkedBy: string; perRound: number[]; minPerRound: number; weeks: Week[]; reports: Report[] }

/** Admin → Risk It or Keep It (/admin/risk-it, platform administrators): open or close, questions, reports, figures. */
@Component({
  selector: 'app-ladder-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex min-h-8 max-w-7xl items-center justify-between gap-3 px-4 py-1 sm:px-6 lg:px-8">
          <h1 class="truncate text-[13px] font-medium text-white">Risk It or Keep It: the game, its questions, reports and figures.</h1>
          <a mat-stroked-button class="zb-back-nav !border-white/40 !text-white" routerLink="/admin"><mat-icon>arrow_back</mat-icon>Admin</a>
        </div>
      </header>

      <main class="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        @if (data(); as d) {
          <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6" data-testid="ladder-admin-open">
            <h2 class="text-lg font-semibold text-[#032D42]">{{ d.open ? 'The game is open' : 'The game is closed' }}</h2>
            @if (d.open) {
              <p class="mt-1 text-sm text-gray-600">Questions checked by {{ d.checkedBy }}. Members find it on the Quizzes page of RondConnect.</p>
              <button mat-stroked-button type="button" class="!mt-3" (click)="setOpen(false)" [disabled]="busy()">Close the game</button>
              <p class="mt-1 text-xs text-gray-500">Games already begun can still be finished.</p>
            } @else {
              <p class="mt-1 text-sm text-gray-600">Before members can play, a person other than the writer, ideally a teacher, must have checked every question in both languages.</p>
              <form (ngSubmit)="setOpen(true)" class="mt-3 flex flex-wrap items-end gap-2">
                <label class="min-w-0 flex-1 basis-60 text-sm font-semibold text-[#032D42]">Who checked the questions?
                  <input name="checkedBy" [(ngModel)]="checkedBy" maxlength="80" autocomplete="off" class="mt-1 block h-10 w-full rounded-lg border border-gray-300 px-3 font-normal" />
                </label>
                <button mat-flat-button type="submit" [disabled]="busy() || checkedBy.trim().length < 3">Open the game</button>
              </form>
            }
          </section>

          <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6" data-testid="ladder-admin-questions">
            <h2 class="text-lg font-semibold text-[#032D42]">Questions</h2>
            <p class="mt-1 text-sm text-gray-600">In use, from round 1 to round 8: <b>{{ d.perRound.join(', ') }}</b>. Each round needs at least {{ d.minPerRound }}.</p>
            <p class="mt-1 text-sm text-gray-600">To correct questions: download the file, change it in Excel or Google Sheets, save it as <b>CSV UTF-8</b> and load it again. The new list takes the place of the old one, and the game closes until you say who checked it. Keep the <b>Number</b> of each question.</p>
            <p class="mt-1 text-sm text-amber-800">Whoever shows, downloads or loads the questions can still play, but has no place in the ranking.</p>
            <div class="mt-3 flex flex-wrap gap-2">
              <button mat-flat-button type="button" (click)="picker.click()" [disabled]="busy()"><mat-icon>upload_file</mat-icon>Load a file</button>
              <input #picker type="file" accept=".csv,text/csv" class="hidden" aria-label="File with questions" (change)="load(picker)" />
              @if (!questions()) {
                <button mat-stroked-button type="button" (click)="showQuestions()" [disabled]="busy()">Show the questions</button>
              } @else {
                <button mat-stroked-button type="button" (click)="download()"><mat-icon>download</mat-icon>Download the file</button>
              }
            </div>
            @if (problem()) {
              <p class="mt-3 max-h-60 overflow-y-auto whitespace-pre-line rounded-lg bg-red-50 p-3 text-sm text-red-900" role="alert">{{ problem() }}</p>
            }
            @if (questions()) {
              <label class="mt-4 block text-sm font-semibold text-[#032D42]">Round
                <select [ngModel]="round()" (ngModelChange)="round.set(+$event)" class="ml-2 h-10 rounded-lg border border-gray-300 bg-white px-3 font-normal">
                  @for (n of rounds; track n) { <option [value]="n">{{ n }}</option> }
                </select>
              </label>
              <ul class="mt-2 divide-y divide-gray-100 text-sm">
                @for (item of ofRound(); track item.id) {
                  <li class="py-3" [class.opacity-60]="item.withdrawn">
                    <p class="text-xs text-gray-500">{{ item.id }} · {{ subjects[item.subject] }}{{ item.withdrawn ? ' · WITHDRAWN' : '' }}</p>
                    @for (key of languages; track key) {
                      <p class="mt-2 break-words"><b class="block text-[#032D42]">{{ item.text[key] }}</b><span class="block text-gray-600"><span class="mr-1 font-semibold text-emerald-800">{{ item.choices[0][key] }}</span>({{ wrong(item, key) }})</span><span class="block text-gray-600">{{ item.why[key] }}</span></p>
                    }
                    <button mat-stroked-button type="button" class="!mt-2" (click)="withdraw(item.id, !!item.withdrawn)" [disabled]="busy()">{{ item.withdrawn ? 'Use again' : 'Withdraw' }}</button>
                  </li>
                }
              </ul>
            }
          </section>

          <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6" data-testid="ladder-admin-reports">
            <h2 class="text-lg font-semibold text-[#032D42]">Reports{{ d.reports.length ? ' (' + d.reports.length + ')' : '' }}</h2>
            <ul class="mt-1 divide-y divide-gray-100 text-sm">
              @for (report of d.reports; track report.id) {
                <li class="py-3">
                  <p class="break-words font-semibold text-[#032D42]">{{ report.what === 'name' ? 'Nickname: ' + report.nickname : report.question + ': ' + report.asks }}</p>
                  <p class="break-words text-gray-700">“{{ report.text }}” · {{ report.at | date: 'd MMM y, HH:mm' }}</p>
                  <div class="mt-2 flex flex-wrap gap-2">
                    @if (report.what === 'question') {
                      <button mat-stroked-button type="button" (click)="withdraw(report.question, false)" [disabled]="busy()">Withdraw the question</button>
                    } @else {
                      <button mat-stroked-button type="button" (click)="replaceName(report)" [disabled]="busy()">Replace nickname</button>
                    }
                    <button mat-stroked-button type="button" (click)="act('resolveReport', { id: report.id })" [disabled]="busy()">Close the report</button>
                  </div>
                </li>
              } @empty {
                <li class="py-2 text-gray-500">No open report.</li>
              }
            </ul>
          </section>

          <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6" data-testid="ladder-admin-figures">
            <h2 class="text-lg font-semibold text-[#032D42]">Figures</h2>
            <p class="mt-1 text-sm text-gray-600">Finished games only. The aim: 100 people in four weeks, 40 of them in the fourth.</p>
            <div class="mt-2 overflow-x-auto">
              <table class="w-full min-w-[560px] text-left text-sm">
                <thead class="text-xs text-gray-500"><tr><th class="py-1 pr-3">Week from</th><th class="pr-3">People</th><th class="pr-3">New people</th><th class="pr-3">Games</th><th class="pr-3">Kept after round 1 to 8</th><th class="pr-3">Lost in round 1 to 8</th><th>Reached the top</th></tr></thead>
                <tbody class="divide-y divide-gray-100 text-gray-700">
                  @for (week of d.weeks; track week.week) {
                    <tr><td class="whitespace-nowrap py-2 pr-3">{{ week.week | date: 'd MMM y' }}</td><td class="pr-3">{{ week.people | number }}</td><td class="pr-3">{{ week.newPeople | number }}</td><td class="pr-3">{{ week.games | number }}</td><td class="whitespace-nowrap pr-3">{{ week.kept.join(' · ') }}</td><td class="whitespace-nowrap pr-3">{{ week.lost.join(' · ') }}</td><td>{{ week.top }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        } @else {
          <p class="text-sm text-gray-500" role="status">{{ failure() || 'Loading…' }}</p>
        }
      </main>
    </div>
  `,
})
export class LadderAdminComponent {
  private readonly service = inject(LadderService);
  private readonly quiz = inject(QuizService);
  private readonly toast = inject(HotToastService);

  protected readonly rounds = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly languages = ['en', 'fr'] as const;
  protected readonly subjects = SUBJECT_NAMES;
  protected readonly data = signal<Overview | null>(null);
  protected readonly questions = signal<BankQuestion[] | null>(null);
  protected readonly round = signal(1);
  protected readonly ofRound = computed(() => (this.questions() ?? []).filter((item) => item.round === this.round()));
  protected readonly failure = signal('');
  protected readonly problem = signal('');
  protected readonly busy = signal(false);
  protected checkedBy = '';

  constructor() {
    void this.refresh().catch((error) => this.failure.set(this.quiz.message(error)));
  }

  private async refresh(): Promise<void> {
    this.data.set(await this.service.admin<Overview>('overview'));
  }
  private async readQuestions(): Promise<void> {
    this.questions.set((await this.service.admin<{ questions: BankQuestion[] }>('questions')).questions);
  }

  protected wrong(item: BankQuestion, language: 'en' | 'fr'): string {
    return item.choices.slice(1).map((choice) => choice[language]).join(', ');
  }

  private async run(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await work();
      await this.refresh();
    } catch (error) {
      this.toast.error(this.quiz.message(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected act(action: string, data: Record<string, unknown>): Promise<void> {
    return this.run(() => this.service.admin(action, data));
  }

  protected setOpen(open: boolean): Promise<void> {
    return this.act('setOpen', { open, checkedBy: this.checkedBy });
  }

  protected showQuestions(): void {
    if (window.confirm('You will see the right answers. From then on your own games have no place in the ranking. Show the questions?')) void this.run(() => this.readQuestions());
  }

  protected withdraw(question: string, back: boolean): Promise<void> {
    return this.run(async () => {
      await this.service.admin('withdraw', { question, back });
      if (this.questions()) await this.readQuestions();
      this.toast.success(back ? 'The question is used again.' : 'The question is not asked any more.');
    });
  }

  protected replaceName(report: Report): void {
    const reason = window.prompt('Replace the nickname with a neutral name: why?')?.trim();
    if (!reason) return;
    void this.run(async () => {
      await this.quiz.admin('replaceNickname', { uid: report.about, reason });
      await this.service.admin('resolveReport', { id: report.id });
    });
  }

  protected download(): void {
    const address = URL.createObjectURL(new Blob([bankFile(this.questions() ?? [])], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = address;
    link.download = 'zebron-risk-it-questions.csv';
    link.click();
    URL.revokeObjectURL(address);
  }

  protected async load(picker: HTMLInputElement): Promise<void> {
    const file = picker.files?.[0];
    if (!file) return;
    this.problem.set('');
    const { questions, error } = readBank(readText(await file.arrayBuffer()));
    // So that the same file, once corrected, can be chosen again.
    picker.value = '';
    if (error) return this.problem.set(error);
    if (!window.confirm(`Load ${questions.length} questions? They take the place of the list in use, and the game closes until you say who checked them.`)) return;
    await this.run(async () => {
      try {
        await this.service.admin('importQuestions', { questions });
      } catch (failure) {
        this.problem.set(this.quiz.message(failure));
        return;
      }
      await this.readQuestions();
      this.toast.success(`${questions.length} questions loaded. The game is closed.`);
    });
  }
}
