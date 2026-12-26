import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { PurchaseService } from '../purchasing/purchase.service';
import { STATE_LABELS, StockProduct, StockState, StockSummary, nameIn, quantity, stockState } from './stock-model';
import { StockService } from './stock.service';

/** One line of the list: an item, with its stock here or at every location. */
interface Row {
  key: string;
  itemId: string;
  name: string;
  detail: string;
  products: StockProduct[];
}

const PLACE_KEY = 'zb-inventory-place';

/** Stock (design 5.1): what is where, with this morning's totals; 50 items at a time. */
@Component({
  selector: 'app-stock-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (inventory.isManager() && totals(); as total) {
      <dl class="m-0 mb-3 grid grid-cols-2 gap-2 sm:grid-cols-5" data-testid="stock-totals">
        <div class="card col-span-2 px-3 py-2 sm:col-span-1"><dt class="text-xs text-slate-500">{{ 'Value of the stock' | t }}</dt><dd class="m-0 text-base font-semibold text-navy">{{ price(total.value) }}</dd></div>
        <button type="button" class="card px-3 py-2 text-left" [class.!border-brand]="show() === 'low'" (click)="pick('low')" [disabled]="!storeId()"><span class="block text-xs text-slate-500">{{ 'Low or none left' | t }}</span><span class="text-base font-semibold" [class.text-amber-700]="total.low">{{ total.low }}</span></button>
        <button type="button" class="card px-3 py-2 text-left" [class.!border-brand]="show() === 'expiring'" (click)="pick('expiring')"><span class="block text-xs text-slate-500">{{ 'Expires within 30 days' | t }}</span><span class="text-base font-semibold" [class.text-red-700]="total.expiringCount">{{ total.expiringCount }}</span></button>
        <a class="card px-3 py-2" [routerLink]="[base(), 'transfers']"><span class="block text-xs text-slate-500">{{ 'Transfers on the way' | t }}</span><span class="text-base font-semibold text-navy">{{ onTheWay() ?? '…' }}</span></a>
        <a class="card px-3 py-2" [routerLink]="[base(), 'orders']"><span class="block text-xs text-slate-500">{{ 'Orders awaiting delivery' | t }}</span><span class="text-base font-semibold text-navy" data-testid="stock-awaiting">{{ awaiting() ?? '…' }}</span></a>
      </dl>
      @if (total.at) {
        <p class="hint m-0 mb-3">{{ 'Totals of {date}. The list below is live.' | t: { date: (total.at | date: 'short') || '' } }}@if (total.uncosted) { {{ '{count} items have no cost yet and are not in the value.' | t: { count: total.uncosted } }} }</p>
      }
      @if (total.unlinked) {
        <p class="card m-0 mb-3 flex flex-wrap items-center gap-2 !border-amber-200 !bg-amber-50 p-3 text-sm text-amber-900">
          <span class="flex-1">{{ '{count} products of Zebron POS are not in the catalogue yet.' | t: { count: total.unlinked } }}</span>
          <a class="btn btn-small" [routerLink]="[base(), 'stock', 'link']">{{ 'Link POS products' | t }}</a>
        </p>
      }
    }

    <div class="grid grid-cols-2 gap-2">
      <select class="h-10 min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="storeId()" (ngModelChange)="setPlace($event)" [attr.aria-label]="'Location' | t" data-testid="stock-place">
        <option value="">{{ 'All locations' | t }}</option>
        @for (item of inventory.locations(); track item.id) {
          <option [value]="item.id">{{ item.name }}</option>
        }
      </select>
      <select class="h-10 min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="category()" (ngModelChange)="category.set($event); reload()" [disabled]="!storeId() || !categories().length" [attr.aria-label]="'Category' | t">
        <option value="">{{ 'All categories' | t }}</option>
        @for (item of categories(); track item) {
          <option [value]="item">{{ item }}</option>
        }
      </select>
    </div>
    @if (show()) {
      <p class="m-0 mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold">{{ (show() === 'low' ? 'Low or none left' : 'Expires within 30 days') | t }}<button type="button" class="btn btn-small" (click)="pick('')">{{ 'Show all' | t }}</button>
        @if (show() === 'low' && rows().length) { <a class="btn btn-small btn-main" [routerLink]="[base(), 'requests', 'new']" [queryParams]="{ low: storeId() }" data-testid="stock-request-low"><mat-icon>shopping_cart</mat-icon>{{ 'Request these' | t }}</a> }
      </p>
    }

    @if (error()) {
      <p class="error mt-4" role="alert">{{ error() }}</p>
    } @else if (show() === 'expiring') {
      <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 p-0 text-sm" data-testid="stock-expiring">
        @for (line of expiring(); track $index) {
          <li class="flex items-center gap-2 px-3 py-2.5"><span class="min-w-0 flex-1"><strong class="block truncate text-navy">{{ line.name }}</strong><span class="text-xs text-slate-500">{{ line.storeName }}@if (line.no) { · {{ line.no }} }</span></span><span class="text-right">{{ amount(line.qty, line.unit) }}<span class="block text-xs" [class.text-red-700]="line.expiry < day">{{ line.expiry | date: 'mediumDate' }}</span></span></li>
        } @empty {
          <li class="p-8 text-center text-slate-600">{{ 'Nothing expires soon.' | t }}</li>
        }
      </ul>
    } @else if (loading() && !rows().length) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (!rows().length) {
      <div class="card mt-3 border-dashed p-8 text-center text-sm text-slate-600">
        <p class="m-0">{{ (search() || category() || show() ? 'Nothing matches.' : 'No stock here yet.') | t }}</p>
        @if (inventory.isManager() && !search() && !category() && !show()) {
          <div class="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" class="btn btn-main" (click)="add()"><mat-icon>add</mat-icon>{{ 'New stock item' | t }}</button>
            <a class="btn" [routerLink]="[base(), 'stock', 'link']">{{ 'Link POS products' | t }}</a>
          </div>
        }
      </div>
    } @else {
      <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 overflow-hidden p-0" data-testid="stock-list">
        @for (row of rows(); track row.key) {
          <li>
            <a [routerLink]="[base(), 'stock', 'item', row.itemId]" [queryParams]="storeId() ? { place: storeId() } : {}" class="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-brand-faint">
              <span class="min-w-0 flex-1"><strong class="block truncate text-navy">{{ row.name }}</strong><span class="block truncate text-xs text-slate-500">{{ row.detail }}</span></span>
              <span class="shrink-0 text-right">
                <span class="font-semibold" [class.text-red-700]="total(row) < 0">{{ row.products.length ? amount(total(row), row.products[0].unit) : '—' }}</span>
                @if (state(row); as word) { <span class="pill ml-1" [class]="word === 'low' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'">{{ stateLabels[word] | t }}</span> }
                @if (!storeId() && row.products.length > 1) { <span class="block text-xs text-slate-500">{{ '{count} locations' | t: { count: row.products.length } }}</span> }
              </span>
            </a>
          </li>
        }
      </ul>
      @if (last()) {
        <div class="mt-4 text-center"><button type="button" class="btn" (click)="load(true)" [disabled]="loading()">{{ (loading() ? 'Loading…' : 'Show more') | t }}</button></div>
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class StockListComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly stock = inject(StockService);
  private readonly purchases = inject(PurchaseService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  protected readonly stateLabels = STATE_LABELS;
  protected readonly day = new Date().toISOString().slice(0, 10);
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly storeId = signal('');
  protected readonly category = signal('');
  protected readonly search = signal('');
  protected readonly show = signal<'' | 'low' | 'expiring'>('');
  protected readonly rows = signal<Row[]>([]);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly onTheWay = signal<number | null>(null);
  protected readonly awaiting = signal<number | null>(null);
  private readonly summaries = signal<StockSummary[]>([]);

  private readonly chosen = computed(() => this.summaries().filter((item) => !this.storeId() || item.storeId === this.storeId()));
  protected readonly categories = computed(() => [...new Set(this.chosen().flatMap((item) => item.categories))].sort());
  protected readonly expiring = computed(() =>
    this.chosen()
      .flatMap((item) => item.expiring.map((line) => ({ ...line, storeName: item.storeName })))
      .sort((a, b) => a.expiry.localeCompare(b.expiry)),
  );
  protected readonly totals = computed(() => {
    const list = this.chosen();
    if (!list.length) return null;
    const sum = (key: 'value' | 'low' | 'expiringCount' | 'unlinked' | 'uncosted') => list.reduce((total, item) => total + (item[key] || 0), 0);
    return { value: sum('value'), low: sum('low'), expiringCount: sum('expiringCount'), unlinked: sum('unlinked'), uncosted: sum('uncosted'), at: Math.min(...list.map((item) => item.at ?? 0)) };
  });

  private timer: ReturnType<typeof setTimeout> | undefined;
  private request = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    const manager = this.inventory.isManager();
    const move = (kind: string, label: string, icon: string) => ({ label, icon, run: () => void this.router.navigate([this.base(), 'stock', 'move'], { queryParams: { kind, ...(this.storeId() ? { place: this.storeId() } : {}) } }), id: `stock-${kind}` });
    inject(InventoryBar).use({
      search: { label: 'Search by name or code', value: this.search, change: (text) => this.typed(text) },
      items: manager
        ? [
            { label: 'New stock item', icon: 'add', run: () => void this.add(), id: 'stock-new' },
            move('received', 'Receive stock', 'move_to_inbox'),
            move('transfer', 'Send to another location', 'local_shipping'),
            move('damaged', 'Damaged or expired', 'delete_sweep'),
            move('adjusted', 'Correct the stock', 'exposure'),
            { label: 'Link POS products', icon: 'link', run: () => void this.router.navigate([this.base(), 'stock', 'link']) },
            { label: 'Work out the totals again', icon: 'refresh', run: () => void this.refresh(), id: 'stock-refresh' },
          ]
        : [],
    });
    const asked = inject(ActivatedRoute).snapshot.queryParamMap.get('place');
    void this.start(asked);
  }

  private async start(asked: string | null): Promise<void> {
    try {
      await this.inventory.loadLists();
      const places = this.inventory.locations();
      const wanted = asked ?? localStorage.getItem(PLACE_KEY);
      // One location by default: reading every location costs more and says less.
      this.storeId.set(places.find((item) => item.id === wanted)?.id ?? (wanted === '' ? '' : (places.find((item) => item.kind === 'store') ?? places[0])?.id ?? ''));
      if (this.inventory.isManager()) {
        void this.stock.summaries().then((list) => this.summaries.set(list), () => undefined);
        void this.stock.onTheWay().then((count) => this.onTheWay.set(count), () => undefined);
        void this.purchases.awaiting().then((count) => this.awaiting.set(count), () => undefined);
      }
      await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
      this.loading.set(false);
    }
  }

  protected setPlace(storeId: string): void {
    this.storeId.set(storeId);
    this.category.set('');
    if (this.show() === 'low' && !storeId) this.show.set('');
    localStorage.setItem(PLACE_KEY, storeId);
    this.reload();
  }

  protected pick(show: '' | 'low' | 'expiring'): void {
    this.show.set(this.show() === show ? '' : show);
    if (this.show() !== 'expiring') this.reload();
  }

  protected typed(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.show.set('');
      this.reload();
    }, 450);
  }

  protected reload(): void {
    this.rows.set([]);
    void this.load();
  }

  protected async load(next = false): Promise<void> {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    try {
      const page = await this.read(next ? this.last() : null);
      if (request !== this.request) return;
      this.rows.update((rows) => (next ? [...rows, ...page.rows] : page.rows));
      this.last.set(page.last);
    } catch (error) {
      if (request === this.request) this.error.set(this.inventory.explain(error));
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  private async read(after: QueryDocumentSnapshot | null): Promise<{ rows: Row[]; last: QueryDocumentSnapshot | null }> {
    const storeId = this.storeId();
    const row = (product: StockProduct): Row => ({ key: product.id, itemId: product.itemId, name: nameIn(product, this.i18n.language()), detail: [product.category, product.barcode].filter(Boolean).join(' · '), products: [product] });
    if (storeId && this.show() === 'low') return { rows: (await this.stock.low(storeId)).filter((product) => product.itemId).map(row), last: null };
    if (storeId && !this.search().trim()) {
      const page = await this.stock.atLocation(storeId, this.category(), after);
      return { rows: page.items.map(row), last: page.last };
    }
    const page = await this.stock.items(this.search(), after);
    const found = await this.stock.everywhere(page.items);
    return {
      rows: found
        .map(({ item, products }) => ({ key: item.id, itemId: item.id, name: nameIn(item, this.i18n.language()), detail: [item.category, item.barcodes[0] ?? item.internalCode].filter(Boolean).join(' · '), products: products.filter((product) => !storeId || product.storeId === storeId) }))
        .filter((item) => !this.category() || item.detail.startsWith(this.category())),
      last: page.last,
    };
  }

  protected total(row: Row): number {
    return row.products.reduce((sum, product) => sum + product.stock, 0);
  }
  protected state(row: Row): StockState {
    const states = row.products.map(stockState);
    return states.find((item) => item === 'negative') || states.find((item) => item === 'out') || states.find((item) => item === 'low') || '';
  }
  protected amount(value: number, unit: 'unit' | 'kg'): string {
    return quantity(value, unit, this.i18n.language());
  }
  protected price(value: number): string {
    return money(value, this.inventory.settings()?.currency ?? 'XAF', this.i18n.language());
  }

  protected async add(): Promise<void> {
    const itemId = await this.dialogs.stockItem({ categories: this.categories() });
    if (itemId) void this.router.navigate([this.base(), 'stock', 'item', itemId]);
  }

  private async refresh(): Promise<void> {
    try {
      const places = this.storeId() ? [this.storeId()] : this.inventory.locations().map((item) => item.id);
      for (const storeId of places) await this.inventory.call('refreshSummary', { storeId });
      this.summaries.set(await this.stock.summaries());
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }
}
