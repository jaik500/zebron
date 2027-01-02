import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { todayText } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryFailure, InventoryService, requestId } from '../inventory.service';
import { shrinkPhoto } from '../photo';
import { quantity, readQuantity } from '../stock/stock-model';
import { OrderLine, PurchaseOrder, ReceivedItem, countedIn, stillToCome } from './purchase-model';
import { PurchaseService } from './purchase.service';

interface Row {
  index: number;
  qty: string;
  batchNo: string;
  expiry: string;
  serials: string;
  typeId: string;
}
/** Kept on this device until it is saved. */
interface Draft {
  requestId: string;
  rows: Row[];
  arrivedOn: string;
  note: string;
}

/** A delivery, whole or in part: how many of each line, batches, serial numbers and the delivery note. */
@Component({
  selector: 'app-receive-order',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[base(), 'orders', poId]" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ order()?.number || ('Purchase order' | t) }}</a>
    @if (!inventory.isManager()) {
      <p class="card m-0 mt-3 p-4 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else if (result(); as r) {
      <section class="card mt-3 p-5 text-center" data-testid="receive-done">
        <mat-icon class="!h-10 !w-10 !text-[40px] !text-emerald-700" aria-hidden="true">task_alt</mat-icon>
        <h2 class="m-0 mt-1 text-lg font-semibold text-navy">{{ 'Delivery saved as {number}' | t: { number: r.number } }}</h2>
        <p class="m-0 mt-1 text-sm text-slate-600">{{ (r.status === 'received' ? 'Everything on the order has arrived.' : 'The rest of the order is still to come.') | t }}</p>
        @if (tagged().length) { <p class="m-0 mt-2 text-sm">{{ (tagged().length === 1 ? 'The new item has the tag {first}' : '{count} new items have a tag: {first} to {last}') | t: { count: tagged().length, first: tagged()[0].tag, last: tagged()[tagged().length - 1].tag } }}</p> }
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          @if (tagged().length) { <button type="button" class="btn btn-main" (click)="print()" data-testid="receive-print"><mat-icon>qr_code_2</mat-icon>{{ 'Print tags for this delivery' | t }}</button> }
          <a class="btn" [routerLink]="[base(), 'orders', poId]">{{ 'Back to the order' | t }}</a>
        </div>
      </section>
    } @else if (order(); as o) {
      <form class="mt-3 grid grid-cols-1 gap-3" (ngSubmit)="save()" data-testid="receive-form">
        <p class="m-0 text-sm text-slate-600"><strong class="text-navy">{{ o.supplier.name }}</strong> → {{ o.storeName }}. {{ 'Count what arrived. Write 0 for what did not come: it stays on the order.' | t }}</p>
        @for (row of draft().rows; track $index; let at = $index) {
          @let line = o.lines[row.index];
          <section class="card grid grid-cols-2 gap-2 p-3" data-testid="receive-line">
            <p class="col-span-2 m-0 text-sm"><strong class="break-words text-navy">{{ line.name }}</strong><span class="block text-xs text-slate-500">{{ 'Still to come: {qty} of {total}' | t: { qty: amount(left(line), line), total: amount(line.qty, line) } }}@if (line.per) { · {{ line.perName || ('carton' | t) }} × {{ line.per }} }</span></p>
            <label class="field">{{ (countedIn(line) === 'kg' ? 'Arrived (kg)' : 'Arrived') | t }}<input [name]="'qty' + at" inputmode="decimal" autocomplete="off" [ngModel]="row.qty" (ngModelChange)="edit(at, { qty: $event })" data-testid="receive-qty" /></label>
            @if (line.kind === 'stock') {
              <label class="field">{{ 'Expiry date (optional)' | t }}<input [name]="'expiry' + at" type="date" [ngModel]="row.expiry" (ngModelChange)="edit(at, { expiry: $event })" /></label>
              <label class="field">{{ 'Batch number (optional)' | t }}<input [name]="'batch' + at" maxlength="40" [ngModel]="row.batchNo" (ngModelChange)="edit(at, { batchNo: $event })" data-testid="receive-batch" /></label>
              <button type="button" class="btn btn-small self-end justify-self-start" (click)="another(at)"><mat-icon>add</mat-icon>{{ 'Another batch' | t }}</button>
            }
            @if (line.kind === 'other') {
              <label class="field">{{ 'Register as' | t }}
                <select [name]="'type' + at" [ngModel]="row.typeId" (ngModelChange)="edit(at, { typeId: $event })" data-testid="receive-type">
                  <option value="">{{ 'Nothing, only note it' | t }}</option>
                  @for (type of types(); track type.id) { <option [value]="type.id">{{ inventory.label(type.name) }}</option> }
                </select>
              </label>
            }
            @if (line.kind === 'ci' || row.typeId) {
              <label class="field col-span-2">{{ 'Serial numbers, one on each line (optional)' | t }}<textarea [name]="'serials' + at" rows="2" autocapitalize="characters" [ngModel]="row.serials" (ngModelChange)="edit(at, { serials: $event })" data-testid="receive-serials"></textarea><span class="hint">{{ 'Each piece of equipment gets its own tag when you save.' | t }}</span></label>
            }
          </section>
        }
        <section class="card grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
          <label class="field">{{ 'Arrived on' | t }}<input name="arrived" type="date" [min]="o.issuedOn" [max]="o.issuedOn > day ? o.issuedOn : day" [ngModel]="draft().arrivedOn" (ngModelChange)="set({ arrivedOn: $event })" /></label>
          <label class="field">{{ 'Note (optional)' | t }}<input name="note" maxlength="500" [ngModel]="draft().note" (ngModelChange)="set({ note: $event })" /></label>
          <div class="sm:col-span-2">
            <label class="btn cursor-pointer"><mat-icon>photo_camera</mat-icon>{{ (photo() ? 'Take another photo' : 'Photo of the delivery note (optional)') | t }}<input type="file" accept="image/*" capture="environment" class="sr-only" (change)="take($event)" /></label>
            @if (photo()) { <img [src]="photo()" class="mt-2 max-h-48 rounded-xl" [alt]="'Delivery note' | t" /> }
          </div>
        </section>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <div class="sticky bottom-[var(--zb-app-nav-offset,0px)] z-10 -mx-2 flex flex-wrap gap-2 border-t border-slate-200 bg-white py-3 pl-2 pr-20 transition-[bottom] duration-300 motion-reduce:transition-none sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
          <button type="submit" class="btn btn-main flex-1 sm:flex-none" [disabled]="busy()" data-testid="receive-save">{{ (busy() ? 'Saving…' : 'Save the delivery') | t }}</button>
          @if (more()) { <button type="button" class="btn btn-risk" (click)="save(true)" [disabled]="busy()" data-testid="receive-more">{{ 'Yes, more arrived' | t }}</button> }
        </div>
      </form>
    } @else if (error()) {
      <p class="card error mt-3 p-4" role="alert">{{ error() }}</p>
    } @else {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class ReceiveOrderComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly i18n = inject(I18nService);

  protected readonly poId = inject(ActivatedRoute).snapshot.paramMap.get('poId') ?? '';
  protected readonly day = todayText();
  protected readonly countedIn = countedIn;
  protected readonly left = stillToCome;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly order = signal<PurchaseOrder | null>(null);
  protected readonly draft = signal<Draft>({ requestId: requestId(), rows: [], arrivedOn: this.day, note: '' });
  protected readonly photo = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** The server asked whether more than ordered really arrived. */
  protected readonly more = signal(false);
  protected readonly result = signal<{ number: string; status: string; items: ReceivedItem[] } | null>(null);
  protected readonly tagged = computed(() => (this.result()?.items ?? []).filter((item) => item.tag));
  protected readonly types = computed(() => this.inventory.types().filter((type) => type.active && type.class === 'equipment'));
  private readonly key = `zb-receive ${this.inventory.organizationId()} ${this.poId}`;

  constructor() {
    inject(InventoryBar).use({});
    if (this.inventory.isManager()) void this.load();
  }

  private async load(): Promise<void> {
    try {
      const order = await this.purchases.order(this.poId);
      if (!order || !['issued', 'partly_received'].includes(order.status)) return this.error.set(this.i18n.t('Nothing more can be received on this order.'));
      if (order.lines.some((line) => line.kind === 'other')) await this.inventory.loadLists();
      const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null') as Draft | null;
      if (saved?.rows?.length && saved.rows.every((row) => order.lines[row.index])) this.draft.set(saved);
      else {
        const waiting = order.lines.flatMap((line, index) => (stillToCome(line) > 0 ? [this.rowOf(index, String(stillToCome(line)))] : []));
        this.draft.update((draft) => ({ ...draft, rows: waiting }));
      }
      // Where the shop is, it can already be tomorrow: never suggest a day before the order.
      this.draft.update((draft) => ({ ...draft, arrivedOn: draft.arrivedOn < order.issuedOn ? order.issuedOn : draft.arrivedOn }));
      this.order.set(order);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  private rowOf(index: number, qty: string): Row {
    return { index, qty, batchNo: '', expiry: '', serials: '', typeId: '' };
  }

  protected set(patch: Partial<Draft>): void {
    this.draft.update((draft) => ({ ...draft, ...patch }));
    this.more.set(false);
    try {
      localStorage.setItem(this.key, JSON.stringify(this.draft()));
    } catch {
      // Not kept: the page itself still has it.
    }
  }
  protected edit(at: number, patch: Partial<Row>): void {
    this.set({ rows: this.draft().rows.map((row, index) => (index === at ? { ...row, ...patch } : row)) });
  }
  protected another(at: number): void {
    const rows = [...this.draft().rows];
    rows.splice(at + 1, 0, this.rowOf(rows[at].index, ''));
    this.set({ rows });
  }
  protected amount(value: number, line: OrderLine): string {
    return quantity(value, countedIn(line), this.i18n.language());
  }

  protected async take(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    try {
      this.photo.set(await shrinkPhoto(file));
    } catch {
      this.error.set(this.i18n.t('This photo could not be read. Try another one.'));
    }
  }

  protected async save(confirmMore = false): Promise<void> {
    const order = this.order();
    if (this.busy() || !order) return;
    this.error.set('');
    const lines: Record<string, unknown>[] = [];
    for (const row of this.draft().rows) {
      const line = order.lines[row.index];
      const qty = row.qty.trim() ? readQuantity(row.qty, countedIn(line), true) : 0;
      if (qty === null) return this.error.set(this.inventory.message('ZINV-STK-004', '{name}: enter how many arrived, 0 if none.', { name: line.name }));
      if (!qty) continue;
      lines.push({ index: row.index, qty, batchNo: row.batchNo, expiry: row.expiry, typeId: row.typeId, serials: row.serials.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean) });
    }
    if (!lines.length) return this.error.set(this.inventory.message('ZINV-RCV-002', 'Enter what arrived.'));
    // Kept first: a phone that stops now sends the same delivery again, not a second one.
    this.set({});
    const { requestId, arrivedOn, note } = this.draft();
    this.busy.set(true);
    try {
      this.result.set(await this.inventory.call('receiveOrder', { requestId, poId: order.id, lines, arrivedOn, note, photo: this.photo(), confirmMore }));
      localStorage.removeItem(this.key);
    } catch (error) {
      this.more.set(error instanceof InventoryFailure && error.id === 'ZINV-RCV-001');
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected print(): void {
    void this.dialogs.print(this.tagged(), 'new');
  }
}
