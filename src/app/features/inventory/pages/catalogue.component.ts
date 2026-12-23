import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { CURRENCIES, CatalogueItem, money } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';

/** The catalogue: models the organization buys more than once, found by the maker's barcode when scanned. */
@Component({
  selector: 'app-inventory-catalogue',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-5 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <div class="flex flex-wrap items-center gap-2">
        <p class="m-0 flex-1 text-sm text-slate-600">{{ 'Models you buy more than once. Adding one to the register fills in its name, type and price, and scanning the maker’s barcode finds it.' | t }}</p>
      </div>
      @if (form(); as f) {
        <form class="card mt-4 grid grid-cols-1 gap-4 p-4 sm:grid-cols-2" (ngSubmit)="save()" data-testid="catalogue-form">
          <label class="field">{{ 'Name' | t }}<input name="name" [(ngModel)]="f.name" maxlength="120" required /></label>
          <label class="field">{{ 'Type' | t }}
            <select name="type" [(ngModel)]="f.typeId" required>
              @for (type of inventory.types(); track type.id) {
                <option [value]="type.id">{{ inventory.label(type.name) }}</option>
              }
            </select>
          </label>
          <label class="field">{{ 'Maker’s barcodes, separated by commas' | t }}<input name="barcodes" [(ngModel)]="barcodes" /></label>
          <label class="field">{{ 'Your own reference (optional)' | t }}<input name="sku" [(ngModel)]="f.sku" maxlength="60" /></label>
          <label class="field">{{ 'Usual cost' | t }}
            <span class="flex gap-2">
              <input name="cost" type="number" min="0" step="any" [(ngModel)]="f.costPrice" />
              <select name="currency" [(ngModel)]="f.currency" class="!w-28" [attr.aria-label]="'Currency' | t">
                @for (item of currencies; track item) { <option translate="no" [value]="item">{{ item === 'XAF' ? 'FCFA' : item }}</option> }
              </select>
            </span>
          </label>
          <label class="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" name="active" [(ngModel)]="f.active" />{{ 'Still bought' | t }}</label>
          @if (error()) { <p class="error sm:col-span-2" role="alert">{{ error() }}</p> }
          <div class="flex gap-2 sm:col-span-2">
            <button type="submit" class="btn btn-main" [disabled]="busy()">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            <button type="button" class="btn" (click)="form.set(null)">{{ 'Cancel' | t }}</button>
          </div>
        </form>
      } @else if (error()) {
        <p class="error mt-4" role="alert">{{ error() }}</p>
      }
      <ul class="card m-0 mt-4 list-none divide-y divide-slate-100 p-0 text-sm" data-testid="catalogue">
        @for (item of items(); track item.id) {
          <li class="flex flex-wrap items-center gap-2 px-4 py-2.5" [class.opacity-60]="!item.active">
            <span class="min-w-0 flex-1"><strong class="text-navy">{{ item.name }}</strong><span class="block text-xs text-slate-500">{{ typeName(item) }}@if (item.costPrice !== null) { · {{ price(item) }} }@if (item.barcodes.length) { · {{ item.barcodes.join(', ') }} }</span></span>
            <button type="button" class="btn btn-small" (click)="edit(item)">{{ 'Edit' | t }}</button>
            <button type="button" class="btn btn-small btn-line" (click)="add(item)">{{ 'Add to the register' | t }}</button>
          </li>
        } @empty {
          <li class="p-8 text-center text-slate-600">{{ (items() === null ? 'Loading…' : 'No models yet.') | t }}</li>
        }
      </ul>
    }
  `,
  styles: [FIELD_STYLES],
})
export class CatalogueComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  protected readonly currencies = CURRENCIES;
  protected readonly items = signal<CatalogueItem[] | null>(null);
  protected readonly form = signal<CatalogueItem | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected barcodes = '';

  constructor() {
    if (!this.inventory.isManager()) return;
    inject(InventoryBar).use({ items: [{ label: 'Add a model', icon: 'add', run: () => this.edit(null), id: 'catalogue-add' }] });
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      await this.inventory.loadLists();
      this.items.set(await this.inventory.catalogue());
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected typeName(item: CatalogueItem): string {
    return this.inventory.label(this.inventory.typeOf(item.typeId)?.name);
  }

  protected price(item: CatalogueItem): string {
    return money(item.costPrice, item.currency, this.i18n.language());
  }

  protected edit(item: CatalogueItem | null): void {
    this.error.set('');
    this.barcodes = item?.barcodes.join(', ') ?? '';
    this.form.set(item ? { ...item } : { id: '', name: '', typeId: this.inventory.types()[0]?.id ?? '', sku: '', barcodes: [], costPrice: null, currency: this.inventory.settings()?.currency ?? 'XAF', active: true });
  }

  protected async save(): Promise<void> {
    const form = this.form();
    if (!form || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const { id, ...item } = form;
      // A new model keeps its ID while the form is open, so a second press adds nothing twice.
      form.id ||= requestId();
      await this.inventory.call('saveItem', { itemId: id || form.id, item: { ...item, barcodes: this.barcodes.split(/[,;\s]+/).filter(Boolean) } });
      this.form.set(null);
      await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async add(item: CatalogueItem): Promise<void> {
    const added = await this.dialogs.item({ from: item });
    if (added?.length) void this.router.navigate([`/partner/org/${this.inventory.organizationId()}/inventory`, ...(added.length === 1 ? ['item', added[0].ciId] : [])]);
  }
}
