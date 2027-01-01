import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { QuizKind, QuizPhase } from '../../../quiz/quiz.model';
import { QuizService } from '../../../quiz/quiz.service';
import { PHASE_LABEL, QuizSponsorFilter, QuizStateFilter, matchesFilters } from './quiz-admin.model';

interface Settings {
  openHours: number;
  checkHours: number;
  pickDays: number;
  winners: number;
  prizePoints: number;
  minRedeem: number;
  openAtOnce: number;
  unpicked: 'draw' | 'next' | 'none';
  prizesOn: boolean;
}
type NumberKey = Exclude<keyof Settings, 'unpicked' | 'prizesOn'>;
interface Overview {
  settings: Settings;
  limits: Record<NumberKey, [number, number, string]>;
  carried: number;
  money: { won: number; paid: number; cancelled: number; owed: number; setAside: number };
  waiting: { payments: number; reports: number };
  quizzes: { weekId: string; kind: QuizKind; title: string; sponsor: string; sponsored: boolean; phase: QuizPhase; opensAt: number; prizes: boolean; took: number | null; perfect: number | null; winners: number }[];
}
interface PayRequest {
  id: string;
  uid: string;
  name: string;
  points: number;
  at: number;
  payoutNumber: string;
  operator: string;
  minor: boolean;
  state: string;
  method: string;
  reference: string;
  reason: string;
}
interface Report { id: string; what: 'question' | 'name'; weekId: string; question: number; about: string; nickname: string; text: string; at: number }
interface Member {
  uid: string;
  name: string;
  nickname: string;
  balance: number;
  asked: number;
  paid: number;
  badges: number;
  frozen: boolean;
  frozenNote: string;
  details: boolean;
  birthDateGiven: boolean;
  records: { id: string; type: string; points: number; at: number; state: string; reason: string }[];
}
type Tab = 'quizzes' | 'prizes' | 'reports' | 'settings';

/**
 * Admin → Pick a Number (/admin/quiz, platform administrators): the
 * quizzes, prize points to pay, reports and settings. Everything goes
 * through weeklyQuizAdminAction, which records who did what.
 */
