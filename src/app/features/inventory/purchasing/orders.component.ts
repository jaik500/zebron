import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { money, todayText } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { ORDER_LABELS, ORDER_PILLS, OrderStatus, PurchaseOrder } from './purchase-model';
import { PurchaseService } from './purchase.service';

type View = 'awaiting' | 'draft' | 'all';
const STATUSES: Record<View, OrderStatus[]> = { awaiting: ['issued', 'partly_received'], draft: ['draft'], all: [] };

/** Purchase orders: what is still to come, drafts, and everything. */
@Component({
  selector: 'app-purchase-orders',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, RouterLink, TranslatePipe],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-4 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <div class="flex flex-wrap gap-2">
        @for (item of views; track item.id) {
          <button type="button" class="btn btn-small" [class.btn-main]="view() === item.id" [attr.aria-pressed]="view() === item.id" (click)="show(item.id)" [attr.data-testid]="'orders-' + item.id">{{ item.label | t }}</button>
        }
      </div>
      @if (error()) {
        <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
      } @else if (list() === null) {
        <div class="mt-3 h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else {
        <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 overflow-hidden p-0" data-testid="orders">
          @for (item of list(); track item.id) {
            <li>
              <a [routerLink]="[base(), 'orders', item.id]" class="flex items-start gap-3 px-3 py-2.5 text-sm hover:bg-brand-faint">
                <span class="min-w-0 flex-1">
                  <strong class="block truncate text-navy">{{ item.supplier.name }}</strong>
                  <span class="block text-xs text-slate-500">{{ item.number || ('Draft' | t) }} · {{ item.storeName }}@if (item.expectedAt) { · <span [class.text-red-700]="late(item)">{{ 'Expected on {date}' | t: { date: (item.expectedAt | date: 'mediumDate') || '' } }}</span> }</span>
                </span>
                <span class="shrink-0 text-right"><span class="block font-semibold">{{ price(item) }}</span><span class="pill mt-0.5" [class]="pills[item.status]">{{ labels[item.status] | t }}</span></span>
              </a>
            </li>
          } @empty {
            <li class="p-8 text-center text-sm text-slate-600">{{ (view() === 'awaiting' ? 'No delivery is awaited.' : 'No purchase orders here. They are made from an approved request.') | t }}</li>
          }
        </ul>
        @if (last()) { <div class="mt-4 text-center"><button type="button" class="btn" (click)="load(true)">{{ 'Show more' | t }}</button></div> }
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class PurchaseOrdersComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly i18n = inject(I18nService);

  protected readonly views: { id: View; label: string }[] = [
    { id: 'awaiting', label: 'Awaiting delivery' },
    { id: 'draft', label: 'Drafts' },
    { id: 'all', label: 'All orders' },
  ];
  protected readonly labels = ORDER_LABELS;
  protected readonly pills = ORDER_PILLS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly view = signal<View>('awaiting');
  protected readonly list = signal<PurchaseOrder[] | null>(null);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly error = signal('');
  private readonly day = todayText();
  private asked = 0;

  constructor() {
    inject(InventoryBar).use({});
    if (this.inventory.isManager()) void this.load();
  }

  protected show(view: View): void {
    this.view.set(view);
    this.list.set(null);
    this.last.set(null);
    void this.load();
  }

  protected async load(next = false): Promise<void> {
    const asked = ++this.asked;
    this.error.set('');
    try {
      const page = await this.purchases.orders(STATUSES[this.view()], next ? this.last() : null);
      if (asked !== this.asked) return;
      this.list.update((list) => (next ? [...(list ?? []), ...page.items] : page.items));
      this.last.set(page.last);
    } catch (error) {
      if (asked === this.asked) this.error.set(this.inventory.explain(error));
    }
  }

  protected late(item: PurchaseOrder): boolean {
    return ['issued', 'partly_received'].includes(item.status) && item.expectedAt < this.day;
  }
  protected price(item: PurchaseOrder): string {
    return money(item.total, item.currency, this.i18n.language());
  }
}
