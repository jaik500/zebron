import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import type { StockItem } from '../stock/stock-model';

export interface StockItemData {
  item?: StockItem;
  categories?: string[];
  /** A code just scanned that nothing has yet. */
  barcode?: string;
}

/** Adds or changes an item of the stock catalogue. Prices stay in Zebron POS, per store. */
@Component({
  selector: 'app-stock-item-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <form class="flex max-h-[90vh] flex-col" (ngSubmit)="save()" data-testid="stock-item-form">
      <div class="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <h2 class="m-0 flex-1 text-base font-semibold text-navy">{{ (data.item ? 'Change the item' : 'New stock item') | t }}</h2>
        <button type="button" (click)="ref.close()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>
      <div class="grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto p-4">
        <label class="field col-span-2">{{ 'Name' | t }}<input name="name" [(ngModel)]="form.name" maxlength="120" required [placeholder]="'For example Rice 5 kg' | t" data-testid="stock-item-name" /></label>
        <label class="field">{{ 'Counted by' | t }}
          <select name="unit" [(ngModel)]="form.unit" [disabled]="used">
            <option value="unit">{{ 'the unit' | t }}</option>
            <option value="kg">{{ 'the kilogram' | t }}</option>
          </select>
        </label>
        <label class="field">{{ 'Category' | t }}<input name="category" [(ngModel)]="form.category" maxlength="60" list="stock-categories" /></label>
        <datalist id="stock-categories">@for (item of data.categories ?? []; track item) { <option [value]="item"></option> }</datalist>
        <label class="field col-span-2">{{ 'Maker’s barcodes, separated by commas' | t }}<input name="barcodes" [(ngModel)]="barcodes" />
          <span class="hint">{{ 'No barcode on the goods? Save, then choose “Give it a code” to print your own.' | t }}</span>
        </label>
        <label class="field">{{ 'Bought by (optional)' | t }}<input name="purchaseUnit" [(ngModel)]="form.purchaseUnit" maxlength="40" [placeholder]="'carton, bag…' | t" /></label>
        <label class="field">{{ 'How many in one' | t }}<input name="per" type="number" min="0" step="any" inputmode="decimal" [(ngModel)]="form.perPurchaseUnit" /></label>
        <label class="field">{{ 'Usual cost of one' | t }}<input name="cost" type="number" min="0" step="any" inputmode="decimal" [(ngModel)]="form.costPrice" /></label>
        <label class="field">{{ 'Your own reference (optional)' | t }}<input name="sku" [(ngModel)]="form.sku" maxlength="60" /></label>
        <label class="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" name="batches" [(ngModel)]="form.tracksBatches" />{{ 'Has an expiry date (ask for the batch when it arrives)' | t }}</label>
        @if (data.item) {
          <label class="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" name="active" [(ngModel)]="form.active" />{{ 'Still used (unticked: the tills stop selling it)' | t }}</label>
        }
        <p class="hint col-span-2 m-0">{{ 'The selling price is set in Zebron POS, under Products, for each store.' | t }}</p>
        @if (error()) { <p class="error col-span-2" role="alert">{{ error() }}</p> }
      </div>
      <div class="flex justify-end gap-2 border-t border-slate-200 px-4 py-3">
        <button type="button" class="btn" (click)="ref.close()">{{ 'Cancel' | t }}</button>
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="stock-item-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
      </div>
    </form>
  `,
  styles: [FIELD_STYLES],
})
export class StockItemDialogComponent {
  protected readonly data = inject<StockItemData>(MAT_DIALOG_DATA);
  protected readonly ref = inject<MatDialogRef<StockItemDialogComponent, string>>(MatDialogRef);
  private readonly inventory = inject(InventoryService);

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly used = Object.keys(this.data.item?.stocked ?? {}).length > 0;
  /** Kept while the form is open, so a second press adds nothing twice. */
  private readonly itemId = this.data.item?.id ?? requestId();
  protected barcodes = this.data.item?.barcodes.join(', ') ?? this.data.barcode ?? '';
  protected form = {
    name: this.data.item?.name ?? '',
    unit: this.data.item?.unit ?? 'unit',
    category: this.data.item?.category ?? '',
    purchaseUnit: this.data.item?.purchaseUnit ?? '',
    perPurchaseUnit: this.data.item?.perPurchaseUnit ?? null,
    costPrice: this.data.item?.costPrice ?? null,
    sku: this.data.item?.sku ?? '',
    tracksBatches: this.data.item?.tracksBatches ?? false,
    active: this.data.item?.active ?? true,
  };

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.inventory.call('saveStockItem', { itemId: this.itemId, item: { ...this.form, barcodes: this.barcodes.split(/[,;\s]+/).filter(Boolean) } });
      this.ref.close(this.itemId);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
      this.busy.set(false);
    }
  }
}
