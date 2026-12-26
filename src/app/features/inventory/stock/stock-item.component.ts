import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { dueState, money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { Batch, MOVE_STOCK_ICONS, MOVE_TITLES, Movement, REASON_LABELS, STATE_LABELS, StockItem, StockProduct, WHY_LABELS, allocate, nameIn, otherName, quantity, signed, stockState } from './stock-model';
import { StockService } from './stock.service';

/** One item of stock: how much is at each location, its batches, and its ledger at the location chosen. */
@Component({
  selector: 'app-stock-item',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[base(), 'stock']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All stock' | t }}</a>
    @if (error()) {
      <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
    }
    @if (item(); as it) {
      <section class="card mt-3 p-3 sm:p-5" data-testid="stock-item">
        <div class="flex items-start gap-3">
          @if (photo()) { <img [src]="photo()" class="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-white object-contain" [alt]="nameIn(it, language())" data-testid="stock-item-photo" /> }
          <div class="min-w-0 flex-1">
            <h2 class="m-0 text-lg font-semibold break-words text-navy">{{ nameIn(it, language()) }}</h2>
            @if (otherName(it, language()); as other) { <p class="m-0 text-sm break-words text-slate-600" data-testid="stock-item-other-name">{{ other }}</p> }
            <p class="m-0 text-sm break-words text-slate-600">{{ line(it) }}</p>
          </div>
        </div>
        @if (it.costPrice !== null && inventory.isManager()) {
          <p class="m-0 text-sm text-slate-600">{{ 'Last cost: {price}' | t: { price: price(it.costPrice) } }}@if (it.perPurchaseUnit) { · {{ '{count} in one {name}' | t: { count: it.perPurchaseUnit, name: it.purchaseUnit || ('carton' | t) } }} }</p>
        }
        @if (inventory.isManager()) {
          <div class="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            @for (kind of kinds; track kind) {
              <a class="btn btn-small" [routerLink]="[base(), 'stock', 'move']" [queryParams]="{ kind: kind, item: it.id, place: storeId() }" [attr.data-testid]="'move-' + kind"><mat-icon>{{ icons[kind] }}</mat-icon>{{ titles[kind] | t }}</a>
            }
          </div>
        }
      </section>

      <section class="card mt-3 overflow-hidden" data-testid="stock-places">
        <ul class="m-0 list-none divide-y divide-slate-100 p-0 text-sm">
          @for (product of products(); track product.storeId) {
            <li>
              <button type="button" class="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-brand-faint" [class.bg-brand-soft]="product.storeId === storeId()" (click)="choose(product.storeId)" [attr.aria-pressed]="product.storeId === storeId()">
                <span class="min-w-0 flex-1"><strong class="block truncate text-navy">{{ place(product.storeId) }}</strong>
                  <span class="text-xs text-slate-500">{{ 'Minimum {min}' | t: { min: amount(product.min) } }}@if (product.max !== null) { · {{ 'maximum {max}' | t: { max: amount(product.max) } }} }@if (product.price) { · {{ price(product.price) }} }</span>
                </span>
                <span class="text-right font-semibold" [class.text-red-700]="product.stock < 0">{{ amount(product.stock) }}
                  @if (state(product); as word) { <span class="pill ml-1" [class]="word === 'low' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'">{{ stateLabels[word] | t }}</span> }
                </span>
              </button>
            </li>
          } @empty {
            <li class="p-6 text-center text-slate-600">{{ 'Not at any location yet. Receive it to add it to one.' | t }}</li>
          }
        </ul>
      </section>

      @if (here(); as product) {
        @if (inventory.isManager() && product.price === 0 && isShop()) {
          <p class="card m-0 mt-3 !border-amber-200 !bg-amber-50 p-3 text-sm text-amber-900">{{ 'The tills do not sell it yet: it has no price. Set the price in Zebron POS, under Products.' | t }}</p>
        }
        <div class="mt-3 grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
          @if (inventory.isManager()) {
            <form class="card grid grid-cols-2 gap-2 p-3" (ngSubmit)="saveLevels(product)">
              <label class="field">{{ 'Minimum' | t }}<input name="min" type="number" min="0" step="any" inputmode="decimal" [(ngModel)]="min" data-testid="level-min" /></label>
              <label class="field">{{ 'Maximum (optional)' | t }}<input name="max" type="number" min="0" step="any" inputmode="decimal" [(ngModel)]="max" /></label>
              <p class="hint col-span-2 m-0">{{ 'At the minimum or under it, the item is shown as low.' | t }}</p>
              <button type="submit" class="btn btn-small col-span-2" [disabled]="busy()" data-testid="level-save">{{ 'Save' | t }}</button>
            </form>
          }
          @if (batches().length) {
            <section class="card p-3 text-sm" data-testid="stock-batches">
              <h3 class="m-0 text-sm font-semibold text-navy">{{ 'Batches' | t }}</h3>
              <ul class="m-0 mt-1 list-none divide-y divide-slate-100 p-0">
                @for (batch of batches(); track $index) {
                  <li class="flex gap-2 py-1.5"><span class="flex-1">{{ batch.no || '—' }}</span><span [class.text-red-700]="due(batch) === 'past'" [class.text-amber-700]="due(batch) === 'soon'">{{ batch.expiry ? (batch.expiry | date: 'mediumDate') : '—' }}</span><strong>{{ amount(batch.qty) }}</strong></li>
                }
              </ul>
              <p class="hint m-0 mt-1">{{ 'Worked out as if the first to expire is sold first.' | t }}</p>
            </section>
          }
        </div>
      }

      @if (inventory.isManager() && storeId()) {
        <section class="card mt-3 p-3" data-testid="stock-ledger">
          <h3 class="m-0 text-sm font-semibold text-navy">{{ 'What happened at {place}' | t: { place: place(storeId()) } }}</h3>
          <ul class="m-0 mt-1 list-none divide-y divide-slate-100 p-0 text-sm">
            @for (move of movements(); track move.id) {
              <li class="flex items-start gap-2 py-2">
                <span class="min-w-0 flex-1"><strong class="font-semibold text-navy">{{ (reasons[move.reason] || move.reason) | t }}</strong>
                  <span class="block text-xs break-words text-slate-500">{{ move.at | date: 'short' }}@if (move.byName) { · {{ move.byName }} }@if (detail(move); as more) { · {{ more }} }</span>
                </span>
                <strong [class.text-red-700]="move.change < 0" [class.text-emerald-700]="move.change > 0">{{ change(move.change) }}</strong>
              </li>
            } @empty {
              <li class="py-4 text-center text-slate-500">{{ (loading() ? 'Loading…' : 'Nothing yet.') | t }}</li>
            }
          </ul>
          @if (last()) { <button type="button" class="btn btn-small mt-2 w-full" (click)="ledger(true)" [disabled]="loading()">{{ 'Show more' | t }}</button> }
        </section>
      }
    } @else if (!error()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class StockItemComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly stock = inject(StockService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly bar = inject(InventoryBar);

  protected readonly kinds = ['received', 'transfer', 'damaged', 'adjusted'] as const;
  protected readonly icons = MOVE_STOCK_ICONS;
  protected readonly titles = MOVE_TITLES;
  protected readonly reasons = REASON_LABELS;
  protected readonly stateLabels = STATE_LABELS;
  protected readonly state = stockState;
  protected readonly nameIn = nameIn;
  protected readonly otherName = otherName;
  protected readonly language = computed(() => this.i18n.language());
  protected readonly photo = signal('');
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);

  private readonly route = inject(ActivatedRoute).snapshot;
  private readonly itemId = this.route.paramMap.get('itemId') ?? '';
  protected readonly item = signal<StockItem | null>(null);
  protected readonly products = signal<StockProduct[]>([]);
  protected readonly storeId = signal(this.route.queryParamMap.get('place') ?? '');
  protected readonly here = computed(() => this.products().find((product) => product.storeId === this.storeId()) ?? null);
  protected readonly batches = computed<Batch[]>(() => allocate(this.here()?.batches ?? [], this.here()?.stock ?? 0));
  protected readonly isShop = computed(() => this.inventory.locations().find((item) => item.id === this.storeId())?.kind === 'store');
  protected readonly movements = signal<Movement[]>([]);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected min: number | null = 0;
  protected max: number | null = null;

  constructor() {
    this.bar.use({});
    inject(DestroyRef).onDestroy(() => URL.revokeObjectURL(this.photo()));
    void this.load();
  }

  /** The page does not wait for the picture, nor need it. */
  private async showPhoto(item: StockItem): Promise<void> {
    const address = item.photo ? await this.inventory.productPhoto(item.photo).catch(() => '') : '';
    URL.revokeObjectURL(this.photo());
    this.photo.set(address);
  }

  private menu(item: StockItem): void {
    this.bar.items.set([
      ...(item.internalCode || !this.inventory.isManager() ? [] : [{ label: 'Give it a code', icon: 'qr_code_2', run: () => void this.giveCode(), id: 'stock-code' }]),
      ...(item.internalCode ? [{ label: 'Print its code', icon: 'print', run: () => void this.print(), id: 'stock-print' }] : []),
      ...(this.inventory.isManager() ? [{ label: 'Change the item', icon: 'edit', run: () => void this.edit(), id: 'stock-edit' }] : []),
    ]);
  }

  private async load(): Promise<void> {
    this.error.set('');
    try {
      const [item] = await Promise.all([this.stock.item(this.itemId), this.inventory.loadLists()]);
      if (!item) throw new Error(this.inventory.message('ZINV-AST-005', 'This item no longer exists. Reload the page.'));
      const [{ products }] = await this.stock.everywhere([item]);
      this.item.set(item);
      void this.showPhoto(item);
      this.products.set(products);
      this.menu(item);
      this.choose(products.find((product) => product.storeId === this.storeId())?.storeId ?? products[0]?.storeId ?? '');
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected choose(storeId: string): void {
    this.storeId.set(storeId);
    this.min = this.here()?.min ?? 0;
    this.max = this.here()?.max ?? null;
    this.movements.set([]);
    this.last.set(null);
    if (storeId && this.inventory.isManager()) void this.ledger();
  }

  protected async ledger(next = false): Promise<void> {
    const product = this.here();
    if (!product) return;
    this.loading.set(true);
    try {
      const page = await this.stock.movements(product.storeId, product.id, next ? this.last() : null);
      if (product.storeId !== this.storeId()) return;
      this.movements.update((list) => (next ? [...list, ...page.items] : page.items));
      this.last.set(page.last);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected line(item: StockItem): string {
    return [item.category, ...item.barcodes, item.internalCode, item.sku, item.active ? '' : this.i18n.t('No longer used')].filter(Boolean).join(' · ');
  }
  protected place(storeId: string): string {
    return this.inventory.locations().find((item) => item.id === storeId)?.name ?? '';
  }
  protected amount(value: number): string {
    return quantity(value, this.item()?.unit ?? 'unit', this.i18n.language());
  }
  protected change(value: number): string {
    return signed(value, this.item()?.unit ?? 'unit', this.i18n.language());
  }
  protected price(value: number): string {
    return money(value, this.inventory.settings()?.currency ?? 'XAF', this.i18n.language());
  }
  protected due(batch: Batch) {
    return dueState(batch.expiry);
  }
  protected detail(move: Movement): string {
    return [move.receiptNo && move.source !== move.receiptNo ? move.receiptNo : '', move.source, move.why ? this.i18n.t(WHY_LABELS[move.why] ?? move.why) : '', move.batchNo, move.note === 'Cancelled' ? this.i18n.t('Cancelled') : move.note].filter(Boolean).join(' · ');
  }

  protected async saveLevels(product: StockProduct): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.inventory.call('saveLevels', { storeId: product.storeId, productId: product.id, min: this.min ?? 0, max: this.max });
      this.toast.success(this.i18n.t('Saved.'));
      const fresh = await this.stock.product(product.storeId, product.id);
      if (fresh) this.products.update((list) => list.map((entry) => (entry.storeId === fresh.storeId ? fresh : entry)));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  private async edit(): Promise<void> {
    const item = this.item();
    if (item && (await this.dialogs.stockItem({ item }))) await this.load();
  }

  private async giveCode(): Promise<void> {
    try {
      await this.inventory.call('giveCodes', { itemIds: [this.itemId] });
      await this.load();
      await this.print();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  private async print(): Promise<void> {
    const item = this.item();
    if (item?.internalCode) await this.dialogs.print([{ tag: item.internalCode, name: item.name, serial: '' }], 'new');
  }
}
