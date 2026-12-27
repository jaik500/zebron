import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { whatsappShareUrl } from '../../shared/whatsapp/whatsapp-share';
import {
  ACTION_TEXT,
  LedgerDay,
  REWARD_ACTIONS,
  RewardAction,
  RewardMember,
  RewardProgram,
  TIER_LABEL,
  doualaDay,
  inviteLink,
  nextTier,
  tierFor,
} from './rewards.model';
import { RewardsService } from './rewards.service';
import { QuizPointsComponent } from './quiz-points.component';

/**
 * /rewards/me: the Quiz of the Week and prize points (quiz-points.component.ts,
 * for everyone), then the campaign: the member's points, tier and progress to the next one,
 * points by action, the last 14 days, active days this week and their
 * invitation link. Reads: the program, the member's record and up to 14
 * ledger entries.
 */
@Component({
  selector: 'app-my-points',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, RouterLink, MatIconModule, TranslatePipe, QuizPointsComponent],
  template: `
    <div class="mt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="zb-page flex justify-between gap-3 min-h-8 py-1 items-center">
          <div class="min-w-0">
            <h1 class="sr-only">{{ 'My points' | t }}</h1>
            <p class="truncate text-[13px] font-medium text-white">{{ (program()?.name ?? 'Zebron rewards') | t }}</p>
          </div>
          <a routerLink="/rewards" class="inline-flex h-8 items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold text-brand hover:bg-teal-50">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">rule</mat-icon>{{ 'Campaign rules' | t }}
          </a>
        </div>
      </header>

      <div class="zb-page py-4 sm:py-6">
        <app-quiz-points />
        @if (loading()) {
          <p class="text-sm text-slate-500">{{ 'Loading…' | t }}</p>
        } @else if (!member()?.enrolled || !program()) {
          <div class="rounded-2xl border border-dashed border-brand-line bg-white p-6 text-center">
            <p class="font-semibold text-navy">{{ 'You have not joined Zebron rewards yet.' | t }}</p>
            <a routerLink="/rewards" class="mt-2 inline-block text-sm font-semibold text-brand hover:underline">{{ 'See the rules and join' | t }}</a>
          </div>
        } @else {
          @let m = member()!;
          @let p = program()!;
          @if (m.status !== 'active') {
            <div class="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="status">
              {{ (m.status === 'void' ? 'Your points were voided after a review. Contact Zebron support if you think this is a mistake.' : 'Your account is not taking part in the rewards. Contact Zebron support if you think this is a mistake.') | t }}
            </div>
          }
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="my-points-total">
              <p class="text-sm text-slate-500">{{ 'Your points' | t }}</p>
              <p class="text-4xl font-bold text-brand">{{ m.points | number }}</p>
              @if (tier(); as t) {
                <p class="mt-1 inline-flex rounded-full bg-brand-soft px-3 py-0.5 text-sm font-semibold text-brand-dark">{{ tierLabel[t.key] | t }} · {{ t.reward | t }}</p>
              }
              @if (next(); as n) {
                <div class="mt-4">
                  <p class="text-sm text-slate-600">{{ '{n} points to {tier}' | t: { n: (n.missing | number), tier: (tierLabel[n.tier.key] | t) } }}</p>
                  <div class="mt-1 h-2 overflow-hidden rounded-full bg-canvas" role="progressbar" [attr.aria-valuenow]="n.percent" aria-valuemin="0" aria-valuemax="100">
                    <div class="h-full rounded-full bg-brand" [style.width.%]="n.percent"></div>
                  </div>
                </div>
              }
              @if (!m.qualified) {
                <p class="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  {{ 'Not qualified yet: points start once your account is {n} days old and you have done one real thing on Zebron (a post, a connection, an item or service listed, a course or an exam).' | t: { n: p.minAccountAgeDays } }}
                </p>
              }
              <p class="mt-4 text-xs text-slate-500">
                {{ (p.lastProcessedDay ? 'Points worked out up to {day}. They are updated every night.' : 'Points are worked out every night, from the first day of the campaign.') | t: { day: p.lastProcessedDay } }}
              </p>
              @if (m.payout) {
                <p class="mt-2 text-sm font-semibold text-brand-dark">{{ 'Paid: {amount} FCFA ({method})' | t: { amount: (m.payout.amountFcfa | number), method: m.payout.method } }}</p>
              }
            </section>

            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
              <h2 class="text-lg font-semibold text-navy">{{ 'Invite people' | t }}</h2>
              <p class="mt-1 text-sm text-slate-600">{{ 'You earn {points} points for each person who signs up with your link and stays active (up to {cap}).' | t: { points: p.actions.invite.points, cap: p.actions.invite.cap } }}</p>
              <p class="mt-3 break-all rounded-xl bg-canvas p-3 font-mono text-sm text-navy" data-testid="my-invite-link">{{ link() }}</p>
              <div class="mt-3 flex flex-wrap gap-2">
                <button type="button" (click)="copy()" class="inline-flex h-10 items-center gap-1 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">content_copy</mat-icon>{{ 'Copy link' | t }}
                </button>
                <a [href]="whatsapp()" target="_blank" rel="noopener" class="inline-flex h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">share</mat-icon>{{ 'Share on WhatsApp' | t }}
                </a>
              </div>
            </section>

            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
              <h2 class="text-lg font-semibold text-navy">{{ 'This week' | t }}</h2>
              <p class="mt-1 text-sm text-slate-600">{{ 'Active days this week: {n} of 3 needed' | t: { n: activeThisWeek() } }}</p>
              <p class="mt-1 text-xs text-slate-500">{{ 'A day counts when you open Zebron signed in on this device or another.' | t }}</p>
            </section>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
              <h2 class="text-lg font-semibold text-navy">{{ 'Points by action' | t }}</h2>
              <ul class="mt-2 divide-y divide-brand-line-soft">
                @for (key of shownActions(); track key) {
                  <li class="flex items-center justify-between gap-3 py-2 text-sm">
                    <span class="min-w-0 text-slate-700">{{ text[key].label | t }}</span>
                    <span class="font-semibold text-navy">{{ (m.byAction[key] ?? 0) | number }}</span>
                  </li>
                }
              </ul>
            </section>
            <section class="min-w-0 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
              <h2 class="text-lg font-semibold text-navy">{{ 'Last 14 days' | t }}</h2>
              @if (ledger().length) {
                <ul class="mt-2 divide-y divide-brand-line-soft" data-testid="my-points-ledger">
                  @for (entry of ledger(); track entry.day) {
                    <li class="py-2 text-sm">
                      <div class="flex items-center justify-between gap-3">
                        <span class="font-semibold text-navy">{{ entry.day }}</span>
                        <span class="font-semibold text-brand">+{{ entry.points | number }}</span>
                      </div>
                      <p class="text-xs text-slate-500">{{ itemsText(entry) }}</p>
                    </li>
                  }
                </ul>
              } @else {
                <p class="mt-2 text-sm text-slate-500">{{ 'No points yet. They appear the day after you earn them.' | t }}</p>
              }
            </section>
          </div>
        }
      </div>
    </div>
  `,
})
export class MyPointsComponent {
  private readonly rewards = inject(RewardsService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);

