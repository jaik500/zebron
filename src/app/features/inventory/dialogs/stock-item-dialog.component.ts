import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { shrinkProductPhoto } from '../photo';
import { type StockItem, namesOf } from '../stock/stock-model';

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
        <label class="field col-span-2">{{ 'Name in French' | t }}<input name="nameFr" [(ngModel)]="form.nameFr" maxlength="120" lang="fr" placeholder="Riz 5 kg" data-testid="stock-item-name" /></label>
        <label class="field col-span-2">{{ 'Name in English' | t }}<input name="nameEn" [(ngModel)]="form.nameEn" maxlength="120" lang="en" placeholder="Rice 5 kg" data-testid="stock-item-name-en" />
          <span class="hint">{{ (unsure ? 'This item had one name, without a language. Move it to the other box if it is in English.' : 'One name is enough. With both, each person sees the one in their language.') | t }}</span>
        </label>
        <div class="col-span-2 flex items-center gap-3" data-testid="stock-item-photo">
          @if (shown()) { <img [src]="shown()" class="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-white object-contain" [alt]="'Picture' | t" /> }
          <div class="min-w-0 flex-1">
            <p class="m-0 text-[13px] font-semibold">{{ 'Picture (optional)' | t }}</p>
            <div class="mt-1 flex flex-wrap gap-2">
              <label class="btn btn-small camera cursor-pointer"><mat-icon>photo_camera</mat-icon>{{ 'Take a photo' | t }}<input type="file" accept="image/*" capture="environment" class="sr-only" (change)="take($event)" /></label>
              <label class="btn btn-small cursor-pointer"><mat-icon>image</mat-icon>{{ 'Choose a picture' | t }}<input type="file" accept="image/*" class="sr-only" (change)="take($event)" data-testid="stock-item-photo-file" /></label>
              @if (shown()) { <button type="button" class="btn btn-small" (click)="clear()">{{ 'Remove' | t }}</button> }
            </div>
            <p class="hint m-0 mt-1">{{ 'Use your own photos of your goods. The tills show the picture to the cashiers.' | t }}</p>
          </div>
        </div>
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
  // Only phones and tablets have a camera to open; elsewhere "Choose a picture" does the same.
  styles: [FIELD_STYLES, '.camera { display: none; } @media (pointer: coarse) { .camera { display: inline-flex; } }'],
})
export class StockItemDialogComponent {
  protected readonly data = inject<StockItemData>(MAT_DIALOG_DATA);
  protected readonly ref = inject<MatDialogRef<StockItemDialogComponent, string>>(MatDialogRef);
  private readonly inventory = inject(InventoryService);
  private readonly i18n = inject(I18nService);

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly used = Object.keys(this.data.item?.stocked ?? {}).length > 0;
  /** Kept while the form is open, so a second press adds nothing twice. */
  private readonly itemId = this.data.item?.id ?? requestId();
  protected barcodes = this.data.item?.barcodes.join(', ') ?? this.data.barcode ?? '';
  private readonly names = namesOf(this.data.item ?? { name: '' });
  /** An item from before names had a language: its name is proposed as the French one. */
  protected readonly unsure = !!this.data.item?.name && !this.names.nameFr && !this.names.nameEn;
  /** The picture as shown: the saved one, or the one just chosen. */
  protected readonly shown = signal('');
  /** What to save: a new picture, '' to remove it, undefined when it stays. */
  private photo: string | undefined;
  protected form = {
    nameFr: this.unsure ? (this.data.item?.name ?? '') : this.names.nameFr,
    nameEn: this.names.nameEn,
    unit: this.data.item?.unit ?? 'unit',
    category: this.data.item?.category ?? '',
    purchaseUnit: this.data.item?.purchaseUnit ?? '',
    perPurchaseUnit: this.data.item?.perPurchaseUnit ?? null,
    costPrice: this.data.item?.costPrice ?? null,
    sku: this.data.item?.sku ?? '',
    tracksBatches: this.data.item?.tracksBatches ?? false,
    active: this.data.item?.active ?? true,
  };

  constructor() {
    const file = this.data.item?.photo;
    if (file) {
      this.inventory.productPhoto(file).then(
        (address) => (this.photo === undefined ? this.shown.set(address) : undefined),
        () => undefined,
      );
    }
    inject(DestroyRef).onDestroy(() => URL.revokeObjectURL(this.shown()));
  }

  protected async take(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.error.set('');
    try {
      this.photo = await shrinkProductPhoto(file);
      this.shown.set(this.photo);
    } catch {
      this.error.set(this.i18n.t('This photo could not be read. Try another one.'));
    }
  }

  protected clear(): void {
    this.photo = '';
    this.shown.set('');
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    if (!this.form.nameFr.trim() && !this.form.nameEn.trim()) return this.error.set(this.i18n.t('Give the item a name.'));
    this.busy.set(true);
    this.error.set('');
    try {
      await this.inventory.call('saveStockItem', { itemId: this.itemId, ...(this.photo === undefined ? {} : { photo: this.photo }), item: { ...this.form, barcodes: this.barcodes.split(/[,;\s]+/).filter(Boolean) } });
      this.ref.close(this.itemId);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
      this.busy.set(false);
    }
  }
}
