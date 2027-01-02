import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { OrderNews } from './order-news';
import { OrderStatus, isEnded } from './shop-hours';
import { Order, REASON_LABEL, money, nameOf, timeText } from './shop-model';
import { ShopOrdersService } from './shop-orders.service';

/** /orders/:id: where an order stands, for its customer. Follows the bell (OrderNews). */
@Component({
  selector: 'app-order',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe],
  template: `
    <main class="mx-auto mt-16 min-h-[60dvh] w-full max-w-xl px-3 py-5 sm:px-6">
      <a routerLink="/orders" class="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand hover:underline">{{ 'My orders' | t }}</a>
      @if (order(); as o) {
        <h1 class="text-xl font-semibold text-navy">{{ 'Order {no}' | t: { no: o.no } }} · {{ o.shop.name }}</h1>

        <section class="mt-3 rounded-xl bg-brand p-4 text-white" aria-live="polite" data-testid="order-now">
          <p class="text-lg font-semibold">{{ headline() }}</p>
          @if (detail()) { <p class="mt-1 text-sm">{{ detail() }}</p> }
        </section>

        @if (o.code) {
          <section class="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-center">
            <p class="text-sm text-slate-700">{{ (o.way === 'pickup' ? 'Say this code when you have your order in your hands' : 'Give this code to the delivery person when you have your order in your hands') | t }}</p>
            <p class="mt-1 text-4xl font-bold tracking-[0.3em] text-brand" data-testid="order-code">{{ o.code }}</p>
          </section>
        }

        <section class="mt-3 rounded-xl border border-slate-200 bg-white p-4">
          <h2 class="sr-only">{{ 'Steps' | t }}</h2>
          <ol class="space-y-3" data-testid="order-steps">
            @for (step of steps(); track $index) {
              <li class="flex gap-3" [class.opacity-60]="!step.at">
                <mat-icon aria-hidden="true" [class]="step.at ? '!text-brand' : '!text-slate-400'">{{ step.at ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                <span class="text-sm"><span class="block font-semibold text-navy">{{ step.label }}</span>@if (step.at) { <span class="text-slate-600">{{ time(step.at) }}</span> }</span>
              </li>
            }
          </ol>
        </section>

        <section class="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <h2 class="mb-2 font-semibold text-navy">{{ 'Your order' | t }}</h2>
          @for (line of o.lines; track line.productId) {
            <p class="flex justify-between gap-3 py-0.5"><span class="min-w-0 break-words">{{ line.qty }} × {{ name(line) }}</span><span class="shrink-0">{{ price(line.total) }}</span></p>
          }
          @if (o.way === 'delivery') {
            <p class="flex justify-between gap-3 py-0.5"><span>{{ 'Delivery to {district}' | t: { district: o.area } }}</span><span>{{ price(o.fee) }}</span></p>
          }
          <p class="mt-1 flex justify-between gap-3 border-t border-slate-200 pt-2 text-base font-bold text-navy"><span>{{ 'Total' | t }}</span><span>{{ price(o.total) }}</span></p>
          @if (!ended()) { <p class="mt-2">{{ (o.pay === 'mobile' ? 'You pay {shop} by Mobile Money when you receive your order.' : 'You pay {shop} in cash when you receive your order.') | t: { shop: o.shop.name } }}</p> }
          @if (o.customer?.landmark) { <p class="mt-2">{{ 'Landmark' | t }}: {{ o.customer?.landmark }}</p> }
          @if (o.customer?.note) { <p class="mt-1">{{ 'Your note##shop' | t }}: {{ o.customer?.note }}</p> }
          <p class="mt-2 text-slate-600">{{ 'You buy from {shop}, not from Zebron.' | t: { shop: o.shop.name } }}</p>
        </section>

        @if (failed()) { <p role="alert" class="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{{ failed() }}</p> }
        <div class="mt-4 flex flex-wrap gap-2">
          <a [href]="'tel:' + o.shop.phone" class="button main">{{ 'Call the shop' | t }}</a>
          @if (o.status === 'sent') { <button type="button" class="button text-red-800" [disabled]="busy()" (click)="cancel()" data-testid="cancel-order">{{ 'Cancel the order##shop' | t }}</button> }
          @if (ended()) { <a [routerLink]="['/shop', o.address]" class="button">{{ 'Order again' | t }}</a> }
          @else { <button type="button" class="button" [disabled]="busy()" (click)="load()">{{ 'Refresh' | t }}</button> }
        </div>
      } @else if (failed()) {
        <p role="alert" class="mt-4 text-sm text-slate-700" data-testid="order-missing">{{ failed() }}</p>
        <button type="button" class="button mt-4" (click)="load()">{{ 'Try again' | t }}</button>
      } @else {
        <p class="mt-4 text-sm text-slate-600" aria-busy="true">{{ 'Loading…' | t }}</p>
      }
    </main>
  `,
  styles: `
    .button { display: inline-flex; min-height: 2.75rem; flex: 1 1 9rem; align-items: center; justify-content: center; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 999px; background: var(--background-color-white, var(--color-white)); padding: 0 1rem; font-size: 0.875rem; font-weight: 600; }
    .button:not(.main):not(.text-red-800) { color: var(--text-color-navy, var(--color-navy)); }
    .button.main { border-color: var(--color-brand); background: var(--color-brand); color: #fff; }
    .button:disabled { opacity: 0.55; }
  `,
})
export class OrderComponent {
  private readonly api = inject(ShopOrdersService);
  private readonly i18n = inject(I18nService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('orderId') ?? '';

  protected readonly order = signal<Order | null>(null);
  protected readonly failed = signal('');
  protected readonly busy = signal(false);
  protected readonly ended = computed(() => isEnded(this.order()?.status ?? 'sent'));

  protected readonly headline = computed(() => {
    const o = this.order();
    if (!o) return '';
    const say: Record<OrderStatus, string> = {
      sent: 'The shop has your order',
      accepted: 'The shop is preparing your order',
      ready: o.way === 'pickup' ? 'Your order is ready: you can pick it up' : 'Your order is ready and leaves soon',
      on_the_way: 'Your order is on the way with {name}',
      delivered: 'Delivered. Thank you!',
      picked_up: 'Picked up. Thank you!',
      refused: 'The shop could not take your order',
      cancelled: 'This order was cancelled',
    };
    return this.i18n.t(say[o.status], { name: o.courier });
  });
  protected readonly detail = computed(() => {
    const o = this.order();
    if (!o) return '';
    if (o.status === 'sent') return this.i18n.t('It has not answered yet. Without an answer by {time}, the order is cancelled by itself and you owe nothing.', { time: this.time(o.answerBy) });
    if (o.status === 'accepted' && o.readyAt) return this.i18n.t('Ready at about {time}', { time: this.time(o.readyAt) });
    if (o.status !== 'refused' && o.status !== 'cancelled') return '';
    const who = o.history[o.history.length - 1]?.who;
    const why = o.words || (REASON_LABEL[o.reason] ? this.i18n.t(REASON_LABEL[o.reason]) : '');
    const by = o.status === 'refused' ? '' : this.i18n.t(who === 'customer' ? 'You cancelled it.' : who === 'shop' ? 'The shop cancelled it.' : 'It was cancelled by itself.');
    return [by, why && `${why}.`.replace(/([.!?])\.$/, '$1'), this.i18n.t('You owe nothing.')].filter(Boolean).join(' ');
  });
  /** What happened, then what is still to come. */
  protected readonly steps = computed(() => {
    const o = this.order();
    if (!o) return [];
    const words: Record<OrderStatus, string> = {
      sent: 'Sent##order', accepted: 'Accepted by {shop}', ready: 'Ready##order', on_the_way: 'On the way##order', delivered: 'Delivered##order', picked_up: 'Picked up##order', refused: 'Refused by {shop}', cancelled: 'Cancelled##order',
    };
    const label = (status: OrderStatus) => this.i18n.t(words[status], { shop: o.shop.name });
    const past = o.history.map(({ status, at }) => ({ label: label(status), at }));
    if (isEnded(o.status)) return past;
    const all: OrderStatus[] = o.way === 'pickup' ? ['sent', 'accepted', 'ready', 'picked_up'] : ['sent', 'accepted', 'ready', 'on_the_way', 'delivered'];
    const next = all.slice(all.indexOf(o.status) + 1).map((status) => ({ label: status === 'accepted' ? this.i18n.t('Answer of the shop') : label(status), at: 0 }));
    return [...past, ...next];
  });

  constructor() {
    const auth = inject(AuthService);
    const news = inject(OrderNews).about(`/orders/${this.id}`);
    effect(() => {
      news();
      if (auth.firebaseUser()) untracked(() => void this.load());
    });
  }

  protected async load(): Promise<void> {
    if (this.order() && this.ended()) return;
    await this.run(() => this.api.order(this.id));
  }

  protected async cancel(): Promise<void> {
    const sure = await this.confirmation.confirm({
      title: this.i18n.t('Cancel the order##shop'), message: this.i18n.t('The shop is told at once. You can order again afterwards.'), confirmText: this.i18n.t('Cancel the order##shop'), cancelText: this.i18n.t('Keep the order'),
    });
    if (!sure) return;
    await this.run(() => this.api.cancel(this.id));
    // Refused because the shop was faster: show what it answered.
    const why = this.failed();
    if (why) {
      await this.load();
      this.failed.set(why);
    }
  }

  private async run(ask: () => Promise<Order>): Promise<void> {
    this.busy.set(true);
    this.failed.set('');
    try {
      this.order.set(await ask());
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
