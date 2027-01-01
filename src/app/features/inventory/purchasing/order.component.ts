import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';
import { getBlob, ref } from 'firebase/storage';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { firebaseStorage } from '../../../core/services/firebase-storage';
import { OrganizationBrandingService, accentPreset } from '../../partner/branding/organization-branding';
import { InventoryBar } from '../inventory-bar.service';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { money, todayText } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import type { LabelLogo } from '../labels/label-drawing';
import { readQuantity, quantity } from '../stock/stock-model';
import { CatalogueFindComponent } from './catalogue-find.component';
import { CatalogueChoice, ORDER_LABELS, ORDER_PILLS, OrderLine, PurchaseOrder, Receipt, countedIn, lineTotal, readPrice, sumMoney } from './purchase-model';
import { OrderInvoicesComponent } from './order-invoices.component';
import { PurchaseService } from './purchase.service';

interface EditLine {
  qty: string;
  price: string;
  itemId: string;
  /** The catalogue entry chosen for a described line. */
  itemName: string;
}

/** One purchase order: checked as a draft, issued, downloaded for the supplier, then its deliveries. */
@Component({
  selector: 'app-purchase-order',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, RouterLink, TranslatePipe, CatalogueFindComponent, OrderInvoicesComponent],
  template: `
    <a [routerLink]="[base(), 'orders']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All purchase orders' | t }}</a>
    @if (!inventory.isManager()) {
      <p class="card m-0 mt-3 p-4 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else if (order(); as o) {
      <section class="card mt-3 p-4">
        <div class="flex items-start gap-2">
          <h2 class="m-0 min-w-0 flex-1 text-lg font-semibold break-words text-navy">{{ o.number || ('Draft purchase order' | t) }}</h2>
          <span class="pill" [class]="pills[o.status]" data-testid="order-status">{{ labels[o.status] | t }}</span>
        </div>
        <p class="m-0 mt-1 text-sm text-slate-600"><a class="font-semibold text-brand hover:underline" [routerLink]="[base(), 'suppliers', o.supplierId]">{{ o.supplier.name }}</a> → {{ o.storeName }}</p>
        <p class="m-0 text-xs text-slate-500">
          <a class="hover:underline" [routerLink]="[base(), 'requests', o.requestId]">{{ o.requestNumber }}</a>
          @if (o.issuedOn) { · {{ 'Issued on {date} by {name}' | t: { date: (o.issuedOn | date: 'mediumDate') || '', name: o.issuedByName } }} }
          @if (o.expectedAt && o.status !== 'draft') { · {{ 'Expected on {date}' | t: { date: (o.expectedAt | date: 'mediumDate') || '' } }} }
          @if (o.completedOn) { · {{ 'Complete on {date}' | t: { date: (o.completedOn | date: 'mediumDate') || '' } }} }
        </p>
        @if (o.closedReason) { <p class="m-0 mt-2 text-sm">{{ o.closedByName }}: {{ o.closedReason }}</p> }

        <ul class="m-0 mt-3 list-none divide-y divide-slate-100 border-t border-slate-100 p-0 text-sm">
          @for (line of o.lines; track $index; let index = $index) {
            <li class="py-2.5" data-testid="order-line">
              <div class="flex items-start gap-3">
                <span class="min-w-0 flex-1"><strong class="block break-words">{{ line.name }}</strong><span class="text-xs text-slate-500">{{ pack(line) }}@if (o.status !== 'draft') { {{ amount(line.qty, line) }} × {{ price(line.unitPrice) }} }</span></span>
                @if (o.status !== 'draft') {
                  <span class="shrink-0 text-right"><span class="block font-semibold">{{ price(line.total) }}</span>
                    @if (o.status !== 'issued' && o.status !== 'cancelled') { <span class="text-xs" [class]="line.received < line.qty ? 'text-amber-700' : 'text-emerald-700'">{{ 'Arrived: {qty}' | t: { qty: amount(line.received, line) } }}</span> }
                  </span>
                }
              </div>
              @if (o.status === 'draft' && edits()[index]; as edit) {
                <div class="mt-1 grid grid-cols-2 gap-2 sm:max-w-md">
                  <label class="field">{{ (line.unit === 'kg' && !line.per ? 'Quantity (kg)' : 'Quantity') | t }}<input inputmode="decimal" [ngModel]="edit.qty" (ngModelChange)="change(index, { qty: $event })" data-testid="order-qty" /></label>
                  <label class="field">{{ (line.per ? 'Price of one pack' : 'Price of one') | t }}<input inputmode="decimal" [ngModel]="edit.price" (ngModelChange)="change(index, { price: $event })" data-testid="order-price" /></label>
                  @if (line.kind === 'other') {
                    <div class="field col-span-2">{{ 'Which catalogue item is it? (optional)' | t }}
                      <app-catalogue-find [value]="edit.itemName" (valueChange)="change(index, { itemName: $event, itemId: '' })" (picked)="link(index, $event)" [label]="'Which catalogue item is it? (optional)' | t" />
                      @if (edit.itemId) { <span class="hint">{{ 'Linked. What arrives goes into its stock or list.' | t }}</span> }
                    </div>
                  }
                </div>
              }
            </li>
          }
        </ul>
        <p class="m-0 border-t border-slate-200 pt-2 text-right font-semibold text-navy" data-testid="order-total">{{ 'Total: {amount}' | t: { amount: price(total()) } }}
          @if (total() > o.approvedTotal) { <span class="block text-xs font-normal text-red-700">{{ 'Approved: {amount}' | t: { amount: price(o.approvedTotal) } }}</span> }
        </p>
        @if (o.status !== 'draft' && o.note) { <p class="m-0 mt-2 text-sm break-words whitespace-pre-line text-slate-600">{{ o.note }}</p> }
      </section>

      @if (o.status === 'draft') {
        <section class="card mt-3 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
          <label class="field">{{ 'Deliver to' | t }}
            <select [ngModel]="storeId()" (ngModelChange)="storeId.set($event); touched.set(true)">@for (item of inventory.locations(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }</select>
          </label>
          <label class="field">{{ 'Expected on (optional)' | t }}<input type="date" [min]="day" [ngModel]="expectedAt()" (ngModelChange)="expectedAt.set($event); touched.set(true)" /><span class="hint">{{ 'Empty: worked out from the supplier’s usual days.' | t }}</span></label>
          <label class="field sm:col-span-2">{{ 'Conditions and notes for the supplier' | t }}<textarea rows="3" maxlength="1000" [ngModel]="note()" (ngModelChange)="note.set($event); touched.set(true)" [placeholder]="'For example: prices include VAT, deliver before noon' | t" data-testid="order-note"></textarea></label>
        </section>
      }

      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }

      <div class="mt-3 flex flex-wrap gap-2">
        @if (o.status === 'draft') {
          <button type="button" class="btn btn-main" (click)="issue()" [disabled]="busy()" data-testid="order-issue">{{ (busy() ? 'Saving…' : 'Issue the order') | t }}</button>
          <button type="button" class="btn" (click)="save()" [disabled]="busy() || !touched()" data-testid="order-save">{{ 'Save' | t }}</button>
        } @else {
          @if (open()) { <a class="btn btn-main" [routerLink]="[base(), 'orders', o.id, 'receive']" data-testid="order-receive"><mat-icon>move_to_inbox</mat-icon>{{ 'Receive a delivery' | t }}</a> }
          <button type="button" class="btn" (click)="download('fr')" [disabled]="busy()" data-testid="order-pdf-fr"><mat-icon>picture_as_pdf</mat-icon><span translate="no">PDF Français</span></button>
          <button type="button" class="btn" (click)="download('en')" [disabled]="busy()" data-testid="order-pdf-en"><mat-icon>picture_as_pdf</mat-icon><span translate="no">PDF English</span></button>
        }
        @if (ending(); as end) {
          @if (!asking()) { <button type="button" class="btn" (click)="asking.set(true)" [disabled]="busy()" data-testid="order-end">{{ end.label | t }}</button> }
        }
      </div>
      @if (o.status === 'draft') { <p class="hint m-0 mt-2">{{ 'Issuing gives the order its number and locks it. Zebron does not send it: download the PDF and send it to the supplier yourself.' | t }}</p> }
      @if (asking() && ending(); as end) {
        <section class="card mt-3 grid grid-cols-1 gap-3 p-4">
          <p class="m-0 text-sm">{{ end.text | t }}</p>
          @if (o.status !== 'draft') { <label class="field">{{ 'Reason' | t }}<input maxlength="300" [ngModel]="reason()" (ngModelChange)="reason.set($event)" data-testid="order-reason" /></label> }
          <div class="flex gap-2"><button type="button" class="btn btn-risk" (click)="finish(end.op)" [disabled]="busy()" data-testid="order-end-yes">{{ end.yes | t }}</button><button type="button" class="btn" (click)="asking.set(false)">{{ 'No' | t }}</button></div>
        </section>
      }

      @if (receipts().length) {
        <h3 class="m-0 mt-5 text-sm font-semibold text-navy">{{ 'Deliveries' | t }}</h3>
        <ul class="m-0 mt-2 grid list-none grid-cols-1 gap-2 p-0" data-testid="order-receipts">
          @for (item of receipts(); track item.id) {
            <li class="card p-3 text-sm">
              <div class="flex flex-wrap items-center gap-2">
                <span class="w-full sm:w-auto sm:flex-1"><strong class="text-navy">{{ item.number }}</strong> · {{ item.arrivedOn | date: 'mediumDate' }} · {{ item.byName }}</span>
                @if (tags(item).length) { <button type="button" class="btn btn-small" (click)="print(item)" data-testid="receipt-print"><mat-icon>qr_code_2</mat-icon>{{ 'Print tags for this delivery' | t }}</button> }
                @if (item.photoPath) { <button type="button" class="btn btn-small" (click)="photo(item)"><mat-icon>image</mat-icon>{{ 'Delivery note' | t }}</button> }
              </div>
              <ul class="m-0 mt-1 list-none p-0 text-slate-600">
                @for (line of item.lines; track $index) {
                  <li>{{ amount(line.qty, line) }} × {{ line.name }}@if (line.batchNo) { · {{ line.batchNo }} }@if (line.expiry) { · {{ 'Expires on {date}' | t: { date: (line.expiry | date: 'mediumDate') || '' } }} }
                    @for (piece of line.items; track piece.ciId) { <a class="ml-1 font-semibold text-brand hover:underline" [routerLink]="[base(), 'item', piece.ciId]">{{ piece.tag || piece.name }}</a> }
                  </li>
                }
              </ul>
              @if (item.note) { <p class="m-0 mt-1 break-words">{{ item.note }}</p> }
              @if (shown()[item.id]; as address) { <img [src]="address" class="mt-2 max-h-96 max-w-full rounded-xl" [alt]="'Delivery note' | t" /> }
            </li>
          }
        </ul>
      }
      @if (!['draft', 'cancelled'].includes(o.status)) { <app-order-invoices [order]="o" (changed)="load(o.id)" /> }
    } @else if (error()) {
      <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
    } @else {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class PurchaseOrderComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly branding = inject(OrganizationBrandingService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly labels = ORDER_LABELS;
  protected readonly pills = ORDER_PILLS;
  protected readonly day = todayText();
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly order = signal<PurchaseOrder | null>(null);
  protected readonly receipts = signal<Receipt[]>([]);
  protected readonly edits = signal<EditLine[]>([]);
  protected readonly storeId = signal('');
  protected readonly expectedAt = signal('');
  protected readonly note = signal('');
  protected readonly touched = signal(false);
  protected readonly asking = signal(false);
  protected readonly reason = signal('');
  protected readonly shown = signal<Record<string, string>>({});
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly open = computed(() => ['issued', 'partly_received'].includes(this.order()?.status ?? ''));
  protected readonly total = computed(() => {
    const order = this.order();
    if (!order || order.status !== 'draft') return order?.total ?? 0;
    return sumMoney(order.lines.map((line, index) => lineTotal(readQuantity(this.edits()[index]?.qty, countedIn(line)) ?? 0, readPrice(this.edits()[index]?.price) ?? 0, order.currency)), order.currency);
  });
  /** How this order can be ended now, if it can. */
  protected readonly ending = computed(() => {
    switch (this.order()?.status) {
      case 'draft':
        return { op: 'cancelOrder', label: 'Delete the draft', text: 'The lines go back to the approved request and can be ordered again.', yes: 'Yes, delete it' };
      case 'issued':
        return { op: 'cancelOrder', label: 'Cancel the order', text: 'Tell the supplier yourself. The lines go back to the approved request and can be ordered again.', yes: 'Yes, cancel it' };
      case 'partly_received':
        return { op: 'closeOrder', label: 'The rest will not come', text: 'The order is closed with what has arrived. Ask for the missing goods with a new request if you still need them.', yes: 'Yes, close it' };
      default:
        return null;
    }
  });

  constructor() {
    inject(InventoryBar).use({});
    effect(() => {
      const id = this.params()?.get('poId') ?? '';
      untracked(() => this.inventory.isManager() && void this.load(id));
    });
  }

  protected async load(id: string): Promise<void> {
    try {
      const order = await this.purchases.order(id);
      if (!order) return this.error.set(this.i18n.t('This order no longer exists.'));
      if (order.status === 'draft') await this.inventory.loadLists();
      this.edits.set(order.lines.map((line) => ({ qty: String(line.qty), price: String(line.unitPrice), itemId: '', itemName: '' })));
      this.storeId.set(order.storeId);
      this.expectedAt.set(order.expectedAt);
      this.note.set(order.note);
      this.touched.set(false);
      this.asking.set(false);
      this.order.set(order);
      if (!['draft', 'issued', 'cancelled'].includes(order.status)) this.receipts.set(await this.purchases.receipts(id));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected change(index: number, patch: Partial<EditLine>): void {
    this.edits.update((list) => list.map((line, at) => (at === index ? { ...line, ...patch } : line)));
    this.touched.set(true);
  }
  protected link(index: number, choice: CatalogueChoice): void {
    this.change(index, { itemId: choice.itemId, itemName: choice.name });
  }

  protected amount(value: number, line: Pick<OrderLine, 'unit' | 'per'>): string {
    return quantity(value, countedIn(line), this.i18n.language());
  }
  protected pack(line: OrderLine): string {
    return line.per ? `${line.perName || this.i18n.t('carton')} × ${quantity(line.per, line.unit, this.i18n.language())} · ` : '';
  }
  protected price(value: number): string {
    return money(value, this.order()!.currency, this.i18n.language());
  }

  private async send(): Promise<void> {
    const order = this.order()!;
    const lines = order.lines.map((line, index) => {
      const edit = this.edits()[index];
      const qty = readQuantity(edit.qty, countedIn(line));
      if (qty === null) throw new Error(this.inventory.message('ZINV-STK-004', countedIn(line) === 'unit' ? '{name}: enter a whole quantity above zero.' : '{name}: enter a quantity above zero.', { name: line.name }));
      const unitPrice = readPrice(edit.price);
      if (unitPrice === null) throw new Error(this.inventory.message('ZINV-REQ-005', '{name}: enter the price of one, or your best estimate.', { name: line.name }));
      return { qty, unitPrice, itemId: edit.itemId };
    });
    await this.inventory.call('saveOrder', { poId: order.id, storeId: this.storeId(), expectedAt: this.expectedAt(), note: this.note(), lines });
  }

  protected save(): Promise<void> {
    return this.run(async () => {
      await this.send();
      this.toast.success(this.i18n.t('Saved.'));
    });
  }
  protected issue(): Promise<void> {
    return this.run(async () => {
      if (this.touched()) await this.send();
      const { number } = await this.inventory.call<{ number: string }>('issueOrder', { poId: this.order()!.id });
      this.toast.success(this.i18n.t('Issued as {number}. Download the PDF and send it to the supplier.', { number }));
    });
  }
  protected finish(op: string): Promise<void> {
    const { id, status, requestId } = this.order()!;
    if (status !== 'draft' && !this.reason().trim()) {
      this.error.set(this.inventory.message('ZINV-PO-005', 'Write the reason.'));
      return Promise.resolve();
    }
    return this.run(async () => {
      await this.inventory.call(op, { poId: id, reason: this.reason() });
      this.toast.success(this.i18n.t('Saved.'));
      if (status === 'draft') void this.router.navigate([this.base(), 'requests', requestId], { replaceUrl: true });
    }, status !== 'draft');
  }

  private async run(work: () => Promise<void>, again = true): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      if (again) await this.load(this.order()!.id);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  // ---------------------------------------------------------- the PDF, tags, photo

  protected async download(language: 'en' | 'fr'): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const branding = await this.branding.loadBranding(this.inventory.organizationId()).catch(() => null);
      const { orderPdf } = await import('./order-pdf');
      const pdf = await orderPdf(this.order()!, language, { color: accentPreset(branding?.accent).base, logo: branding?.logoPath ? await this.logo(branding.logoPath) : null });
      pdf.save(`${this.order()!.number}.pdf`);
    } catch (error) {
      console.error('[Inventory] The order could not be made as a PDF.', error);
      this.error.set(this.inventory.message('ZINV-PO-002', 'The PDF could not be made. Check your connection and try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  /** As a PNG, whatever kind of picture was uploaded. The order is fine without it. */
  private async logo(path: string): Promise<LabelLogo | null> {
    try {
      const picture = await createImageBitmap(await getBlob(ref(firebaseStorage, path)));
      const scale = Math.min(1, 600 / Math.max(picture.width, picture.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(picture.width * scale);
      canvas.height = Math.round(picture.height * scale);
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
      return { data: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
    } catch {
      return null;
    }
  }

  protected tags(receipt: Receipt) {
    return receipt.lines.flatMap((line) => line.items).filter((item) => item.tag);
  }
  protected print(receipt: Receipt): void {
    void this.dialogs.print(this.tags(receipt), 'new');
  }
  protected async photo(receipt: Receipt): Promise<void> {
    if (this.shown()[receipt.id]) return;
    try {
      const address = await this.inventory.photo(receipt.photoPath);
      this.shown.update((all) => ({ ...all, [receipt.id]: address }));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }
}
