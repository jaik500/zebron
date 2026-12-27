import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ACTION_TEXT, REWARD_ACTIONS, RewardMember, RewardProgram, TIER_LABEL } from './rewards.model';
import { RewardsService } from './rewards.service';

/**
 * /rewards: the rules of the rewards campaign (public, French and English),
 * and for signed-in members the form to join with their Cameroon Mobile
 * Money number. Invitation links land here (?ref=CODE). Reads: the program,
 * and the member's record when signed in.
 */
@Component({
  selector: 'app-rewards-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, FormsModule, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="zb-page min-h-8 py-1 items-center">
          <div class="flex items-center justify-between gap-2">
            <h1 class="sr-only">{{ (program()?.name ?? 'Zebron rewards') | t }}</h1>
            <!-- Phones: the introduction opens from here. -->
            <button
              type="button"
              class="-mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-always-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:hidden"
              [attr.aria-label]="'About Zebron rewards' | t"
              [attr.aria-expanded]="aboutOpen()"
              aria-controls="rewards-about"
              data-testid="rewards-about-button"
              (click)="aboutOpen.set(!aboutOpen())"
            >
              <mat-icon aria-hidden="true">{{ aboutOpen() ? 'close' : 'info' }}</mat-icon>
            </button>
          </div>
          <p class="truncate text-[13px] font-medium text-white" id="rewards-about" class="max-w-2xl pb-1 text-sm text-white sm:mt-2 sm:block sm:pb-0 sm:text-base" [class.hidden]="!aboutOpen()">
            {{ 'Earn points for making Zebron more useful to the next person: inviting people who stay, posts others engage with, learning and more. Reach a tier and receive airtime, data or Mobile Money.' | t }}
          </p>
          @if (program(); as p) {
            <p class="mb-1 mt-1 inline-flex flex-wrap items-center gap-2 rounded-full sm:mb-0 sm:mt-3 border border-white/50 bg-always-white/5 px-3 py-1 text-sm">
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">event</mat-icon>
              {{ 'From {start} to {end}, in Cameroon' | t: { start: p.startDate, end: p.endDate } }}
            </p>
          }
        </div>
      </header>

      <div class="zb-page py-4 sm:py-6">
        @if (loading()) {
          <p class="text-sm text-slate-500">{{ 'Loading…' | t }}</p>
        } @else if (!program() || !program()!.active) {
          <div class="rounded-2xl border border-dashed border-brand-line bg-white p-6 text-center" data-testid="rewards-closed">
            <p class="font-semibold text-navy">{{ 'Zebron rewards are not open at the moment.' | t }}</p>
            <p class="mt-1 text-sm text-slate-500">{{ 'Come back soon: the rules will be published here before the campaign starts.' | t }}</p>
            <a routerLink="/rewards/me" class="mt-3 inline-flex h-10 items-center rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft">{{ 'My points and quiz badges' | t }}</a>
          </div>
        } @else {
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div class="min-w-0 space-y-4 lg:col-span-2">
              <!-- How points are earned -->
              <section class="rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-navy">{{ 'How you earn points' | t }}</h2>
                <p class="mt-1 text-sm text-slate-500">{{ 'Everything counts distinct people, never clicks. Caps stop any one source from dominating.' | t }}</p>
                <ul class="mt-3 divide-y divide-brand-line-soft">
                  @for (key of actions(); track key) {
                    <li class="flex items-start gap-3 py-3">
                      <span class="mt-0.5 inline-flex min-w-14 justify-center rounded-full bg-brand-soft px-2 py-0.5 text-sm font-bold text-brand-dark">+{{ program()!.actions[key].points }}</span>
                      <span class="min-w-0">
                        <span class="block font-semibold text-navy">{{ text[key].label | t }}</span>
                        <span class="block text-sm text-slate-600">{{ text[key].detail | t }}</span>
                        <span class="block text-xs text-slate-500">{{ capText(key) | t: { n: program()!.actions[key].cap } }}</span>
                      </span>
                    </li>
                  }
                </ul>
              </section>

              <!-- Rewards -->
              <section class="rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6">
                <h2 class="text-lg font-semibold text-navy">{{ 'Rewards' | t }}</h2>
                <p class="mt-1 text-sm text-slate-500">{{ 'You receive the reward of the highest tier you reach, once.' | t }}</p>
                <ul class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  @for (tier of program()!.tiers; track tier.key) {
                    <li class="rounded-xl border border-brand-line-soft p-3">
                      <span class="block font-semibold text-navy">{{ tierLabel[tier.key] | t }}</span>
                      <span class="block text-sm font-bold text-brand">{{ '{n} points' | t: { n: (tier.points | number) } }}</span>
                      <span class="mt-1 block text-sm text-slate-600">{{ tier.reward | t }}</span>
                    </li>
                  }
                </ul>
                @if (program()!.topPrizesFcfa.length) {
                  <p class="mt-3 text-sm text-slate-600">
                    {{ 'Top {n}, after review: {prizes} FCFA, instead of their tier.' | t: { n: program()!.topPrizesFcfa.length, prizes: prizes() } }}
                  </p>
                }
              </section>

              <!-- Rules -->
              <section class="rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" data-testid="rewards-rules">
                <h2 class="text-lg font-semibold text-navy">{{ 'Campaign rules' | t }}</h2>
                <ul class="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                  <li>{{ 'Open to members in Cameroon aged 15 or older. Members aged 15 to 17 receive airtime or data only.' | t }}</li>
                  <li>{{ 'You join with your own Cameroon Mobile Money number. One account per number and one number per person.' | t }}</li>
                  <li>{{ 'Points count once you qualify: your account is at least {n} days old and you have done one real thing on Zebron (a post, a connection, an item or service listed, a course or an exam).' | t: { n: program()!.minAccountAgeDays } }}</li>
                  <li>{{ 'Points are worked out once a day, overnight. You see them the next day.' | t }}</li>
                  <li>{{ 'Reactions, comments and views between the same few people count once. Posts deleted within 24 hours do not count.' | t }}</li>
                  <li>{{ 'Zebron checks every Gold and top-10 account and the payout number by hand before paying. Fraud voids all points.' | t }}</li>
                  <li>{{ 'Zebron staff and accounts that break the Community Standards cannot take part.' | t }}</li>
                  <li>{{ 'If the campaign nears its budget, Zebron may raise the Bronze and Silver thresholds for the last two weeks.' | t }}</li>
                </ul>
              </section>
            </div>

            <!-- Join / my points -->
            <aside class="min-w-0">
              <section class="rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6 lg:sticky lg:top-20">
                @if (!signedIn()) {
                  <h2 class="text-lg font-semibold text-navy">{{ 'Take part' | t }}</h2>
                  <p class="mt-1 text-sm text-slate-600">{{ 'Create a free Zebron account or sign in, then join with your Mobile Money number.' | t }}</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <a routerLink="/register" class="inline-flex h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">{{ 'Create an account' | t }}</a>
                    <a routerLink="/login" [queryParams]="{ returnUrl: '/rewards' }" class="inline-flex h-10 items-center rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft">{{ 'Sign in' | t }}</a>
                  </div>
                } @else if (member()?.enrolled) {
                  <h2 class="text-lg font-semibold text-navy">{{ 'You are taking part' | t }}</h2>
                  <p class="mt-1 text-3xl font-bold text-brand">{{ '{n} points' | t: { n: (member()!.points | number) } }}</p>
                  <a routerLink="/rewards/me" class="mt-3 inline-flex h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark" data-testid="rewards-my-points">{{ 'My points' | t }}</a>
                } @else {
                  <h2 class="text-lg font-semibold text-navy">{{ 'Join the rewards' | t }}</h2>
                  <form class="mt-3 space-y-3" (ngSubmit)="join()" data-testid="rewards-join">
                    <label class="block text-sm">
                      <span class="font-semibold text-navy">{{ 'Mobile Money number' | t }}</span>
                      <span class="mt-1 flex items-center rounded-xl border border-brand-line focus-within:border-brand">
                        <span class="pl-3 text-slate-500">+237</span>
                        <input name="payoutNumber" [(ngModel)]="payoutNumber" inputmode="tel" autocomplete="tel-national" required maxlength="20"
                          class="h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 outline-none" [placeholder]="'6XX XX XX XX' | t" />
                      </span>
                      <span class="mt-1 block text-xs text-slate-500">{{ 'Rewards are sent to this number. You cannot change it yourself later.' | t }}</span>
                    </label>
                    <fieldset class="text-sm">
                      <legend class="font-semibold text-navy">{{ 'Operator' | t }}</legend>
                      <div class="mt-1 flex gap-4">
                        <label class="inline-flex items-center gap-2"><input type="radio" name="operator" value="mtn" [(ngModel)]="operator" /> MTN</label>
                        <label class="inline-flex items-center gap-2"><input type="radio" name="operator" value="orange" [(ngModel)]="operator" /> Orange</label>
                      </div>
                    </fieldset>
                    <label class="block text-sm">
                      <span class="font-semibold text-navy">{{ 'Date of birth' | t }}</span>
                      <input type="date" name="birthDate" [(ngModel)]="birthDate" required class="mt-1 h-11 w-full rounded-xl border border-brand-line px-3" />
                    </label>
                    <label class="flex items-start gap-2 text-sm">
                      <input type="checkbox" name="acceptRules" [(ngModel)]="acceptRules" class="mt-1" />
                      <span>{{ 'I have read the rules and I take part once, with my own number.' | t }}</span>
                    </label>
                    <button type="submit" [disabled]="busy()" class="inline-flex h-10 w-full items-center justify-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
                      {{ (busy() ? 'Joining…' : 'Join now') | t }}
                    </button>
                  </form>
                }
              </section>
            </aside>
          </div>
        }
      </div>
    </div>
  `,
})
export class RewardsPageComponent {
  private readonly rewards = inject(RewardsService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly router = inject(Router);

  protected readonly text = ACTION_TEXT;
  protected readonly tierLabel = TIER_LABEL;
  protected readonly loading = signal(true);
  /** Phones: the introduction under the title is shown. */
  protected readonly aboutOpen = signal(false);
  protected readonly busy = signal(false);
  protected readonly program = signal<RewardProgram | null>(null);
  protected readonly member = signal<RewardMember | null>(null);
  protected readonly signedIn = computed(() => !!this.auth.firebaseUser());
  /** Only the actions Zebron records are listed. */
  protected readonly actions = computed(() => {
    const p = this.program();
    return p ? REWARD_ACTIONS.filter((key) => p.actions[key].counted && p.actions[key].points > 0) : [];
  });
  protected readonly prizes = computed(() => (this.program()?.topPrizesFcfa ?? []).map((n) => n.toLocaleString('fr-FR')).join(' · '));

  protected payoutNumber = '';
  protected operator: 'mtn' | 'orange' | '' = '';
  protected birthDate = '';
  protected acceptRules = false;

  constructor() {
    if (typeof location !== 'undefined') this.rewards.rememberRef(location.search);
    void this.loadProgram();
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) untracked(() => void this.loadMember(uid));
    });
  }

  private async loadProgram(): Promise<void> {
    try {
      this.program.set(await this.rewards.program());
    } catch (error) {
      console.error('[Rewards] program failed', error);
    } finally {
      this.loading.set(false);
    }
  }

  private async loadMember(uid: string): Promise<void> {
    try {
      this.member.set(await this.rewards.loadMember(uid));
    } catch (error) {
      console.error('[Rewards] member failed', error);
    }
  }

  protected capText(key: (typeof REWARD_ACTIONS)[number]): string {
    const rule = this.program()!.actions[key];
    if (rule.period === 'day') return 'Up to {n} a day';
    return rule.cap === 1 ? 'Once' : 'Up to {n} in the campaign';
  }

  protected async join(): Promise<void> {
    if (this.busy()) return;
    if (!this.operator) {
      this.toast.error(this.i18n.t('Choose MTN or Orange.'));
      return;
    }
    this.busy.set(true);
    try {
      await this.rewards.join({
        payoutNumber: this.payoutNumber,
        operator: this.operator,
        birthDate: this.birthDate,
        acceptRules: this.acceptRules,
      });
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) this.rewards.track(uid);
      this.toast.success(this.i18n.t('Welcome to Zebron rewards.'));
      await this.router.navigate(['/rewards/me']);
    } catch (error) {
      const message = (error as { message?: string })?.message;
      this.toast.error(this.i18n.t(message || 'Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
