import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CURRENCIES } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import type { Supplier } from './purchase-model';
import { PurchaseService } from './purchase.service';

export type SupplierFields = Omit<Supplier, 'id' | 'stats'>;
export const EMPTY_SUPPLIER: SupplierFields = { name: '', contact: '', phone: '', email: '', address: '', niu: '', paymentTerms: '', currency: 'XAF', leadTimeDays: null, notes: '', active: true };

/** Adds or changes a supplier. */
@Component({
  selector: 'app-supplier-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <form class="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" (ngSubmit)="save()" data-testid="supplier-form">
      <label class="field sm:col-span-2">{{ 'Name' | t }}<input name="name" [(ngModel)]="fields.name" maxlength="120" required data-testid="supplier-name" /></label>
      <label class="field">{{ 'Contact person' | t }}<input name="contact" [(ngModel)]="fields.contact" maxlength="120" /></label>
      <label class="field">{{ 'Phone' | t }}<input name="phone" type="tel" [(ngModel)]="fields.phone" maxlength="60" /></label>
      <label class="field">{{ 'Email' | t }}<input name="email" type="email" [(ngModel)]="fields.email" maxlength="160" /></label>
      <label class="field">{{ 'Tax ID (NIU)' | t }}<input name="niu" [(ngModel)]="fields.niu" maxlength="40" class="uppercase" /></label>
      <label class="field sm:col-span-2">{{ 'Address' | t }}<input name="address" [(ngModel)]="fields.address" maxlength="300" /></label>
      <label class="field">{{ 'Payment terms' | t }}<input name="terms" [(ngModel)]="fields.paymentTerms" maxlength="200" [placeholder]="'For example 30 days after delivery' | t" /></label>
      <label class="field">{{ 'Usual days to deliver' | t }}<input name="lead" type="number" min="0" max="365" [(ngModel)]="fields.leadTimeDays" data-testid="supplier-lead" /></label>
      <label class="field">{{ 'Currency' | t }}
        <select name="currency" [(ngModel)]="fields.currency">@for (item of currencies; track item) { <option translate="no" [value]="item">{{ item === 'XAF' ? 'FCFA (XAF)' : item }}</option> }</select>
      </label>
      <label class="field sm:col-span-2">{{ 'Notes (not on the order)' | t }}<textarea name="notes" rows="2" [(ngModel)]="fields.notes" maxlength="500"></textarea></label>
      <label class="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="active" [(ngModel)]="fields.active" />{{ 'Can be chosen for new orders' | t }}</label>
      @if (error()) { <p class="error sm:col-span-2" role="alert">{{ error() }}</p> }
      <div class="flex gap-2 sm:col-span-2">
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="supplier-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
        <button type="button" class="btn" (click)="cancelled.emit()">{{ 'Cancel' | t }}</button>
      </div>
    </form>
  `,
  styles: [FIELD_STYLES],
})
export class SupplierFormComponent implements OnInit {
  private readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  readonly supplierId = input.required<string>();
  readonly supplier = input.required<SupplierFields>();
  readonly saved = output<string>();
  readonly cancelled = output<void>();

  protected readonly currencies = CURRENCIES;
  protected fields: SupplierFields = { ...EMPTY_SUPPLIER };
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.fields = { ...this.supplier() };
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.inventory.call('saveSupplier', { supplierId: this.supplierId(), supplier: this.fields });
      // The lists to choose from read them again.
      void this.purchases.suppliers(true).catch(() => undefined);
      this.saved.emit(this.supplierId());
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
