import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { CatalogueFindComponent } from './catalogue-find.component';
import { CatalogueChoice, ORDER_LABELS, ORDER_PILLS, PurchaseOrder, Supplier, SupplierPrice, averageLead, onTimePercent, readPrice } from './purchase-model';
import { PurchaseService } from './purchase.service';
import { SupplierFields, SupplierFormComponent } from './supplier-form.component';

/** One supplier: how to reach them, how they deliver, their prices and their orders. */
@Component({
  selector: 'app-supplier',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe, CatalogueFindComponent, SupplierFormComponent],
  template: `
    <a [routerLink]="[base(), 'suppliers']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All suppliers' | t }}</a>
    @if (!inventory.isManager()) {
      <p class="card m-0 mt-3 p-4 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else if (supplier(); as s) {
      @if (editing()) {
        <app-supplier-form class="mt-3 block" [supplierId]="s.id" [supplier]="fields()" (saved)="saved()" (cancelled)="editing.set(false)" />
      } @else {
        <section class="card mt-3 p-4">
          <div class="flex items-start gap-2"><h2 class="m-0 min-w-0 flex-1 text-lg font-semibold break-words text-navy">{{ s.name }}</h2><button type="button" class="btn btn-small" (click)="editing.set(true)" data-testid="supplier-edit">{{ 'Edit' | t }}</button></div>
          <p class="m-0 mt-1 text-sm text-slate-600">
            @if (s.contact) { {{ s.contact }}<br /> }
            @if (s.phone) { <a class="font-semibold text-brand hover:underline" [href]="'tel:' + s.phone">{{ s.phone }}</a><br /> }
            @if (s.email) { <a class="font-semibold break-all text-brand hover:underline" [href]="'mailto:' + s.email">{{ s.email }}</a><br /> }
            @if (s.address) { {{ s.address }}<br /> }
            @if (s.niu) { {{ 'Tax ID (NIU)' | t }}: {{ s.niu }}<br /> }
            @if (s.paymentTerms) { {{ 'Payment terms' | t }}: {{ s.paymentTerms }} }
          </p>
          @if (s.notes) { <p class="m-0 mt-2 text-sm break-words whitespace-pre-line">{{ s.notes }}</p> }
          <dl class="m-0 mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4" data-testid="supplier-stats">
            <div><dt class="text-xs text-slate-500">{{ 'Finished orders' | t }}</dt><dd class="m-0 font-semibold">{{ s.stats.orders }}</dd></div>
            <div><dt class="text-xs text-slate-500">{{ 'On time' | t }}</dt><dd class="m-0 font-semibold">{{ onTime(s.stats) === null ? '—' : onTime(s.stats) + '%' }}</dd></div>
            <div><dt class="text-xs text-slate-500">{{ 'Days from order to delivery' | t }}</dt><dd class="m-0 font-semibold">{{ lead(s.stats) ?? '—' }}@if (s.leadTimeDays !== null) { <span class="text-xs font-normal text-slate-500"> ({{ 'usual: {days}' | t: { days: s.leadTimeDays } }})</span> }</dd></div>
            <div><dt class="text-xs text-slate-500">{{ 'Not delivered in full' | t }}</dt><dd class="m-0 font-semibold">{{ s.stats.short }}</dd></div>
          </dl>
        </section>
      }
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }

      <section class="card mt-3 p-4 text-sm">
        <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Prices' | t }}</h3>
        <p class="hint m-0">{{ 'Each order you issue updates them. They fill in the price of new requests.' | t }}</p>
        <form class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_9rem_auto] sm:items-start" (ngSubmit)="addPrice()">
          <app-catalogue-find class="col-span-2 sm:col-span-1" [(value)]="name" (valueChange)="choice = null" (picked)="choice = $event" [label]="'Item of the catalogue' | t" [placeholder]="'Item of the catalogue' | t" />
          <input class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm" name="price" inputmode="decimal" [(ngModel)]="price" [placeholder]="'Price' | t" [attr.aria-label]="'Price' | t" data-testid="supplier-price" />
          <button type="submit" class="btn" [disabled]="busy()">{{ 'Add' | t }}</button>
        </form>
        <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0" data-testid="supplier-prices">
          @for (item of prices(); track item.itemId) {
            <li class="flex items-center gap-2 py-2">
              <span class="min-w-0 flex-1">{{ item.name }}@if (item.per) { <span class="text-xs text-slate-500"> {{ item.perName || ('carton' | t) }} × {{ item.per }}</span> }<span class="block text-xs text-slate-500">{{ item.updatedAt | date: 'mediumDate' }}@if (item.source) { · {{ item.source }} }</span></span>
              <strong>{{ amount(item.unitPrice, item.currency) }}</strong>
              <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="removePrice(item)" [disabled]="busy()" [attr.aria-label]="'Remove' | t"><mat-icon>close</mat-icon></button>
            </li>
          } @empty { <li class="py-3 text-slate-500">{{ 'No prices yet.' | t }}</li> }
        </ul>
      </section>

      <section class="card mt-3 p-4 text-sm">
        <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Purchase orders' | t }}</h3>
        <ul class="m-0 mt-1 list-none divide-y divide-slate-100 p-0">
          @for (item of orders(); track item.id) {
            <li><a class="flex items-center gap-2 py-2 hover:underline" [routerLink]="[base(), 'orders', item.id]"><span class="min-w-0 flex-1">{{ item.number || ('Draft' | t) }} <span class="text-xs text-slate-500">{{ item.createdAt | date: 'mediumDate' }}</span></span><span>{{ amount(item.total, item.currency) }}</span><span class="pill" [class]="pills[item.status]">{{ labels[item.status] | t }}</span></a></li>
          } @empty { <li class="py-3 text-slate-500">{{ 'No orders yet.' | t }}</li> }
        </ul>
        @if (last()) { <button type="button" class="btn btn-small mt-2" (click)="moreOrders()">{{ 'Show more' | t }}</button> }
      </section>
    } @else if (error()) {
      <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
    } @else {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class SupplierComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('supplierId') ?? '';

  protected readonly labels = ORDER_LABELS;
  protected readonly pills = ORDER_PILLS;
  protected readonly onTime = onTimePercent;
  protected readonly lead = averageLead;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly supplier = signal<Supplier | null>(null);
  protected readonly fields = computed<SupplierFields>(() => {
    const { name, contact, phone, email, address, niu, paymentTerms, currency, leadTimeDays, notes, active } = this.supplier()!;
    return { name, contact, phone, email, address, niu, paymentTerms, currency, leadTimeDays, notes, active };
  });
  protected readonly prices = signal<SupplierPrice[]>([]);
  protected readonly orders = signal<PurchaseOrder[]>([]);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly editing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected name = '';
  protected price = '';
  protected choice: CatalogueChoice | null = null;

  constructor() {
    inject(InventoryBar).use({});
    if (this.inventory.isManager()) void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [supplier, prices, orders] = await Promise.all([this.purchases.supplier(this.id), this.purchases.prices(this.id), this.purchases.ordersOf(this.id, null)]);
      if (!supplier) return this.error.set(this.i18n.t('This supplier no longer exists.'));
      this.supplier.set(supplier);
      this.prices.set(prices);
      this.orders.set(orders.items);
      this.last.set(orders.last);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async moreOrders(): Promise<void> {
    try {
      const page = await this.purchases.ordersOf(this.id, this.last());
      this.orders.update((list) => [...list, ...page.items]);
      this.last.set(page.last);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async saved(): Promise<void> {
    this.editing.set(false);
    this.toast.success(this.i18n.t('Saved.'));
    this.supplier.set(await this.purchases.supplier(this.id).catch(() => this.supplier()));
  }

  protected amount(value: number, currency: string): string {
    return money(value, currency, this.i18n.language());
  }

  protected addPrice(): Promise<void> {
    const unitPrice = readPrice(this.price);
    if (!this.choice || unitPrice === null) {
      this.error.set(this.i18n.t('Choose an item of the catalogue and write its price.'));
      return Promise.resolve();
    }
    return this.savePrice(this.choice.itemId, unitPrice);
  }
  protected removePrice(item: SupplierPrice): Promise<void> {
    return this.savePrice(item.itemId, null);
  }

  private async savePrice(itemId: string, unitPrice: number | null): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.inventory.call('savePrice', { supplierId: this.id, itemId, unitPrice, currency: this.supplier()!.currency });
      this.name = this.price = '';
      this.choice = null;
      this.prices.set(await this.purchases.prices(this.id));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
