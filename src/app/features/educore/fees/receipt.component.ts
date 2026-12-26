import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { PAY_LABELS, Payment } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

/** One receipt, to print; and cancelling it when it was a mistake. */
@Component({
  selector: 'app-educore-receipt',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert">{{ error() }}</p> }
    @if (loading()) {
      <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (payment(); as item) {
      <a [routerLink]="[educore.base(), 'fees', 'pupil', item.pupilId]" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'Fees of the pupil' | t }}</a>
      <article class="receipt card mx-auto mt-3 max-w-md p-5 text-sm" data-testid="receipt">
        <header class="border-b border-slate-300 pb-3 text-center">
          <p class="m-0 text-base font-bold" translate="no">{{ educore.school()?.name }}</p>
          <p class="m-0 text-xs" translate="no">{{ educore.school()?.town }}</p>
          <h1 class="m-0 mt-2 text-lg font-bold">{{ 'Receipt' | t }} <span translate="no" data-testid="receipt-number">{{ item.receipt }}</span></h1>
          @if (item.cancelledOn) { <p class="m-0 mt-1 border-2 border-red-700 font-bold uppercase text-red-700" data-testid="receipt-cancelled">{{ 'Cancelled' | t }}</p> }
        </header>
        <dl class="m-0 mt-3 grid gap-2">
          @for (row of rows(); track row.label) { <div class="flex justify-between gap-4"><dt class="shrink-0">{{ row.label | t }}</dt><dd class="m-0 text-right font-semibold">{{ row.translate ? (row.value | t) : row.value }}</dd></div> }
          <div class="flex justify-between gap-4 border-y border-slate-300 py-2 text-base font-bold"><dt>{{ 'Amount received' | t }}</dt><dd class="m-0" data-testid="receipt-amount">{{ educore.money(item.amount) }}</dd></div>
          <div class="flex justify-between gap-4"><dt>{{ 'Left to pay after this payment' | t }}</dt><dd class="m-0 font-semibold">{{ educore.money(item.left) }}</dd></div>
        </dl>
        <p class="mb-0 mt-6 text-xs">{{ 'Signature and stamp' | t }}</p>
        <div class="h-14" aria-hidden="true"></div>
      </article>
      <div class="mx-auto mt-3 grid max-w-md gap-3">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-main" (click)="print()" data-testid="receipt-print"><mat-icon>print</mat-icon>{{ 'Print' | t }}</button>
          @if (may && !item.cancelledOn) { <button type="button" class="btn btn-risk" (click)="cancelling.set(!cancelling())" [attr.aria-expanded]="cancelling()" data-testid="receipt-cancel">{{ 'Cancel this payment' | t }}</button> }
        </div>
        @if (item.cancelledOn) {
          <p class="card m-0 p-3 text-sm">{{ 'Cancelled on {date} by {name}.' | t: { date: educore.day(item.cancelledOn), name: item.cancelledByName } }} <span>{{ item.cancelReason }}</span></p>
        } @else if (cancelling()) {
          <form class="card grid gap-3 p-4" (ngSubmit)="cancel()">
            <label class="field">{{ 'Why is it cancelled?' | t }}<input name="reason" [(ngModel)]="reason" maxlength="200" autocomplete="off" data-testid="cancel-reason" /></label>
            <p class="hint m-0">{{ 'The receipt stays in the list, marked as cancelled, and the pupil owes the money again. This cannot be undone.' | t }}</p>
            <button type="submit" class="btn btn-risk justify-self-start" [disabled]="busy()" data-testid="cancel-save">{{ 'Cancel the payment' | t }}</button>
          </form>
        }
      </div>
    } @else if (!error()) {
      <p class="card m-0 p-5 text-sm">{{ 'This receipt was not found.' | t }}</p>
    }
  `,
  styles: [EDUCORE_STYLES, `
    @media print {
      ::ng-deep body:has(.receipt) { height: 100vh; overflow: hidden; }
      ::ng-deep body:has(.receipt) * { visibility: hidden; }
      .receipt, .receipt * { visibility: visible !important; }
      .receipt { position: fixed; top: 0; left: 0; right: 0; margin: 0 auto; border: 0; color: #000; background: #fff; }
    }
  `],
})
export class ReceiptComponent {
  protected readonly educore = inject(EducoreService);
  private readonly paymentId = inject(ActivatedRoute).snapshot.paramMap.get('paymentId') ?? '';
  protected readonly may = this.educore.may('fees');
  protected readonly payment = signal<Payment | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly error = signal('');
  protected reason = '';
  protected readonly rows = computed(() => {
    const item = this.payment();
    if (!item) return [];
    return [
      { label: 'Date', value: this.educore.day(item.day) },
      { label: 'Pupil', value: item.pupilName },
      { label: 'Pupil number', value: item.pupilNumber },
      { label: 'Class', value: `${item.className} · ${this.educore.years().find((year) => year.id === item.yearId)?.name ?? ''}` },
      { label: 'How it was paid', value: PAY_LABELS[item.method], translate: true },
      ...(item.reference ? [{ label: 'Transaction or slip number', value: item.reference }] : []),
      { label: 'Received by', value: item.byName },
    ] as { label: string; value: string; translate?: boolean }[];
  });

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.payment.set(await this.educore.payment(this.paymentId));
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected print(): void {
    window.print();
  }

  protected async cancel(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.educore.call('cancelPayment', { paymentId: this.paymentId, reason: this.reason });
      this.cancelling.set(false);
      await this.load();
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
