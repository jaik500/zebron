import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { downloadSubscriptionPaper } from '../../../core/billing/subscription-pdf';
import { SUBSCRIPTION_STATUS, SubscriptionInvoice, SubscriptionOverview, SubscriptionPayment, subscriptionMoney } from '../../../core/billing/subscription.model';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * The organization's subscription in Contract & Billing: what it pays for,
 * until when, its invoices and its receipts (ZEB-PLT-ARC-010). Payments are
 * recorded by Zebron; nothing can be paid or changed here.
 */
@Component({
  selector: 'app-subscription-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    <section class="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="subscription-panel">
      <div class="flex flex-wrap items-center gap-2">
        <mat-icon class="text-brand">event_repeat</mat-icon>
        <h2 class="text-lg font-bold text-gray-900">{{ 'Subscription' | t }}</h2>
        <span class="ml-auto rounded-full px-2.5 py-1 text-xs font-semibold" [class]="status().classes" data-testid="subscription-status">{{ status().label | t }}</span>
      </div>

      @if (subscription().status === 'paused') {
        <p class="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900" role="alert">
          {{ 'The applications of this package are paused because the invoice was not paid. All your data is kept. They come back as soon as Zebron records your payment.' | t }}
        </p>
      } @else if (subscription().lastDayOn; as last) {
        <p class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
          {{ 'An invoice is waiting for your payment. Without it, the applications of this package stay on until {0}, then they are paused. Your data is never deleted because of a late payment.' | t: [(last | date: 'longDate')] }}
        </p>
      }

      <dl class="mt-4 grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
        <div><dt class="text-xs text-gray-500">{{ 'Package' | t }}</dt><dd class="font-medium text-gray-900">{{ subscription().packageName[language()] }}</dd></div>
        <div>
          <dt class="text-xs text-gray-500">{{ 'Price' | t }}</dt>
          <dd class="font-medium text-gray-900">{{ (subscription().period === 'yearly' ? '{0} per year' : '{0} per month') | t: [money(subscription().price)] }}</dd>
        </div>
        <div>
          <dt class="text-xs text-gray-500">{{ 'Paid until' | t }}</dt>
          <dd class="font-medium text-gray-900" data-testid="subscription-paid-until">{{ subscription().paidUntil ? (subscription().paidUntil | date: 'longDate') : ('Not paid yet' | t) }}</dd>
        </div>
      </dl>

      @if (toPay() && howToPay(); as text) {
        <div class="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-800">
          <p class="font-semibold">{{ 'How to pay' | t }}</p>
          <p class="mt-1 whitespace-pre-line break-words">{{ text }}</p>
          <p class="mt-2">{{ 'Give the number {0} with your payment.' | t: [toPay()?.number] }}</p>
        </div>
      }

      <h3 class="mt-6 font-semibold text-gray-900">{{ 'Invoices and receipts' | t }}</h3>
      <ul class="mt-2 divide-y divide-gray-100">
        @for (row of rows(); track row.invoice.number) {
          <li class="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
            <div class="min-w-0 flex-1 text-sm">
              <p class="flex flex-wrap items-center gap-2 font-medium text-gray-900">
                {{ row.invoice.number }}
                <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="invoiceStatus[row.invoice.status].classes">{{ invoiceStatus[row.invoice.status].label | t }}</span>
              </p>
              <p class="text-gray-600">
                {{ money(row.invoice.total) }} ·
                @if (row.receipt; as receipt) {
                  {{ 'Paid on {0}, for {1} to {2}' | t: [(receipt.receivedOn | date: 'mediumDate'), (receipt.from | date: 'mediumDate'), (receipt.to | date: 'mediumDate')] }}
                } @else {
                  {{ 'Pay by {0}' | t: [(row.invoice.dueOn | date: 'mediumDate')] }}
                }
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button mat-stroked-button type="button" [disabled]="busy()" (click)="download(row.invoice, null)"><mat-icon>description</mat-icon>{{ 'Invoice' | t }}</button>
              @if (row.receipt; as receipt) {
                <button mat-stroked-button type="button" [disabled]="busy()" (click)="download(row.invoice, receipt)"><mat-icon>receipt_long</mat-icon>{{ 'Receipt' | t }}</button>
              }
            </div>
          </li>
        }
      </ul>
      @for (payment of cancelled(); track payment.number) {
        <p class="mt-2 text-sm text-gray-600">{{ 'Receipt {0} was cancelled: {1}' | t: [payment.number, payment.cancelReason] }}</p>
      }
      @if (failed()) {
        <p class="mt-3 text-sm text-red-700" role="alert">{{ 'The PDF could not be made. Try again.' | t }}</p>
      }
    </section>
  `,
})
export class SubscriptionPanelComponent {
  private readonly i18n = inject(I18nService);

  readonly subscription = input.required<SubscriptionOverview>();

  protected readonly busy = signal(false);
  protected readonly failed = signal(false);
  protected readonly language = computed<'en' | 'fr'>(() => (this.i18n.language() === 'fr' ? 'fr' : 'en'));
  protected readonly status = computed(() => SUBSCRIPTION_STATUS[this.subscription().status]);
  protected readonly toPay = computed(() => this.subscription().invoices.find((invoice) => invoice.status === 'open') ?? null);
  protected readonly howToPay = computed(() => this.subscription().howToPay[this.language()]);
  protected readonly rows = computed(() =>
    this.subscription().invoices.map((invoice) => ({ invoice, receipt: this.subscription().payments.find((payment) => payment.status === 'valid' && payment.number === invoice.receiptNumber) ?? null })),
  );
  protected readonly cancelled = computed(() => this.subscription().payments.filter((payment) => payment.status === 'cancelled'));

  protected readonly invoiceStatus = {
    open: { label: 'To pay', classes: 'bg-amber-50 text-amber-800' },
    paid: { label: 'Invoice paid', classes: 'bg-emerald-50 text-emerald-700' },
    cancelled: { label: 'Invoice cancelled', classes: 'bg-gray-100 text-gray-600' },
  };

  protected money(amount: number): string {
    return subscriptionMoney(amount, this.subscription().currency, this.language());
  }

  protected async download(invoice: SubscriptionInvoice, receipt: SubscriptionPayment | null): Promise<void> {
    this.busy.set(true);
    this.failed.set(false);
    try {
      await downloadSubscriptionPaper(invoice, receipt, this.subscription().howToPay, this.language());
    } catch {
      this.failed.set(true);
    } finally {
      this.busy.set(false);
    }
  }
}
