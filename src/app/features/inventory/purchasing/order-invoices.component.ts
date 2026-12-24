import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { money, todayText } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { shrinkPhoto } from '../photo';
import { quantity, readQuantity } from '../stock/stock-model';
import { INVOICE_LABELS, INVOICE_PILLS, InvoiceDifference, OrderLine, PROBLEM_TEXTS, PurchaseOrder, SupplierInvoice, countedIn, lineTotal, readPrice, sumMoney } from './purchase-model';
import { PurchaseService } from './purchase.service';

interface Entry {
  requestId: string;
  number: string;
  date: string;
  rows: { qty: string; price: string }[];
  other: string;
  total: string;
  note: string;
}

/** The supplier's invoices for an order, compared with what was ordered and what arrived (design section 6). */
@Component({
  selector: 'app-order-invoices',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, TranslatePipe],
  template: `
    <h3 class="m-0 mt-5 text-sm font-semibold text-navy">{{ 'Supplier invoices' | t }}</h3>
    <ul class="m-0 mt-2 grid list-none grid-cols-1 gap-2 p-0" data-testid="invoices">
      @for (invoice of invoices(); track invoice.id) {
        <li class="card p-3 text-sm">
          <div class="flex flex-wrap items-center gap-2">
            <span class="min-w-0 flex-1 break-words"><strong class="text-navy">{{ invoice.number }}</strong> · {{ invoice.date | date: 'mediumDate' }} · {{ price(invoice.total) }}<span class="block text-xs text-slate-500">{{ invoice.byName }}</span></span>
            <span class="pill" [class]="pills[invoice.status]" data-testid="invoice-status">{{ labels[invoice.status] | t }}</span>
          </div>
          @if (invoice.status === 'mismatch' || invoice.status === 'accepted') {
            <ul class="m-0 mt-2 list-disc pl-5 text-slate-700">@for (difference of invoice.differences; track $index) { <li>{{ explain(difference) }}</li> }</ul>
          }
          @if (invoice.reason) { <p class="m-0 mt-1 break-words text-slate-600">{{ invoice.acceptedByName || invoice.closedByName }}: {{ invoice.reason }}</p> }
          @if (invoice.note) { <p class="m-0 mt-1 break-words text-slate-600">{{ invoice.note }}</p> }
          @if (shown()[invoice.id]; as address) { <img [src]="address" class="mt-2 max-h-96 max-w-full rounded-xl" [alt]="'Photo of the invoice' | t" /> }
          <div class="mt-2 flex flex-wrap gap-2">
            @if (invoice.photoPath && !shown()[invoice.id]) { <button type="button" class="btn btn-small" (click)="photoOf(invoice)"><mat-icon>image</mat-icon>{{ 'Photo of the invoice' | t }}</button> }
            @if (invoice.status === 'mismatch') {
              <button type="button" class="btn btn-small" [disabled]="busy()" (click)="act('recheckInvoice', invoice.id)" data-testid="invoice-recheck">{{ 'Check again' | t }}</button>
              @if (inventory.isAdmin()) { <button type="button" class="btn btn-small" (click)="ask(invoice.id, 'acceptInvoice')" data-testid="invoice-accept">{{ 'Accept anyway' | t }}</button> }
            }
            @if (invoice.status !== 'cancelled' && (invoice.status !== 'accepted' || inventory.isAdmin())) { <button type="button" class="btn btn-small" (click)="ask(invoice.id, 'cancelInvoice')" data-testid="invoice-cancel">{{ 'Recorded by mistake' | t }}</button> }
          </div>
          @if (asking()?.id === invoice.id) {
            <form class="mt-2 grid grid-cols-1 gap-2" (ngSubmit)="act(asking()!.op, invoice.id)">
              <label class="field">{{ 'Reason' | t }}<input name="reason" maxlength="300" required [(ngModel)]="reason" data-testid="invoice-reason" /></label>
              <div class="flex gap-2"><button type="submit" class="btn btn-small btn-main" [disabled]="busy()" data-testid="invoice-yes">{{ (asking()!.op === 'acceptInvoice' ? 'Accept the invoice' : 'Cancel the invoice') | t }}</button><button type="button" class="btn btn-small" (click)="asking.set(null)">{{ 'No' | t }}</button></div>
            </form>
          }
        </li>
      }
    </ul>

    @if (entry(); as e) {
      <form class="card mt-2 grid grid-cols-1 gap-3 p-4" (ngSubmit)="save()" data-testid="invoice-form">
        <p class="m-0 text-sm text-slate-600">{{ 'Copy the invoice as it is printed. Zebron compares it with the order and with what arrived.' | t }}</p>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="field">{{ 'Invoice number' | t }}<input name="number" maxlength="60" required [(ngModel)]="e.number" data-testid="invoice-number" /></label>
          <label class="field">{{ 'Date of the invoice' | t }}<input name="date" type="date" [max]="day" required [(ngModel)]="e.date" /></label>
        </div>
        @for (line of order().lines; track $index; let index = $index) {
          <div class="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
            <strong class="col-span-2 text-sm break-words">{{ line.name }} <span class="text-xs font-normal text-slate-500">{{ 'Arrived and not invoiced yet: {qty}' | t: { qty: amount(open(line), line) } }}</span></strong>
            <label class="field">{{ (line.unit === 'kg' && !line.per ? 'Quantity (kg)' : 'Quantity') | t }}<input inputmode="decimal" [name]="'qty' + index" [(ngModel)]="e.rows[index].qty" (ngModelChange)="add()" data-testid="invoice-qty" /></label>
            <label class="field">{{ (line.per ? 'Price of one pack' : 'Price of one') | t }}<input inputmode="decimal" [name]="'price' + index" [(ngModel)]="e.rows[index].price" (ngModelChange)="add()" data-testid="invoice-price" /></label>
          </div>
        }
        <div class="grid grid-cols-1 gap-3 border-t border-slate-100 pt-2 sm:grid-cols-2">
          <label class="field">{{ 'Taxes and other costs' | t }}<input inputmode="decimal" name="other" [(ngModel)]="e.other" (ngModelChange)="add()" data-testid="invoice-other" /><span class="hint">{{ 'VAT, transport and so on. Empty if there are none.' | t }}</span></label>
          <label class="field">{{ 'Total of the invoice' | t }}<input inputmode="decimal" name="total" required [(ngModel)]="e.total" data-testid="invoice-total" /><span class="hint">{{ 'The lines above make {amount}.' | t: { amount: price(sum()) } }}</span></label>
          <label class="field sm:col-span-2">{{ 'Note (optional)' | t }}<input name="note" maxlength="500" [(ngModel)]="e.note" /></label>
        </div>
        <div>
          <label class="btn btn-small cursor-pointer"><mat-icon>photo_camera</mat-icon>{{ (photo() ? 'Take another photo' : 'Photo of the invoice (optional)') | t }}<input type="file" accept="image/*" capture="environment" class="sr-only" (change)="take($event)" /></label>
          @if (photo()) { <img [src]="photo()" class="mt-2 max-h-48 rounded-xl" [alt]="'Photo of the invoice' | t" /> }
        </div>
        <div class="flex gap-2"><button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="invoice-save">{{ (busy() ? 'Saving…' : 'Record and compare') | t }}</button><button type="button" class="btn" (click)="entry.set(null)">{{ 'Cancel' | t }}</button></div>
      </form>
    } @else {
      <button type="button" class="btn btn-small mt-2" (click)="start()" data-testid="invoice-add"><mat-icon>add</mat-icon>{{ 'Record an invoice' | t }}</button>
    }
    @if (error()) { <p class="error mt-2" role="alert">{{ error() }}</p> }
  `,
  styles: [FIELD_STYLES],
})
export class OrderInvoicesComponent {
  readonly order = input.required<PurchaseOrder>();
  /** The order's lines changed. */
  readonly changed = output<void>();

  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly labels = INVOICE_LABELS;
  protected readonly pills = INVOICE_PILLS;
  protected readonly day = todayText();
  protected readonly invoices = signal<SupplierInvoice[]>([]);
  protected readonly entry = signal<Entry | null>(null);
  protected readonly photo = signal('');
  protected readonly shown = signal<Record<string, string>>({});
  protected readonly asking = signal<{ id: string; op: string } | null>(null);
  protected readonly sum = signal(0);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected reason = '';
  private readonly orderId = computed(() => this.order().id);