@Component({
  selector: 'app-quiz-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex min-h-8 max-w-7xl items-center justify-between gap-3 px-4 py-1 sm:px-6 lg:px-8">
          <div class="min-w-0">
            <h1 class="sr-only">Pick a Number</h1>
            <p class="truncate text-[13px] font-medium text-white">Pick a Number: the quizzes in RondConnect, prizes and settings.</p>
          </div>
          <a mat-stroked-button class="zb-back-nav !border-white/40 !text-white" routerLink="/admin"><mat-icon>arrow_back</mat-icon>Admin</a>
        </div>
      </header>

      <main class="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <nav class="flex gap-2 overflow-x-auto" aria-label="Pick a Number">
          @for (item of tabs; track item.key) {
            <button type="button" (click)="open(item.key)" [attr.aria-current]="tab() === item.key ? 'page' : null" class="h-10 shrink-0 rounded-full border px-4 text-sm font-semibold" [class]="tab() === item.key ? 'border-brand bg-brand text-white' : 'border-gray-300 bg-white text-gray-700'">
              {{ item.label }}{{ count(item.key) }}
            </button>
          }
        </nav>

        @if (!data()) {
          <p class="text-sm text-gray-500" role="status">{{ failure() || 'Loading…' }}</p>
        } @else {
          @let d = data()!;
          @switch (tab()) {
            @case ('quizzes') {
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="text-lg font-semibold text-[#032D42]">Quizzes</h2>
                  <div class="flex flex-wrap gap-2">
                    <button mat-stroked-button type="button" (click)="run()" [disabled]="busy()">Do what is due now</button>
                    <button mat-flat-button type="button" (click)="create('weekly')" [disabled]="busy()"><mat-icon>add</mat-icon>New Quiz of the Week</button>
                    <button mat-stroked-button type="button" (click)="create('other')" [disabled]="busy()" data-testid="quiz-new-other"><mat-icon>add</mat-icon>Another quiz</button>
                  </div>
                </div>
                <p class="mt-1 text-sm text-gray-500">Zebron closes, marks and finishes each quiz by itself, within 10 minutes of its times. Another quiz has its own title, a badge and no prizes, may have a sponsor, and can be open at the same time as the Quiz of the Week.</p>
                <div class="mt-3 flex flex-wrap gap-2">
                  <select [ngModel]="stateFilter()" (ngModelChange)="stateFilter.set($event)" aria-label="State" class="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
                    <option value="all">All states</option>
                    <option value="draft">Draft</option>
                    <option value="soon">Scheduled</option>
                    <option value="open">Open</option>
                    <option value="finished">Closed, finished or cancelled</option>
                  </select>
                  <select [ngModel]="sponsorFilter()" (ngModelChange)="sponsorFilter.set($event)" aria-label="Sponsor" class="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
                    <option value="all">With or without a sponsor</option>
                    <option value="with">With a sponsor</option>
                    <option value="without">Without a sponsor</option>
                  </select>
                </div>
                <ul class="mt-3 divide-y divide-gray-100" data-testid="quiz-admin-list">
                  @for (quiz of shown(); track quiz.weekId) {
                    <li>
                      <a [routerLink]="['/admin/quiz', quiz.weekId]" class="flex items-center gap-3 py-3 hover:bg-gray-50">
                        <span class="min-w-0 flex-1">
                          <span class="block break-words font-semibold text-[#032D42]">{{ quiz.kind === 'weekly' ? 'Quiz of the Week' : quiz.title || 'Quiz without a title' }}{{ quiz.sponsored ? ' · sponsored by ' + (quiz.sponsor || '…') : '' }}</span>
                          <span class="block text-xs text-gray-500">{{ quiz.opensAt ? (quiz.opensAt | date: 'd MMMM y, HH:mm') : 'No date yet' }} · {{ quiz.took === null ? 'Not counted yet' : quiz.took + ' took part, ' + quiz.perfect + ' earned the badge' }}{{ quiz.winners ? ', ' + quiz.winners + ' winners' : '' }}{{ quiz.prizes ? '' : ' · badges only' }}</span>
                        </span>
                        <span class="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">{{ phaseLabel[quiz.phase] }}</span>
                        <mat-icon aria-hidden="true" class="shrink-0 text-gray-400">chevron_right</mat-icon>
                      </a>
                    </li>
                  } @empty {
                    <li class="py-3 text-sm text-gray-500">{{ d.quizzes.length ? 'No quiz matches these filters.' : 'No quiz yet. Press New Quiz of the Week to prepare the first one.' }}</li>
                  }
                </ul>
              </section>
            }

            @case ('prizes') {
              <section class="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="quiz-money">
                <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Won (points = FCFA)</p><p class="text-2xl font-bold text-[#032D42]">{{ d.money.won | number }}</p></div>
                <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Paid</p><p class="text-2xl font-bold text-[#032D42]">{{ d.money.paid | number }}</p></div>
                <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Still owed</p><p class="text-2xl font-bold text-[#032D42]">{{ d.money.owed | number }}</p></div>
                <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Set aside for the quiz running now</p><p class="text-2xl font-bold text-[#032D42]">{{ d.money.setAside | number }}</p></div>
              </section>
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-[#032D42]">To pay</h2>
                <p class="mt-1 text-sm text-gray-500">Pay by hand first, then press Paid and give the reference. Under 18: airtime or data only.</p>
                <ul class="mt-3 divide-y divide-gray-100">
                  @for (item of asked(); track item.id) {
                    <li class="flex flex-wrap items-center gap-3 py-3 text-sm">
                      <span class="min-w-0 flex-1 basis-full sm:basis-0">
                        <span class="block font-semibold text-[#032D42]">{{ item.points | number }} FCFA · {{ item.name }}{{ item.minor ? ' · under 18' : '' }}</span>
                        <span class="block text-gray-600">{{ item.operator === 'orange' ? 'Orange' : 'MTN' }} <span class="whitespace-nowrap">{{ item.payoutNumber }}</span> · asked {{ item.at | date: 'd MMM y' }}</span>
                      </span>
                      <button mat-flat-button type="button" (click)="paid(item)" [disabled]="busy()">Paid</button>
                      <button mat-stroked-button type="button" (click)="refuse(item)" [disabled]="busy()">Refuse</button>
                    </li>
                  } @empty {
                    <li class="py-3 text-sm text-gray-500">Nothing to pay.</li>
                  }
                </ul>
                @if (answered().length) {
                  <h3 class="mt-4 font-semibold text-[#032D42]">Last answered</h3>
                  <ul class="mt-1 divide-y divide-gray-100 text-sm">
                    @for (item of answered(); track item.id) {
                      <li class="py-2 text-gray-600">{{ item.points | number }} FCFA · {{ item.name }} · {{ item.state === 'paid' ? 'paid, ' + item.method + ' ' + item.reference : 'refused, ' + item.reason }}</li>
                    }
                  </ul>
                }
              </section>
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-[#032D42]">One member</h2>
                <form (ngSubmit)="find()" class="mt-2 flex flex-wrap gap-2">
                  <input name="search" [(ngModel)]="search" placeholder="Nickname or account ID" aria-label="Nickname or account ID" class="h-10 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-sm" />
                  <button mat-stroked-button type="submit" [disabled]="busy()">Find</button>
                </form>
                @if (member(); as m) {
                  <div class="mt-4 text-sm">
                    <p class="font-semibold text-[#032D42]">{{ m.name }} · <a class="text-brand underline" [routerLink]="['/community/users', m.uid]">account</a></p>
                    <p class="text-gray-600">{{ m.balance | number }} points, {{ m.asked | number }} waiting, {{ m.paid | number }} paid, {{ m.badges }} badges{{ m.frozen ? ' · FROZEN: ' + m.frozenNote : '' }}</p>
                    <div class="mt-2 flex flex-wrap gap-2">
                      <button mat-stroked-button type="button" (click)="memberAction('freeze', m, { frozen: !m.frozen }, m.frozen ? 'Unfreeze: why?' : 'Freeze the balance: why?')">{{ m.frozen ? 'Unfreeze' : 'Freeze' }}</button>
                      @if (m.balance) {
                        <button mat-stroked-button type="button" (click)="memberAction('settleMember', m, { how: 'pay' }, 'Pay out the whole balance, whatever its size (before the account is deleted): why?')">Pay everything</button>
                        <button mat-stroked-button type="button" (click)="memberAction('settleMember', m, { how: 'giveUp' }, 'The member gives up the points. How did they confirm it?')">Points given up</button>
                      }
                      @if (m.nickname) {
                        <button mat-stroked-button type="button" (click)="memberAction('replaceNickname', m, {}, 'Replace the nickname with a neutral name: why?')">Replace nickname</button>
                      }
                      @if (m.birthDateGiven) {
                        <button mat-stroked-button type="button" (click)="memberAction('correctBirthDate', m, {}, 'Clear the date of birth, so that the member gives it again: why?')">Clear date of birth</button>
                      }
                    </div>
                    <ul class="mt-3 divide-y divide-gray-100">
                      @for (record of m.records; track record.id) {
                        <li class="py-2 text-gray-600">{{ record.at | date: 'd MMM y' }} · {{ record.type }} {{ record.state }} · {{ record.points | number }}{{ record.reason ? ' · ' + record.reason : '' }}</li>
                      }
                    </ul>
                  </div>
                }
              </section>
            }

            @case ('reports') {
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-[#032D42]">Reported questions and nicknames</h2>
                <ul class="mt-3 divide-y divide-gray-100">
                  @for (report of reports(); track report.id) {
                    <li class="flex flex-wrap items-center gap-3 py-3 text-sm">
                      <span class="min-w-0 flex-1">
                        <span class="block font-semibold text-[#032D42]">{{ report.what === 'name' ? 'Nickname ' + report.nickname : 'Question ' + (report.question + 1) }}</span>
                        <span class="block text-gray-600">{{ report.text || 'No text' }} · {{ report.at | date: 'd MMM y, HH:mm' }}</span>
                      </span>
                      <a mat-stroked-button [routerLink]="['/admin/quiz', report.weekId]">Open the quiz</a>
                      @if (report.what === 'name' && report.about) {
                        <button mat-stroked-button type="button" (click)="replaceReported(report)" [disabled]="busy()">Replace nickname</button>
                      }
                      <button mat-flat-button type="button" (click)="closeReport(report)" [disabled]="busy()">Close report</button>
                    </li>
                  } @empty {
                    <li class="py-3 text-sm text-gray-500">No open report.</li>
                  }
                </ul>
              </section>
            }

            @case ('settings') {
              <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-[#032D42]">Settings</h2>
                <p class="mt-1 text-sm text-gray-500">They apply to the next quiz you schedule. A quiz that is already scheduled keeps its values.</p>
                <form (ngSubmit)="saveSettings()" class="mt-4 space-y-4">
                  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    @for (key of numberKeys; track key) {
                      <label class="text-sm font-semibold text-[#032D42]">{{ d.limits[key][2] }}
                        <input type="number" [name]="key" [(ngModel)]="form[key]" [min]="d.limits[key][0]" [max]="d.limits[key][1]" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3 font-normal" />
                        <span class="text-xs font-normal text-gray-500">{{ d.limits[key][0] }} to {{ d.limits[key][1] | number }}</span>
                      </label>
                    }
                  </div>
                  <label class="block text-sm font-semibold text-[#032D42]">A winning number nobody picked
                    <select name="unpicked" [(ngModel)]="form.unpicked" class="mt-1 block h-10 w-full max-w-md rounded-lg border border-gray-300 px-3 font-normal">
                      <option value="draw">Drawn among the people who picked and did not win</option>
                      <option value="next">The prize goes to the next quiz</option>
                      <option value="none">Nobody wins it</option>
                    </select>
                  </label>
                  <div class="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <label class="flex items-start gap-3 text-sm font-semibold text-amber-950">
                      <input type="checkbox" name="prizesOn" [(ngModel)]="form.prizesOn" class="mt-0.5 h-5 w-5" />
                      <span>Prizes on: people with every answer right pick a hidden number and can win points worth money</span>
                    </label>
                    @if (form.prizesOn && !d.settings.prizesOn) {
                      <label class="mt-3 flex items-start gap-3 text-sm text-amber-950">
                        <input type="checkbox" name="rulesChecked" [(ngModel)]="rulesChecked" class="mt-0.5 h-5 w-5" />
                        <span>The rules on prizes by chance were checked, for Cameroon and for the owner’s own country, and the money is ready</span>
                      </label>
                    }
                  </div>
                  <button mat-flat-button type="submit" [disabled]="busy()">Save settings</button>
                  @if (d.carried) {
                    <p class="text-sm text-gray-600">Prizes waiting for the next quiz: {{ d.carried }}</p>
                  }
                </form>
              </section>
            }
          }
        }
      </main>
    </div>
  `,
})
export class QuizAdminComponent {
  private readonly quiz = inject(QuizService);
  private readonly toast = inject(HotToastService);
  private readonly router = inject(Router);

  protected readonly phaseLabel = PHASE_LABEL;
  protected readonly tabs: { key: Tab; label: string }[] = [
    { key: 'quizzes', label: 'Quizzes' }, { key: 'prizes', label: 'Prizes' }, { key: 'reports', label: 'Reports' }, { key: 'settings', label: 'Settings' },
  ];
  protected readonly numberKeys: NumberKey[] = ['openHours', 'checkHours', 'pickDays', 'winners', 'prizePoints', 'minRedeem', 'openAtOnce'];
  protected readonly stateFilter = signal<QuizStateFilter>('all');
  protected readonly sponsorFilter = signal<QuizSponsorFilter>('all');
  protected readonly shown = computed(() => (this.data()?.quizzes ?? []).filter((quiz) => matchesFilters(quiz, this.stateFilter(), this.sponsorFilter())));
  protected readonly tab = signal<Tab>('quizzes');
  protected readonly data = signal<Overview | null>(null);
  protected readonly failure = signal('');
  protected readonly busy = signal(false);
  protected readonly asked = signal<PayRequest[]>([]);
  protected readonly answered = signal<PayRequest[]>([]);
  protected readonly reports = signal<Report[]>([]);
  protected readonly member = signal<Member | null>(null);
  protected form!: Settings;
  protected rulesChecked = false;
  protected search = '';

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const data = await this.quiz.admin<Overview>('overview');
      this.form = { ...data.settings };
      this.rulesChecked = false;
      this.data.set(data);
    } catch (error) {
      this.failure.set(this.quiz.message(error));
    }
  }

  protected count(tab: Tab): string {
    const waiting = this.data()?.waiting;
    const n = tab === 'prizes' ? waiting?.payments : tab === 'reports' ? waiting?.reports : 0;
    return n ? ` (${n})` : '';
  }

  protected async open(tab: Tab): Promise<void> {
    this.tab.set(tab);
    if (tab === 'prizes') await this.loadRequests();
    if (tab === 'reports') await this.loadReports();
  }

  private async loadRequests(): Promise<void> {
    await this.act(async () => {
      const result = await this.quiz.admin<{ asked: PayRequest[]; answered: PayRequest[] }>('requests');
      this.asked.set(result.asked);
      this.answered.set(result.answered);
    });
  }

  private async loadReports(): Promise<void> {
    await this.act(async () => this.reports.set((await this.quiz.admin<{ reports: Report[] }>('reports')).reports));
  }

  protected async create(kind: QuizKind): Promise<void> {
    await this.act(async () => {
      const { weekId } = await this.quiz.admin<{ weekId: string }>('createQuiz', { kind });
      await this.router.navigate(['/admin/quiz', weekId]);
    });
  }

  protected async run(): Promise<void> {
    await this.act(async () => {
      const { done } = await this.quiz.admin<{ done: string[] }>('run');
      this.toast.success(done.length ? `Done: ${done.length}` : 'Nothing is due now.');
      await this.load();
    });
  }

  protected async saveSettings(): Promise<void> {
    await this.act(async () => {
      await this.quiz.admin('saveSettings', { settings: this.form, rulesChecked: this.rulesChecked });
      this.toast.success('Settings saved. They apply to the next quiz you schedule.');
      await this.load();
    });
  }

  protected async paid(item: PayRequest): Promise<void> {
    const method = window.prompt(`How were ${item.points} FCFA paid to ${item.name}? (for example MTN airtime)`, `${item.operator === 'orange' ? 'Orange' : 'MTN'} airtime`)?.trim();
    if (!method) return;
    const reference = window.prompt('Reference of the payment:')?.trim();
    if (!reference) return;
    await this.answer({ id: item.id, paid: true, method, reference }, 'Marked as paid.');
  }

  protected async refuse(item: PayRequest): Promise<void> {
    const reason = window.prompt('Why is it refused? The member sees this, and the points come back.')?.trim();
    if (reason) await this.answer({ id: item.id, paid: false, reason }, 'Refused. The points came back to the member.');
  }

  private async answer(data: Record<string, unknown>, done: string): Promise<void> {
    await this.act(async () => {
      await this.quiz.admin('answerRequest', data);
      this.toast.success(done);
      await this.load();
    });
    await this.loadRequests();
  }

  protected async find(): Promise<void> {
    await this.act(async () => {
      this.member.set(null);
      this.member.set(await this.quiz.admin<Member>('member', { search: this.search }));
    });
  }

  protected async memberAction(action: string, member: Member, data: Record<string, unknown>, question: string): Promise<void> {
    const reason = window.prompt(question)?.trim();
    if (!reason) return;
    await this.act(async () => {
      await this.quiz.admin(action, { uid: member.uid, reason, ...data });
      this.toast.success('Saved.');
      this.member.set(await this.quiz.admin<Member>('member', { search: member.uid }));
      await this.load();
    });
    await this.loadRequests();
  }

  protected async replaceReported(report: Report): Promise<void> {
    if (!window.confirm(`Replace the nickname ${report.nickname} with a neutral name everywhere?`)) return;
    await this.act(async () => {
      await this.quiz.admin('replaceNickname', { uid: report.about, reason: `Reported: ${report.text || report.nickname}` });
      await this.quiz.admin('resolveReport', { id: report.id, note: 'Nickname replaced' });
      this.toast.success('The nickname is replaced.');
      await this.load();
    });
    await this.loadReports();
  }

  protected async closeReport(report: Report): Promise<void> {
    const note = window.prompt('What was decided? (kept with the report)');
    if (note === null) return;
    await this.act(async () => {
      await this.quiz.admin('resolveReport', { id: report.id, note });
      await this.load();
    });
    await this.loadReports();
  }

  private async act(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await work();
    } catch (error) {
      this.toast.error(this.quiz.message(error));
    } finally {
      this.busy.set(false);
    }
  }
}
