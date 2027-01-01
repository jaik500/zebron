import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { httpsCallable } from 'firebase/functions';

import { downloadSubscriptionPaper } from '../../../../core/billing/subscription-pdf';
import {
  BillingPeriod,
  PAYMENT_METHODS,
  SUBSCRIPTION_STATUS,
  SubscriptionInvoice,
  SubscriptionOverview,
  SubscriptionPayment,
  SubscriptionStatus,
  subscriptionMoney,
} from '../../../../core/billing/subscription.model';
import { LocalText, PriceCurrency, PriceSet, pricedApplicationName } from '../../../../core/pricing/pricing-core';
import { ConfirmationService } from '../../../../core/services/confirmation.service';
import { firebaseFunctions } from '../../../../core/services/firebase-config';

interface NextStep {
  kind: 'invoice' | 'remind' | 'due' | 'pause';
  on: string;
}

interface Row {
  organizationId: string;
  organizationName: string;
  packageName: LocalText;
  period: BillingPeriod;
  currency: PriceCurrency;
  price: number;
  status: SubscriptionStatus;
  paidUntil: string | null;
  open: { number: string; dueOn: string } | null;
  next: NextStep | null;
}

interface Settings {
  legalName: string;
  address: string;
  taxId: string;
  email: string;
  taxRate: Record<PriceCurrency, number | null>;
  howToPay: LocalText;
}

interface ListState {
  subscriptions: Row[];
  settings: Settings;
  organizations: { id: string; name: string; currency: PriceCurrency }[];
  items: { id: string; name: string; applications: string[]; prices: Record<PriceCurrency, PriceSet> }[];
  today: Record<PriceCurrency, string>;
}

interface Detail extends SubscriptionOverview {
  today: string;
  organizationName: string;
  next: NextStep | null;
  lastPayment: string | null;
  applications: { id: string; status: string }[];
}

/** The order of the list: what needs a person first. */
const ORDER: SubscriptionStatus[] = ['paused', 'late', 'waiting', 'active', 'ended'];

/**
 * Admin → Subscriptions (/admin/subscriptions, platform administrators):
 * start a subscription, record each payment with its reference, cancel a
 * mistake, and the seller's details printed on invoices (ZEB-PLT-ARC-010).
 * Invoices, reminders and pauses are made by the daily check.
 */