  constructor() {
    effect(() => {
      const id = this.orderId();
      untracked(() => void this.load(id));
    });
  }

  private async load(id: string): Promise<void> {
    try {
      this.invoices.set(await this.purchases.invoicesOf(id));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected open(line: OrderLine): number {
    return Math.max(0, Math.round((line.received - (line.invoiced ?? 0)) * 1000) / 1000);
  }
  protected amount(value: number, line: OrderLine): string {
    return quantity(value, countedIn(line), this.i18n.language());
  }
  protected price(value: number): string {
    return money(value, this.order().currency, this.i18n.language());
  }
  protected explain(difference: InvoiceDifference): string {
    const line = this.order().lines[difference.index];
    const show = (value: number) => (difference.problem === 'more_than_received' && line ? this.amount(value, line) : this.price(value));
    return this.i18n.t(PROBLEM_TEXTS[difference.problem], { name: difference.name, expected: show(difference.expected), actual: show(difference.actual) });
  }

  protected start(): void {
    this.error.set('');
    this.photo.set('');
    this.entry.set({ requestId: requestId(), number: '', date: this.day, rows: this.order().lines.map((line) => ({ qty: String(this.open(line)), price: String(line.unitPrice) })), other: '', total: '', note: '' });
    this.add();
  }
  /** The lines and other costs together, to compare with the printed total. */
  protected add(): void {
    const { rows, other } = this.entry()!;
    const { lines, currency } = this.order();
    this.sum.set(sumMoney([...lines.map((line, index) => lineTotal(readQuantity(rows[index].qty, countedIn(line)) ?? 0, readPrice(rows[index].price) ?? 0, currency)), readPrice(other) ?? 0], currency));
  }
  protected async take(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      this.photo.set(await shrinkPhoto(file));
    } catch {
      this.error.set(this.i18n.t('This photo could not be read. Try another one.'));
    }
  }

  protected save(): void {
    const { requestId, number, date, rows, other, total, note } = this.entry()!;
    const lines = this.order().lines.flatMap((line, index) => {
      const qty = readQuantity(rows[index].qty, countedIn(line));
      return qty ? [{ index, qty, unitPrice: readPrice(rows[index].price) ?? 0 }] : [];
    });
    void this.run(async () => {
      const result = await this.inventory.call<{ status: SupplierInvoice['status'] }>('saveInvoice', {
        requestId,
        poId: this.order().id,
        invoice: { number, date, lines, other: readPrice(other) ?? 0, total: readPrice(total) ?? 0 },
        note,
        photo: this.photo(),
      });
      this.entry.set(null);
      if (result.status === 'matched') this.toast.success(this.i18n.t('The invoice matches the order and what arrived.'));
      else this.toast.info(this.i18n.t('The invoice does not match. See the differences before you pay.'));
    });
  }

  protected ask(id: string, op: string): void {
    this.reason = '';
    this.asking.set({ id, op });
  }
  protected act(op: string, invoiceId: string): void {
    void this.run(async () => {
      await this.inventory.call(op, { invoiceId, reason: this.reason });
      this.asking.set(null);
      this.toast.success(this.i18n.t('Saved.'));
    });
  }

  private async run(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      await this.load(this.order().id);
      this.changed.emit();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async photoOf(invoice: SupplierInvoice): Promise<void> {
    try {
      const address = await this.inventory.photo(invoice.photoPath);
      this.shown.update((all) => ({ ...all, [invoice.id]: address }));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }
}
