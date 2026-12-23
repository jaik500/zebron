import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { LinkProposal, MAX_LINK_LINES, StockItem, proposeLinks, quantity } from './stock-model';
import { StockService } from './stock.service';

/** Puts the products of a store in the catalogue, once: a proposal per product, which the manager confirms. */
@Component({
  selector: 'app-link-products',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[base(), 'stock']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All stock' | t }}</a>
    @if (!inventory.isManager()) {
      <p class="card m-0 mt-3 p-4 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <section class="card mt-3 grid grid-cols-1 gap-3 p-3" data-testid="link-products">
        <h2 class="m-0 text-base font-semibold text-navy">{{ 'Link POS products' | t }}</h2>
        <p class="m-0 text-sm text-slate-600">{{ 'Each product of Zebron POS joins the catalogue, so one item shows its stock at every location. Quantities and prices do not change.' | t }}</p>
        <label class="field">{{ 'Store' | t }}
          <select [ngModel]="storeId()" (ngModelChange)="open($event)" [disabled]="busy()" data-testid="link-store">
            @for (item of inventory.locations(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
          </select>
        </label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        @if (done()) { <p class="m-0 text-sm text-emerald-700" role="status" data-testid="link-done">{{ '{count} products linked.' | t: { count: done() } }}</p> }
        @if (rows(); as list) {
          @if (list.length) {
            <button type="button" class="btn btn-main" (click)="save()" [disabled]="busy()" data-testid="link-save"><mat-icon>link</mat-icon>{{ (busy() ? 'Saving…' : 'Link {count} products') | t: { count: list.length } }}</button>
          } @else {
            <p class="m-0 py-4 text-center text-sm text-slate-600">{{ 'Every product of this store is in the catalogue.' | t }}</p>
          }
        } @else if (!error()) {
          <div class="h-24 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
        }
      </section>
      @if (rows()?.length) {
        <ul class="card m-0 mt-3 list-none divide-y divide-slate-100 p-0 text-sm">
          @for (row of rows(); track row.product.id; let index = $index) {
            <li class="grid grid-cols-1 gap-2 px-3 py-2.5 sm:grid-cols-2 sm:items-center">
              <span class="min-w-0"><strong class="block truncate text-navy">{{ row.product.name }}</strong><span class="text-xs text-slate-500">{{ row.product.barcode || ('no barcode' | t) }} · {{ amount(row) }}</span>
                @if (failed()[row.product.id]; as why) { <span class="error block text-xs">{{ why }}</span> }
              </span>
              <span class="min-w-0">
                <select class="h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm" [ngModel]="row.itemId" (ngModelChange)="choose(index, $event)" [attr.aria-label]="'Catalogue item for {name}' | t: { name: row.product.name }">
                  <option value="">{{ 'Add as a new item' | t }}</option>
                  @for (item of free(); track item.id) { @if (item.unit === row.product.unit) { <option [value]="item.id">{{ item.name }}</option> } }
                </select>
                @if (row.by) { <span class="hint">{{ (row.by === 'barcode' ? 'Same barcode' : 'Same name: check it') | t }}</span> }
              </span>
            </li>
          }
        </ul>
      }
    }
  `,
  styles: [FIELD_STYLES],
})
export class LinkProductsComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly stock = inject(StockService);
  private readonly i18n = inject(I18nService);
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly storeId = signal('');
  protected readonly rows = signal<LinkProposal[] | null>(null);
  protected readonly failed = signal<Record<string, string>>({});
  protected readonly done = signal(0);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  private readonly items = signal<StockItem[]>([]);
  protected readonly free = computed(() => this.items().filter((item) => !item.stocked[this.storeId()]));

  constructor() {
    inject(InventoryBar).use({});
    if (this.inventory.isManager()) void this.start();
  }

  private async start(): Promise<void> {
    try {
      await this.inventory.loadLists();
      const places = this.inventory.locations();
      const saved = localStorage.getItem('zb-inventory-place');
      const first = places.find((item) => item.id === saved) ?? places.find((item) => item.kind === 'store') ?? places[0];
      if (first) await this.open(first.id);
      else this.rows.set([]);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected async open(storeId: string): Promise<void> {
    this.done.set(0);
    this.failed.set({});
    await this.read(storeId);
  }

  private async read(storeId: string): Promise<void> {
    this.storeId.set(storeId);
    this.rows.set(null);
    this.error.set('');
    try {
      const [products, items] = await Promise.all([this.stock.wholeLocation(storeId), this.stock.allItems()]);
      if (storeId !== this.storeId()) return;
      this.items.set(items);
      this.rows.set(proposeLinks(products, items, storeId));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected choose(index: number, itemId: string): void {
    this.rows.update((rows) => (rows ?? []).map((row, at) => (at === index ? { ...row, itemId, by: '' } : row)));
  }

  protected amount(row: LinkProposal): string {
    return quantity(row.product.stock, row.product.unit, this.i18n.language());
  }

  protected async save(): Promise<void> {
    const rows = this.rows() ?? [];
    if (this.busy() || !rows.length) return;
    this.busy.set(true);
    this.error.set('');
    const failed: Record<string, string> = {};
    let linked = 0;
    try {
      for (let start = 0; start < rows.length; start += MAX_LINK_LINES) {
        const lines = rows.slice(start, start + MAX_LINK_LINES).map((row) => ({ productId: row.product.id, itemId: row.itemId }));
        const result = await this.inventory.call<{ linked: number; failed: { productId: string; template: string; params: Record<string, string | number> }[] }>('linkProducts', { storeId: this.storeId(), lines });
        linked += result.linked;
        for (const line of result.failed) failed[line.productId] = this.i18n.t(line.template, line.params);
      }
      void this.inventory.call('refreshSummary', { storeId: this.storeId() }).catch(() => undefined);
      await this.read(this.storeId());
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.done.set(linked);
      this.failed.set(failed);
      this.busy.set(false);
    }
  }
}
