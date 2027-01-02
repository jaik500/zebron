import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { OrderNews } from './order-news';
import { STATUS_CLASS, STATUS_LABEL, ShortOrder, money, timeText } from './shop-model';
import { ShopOrdersService } from './shop-orders.service';

/** /orders: the person's orders in every shop, newest first. One document. */
@Component({
  selector: 'app-my-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe],
  template: `
    <main class="mx-auto mt-16 min-h-[60dvh] w-full max-w-2xl px-3 py-5 sm:px-6">
      <h1 class="text-2xl font-semibold text-navy">{{ 'My orders' | t }}</h1>
      <p class="mt-1 text-sm text-slate-600">{{ 'Your orders stay here for 90 days after they end.' | t }}</p>
      @if (failed()) {
        <p role="alert" class="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{{ failed() }}</p>
        <button type="button" (click)="load()" class="mt-3 min-h-11 rounded-full border border-brand px-5 text-sm font-semibold text-brand">{{ 'Try again' | t }}</button>
      } @else if (!orders()) {
        <p class="mt-5 text-sm text-slate-600" aria-busy="true">{{ 'Loading…' | t }}</p>
      } @else {
        <ul class="mt-4 space-y-2" data-testid="my-orders">
          @for (order of orders(); track order.id) {
            <li>
              <a [routerLink]="['/orders', order.id]" class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-brand">
                <span class="min-w-0 flex-1">
                  <span class="block break-words font-semibold text-navy">{{ order.shop }}</span>
                  <span class="block text-sm text-slate-600">{{ 'Order {no}' | t: { no: order.no } }} · {{ time(order.at) }}</span>
                  <span class="block text-sm font-semibold text-navy">{{ price(order.total) }}</span>
                </span>
                <span class="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold" [class]="statusClass[order.status]">{{ statusLabel[order.status] | t }}</span>
              </a>
            </li>
          } @empty {
            <li class="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">{{ 'You have not ordered anything yet. Open the link of a shop to order.' | t }}</li>
          }
        </ul>
      }
    </main>
  `,
})
export class MyOrdersComponent {
  private readonly api = inject(ShopOrdersService);
  private readonly i18n = inject(I18nService);
  protected readonly orders = signal<ShortOrder[] | null>(null);
  protected readonly failed = signal('');
  protected readonly statusClass = STATUS_CLASS;
  protected readonly statusLabel = STATUS_LABEL;

  constructor() {
    const auth = inject(AuthService);
    const news = inject(OrderNews).about('/orders/');
    effect(() => {
      news();
      if (auth.firebaseUser()) untracked(() => void this.load());
    });
  }

  protected async load(): Promise<void> {
    this.failed.set('');
    try {
      this.orders.set((await this.api.mine()).orders);
    } catch (error) {
      if (!this.orders()) this.failed.set((error as Error).message);
    }
  }

  protected price = (amount: number): string => money(amount, this.i18n.language());
  protected time = (ms: number): string => timeText(ms, this.i18n.language());
}