@Component({
  selector: 'app-subscriptions-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, RouterLink, MatButtonModule, MatIconModule],
  styles: `
    .field { display: block; width: 100%; min-height: 2.75rem; margin-top: 0.25rem; padding: 0.5rem 0.75rem; border: 1px solid var(--color-gray-300); border-radius: 0.5rem; background: var(--color-white); }
    /* The shared dropdown style needs flex to keep its arrow beside the text. */
    select.field { display: flex; }
  `,
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white">
        <div class="mx-auto flex min-h-8 max-w-7xl items-center px-4 py-1 sm:px-6 lg:px-8">
          <h1 class="sr-only">Subscriptions</h1>
          <p class="truncate text-[13px] font-medium text-white">What organizations pay for, until when, and the payments received.</p>
        </div>
      </header>

      <main class="zb-page py-6">
        @if (message()) {
          <p class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{{ message() }}</p>
        }
        @if (error()) {
          <p class="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{{ error() }}</p>
        }

        @if (loading()) {
          <p class="text-sm text-gray-600" role="status">Loading the subscriptions…</p>
        } @else if (openId()) {
          <!-- ============ ONE ORGANIZATION ============ -->
          <button mat-button type="button" (click)="show(null)"><mat-icon>list</mat-icon>All subscriptions</button>
          @if (detail(); as sub) {
            <section class="mt-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-lg font-bold text-gray-900">{{ sub.organizationName }}</h2>
                <span class="rounded-full px-2.5 py-1 text-xs font-semibold" [class]="statusOf(sub.status).classes" data-testid="detail-status">{{ statusOf(sub.status).label }}</span>
              </div>
              <dl class="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-4">
                <div><dt class="text-xs text-gray-500">Package</dt><dd class="font-medium">{{ sub.packageName.en }}</dd></div>
                <div><dt class="text-xs text-gray-500">Price</dt><dd class="font-medium">{{ money(sub.price, sub.currency) }} {{ sub.period }}</dd></div>
                <div><dt class="text-xs text-gray-500">Paid until</dt><dd class="font-medium" data-testid="detail-paid-until">{{ sub.paidUntil ? (sub.paidUntil | date: 'mediumDate') : 'Not paid yet' }}</dd></div>
                <div><dt class="text-xs text-gray-500">Next, on its own</dt><dd class="font-medium">{{ nextText(sub.next) }}</dd></div>
              </dl>
              @if (notOn().length && sub.status !== 'paused' && sub.status !== 'ended') {
                <p class="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  In the package but not switched on: {{ notOn().join(', ') }}. A subscription does not switch applications on. Do it in
                  <a class="font-semibold underline" routerLink="/admin/organizations/requests">Partner Requests</a>.
                </p>
              }
            </section>

            @if (toPay(); as invoice) {
              <form class="mt-5 rounded-xl border-2 border-brand-line bg-white p-4 shadow-sm sm:p-6" (ngSubmit)="pay(invoice)" data-testid="pay-form">
                <h3 class="text-base font-bold text-gray-900">Record the payment of {{ invoice.number }}: {{ money(invoice.total, invoice.currency) }}</h3>
                <p class="mt-1 text-sm text-gray-600">Only when you have seen the money arrive. The receipt is emailed at once.</p>
                <div class="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <label>How it arrived
                    <select class="field" name="method" [(ngModel)]="payment.method" required>
                      @for (method of methods; track method.id) { <option [value]="method.id">{{ method.label.en }}</option> }
                    </select>
                  </label>
                  <label>Day it arrived
                    <input class="field" type="date" name="receivedOn" [max]="sub.today" [(ngModel)]="payment.receivedOn" required />
                  </label>
                  <label>Reference of the payment
                    <input class="field" name="reference" maxlength="80" autocomplete="off" [(ngModel)]="payment.reference" required />
                  </label>
                  <label>Amount received
                    <input class="field" type="number" inputmode="decimal" step="any" name="amount" [(ngModel)]="payment.amount" required />
                  </label>
                  <label class="sm:col-span-2">Note for administrators (optional)
                    <input class="field" name="note" maxlength="300" autocomplete="off" [(ngModel)]="payment.note" />
                  </label>
                </div>
                <div class="mt-4 flex justify-end">
                  <button mat-flat-button type="submit" [disabled]="busy() || !payment.reference.trim() || !payment.amount || !payment.receivedOn">Record payment</button>
                </div>
              </form>
            }

            <section class="mt-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h3 class="text-base font-bold text-gray-900">Invoices</h3>
              <ul class="mt-2 divide-y divide-gray-100 text-sm">
                @for (invoice of sub.invoices; track invoice.number) {
                  <li class="flex flex-wrap items-center gap-2 py-3">
                    <span class="min-w-0 grow basis-64">
                      <strong>{{ invoice.number }}</strong> · {{ money(invoice.total, invoice.currency) }} · due {{ invoice.dueOn | date: 'mediumDate' }} · {{ invoice.status }}
                      @if (invoice.cancelReason) { <span class="block text-gray-500">{{ invoice.cancelReason }}</span> }
                    </span>
                    <button mat-stroked-button type="button" (click)="download(invoice, null)">PDF</button>
                  </li>
                }
              </ul>
              <h3 class="mt-5 text-base font-bold text-gray-900">Payments</h3>
              <ul class="mt-2 divide-y divide-gray-100 text-sm">
                @for (item of sub.payments; track item.number) {
                  <li class="flex flex-wrap items-center gap-2 py-3">
                    <span class="min-w-0 grow basis-64 break-words" [class.line-through]="item.status === 'cancelled'">
                      <strong>{{ item.number }}</strong> · {{ money(item.amount, item.currency) }} · {{ methodName(item.method) }}, {{ item.reference }} · received {{ item.receivedOn | date: 'mediumDate' }}
                      <span class="block text-gray-500">Recorded by {{ item.recordedByName }} {{ item.recordedAt | date: 'medium' }}. {{ item.note }}</span>
                    </span>
                    @if (item.cancelReason) { <span class="text-red-700">Cancelled: {{ item.cancelReason }}</span> }
                    <button mat-stroked-button type="button" (click)="downloadReceipt(item)">PDF</button>
                    @if (item.number === sub.lastPayment && sub.status !== 'ended') {
                      <button mat-button type="button" class="!text-red-700" (click)="asking.set('cancelPayment')">Cancel payment</button>
                    }
                  </li>
                } @empty { <li class="py-3 text-gray-500">No payment yet.</li> }
              </ul>

              @if (asking(); as what) {
                <form class="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm" (ngSubmit)="confirmReason(what)">
                  <label class="font-semibold text-red-900">{{ what === 'end' ? 'Why does the subscription end?' : 'Why is this payment cancelled?' }} The organization sees this.
                    <input class="field font-normal text-gray-900" name="reason" maxlength="300" autocomplete="off" [(ngModel)]="reason" required />
                  </label>
                  <div class="mt-3 flex justify-end gap-2">
                    <button mat-button type="button" (click)="asking.set(null)">Keep it</button>
                    <button mat-flat-button type="submit" class="!bg-red-700 !text-white" [disabled]="busy() || reason.trim().length < 5">{{ what === 'end' ? 'End subscription' : 'Cancel payment' }}</button>
                  </div>
                </form>
              } @else if (sub.status !== 'ended') {
                <button mat-button type="button" class="mt-4 !text-red-700" (click)="asking.set('end')">End subscription…</button>
              }
            </section>
          } @else if (!error()) {
            <p class="mt-4 text-sm text-gray-600" role="status">{{ busy() ? 'Loading…' : 'This organization has no subscription.' }}</p>
          }
        } @else if (state(); as data) {
          <!-- ============ THE LIST ============ -->
          <div class="flex flex-wrap gap-2">
            <button mat-flat-button type="button" (click)="toggle('new')" [attr.aria-expanded]="panel() === 'new'"><mat-icon>add</mat-icon>New subscription</button>
            <button mat-stroked-button type="button" (click)="toggle('settings')" [attr.aria-expanded]="panel() === 'settings'"><mat-icon>storefront</mat-icon>Seller and payment details</button>
          </div>

          @if (panel() === 'new') {
            <form class="mt-4 rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-sm sm:p-6" (ngSubmit)="start()" data-testid="new-form">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label>Organization
                  <select class="field" name="organization" [ngModel]="draft().organizationId" (ngModelChange)="chooseOrganization($event)" required>
                    <option value="" disabled>Choose…</option>
                    @for (item of free(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
                  </select>
                </label>
                <label>Currency
                  <select class="field" name="currency" [ngModel]="draft().currency" (ngModelChange)="patch({ currency: $event, itemId: '', startDate: data.today[currencyOf($event)] })">
                    <option value="XAF">FCFA</option>
                    <option value="USD">US dollars</option>
                  </select>
                </label>
                <label>Monthly or yearly
                  <select class="field" name="period" [ngModel]="draft().period" (ngModelChange)="patch({ period: $event, itemId: '' })">
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </label>
                <label>Package, at its published price
                  <select class="field" name="item" [ngModel]="draft().itemId" (ngModelChange)="patch({ itemId: $event })" required>
                    <option value="" disabled>{{ offers().length ? 'Choose…' : 'No published price for this choice' }}</option>
                    @for (item of offers(); track item.id) { <option [value]="item.id">{{ item.name }}: {{ money(item.price, draft().currency) }}</option> }
                  </select>
                </label>
                <label>First day
                  <input class="field" type="date" name="startDate" [ngModel]="draft().startDate" (ngModelChange)="patch({ startDate: $event })" required />
                </label>
                @if (setupFee(); as fee) {
                  <label class="flex items-center gap-2 self-end pb-3">
                    <input type="checkbox" name="withSetup" [ngModel]="draft().withSetup" (ngModelChange)="patch({ withSetup: $event })" />
                    Add the setup fee: {{ money(fee, draft().currency) }}
                  </label>
                }
              </div>
              <p class="mt-4 text-gray-600">The first invoice is emailed at once to the billing contact and the owners. It is to be paid by the first day. Applications are paused 7 days after an unpaid payment day.</p>
              <div class="mt-4 flex justify-end">
                <button mat-flat-button type="submit" [disabled]="busy() || !draft().organizationId || !draft().itemId || !draft().startDate">Start and send the invoice</button>
              </div>
            </form>
          }

          @if (panel() === 'settings') {
            <form class="mt-4 rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-sm sm:p-6" (ngSubmit)="saveSettings()" data-testid="settings-form">
              <p class="text-gray-600">Printed on every new invoice. Invoices already made do not change.</p>
              <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label>Legal name of the company<input class="field" name="legalName" maxlength="120" [(ngModel)]="settings.legalName" required /></label>
                <label>Tax number (optional)<input class="field" name="taxId" maxlength="60" [(ngModel)]="settings.taxId" /></label>
                <label>Address<textarea class="field" rows="3" name="address" maxlength="300" [(ngModel)]="settings.address" required></textarea></label>
                <label>Billing email (optional)<input class="field" type="email" name="email" maxlength="120" [(ngModel)]="settings.email" /></label>
                <label>VAT included in FCFA prices, %<input class="field" type="number" step="any" name="taxXaf" [(ngModel)]="settings.taxRate.XAF" /></label>
                <label>Tax included in US dollar prices, %<input class="field" type="number" step="any" name="taxUsd" [(ngModel)]="settings.taxRate.USD" /></label>
                <label>How to pay, in English<textarea class="field" rows="4" name="howEn" maxlength="800" [(ngModel)]="settings.howToPay.en"></textarea></label>
                <label>How to pay, in French<textarea class="field" rows="4" name="howFr" maxlength="800" [(ngModel)]="settings.howToPay.fr"></textarea></label>
              </div>
              <p class="mt-4 text-gray-600">Leave a tax empty when the company does not charge it: the invoice then shows the total only.</p>
              <div class="mt-4 flex justify-end"><button mat-flat-button type="submit" [disabled]="busy() || !settings.legalName.trim() || !settings.address.trim()">Save</button></div>
            </form>
          }

          <ul class="mt-5 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm" aria-label="Subscriptions">
            @for (row of rows(); track row.organizationId) {
              <li>
                <button type="button" class="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-4 text-left text-sm hover:bg-gray-50" (click)="show(row.organizationId)">
                  <span class="min-w-0 flex-1 basis-56"><strong class="block text-gray-900">{{ row.organizationName }}</strong><span class="text-gray-600">{{ row.packageName.en }}, {{ money(row.price, row.currency) }} {{ row.period }}</span></span>
                  <span class="rounded-full px-2.5 py-1 text-xs font-semibold" [class]="statusOf(row.status).classes">{{ statusOf(row.status).label }}</span>
                  <span class="text-gray-600">{{ row.paidUntil ? 'Paid until ' + (row.paidUntil | date: 'mediumDate') : 'Not paid yet' }}</span>
                </button>
              </li>
            } @empty {
              <li class="p-6 text-sm text-gray-600">No subscription yet. An organization without one is never invoiced or paused.</li>
            }
          </ul>
        }
      </main>
    </div>
  `,
})
export class SubscriptionsAdminComponent {
  private readonly confirmation = inject(ConfirmationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly methods = PAYMENT_METHODS;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly error = signal('');
  protected readonly state = signal<ListState | null>(null);
  protected readonly detail = signal<Detail | null>(null);
  protected readonly openId = signal<string | null>(null);
  protected readonly panel = signal<'new' | 'settings' | null>(null);
  protected readonly asking = signal<'cancelPayment' | 'end' | null>(null);
  protected readonly draft = signal({ organizationId: '', currency: 'XAF' as PriceCurrency, period: 'monthly' as BillingPeriod, itemId: '', startDate: '', withSetup: true });

  protected reason = '';
  protected payment = { method: 'mtn-momo', receivedOn: '', reference: '', amount: null as number | null, note: '' };
  protected settings: Settings = { legalName: '', address: '', taxId: '', email: '', taxRate: { XAF: null, USD: null }, howToPay: { en: '', fr: '' } };

  protected readonly rows = computed(() =>
    [...(this.state()?.subscriptions ?? [])].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.paidUntil ?? '').localeCompare(b.paidUntil ?? '') || a.organizationName.localeCompare(b.organizationName)),
  );
  /** Organizations that can start one. */
  protected readonly free = computed(() => {
    const running = new Set(this.rows().filter((row) => row.status !== 'ended').map((row) => row.organizationId));
    return (this.state()?.organizations ?? []).filter((item) => !running.has(item.id));
  });
  protected readonly offers = computed(() => {
    const { currency, period } = this.draft();
    return (this.state()?.items ?? []).flatMap((item) => {
      const price = item.prices[currency][period];
      return price ? [{ id: item.id, name: item.name, price }] : [];
    });
  });
  protected readonly setupFee = computed(() => this.state()?.items.find((item) => item.id === this.draft().itemId)?.prices[this.draft().currency].setup ?? 0);
  protected readonly toPay = computed(() => (this.detail()?.status === 'ended' ? null : this.detail()?.invoices.find((invoice) => invoice.status === 'open') ?? null));
  protected readonly notOn = computed(() => (this.detail()?.applications ?? []).filter((item) => item.status !== 'active').map((item) => pricedApplicationName(item.id, 'en')));

  constructor() {
    // Messages are at the top: a button lower down would seem to do nothing.
    effect(() => {
      if (this.message() || this.error()) window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    const asked = this.route.snapshot.queryParamMap.get('organization');
    if (asked) {
      this.loading.set(false);
      void this.show(asked);
    } else void this.load();
  }

  private async call<T>(data: Record<string, unknown>): Promise<T | null> {
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      return (await httpsCallable<unknown, T>(firebaseFunctions, 'subscriptionAction')(data)).data;
    } catch (error) {
      this.error.set(error instanceof Error && error.message ? error.message : 'Something went wrong. Try again.');
      return null;
    } finally {
      this.busy.set(false);
    }
  }

  private async load(): Promise<void> {
    const state = await this.call<ListState>({ action: 'list' });
    if (state) {
      this.state.set(state);
      this.settings = structuredClone(state.settings);
      this.patch({ startDate: state.today[this.draft().currency] });
    }
    this.loading.set(false);
  }

  /** Opens one organization, or the list again, with an address that can be shared. */
  protected async show(organizationId: string | null): Promise<void> {
    this.asking.set(null);
    this.detail.set(null);
    this.openId.set(organizationId);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { organization: organizationId }, replaceUrl: true });
    if (!organizationId) return this.load();
    this.take(await this.call<{ subscription: Detail | null }>({ action: 'load', organizationId }));
  }

  private take(result: { subscription: Detail | null } | null): boolean {
    if (!result) return false;
    this.detail.set(result.subscription);
    this.asking.set(null);
    this.reason = '';
    this.payment = { method: this.payment.method, receivedOn: result.subscription?.today ?? '', reference: '', amount: null, note: '' };
    return true;
  }

  protected toggle(panel: 'new' | 'settings'): void {
    this.panel.set(this.panel() === panel ? null : panel);
  }

  protected patch(change: Partial<ReturnType<typeof this.draft>>): void {
    this.draft.update((draft) => ({ ...draft, ...change }));
  }

  protected currencyOf(value: string): PriceCurrency {
    return value === 'USD' ? 'USD' : 'XAF';
  }

  protected chooseOrganization(organizationId: string): void {
    const currency = this.state()?.organizations.find((item) => item.id === organizationId)?.currency ?? 'XAF';
    this.patch({ organizationId, currency, itemId: '', startDate: this.state()?.today[currency] ?? '' });
  }

  protected async start(): Promise<void> {
    const draft = this.draft();
    const name = this.state()?.organizations.find((item) => item.id === draft.organizationId)?.name ?? '';
    const offer = this.offers().find((item) => item.id === draft.itemId);
    if (!offer) return;
    const total = offer.price + (draft.withSetup ? this.setupFee() : 0);
    const sure = await this.confirmation.confirm({
      title: 'Start this subscription?',
      message: `${name}: ${offer.name}, ${draft.period}. An invoice of ${this.money(total, draft.currency)} is emailed now.`,
      confirmText: 'Start and send',
      icon: 'event_repeat',
    });
    if (!sure) return;
    const result = await this.call<{ subscription: Detail }>({ action: 'start', ...draft });
    if (!result) return;
    this.panel.set(null);
    this.openId.set(draft.organizationId);
    this.take(result);
    this.patch({ organizationId: '', itemId: '' });
    this.message.set('Subscription started. The invoice is on its way by email.');
  }

  protected async pay(invoice: SubscriptionInvoice): Promise<void> {
    const { method, reference, receivedOn, amount, note } = this.payment;
    const sure = await this.confirmation.confirm({
      title: 'Record this payment?',
      message: `${this.detail()?.organizationName}: ${this.money(amount ?? 0, invoice.currency)}, ${this.methodName(method)}, reference ${reference.trim()}. The receipt is emailed now.`,
      confirmText: 'Record payment',
      icon: 'payments',
    });
    if (!sure) return;
    const result = await this.call<{ subscription: Detail }>({ action: 'pay', organizationId: this.openId(), invoiceNumber: invoice.number, method, reference, receivedOn, amount, note });
    if (this.take(result)) this.message.set(`Payment recorded: receipt ${this.detail()?.lastPayment}.`);
  }

  protected async confirmReason(action: 'cancelPayment' | 'end'): Promise<void> {
    const result = await this.call<{ subscription: Detail }>({ action, organizationId: this.openId(), receiptNumber: this.detail()?.lastPayment, reason: this.reason });
    if (this.take(result)) this.message.set(action === 'end' ? 'Subscription ended. The applications stay as they are.' : 'Payment cancelled. Its invoice is to be paid again.');
  }

  protected async saveSettings(): Promise<void> {
    const result = await this.call<{ settings: Settings }>({ action: 'saveSettings', settings: this.settings });
    if (!result) return;
    this.settings = result.settings;
    this.panel.set(null);
    this.message.set('Seller and payment details saved.');
  }

  protected async download(invoice: SubscriptionInvoice, payment: SubscriptionPayment | null): Promise<void> {
    try {
      await downloadSubscriptionPaper(invoice, payment, this.detail()?.howToPay ?? { en: '', fr: '' }, 'en');
    } catch {
      this.error.set('The PDF could not be made. Try again.');
    }
  }

  protected downloadReceipt(payment: SubscriptionPayment): void {
    const invoice = this.detail()?.invoices.find((item) => item.number === payment.invoiceNumber);
    if (invoice) void this.download(invoice, payment);
  }

  protected statusOf(status: SubscriptionStatus): { label: string; classes: string } {
    return SUBSCRIPTION_STATUS[status];
  }

  protected money(amount: number, currency: PriceCurrency): string {
    return subscriptionMoney(amount, currency, 'en');
  }

  protected methodName(id: string): string {
    return PAYMENT_METHODS.find((method) => method.id === id)?.label.en ?? id;
  }

  protected nextText(next: NextStep | null): string {
    if (!next) return 'Nothing';
    const day = new Date(`${next.on}T00:00:00`).toLocaleDateString('en-US', { dateStyle: 'medium' });
    return { invoice: `Invoice on ${day}`, remind: `Reminder on ${day}`, due: `Last reminder on ${day}`, pause: `Pause on ${day}` }[next.kind];
  }
}
