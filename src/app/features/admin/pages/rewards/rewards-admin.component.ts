import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import {
  ACTION_TEXT,
  DEFAULT_PROGRAM,
  MemberStatus,
  REWARD_ACTIONS,
  RewardMember,
  RewardProgram,
  TIER_LABEL,
  csvCell,
  payoutRows,
} from '../../../rewards/rewards.model';
import { RewardsService } from '../../../rewards/rewards.service';

interface Row {
  rank: number;
  member: RewardMember;
  tier: string;
  due: number;
}

/**
 * Admin → Rewards (/admin/rewards, platform administrators): the campaign
 * settings (on/off, dates, points and caps, tiers, top prizes), the members
 * by points with review, payout and exclusion, the payout list as CSV, and
 * Work out points now. Every change goes through rewardsAdminAction.
 * Reads: the program and up to 500 members (one query).
 */
@Component({
  selector: 'app-rewards-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, MatButtonModule, MatIconModule, MatMenuModule],
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 min-h-8 py-1">
          <div>
            <h1 class="sr-only">Rewards</h1>
            <p class="truncate text-[13px] font-medium text-white">RondConnect rewards campaign: settings, members by points, review and payouts.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a mat-stroked-button class="!border-white/40 !text-white" routerLink="/rewards">Rules page</a>
            <a mat-stroked-button class="zb-back-nav !border-white/40 !text-white" routerLink="/admin"><mat-icon>arrow_back</mat-icon>Admin</a>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        @if (loading()) {
          <p class="text-sm text-gray-500">Loading…</p>
        } @else {
          <!-- Summary -->
          <section class="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="rewards-admin-summary">
            <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Members joined</p><p class="text-2xl font-bold text-[#032D42]">{{ rows().length }}</p></div>
            <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Qualified</p><p class="text-2xl font-bold text-[#032D42]">{{ qualifiedCount() }}</p></div>
            <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Due if paid now (FCFA)</p><p class="text-2xl font-bold text-[#032D42]">{{ dueTotal() | number }}</p>@if (paidTotal(); as paid) {<p class="text-xs text-gray-500">Already paid: {{ paid | number }}</p>}</div>
            <div class="rounded-xl border border-gray-200 bg-white p-4"><p class="text-xs text-gray-500">Budget (FCFA)</p><p class="text-2xl font-bold" [style.color]="dueTotal() + paidTotal() > form.budgetFcfa ? '#b91c1c' : '#032D42'">{{ form.budgetFcfa | number }}</p></div>
          </section>

          <!-- Settings -->
          <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-semibold text-[#032D42]">Campaign settings</h2>
              <span class="text-sm text-gray-500">{{ stored() ? 'Points worked out up to ' + (form.lastProcessedDay || 'no day yet') : 'Not saved yet: these are the proposal\\'s values.' }}</span>
            </div>
            <form class="mt-4 space-y-4" (ngSubmit)="save()">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label class="flex items-center gap-2 text-sm font-semibold sm:col-span-3">
                  <input type="checkbox" name="active" [(ngModel)]="form.active" /> Campaign on (members can join; points are worked out every night between the first and last day)
                </label>
                <label class="text-sm">Name<input name="name" [(ngModel)]="form.name" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3" /></label>
                <label class="text-sm">First day<input type="date" name="startDate" [(ngModel)]="form.startDate" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3" /></label>
                <label class="text-sm">Last day<input type="date" name="endDate" [(ngModel)]="form.endDate" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3" /></label>
                <label class="text-sm">Budget (FCFA)<input type="number" name="budgetFcfa" [(ngModel)]="form.budgetFcfa" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3" /></label>
                <label class="text-sm">Account age to qualify (days)<input type="number" name="minAccountAgeDays" [(ngModel)]="form.minAccountAgeDays" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3" /></label>
                <label class="text-sm">Test Center pass mark (%)<input type="number" name="examPassPercent" [(ngModel)]="form.examPassPercent" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3" /></label>
              </div>

              <div class="overflow-x-auto">
                <table class="w-full min-w-[560px] text-sm">
                  <thead><tr class="text-left text-gray-500"><th class="py-2">Action</th><th>Points</th><th>Cap</th><th>Counted</th></tr></thead>
                  <tbody>
                    @for (key of actions; track key) {
                      <tr class="border-t border-gray-100">
                        <td class="py-2 pr-3">{{ text[key].label }}</td>
                        <td><input type="number" [name]="'points-' + key" [(ngModel)]="form.actions[key].points" class="h-9 w-24 rounded-lg border border-gray-300 px-2" /></td>
                        <td>
                          <input type="number" [name]="'cap-' + key" [(ngModel)]="form.actions[key].cap" class="h-9 w-20 rounded-lg border border-gray-300 px-2" />
                          <span class="ml-1 text-xs text-gray-500">{{ form.actions[key].period === 'day' ? 'a day' : 'in total' }}</span>
                        </td>
                        <td class="text-xs" [class.text-gray-400]="!form.actions[key].counted">{{ form.actions[key].counted ? 'Yes' : 'Not recorded yet' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                @for (tier of form.tiers; track tier.key) {
                  <fieldset class="rounded-lg border border-gray-200 p-3 text-sm">
                    <legend class="px-1 font-semibold">{{ tierLabel[tier.key] }}</legend>
                    <label class="block">Points<input type="number" [name]="'tier-points-' + tier.key" [(ngModel)]="tier.points" class="mt-1 h-9 w-full rounded-lg border border-gray-300 px-2" /></label>
                    <label class="mt-2 block">Reward (FCFA)<input type="number" [name]="'tier-fcfa-' + tier.key" [(ngModel)]="tier.rewardFcfa" class="mt-1 h-9 w-full rounded-lg border border-gray-300 px-2" /></label>
                    <label class="mt-2 block">Shown as<input [name]="'tier-reward-' + tier.key" [(ngModel)]="tier.reward" class="mt-1 h-9 w-full rounded-lg border border-gray-300 px-2" /></label>
                  </fieldset>
                }
              </div>
              <label class="block text-sm">Top prizes in FCFA, 1st first, separated by commas
                <input name="prizes" [(ngModel)]="prizesText" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-3" />
              </label>
              <div class="flex flex-wrap gap-2">
                <button mat-flat-button type="submit" [disabled]="busy()">Save settings</button>
                <button mat-stroked-button type="button" [disabled]="busy() || !stored()?.active" (click)="runNow()">Work out points now</button>
              </div>
            </form>
          </section>

          <!-- Members -->
          <section class="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-semibold text-[#032D42]">Members by points</h2>
              <div class="flex flex-wrap items-center gap-2">
                <input [(ngModel)]="filter" name="filter" placeholder="Name or number" class="h-10 rounded-lg border border-gray-300 px-3 text-sm" aria-label="Filter members" />
                <button mat-stroked-button type="button" (click)="exportCsv()" [disabled]="!rows().length"><mat-icon>download</mat-icon>Payout list (CSV)</button>
              </div>
            </div>
            @if (!rows().length) {
              <p class="mt-4 text-sm text-gray-500">No members have joined yet.</p>
            } @else {
              <div class="mt-4 overflow-x-auto">
                <table class="w-full min-w-[900px] text-sm" data-testid="rewards-admin-members">
                  <thead>
                    <tr class="text-left text-gray-500"><th class="py-2">#</th><th>Member</th><th>Points</th><th>Tier</th><th>Number</th><th>Status</th><th>Review</th><th>Due / paid (FCFA)</th><th></th></tr>
                  </thead>
                  <tbody>
                    @for (row of shown(); track row.member.uid) {
                      <tr class="border-t border-gray-100 align-top">
                        <td class="py-2 pr-2 text-gray-500">{{ row.rank }}</td>
                        <td class="pr-2">
                          <span class="block font-semibold text-[#032D42]">{{ row.member.name || row.member.uid }}</span>
                          <span class="block text-xs text-gray-500">{{ row.member.qualified ? 'Qualified' : 'Not qualified yet' }}{{ row.member.minor ? ' · 15–17: airtime or data only' : '' }}{{ row.member.invitedBy ? ' · invited' : '' }}</span>
                        </td>
                        <td class="pr-2 font-semibold">{{ row.member.points | number }}</td>
                        <td class="pr-2">{{ row.tier }}</td>
                        <td class="pr-2 whitespace-nowrap">{{ row.member.payoutNumber }} <span class="text-xs uppercase text-gray-500">{{ row.member.operator }}</span></td>
                        <td class="pr-2">
                          <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="statusClass(row.member.status)">{{ row.member.status }}</span>
                          @if (row.member.statusNote) { <span class="block text-xs text-gray-500">{{ row.member.statusNote }}</span> }
                        </td>
                        <td class="pr-2 text-xs">{{ row.member.review ? 'Reviewed ' + (row.member.review.at | date: 'd MMM') : '—' }}</td>
                        <td class="pr-2">
                          @if (row.member.payout; as paid) {
                            <span class="font-semibold text-emerald-700">Paid {{ paid.amountFcfa | number }}</span>
                            <span class="block text-xs text-gray-500">{{ paid.method }} {{ paid.reference }}</span>
                          } @else {
                            {{ row.due ? (row.due | number) : '—' }}
                          }
                        </td>
                        <td class="text-right">
                          <button type="button" class="h-9 w-9 rounded-full hover:bg-gray-100" [matMenuTriggerFor]="menu" [attr.aria-label]="'Actions for ' + (row.member.name || row.member.uid)">
                            <mat-icon aria-hidden="true">more_vert</mat-icon>
                          </button>
                          <mat-menu #menu="matMenu" xPosition="before">
                            <button mat-menu-item type="button" (click)="review(row.member)"><mat-icon>fact_check</mat-icon><span>Mark reviewed</span></button>
                            <button mat-menu-item type="button" (click)="markPaid(row)"><mat-icon>payments</mat-icon><span>Mark as paid</span></button>
                            @if (row.member.status !== 'active') {
                              <button mat-menu-item type="button" (click)="setStatus(row.member, 'active')"><mat-icon>undo</mat-icon><span>Take part again</span></button>
                            }
                            @if (row.member.status !== 'excluded') {
                              <button mat-menu-item type="button" (click)="setStatus(row.member, 'excluded')"><mat-icon>block</mat-icon><span>Exclude</span></button>
                            }
                            @if (row.member.status !== 'void') {
                              <button mat-menu-item type="button" class="!text-rose-700" (click)="setStatus(row.member, 'void')"><mat-icon>gpp_bad</mat-icon><span>Void for fraud</span></button>
                            }
                          </mat-menu>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <p class="mt-3 text-xs text-gray-500">Shows up to 500 members, most points first. Review every Gold and top-10 account by hand (accounts made together, same device, same payout number) before paying.</p>
            }
          </section>
        }
      </main>
    </div>
  `,
})
export class RewardsAdminComponent {
  private readonly rewards = inject(RewardsService);
  private readonly toast = inject(HotToastService);

  protected readonly actions = REWARD_ACTIONS;
  protected readonly text = ACTION_TEXT;
  protected readonly tierLabel = TIER_LABEL;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly stored = signal<RewardProgram | null>(null);
  protected readonly members = signal<RewardMember[]>([]);
  protected form: RewardProgram = structuredClone(DEFAULT_PROGRAM);
  protected prizesText = DEFAULT_PROGRAM.topPrizesFcfa.join(', ');
  private readonly filterText = signal('');
  protected get filter(): string {
    return this.filterText();
  }
  protected set filter(value: string) {
    this.filterText.set(value);
  }

  protected readonly rows = computed<Row[]>(() => {
    const program = this.stored() ?? DEFAULT_PROGRAM;
    return payoutRows(this.members(), program).map((row) => ({ ...row, tier: row.tier ? TIER_LABEL[row.tier.key] : '—' }));
  });
  protected readonly shown = computed(() => {
    const words = this.filterText().trim().toLowerCase();
    if (!words) return this.rows();
    return this.rows().filter((row) => `${row.member.name} ${row.member.payoutNumber} ${row.member.uid}`.toLowerCase().includes(words));
  });
  protected readonly qualifiedCount = computed(() => this.members().filter((m) => m.qualified).length);
  /** Still to pay; paidTotal is what was already recorded as paid. */
  protected readonly dueTotal = computed(() => this.rows().reduce((sum, row) => sum + row.due, 0));
  protected readonly paidTotal = computed(() => this.members().reduce((sum, member) => sum + (member.payout?.amountFcfa ?? 0), 0));

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [program, members] = await Promise.all([this.rewards.program(true), this.rewards.members()]);
      this.stored.set(program);
      if (program) {
        this.form = structuredClone(program);
        this.prizesText = program.topPrizesFcfa.join(', ');
      }
      this.members.set(members);
    } catch (error) {
      console.error('[Rewards admin] load failed', error);
      this.toast.error('Could not load the rewards. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  private async run(data: Record<string, unknown>, done: string): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    try {
      await this.rewards.admin(data);
      this.toast.success(done);
      await this.load();
      return true;
    } catch (error) {
      this.toast.error((error as { message?: string })?.message || 'Something went wrong. Please try again.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  protected save(): void {
    const prizes = this.prizesText.split(',').map((part) => part.trim()).filter(Boolean).map(Number);
    const program = { ...this.form, topPrizesFcfa: prizes };
    void this.run({ action: 'saveProgram', program }, 'Settings saved.');
  }

  protected runNow(): void {
    void this.run({ action: 'runNow' }, 'Points worked out up to yesterday.');
  }

  protected review(member: RewardMember): void {
    const note = prompt('Review note (what you checked):', member.review?.note ?? '');
    if (note === null) return;
    void this.run({ action: 'review', uid: member.uid, note }, 'Marked as reviewed.');
  }

  protected markPaid(row: Row): void {
    const paid = row.member.payout;
    if (paid && !confirm(`Already marked as paid: ${paid.amountFcfa} FCFA (${paid.method} ${paid.reference}). Correct this record? It does not mean a second payment.`)) return;
    const amount = prompt(`Amount paid to ${row.member.name || row.member.uid} in FCFA:`, String(paid?.amountFcfa || row.due || ''));
    if (amount === null) return;
    const method = prompt('How was it paid? (for example MTN Mobile Money, Orange airtime)', row.member.operator === 'orange' ? 'Orange Money' : 'MTN Mobile Money');
    if (method === null) return;
    const reference = prompt('Transaction reference (optional):', paid?.reference ?? '') ?? '';
    void this.run({ action: 'markPaid', uid: row.member.uid, amountFcfa: Math.round(Number(amount)), method, reference, replace: !!paid }, 'Marked as paid.');
  }

  protected setStatus(member: RewardMember, status: MemberStatus): void {
    const note = prompt(status === 'active' ? 'Note (optional):' : 'Why? (kept with the member, shown to admins only)', '');
    if (note === null) return;
    void this.run({ action: 'setStatus', uid: member.uid, status, note }, 'Status changed.');
  }

  protected statusClass(status: MemberStatus): string {
    return status === 'active' ? 'bg-emerald-50 text-emerald-800' : status === 'void' ? 'bg-red-50 text-red-800' : 'bg-gray-100 text-gray-700';
  }

  protected exportCsv(): void {
    const header = ['rank', 'name', 'uid', 'points', 'tier', 'qualified', 'status', 'payout_number', 'operator', 'under_18', 'reviewed', 'due_fcfa', 'paid_fcfa', 'paid_method', 'paid_reference'];
    const lines = this.rows().map((row) => [
      row.rank,
      row.member.name,
      row.member.uid,
      row.member.points,
      row.tier,
      row.member.qualified ? 'yes' : 'no',
      row.member.status,
      row.member.payoutNumber.replace(/^\+/, ''),
      row.member.operator,
      row.member.minor ? 'yes' : 'no',
      row.member.review ? 'yes' : 'no',
      row.due,
      row.member.payout?.amountFcfa ?? '',
      row.member.payout?.method ?? '',
      row.member.payout?.reference ?? '',
    ].map((cell) => csvCell(cell)).join(','));
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zebron-rewards-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
