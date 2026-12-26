import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FeeLine, PAY_LABELS, PAY_METHODS, PayMethod, Payment, Pupil, PupilAccount, feeState, fullName, schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService, requestId } from '../educore.service';

/** One pupil's fees of a year: what is left, recording a payment, the receipts, and the discount. */
@Component({
  selector: 'app-educore-pupil-fees',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[educore.base(), 'fees']" [queryParams]="pupil()?.classId ? { class: pupil()?.classId } : {}" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'Who owes' | t }}</a>
    @if (error()) { <p class="error mt-3" role="alert" data-testid="fees-error">{{ error() }}</p> }
    @if (loading()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (pupil(); as item) {
      <div class="mt-3 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section class="card p-4 sm:p-5">
          <div class="flex flex-wrap items-start gap-3">
            <div class="min-w-0 flex-1"><h2 class="text-navy" translate="no" data-testid="fees-pupil">{{ fullName(item) }}</h2>
              <p class="m-0 text-sm text-slate-600"><span translate="no">{{ item.number }} · {{ className() }}</span>@if (item.status === 'left') { · {{ 'Left the school' | t }} }</p></div>
            @if (yearIds().length > 1) {
              <label class="field">{{ 'School year' | t }}<select [ngModel]="yearId()" (ngModelChange)="load($event)">@for (id of yearIds(); track id) { <option [value]="id">{{ yearName(id) }}</option> }</select></label>
            }
          </div>
          @if (!lines().length) {
            <p class="m-0 mt-3 text-sm">{{ 'This class has no fee list yet.' | t }}</p>
          } @else {
            <p class="m-0 mt-3 text-sm text-slate-600">{{ (state().left < 0 ? 'Paid too much' : 'Left to pay') | t }}</p>
            <p class="m-0 text-2xl font-bold text-navy" data-testid="fees-left">{{ educore.money(state().left < 0 ? -state().left : state().left) }}</p>
            @if (state().late) { <p class="m-0 text-sm font-semibold text-red-700">{{ 'Late: {amount}' | t: { amount: educore.money(state().late) } }}</p> }
            <ul class="lines mt-3 text-sm" data-testid="fees-parts">
              @for (part of state().parts; track part.id) {
                <li class="flex items-center justify-between gap-3 py-2">
                  <span class="min-w-0"><span class="block font-semibold">{{ educore.name(part) }}</span><span class="block text-xs text-slate-500">{{ 'by {date}' | t: { date: educore.day(part.dueOn) } }}</span></span>
                  <span class="shrink-0 text-right">{{ educore.money(part.amount) }}
                    <span class="block text-xs font-semibold" [class]="part.left ? (part.late ? 'text-red-700' : 'text-slate-600') : 'text-emerald-700'">{{ part.left ? ('{amount} left' | t: { amount: educore.money(part.left) }) : ('Paid' | t) }}</span></span>
                </li>
              }
            </ul>
            <dl class="m-0 mt-2 grid gap-1 border-t border-slate-200 pt-2 text-sm">
              <div class="flex justify-between"><dt>{{ 'Fees of the year' | t }}</dt><dd class="m-0">{{ educore.money(state().total) }}</dd></div>
              @if (state().discount) { <div class="flex justify-between gap-3"><dt>{{ 'Discount: {reason}' | t: { reason: account()?.discountReason ?? '' } }}</dt><dd class="m-0 shrink-0">−{{ educore.money(state().discount) }}</dd></div> }
              <div class="flex justify-between"><dt>{{ 'Paid' | t }}</dt><dd class="m-0">{{ educore.money(state().paid) }}</dd></div>
            </dl>
          }
        </section>
        <div class="grid gap-4">
          @if (may && state().left > 0) {
            <form class="card grid gap-3 p-4 sm:p-5" (ngSubmit)="pay()" data-testid="pay-form">
              <h2 class="text-navy">{{ 'Record a payment' | t }}</h2>
              <div class="grid grid-cols-2 gap-3">
                <label class="field">{{ 'Amount received (FCFA)' | t }}<input name="amount" type="number" inputmode="numeric" min="1" step="1" [max]="state().left" [(ngModel)]="amount" required data-testid="pay-amount" /></label>
                <label class="field">{{ 'How it was paid' | t }}<select name="method" [(ngModel)]="method" data-testid="pay-method">@for (item of methods; track item) { <option [value]="item">{{ labels[item] | t }}</option> }</select></label>
              </div>
              @if (method !== 'cash') { <label class="field">{{ 'Transaction or slip number' | t }}<input name="reference" [(ngModel)]="reference" maxlength="60" autocomplete="off" data-testid="pay-reference" /></label> }
              <p class="hint m-0">{{ 'Record only money the school has received. Zebron does not take the payment.' | t }}</p>
              <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy()" data-testid="pay-save">{{ (busy() ? 'Saving…' : 'Record and make the receipt') | t }}</button>
            </form>
          }
          <section class="card p-4 sm:p-5">
            <h2 class="text-navy">{{ 'Receipts' | t }}</h2>
            <ul class="lines mt-2 text-sm" data-testid="pupil-receipts">
              @for (payment of payments(); track payment.id) {
                <li><a [routerLink]="[educore.base(), 'fees', 'receipt', payment.id]" class="flex items-center justify-between gap-3 py-2 hover:underline">
                  <span><span class="block font-semibold" translate="no">{{ payment.receipt }}</span><span class="block text-xs text-slate-500">{{ educore.day(payment.day) }} · {{ labels[payment.method] | t }}</span></span>
                  <span class="text-right font-semibold" [class.line-through]="payment.cancelledOn">{{ educore.money(payment.amount) }}</span>@if (payment.cancelledOn) { <span class="text-xs font-semibold text-red-700">{{ 'Cancelled' | t }}</span> }
                </a></li>
              } @empty { <li class="py-2 text-slate-600">{{ 'No payment yet.' | t }}</li> }
            </ul>
          </section>
          @if (may && lines().length) {
            <details class="card p-4 sm:p-5" data-testid="discount">
              <summary class="cursor-pointer text-sm font-semibold text-navy">{{ (state().discount ? 'Change the discount' : 'Give a discount') | t }}</summary>
              <form class="mt-3 grid gap-3" (ngSubmit)="saveDiscount()">
                <label class="field">{{ 'Discount for the whole year (FCFA)' | t }}<input name="discount" type="number" inputmode="numeric" min="0" step="1" [(ngModel)]="discount" data-testid="discount-amount" /></label>
                <label class="field">{{ 'Why' | t }}<input name="reason" [(ngModel)]="reason" maxlength="200" autocomplete="off" data-testid="discount-reason" /></label>
                <p class="hint m-0">{{ 'It comes off the last instalments. Write 0 to take it away. Write nothing about health or family here.' | t }}</p>
                <button type="submit" class="btn justify-self-start" [disabled]="busy()" data-testid="discount-save">{{ 'Save the discount' | t }}</button>
              </form>
            </details>
          }
        </div>
      </div>
    } @else if (!error()) {
      <p class="card m-0 mt-3 p-5 text-sm">{{ 'This pupil was not found.' | t }}</p>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class PupilFeesComponent {
  protected readonly educore = inject(EducoreService);
  private readonly router = inject(Router);
  private readonly pupilId = inject(ActivatedRoute).snapshot.paramMap.get('pupilId') ?? '';
  protected readonly may = this.educore.may('fees');
  protected readonly fullName = fullName;
  protected readonly labels = PAY_LABELS;
  protected readonly methods = PAY_METHODS;
  protected readonly pupil = signal<Pupil | null>(null);
  protected readonly yearId = signal('');
  protected readonly lines = signal<FeeLine[]>([]);
  protected readonly account = signal<PupilAccount | null>(null);
  private readonly allPayments = signal<Payment[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected amount: number | null = null;
  protected method: PayMethod = 'cash';
  protected reference = '';
  protected discount: number | null = null;
  protected reason = '';
  /** Kept until the payment is saved, so a second press never takes the money twice. */
  private request = requestId();

  protected readonly state = computed(() => feeState(this.lines(), this.account(), schoolDay()));
  protected readonly payments = computed(() => this.allPayments().filter((item) => item.yearId === this.yearId()));
  protected readonly yearIds = computed(() => [...new Set((this.pupil()?.enrolments ?? []).map((item) => item.yearId))].reverse());
  private readonly place = computed(() => (this.pupil()?.enrolments ?? []).filter((item) => item.yearId === this.yearId()).at(-1));
  protected readonly className = computed(() => this.place()?.className ?? '');

  constructor() {
    void this.load();
  }

  protected yearName(id: string): string {
    return this.educore.years().find((year) => year.id === id)?.name ?? '';
  }

  protected async load(yearId = this.yearId()): Promise<void> {
    try {
      const [pupil, payments] = await Promise.all([this.educore.pupil(this.pupilId), this.educore.paymentsOf(this.pupilId)]);
      this.pupil.set(pupil);
      this.allPayments.set(payments);
      this.yearId.set(yearId || this.yearIds()[0] || '');
      const place = this.place();
      const [lines, account] = place ? await Promise.all([this.educore.feesOfClass(place.classId), this.educore.account(this.pupilId, this.yearId())]) : [[], null];
      this.lines.set(lines);
      this.account.set(account);
      this.discount = account?.discount || null;
      this.reason = account?.discountReason ?? '';
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  private async run(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected pay(): Promise<void> {
    return this.run(async () => {
      const payment = { amount: this.amount, method: this.method, reference: this.method === 'cash' ? '' : this.reference };
      const { paymentId } = await this.educore.call<{ paymentId: string }>('recordPayment', { requestId: this.request, pupilId: this.pupilId, yearId: this.yearId(), payment });
      this.request = requestId();
      await this.router.navigate([this.educore.base(), 'fees', 'receipt', paymentId]);
    });
  }

  protected saveDiscount(): Promise<void> {
    return this.run(async () => {
      await this.educore.call('saveDiscount', { pupilId: this.pupilId, yearId: this.yearId(), amount: this.discount ?? 0, reason: this.reason });
      await this.load();
    });
  }
}
