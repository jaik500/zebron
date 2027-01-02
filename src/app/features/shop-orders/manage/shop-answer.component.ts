import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { OrderNews } from '../order-news';
import { Order, REASON_LABEL, STATUS_CLASS, STATUS_LABEL, money, nameOf, timeText } from '../shop-model';
import { ShopOrdersService } from '../shop-orders.service';

type Step = 'accept' | 'refuse' | 'ready' | 'leave' | 'done' | 'cancel';
interface Blocked { uid: string; name: string; no: string; at: number }

const nothing = () => ({ minutes: 20, reason: '', words: '', courier: '', code: '' });

/** The orders of one store: each shows the steps it can take now. Until the till does it (part C). */
@Component({
  selector: 'app-shop-answer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    @if (failed()) { <p role="alert" class="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" data-testid="answer-failed">{{ failed() }}</p> }
    @if (!ended()) {
      <div class="mb-3 flex items-center justify-between gap-2">
        <p class="text-sm text-slate-600">{{ 'Answer within 15 minutes, or the order is cancelled by itself.' | t }}</p>
        <button type="button" class="button" [disabled]="busy()" (click)="load()">{{ 'Refresh' | t }}</button>
      </div>
    }
    @if (orders(); as list) {
      <ul class="grid gap-3 lg:grid-cols-2" data-testid="shop-orders">
        @for (order of list; track order.id) {
          <li class="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700" [attr.data-testid]="'order-' + order.no">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-base font-semibold text-navy">{{ order.no }} · {{ (order.way === 'pickup' ? 'Pickup##shop' : 'Delivery##shop') | t }}</h2>
              <span class="rounded-full px-2.5 py-1 text-xs font-semibold" [class]="statusClass[order.status]">{{ statusLabel[order.status] | t }}</span>
            </div>
            <p class="mt-1">
              {{ 'Sent at {time}' | t: { time: time(order.sentAt) } }}
              @if (order.status === 'sent') { · <strong class="text-amber-900">{{ 'answer before {time}' | t: { time: time(order.answerBy) } }}</strong> }
              @if (order.readyAt && !order.endedAt) { · {{ 'ready at {time}' | t: { time: time(order.readyAt) } }} }
            </p>
            @if (order.customer; as customer) {
              <p class="mt-2 font-semibold text-navy">{{ customer.name }} · <a class="text-brand underline" [href]="'tel:' + customer.phone">{{ customer.phone }}</a></p>
              @if (order.way === 'delivery') { <p class="break-words">{{ order.area }}: {{ customer.landmark }}</p> }
              @if (customer.note) { <p class="break-words">{{ 'Note' | t }}: {{ customer.note }}</p> }
            } @else { <p class="mt-2">{{ 'The customer’s details were removed.' | t }}</p> }
            <ul class="mt-2 border-t border-slate-200 pt-2">
              @for (line of order.lines; track line.productId) { <li class="flex justify-between gap-2"><span class="min-w-0 break-words">{{ line.qty }} × {{ name(line) }}</span><span class="shrink-0">{{ price(line.total) }}</span></li> }
              @if (order.fee) { <li class="flex justify-between gap-2"><span>{{ 'Delivery##shop' | t }}</span><span>{{ price(order.fee) }}</span></li> }
              <li class="flex justify-between gap-2 font-bold text-navy"><span>{{ 'Total' | t }} ({{ (order.pay === 'mobile' ? 'Mobile Money' : 'Cash') | t }})</span><span>{{ price(order.total) }}</span></li>
            </ul>
            @if (order.courier) { <p class="mt-1">{{ 'Delivered by {name}##shop' | t: { name: order.courier } }}</p> }
            @if (order.words || reason(order.reason)) { <p class="mt-1">{{ order.words || (reason(order.reason) | t) }}</p> }

            @if (acting()?.id === order.id) {
              <form class="mt-3 space-y-2 rounded-xl bg-canvas p-3" (ngSubmit)="confirm(order)">
                @switch (acting()?.step) {
                  @case ('accept') {
                    <p class="font-semibold text-navy">{{ 'Ready in how many minutes?' | t }}</p>
                    <div class="flex flex-wrap items-center gap-2">
                      @for (choice of [20, 40, 60]; track choice) { <button type="button" class="button" [attr.aria-pressed]="typed().minutes === choice" [class.on]="typed().minutes === choice" (click)="set({ minutes: choice })">{{ choice }}</button> }
                      <input type="number" name="minutes" min="5" max="1440" class="box !w-24" [attr.aria-label]="'Minutes' | t" [ngModel]="typed().minutes" (ngModelChange)="set({ minutes: $event })" />
                    </div>
                  }
                  @case ('leave') {
                    <label class="block font-semibold text-navy">{{ 'First name of the delivery person' | t }}<input name="courier" maxlength="40" class="box" [ngModel]="typed().courier" (ngModelChange)="set({ courier: $event })" data-testid="courier" /></label>
                  }
                  @case ('done') {
                    <label class="block font-semibold text-navy">{{ 'The customer’s 4-digit code' | t }}<input name="code" inputmode="numeric" autocomplete="off" maxlength="4" class="box" [ngModel]="typed().code" (ngModelChange)="set({ code: $event })" data-testid="code" /></label>
                  }
                  @default {
                    <label class="block font-semibold text-navy">{{ 'Why? The customer reads it.' | t }}
                      <select name="reason" class="box" [ngModel]="typed().reason" (ngModelChange)="set({ reason: $event })" data-testid="reason">
                        <option value="">{{ 'Choose a reason' | t }}</option>
                        @for (key of reasonsFor(acting()?.step); track key) { <option [value]="key">{{ reason(key) | t }}</option> }
                        <option value="other">{{ 'Another reason' | t }}</option>
                      </select>
                    </label>
                    <label class="block">{{ 'In your words (optional)' | t }}<input name="words" maxlength="200" class="box" [ngModel]="typed().words" (ngModelChange)="set({ words: $event })" /></label>
                  }
                }
                <div class="flex flex-wrap gap-2">
                  <button type="submit" class="button on" [disabled]="busy()" data-testid="confirm-step">{{ stepLabel[acting()!.step] | t }}</button>
                  <button type="button" class="button" (click)="acting.set(null)">{{ 'Back' | t }}</button>
                </div>
              </form>
            } @else {
              <div class="mt-3 flex flex-wrap gap-2">
                @for (step of stepsOf(order); track step) {
                  <button type="button" class="button" [class.on]="$first" [disabled]="busy()" (click)="start(order, step)" [attr.data-testid]="'step-' + step">{{ stepLabel[step] | t }}</button>
                }
                @if (order.endedAt && order.customer) { <button type="button" class="button" [disabled]="busy()" (click)="block(order)" data-testid="block">{{ 'Block this customer' | t }}</button> }
              </div>
            }
          </li>
        } @empty {
          <li class="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">{{ (ended() ? 'No finished order yet.' : 'No order to handle now.') | t }}</li>
        }
      </ul>
    } @else if (!failed()) {
      <p class="text-sm text-slate-600" aria-busy="true">{{ 'Loading…' | t }}</p>
    }
    @if (ended() && blocked().length) {
      <section class="mt-5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700" data-testid="blocked">
        <h2 class="font-semibold text-navy">{{ 'Blocked customers' | t }}</h2>
        @for (person of blocked(); track person.uid) {
          <p class="flex items-center justify-between gap-2 py-1"><span>{{ person.name }} ({{ person.no }}, {{ time(person.at) }})</span><button type="button" class="button" [disabled]="busy()" (click)="unblock(person)">{{ 'Unblock' | t }}</button></p>
        }
      </section>
    }
  `,
  styles: `
    .button { display: inline-flex; min-height: 2.75rem; align-items: center; justify-content: center; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 999px; background: var(--background-color-white, var(--color-white)); padding: 0 1rem; font-size: 0.875rem; font-weight: 600; color: var(--text-color-navy, var(--color-navy)); }
    .button.on { border-color: var(--color-brand); background: var(--color-brand); color: #fff; }
    .button:disabled { opacity: 0.55; }
    .box { display: block; min-height: 2.75rem; width: 100%; margin-top: 0.25rem; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 0.75rem; background: var(--background-color-white, var(--color-white)); padding: 0 0.75rem; font-weight: 400; color: var(--text-color-navy, var(--color-navy)); }
  `,
})
export class ShopAnswerComponent {
  private readonly api = inject(ShopOrdersService);
  private readonly i18n = inject(I18nService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly news = inject(OrderNews).about('/partner/org/');

  readonly organizationId = input.required<string>();
  readonly storeId = input.required<string>();
  readonly ended = input(false);

  protected readonly orders = signal<Order[] | null>(null);
  protected readonly blocked = signal<Blocked[]>([]);
  protected readonly failed = signal('');
  protected readonly busy = signal(false);
  protected readonly acting = signal<{ id: string; step: Step } | null>(null);
  protected readonly typed = signal(nothing());
  protected readonly statusClass = STATUS_CLASS;
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly stepLabel: Record<Step, string> = {
    accept: 'Accept', refuse: 'Refuse', ready: 'The order is ready', leave: 'It leaves with…', done: 'Delivered: type the code', cancel: 'Cancel the order##shop',
  };

  constructor() {
    effect(() => {
      this.news();
      const ended = this.ended();
      untracked(() => {
        // Another tab: its own list, never the last one's for a moment.
        if (this.shown !== ended) this.orders.set(null);
        this.shown = ended;
        void this.load();
      });
    });
  }
  private shown = false;

  protected load(): Promise<void> {
    const ended = this.ended();
    return this.run(async () => {
      const found = await this.api.forShop<{ orders: Order[]; blocked?: Blocked[] }>('orders', this.organizationId(), this.storeId(), { ended });
      if (ended !== this.ended()) return;
      this.orders.set(found.orders);
      this.blocked.set(found.blocked ?? []);
    });
  }

  protected stepsOf(order: Order): Step[] {
    switch (order.status) {
      case 'sent': return ['accept', 'refuse'];
      case 'accepted': return ['ready', 'cancel'];
      case 'ready': return [order.way === 'pickup' ? 'done' : 'leave', 'cancel'];
      case 'on_the_way': return ['done', 'cancel'];
      default: return [];
    }
  }

  protected reasonsFor = (step?: Step): string[] => (step === 'refuse' ? ['missing', 'busy', 'far'] : ['missing', 'no_answer_phone', 'not_accepted']);
  protected reason = (key: string): string => REASON_LABEL[key] ?? '';

  protected start(order: Order, step: Step): void {
    this.failed.set('');
    this.typed.set(nothing());
    // Nothing to type: one tap.
    if (step === 'ready') void this.take(order, step);
    else this.acting.set({ id: order.id, step });
  }

  protected set(change: Partial<ReturnType<typeof nothing>>): void {
    this.typed.update((typed) => ({ ...typed, ...change }));
  }

  protected confirm(order: Order): void {
    const step = this.acting()?.step;
    if (step) void this.take(order, step);
  }

  private async take(order: Order, step: Step): Promise<void> {
    const { code, ...typed } = this.typed();
    await this.run(async () => {
      const { order: now } = await this.api.forShop<{ order: Order }>('answer', this.organizationId(), this.storeId(), { orderId: order.id, step, ...typed, code: code.trim() });
      this.acting.set(null);
      this.orders.update((list) => (now.endedAt ? list?.filter((entry) => entry.id !== now.id) : list?.map((entry) => (entry.id === now.id ? now : entry))) ?? null);
    });
    // Changed meanwhile (the customer cancelled, another manager answered): show it as it is, with the reason.
    const why = this.failed();
    if (/ZORD-ORD-0(14|21)/.test(why)) {
      this.acting.set(null);
      await this.load();
      this.failed.set(why);
    }
  }

  protected async block(order: Order): Promise<void> {
    const sure = await this.confirmation.confirm({
      title: this.i18n.t('Block this customer'), message: this.i18n.t('{name} can no longer order from your shop. You can unblock them here.', { name: order.customer?.name ?? '' }),
      confirmText: this.i18n.t('Block##customer'), cancelText: this.i18n.t('Back'),
    });
    if (!sure) return;
    await this.run(() => this.api.forShop('block', this.organizationId(), this.storeId(), { orderId: order.id }).then(() => undefined));
    if (!this.failed()) await this.load();
  }

  protected async unblock({ uid }: Blocked): Promise<void> {
    await this.run(() => this.api.forShop('block', this.organizationId(), this.storeId(), { uid, on: false }).then(() => undefined));
    if (!this.failed()) await this.load();
  }

  private async run(work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.failed.set('');
    try {
      await work();
    } catch (error) {
      this.failed.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }

  protected price = (amount: number): string => money(amount, this.i18n.language());
  protected time = (ms: number): string => timeText(ms, this.i18n.language());
  protected name = (line: { fr: string; en: string }): string => nameOf(line, this.i18n.language());
}