  protected readonly text = ACTION_TEXT;
  protected readonly tierLabel = TIER_LABEL;
  protected readonly loading = signal(true);
  protected readonly program = signal<RewardProgram | null>(null);
  protected readonly member = signal<RewardMember | null>(null);
  protected readonly ledger = signal<LedgerDay[]>([]);

  protected readonly tier = computed(() => {
    const m = this.member();
    const p = this.program();
    return m && p ? tierFor(m.points, p.tiers) : null;
  });
  protected readonly next = computed(() => {
    const m = this.member();
    const p = this.program();
    return m && p ? nextTier(m.points, p.tiers) : null;
  });
  protected readonly shownActions = computed(() => {
    const p = this.program();
    return p ? REWARD_ACTIONS.filter((key) => p.actions[key].counted) : [];
  });
  protected readonly link = computed(() => {
    const code = this.member()?.inviteCode ?? '';
    return code && typeof location !== 'undefined' ? inviteLink(location.origin, code) : '';
  });
  protected readonly whatsapp = computed(() =>
    whatsappShareUrl(`${this.i18n.t('Join me on Zebron, the professional network for Cameroon:')} ${this.link()}`),
  );
  protected readonly activeThisWeek = computed(() => {
    const m = this.member();
    const p = this.program();
    if (!m || !p) return 0;
    const today = doualaDay(Date.now());
    if (today < p.startDate) return 0;
    const days = Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${p.startDate}T00:00:00Z`)) / 86400000);
    const weekStart = new Date(Date.parse(`${p.startDate}T00:00:00Z`) + Math.floor(days / 7) * 7 * 86400000).toISOString().slice(0, 10);
    return new Set(m.activeDays.filter((d) => d >= weekStart && d <= today)).size;
  });

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) untracked(() => void this.load(uid));
    });
  }

  private async load(uid: string): Promise<void> {
    try {
      const [program, member] = await Promise.all([this.rewards.program(), this.rewards.loadMember(uid)]);
      this.program.set(program);
      this.member.set(member);
      if (member?.enrolled) this.ledger.set(await this.rewards.ledger(uid));
    } catch (error) {
      console.error('[Rewards] My points failed', error);
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected itemsText(entry: LedgerDay): string {
    return (Object.entries(entry.items) as [RewardAction, number][])
      .filter(([, points]) => points > 0)
      .map(([key, points]) => `${this.i18n.t(ACTION_TEXT[key]?.label ?? key)} +${points}`)
      .join(' · ');
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.link());
      this.toast.success(this.i18n.t('Link copied.'));
    } catch {
      this.toast.error(this.i18n.t('Could not copy. Select the link and copy it.'));
    }
  }
}
