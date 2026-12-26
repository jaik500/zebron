import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';
import { QueryDocumentSnapshot } from 'firebase/firestore';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { PILLS, TRANSFER_LABELS, Transfer, TransferLine, quantity, readQuantity } from './stock-model';
import { StockService } from './stock.service';

/** Transfers between locations: what is on the way, receiving it, and what was missing. */
@Component({
  selector: 'app-transfers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="card error mb-3 p-4" role="alert">{{ error() }}</p> }
    @if (list() === null) {
      <div class="h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else {
      <ul class="m-0 grid list-none grid-cols-1 gap-2 p-0" data-testid="transfers">
        @for (item of list(); track item.id) {
          <li class="card overflow-hidden">
            <button type="button" class="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm hover:bg-brand-faint" (click)="toggle(item)" [attr.aria-expanded]="open() === item.id">
              <span class="min-w-0 flex-1"><strong class="text-navy">{{ item.number }}</strong> · {{ item.fromName }} → {{ item.toName }}
                <span class="block text-xs text-slate-500">{{ '{count} items' | t: { count: item.lines.length } }} · {{ item.sentAt | date: 'short' }} · {{ item.sentByName }}</span>
              </span>
              <span class="pill" [class]="pills[item.status]" data-testid="transfer-status">{{ labels[item.status] | t }}</span>
            </button>
            @if (open() === item.id) {
              <div class="border-t border-slate-100 p-3 text-sm">
                @if (item.note) { <p class="m-0 mb-2 text-slate-600">{{ item.note }}</p> }
                <ul class="m-0 list-none divide-y divide-slate-100 p-0">
                  @for (line of item.lines; track line.productId; let index = $index) {
                    <li class="flex items-center gap-2 py-2">
                      <span class="min-w-0 flex-1">{{ line.name }}<span class="block text-xs text-slate-500">{{ 'Sent: {qty}' | t: { qty: amount(line.qty, line) } }}</span></span>
                      @if (item.status === 'sent' && inventory.isManager()) {
                        <label class="field w-28">{{ 'Arrived' | t }}<input inputmode="decimal" [ngModel]="received[index]" (ngModelChange)="received[index] = $event" data-testid="transfer-received" /></label>
                      } @else if (line.received !== null) {
                        <strong [class.text-red-700]="line.received < line.qty">{{ amount(line.received, line) }}</strong>
                      }
                    </li>
                  }
                </ul>
                @if (item.status === 'sent' && inventory.isManager()) {
                  <p class="hint m-0 mt-1">{{ 'Count what arrived. If something is missing, write the smaller quantity; the difference stays on this transfer.' | t }}</p>
                  <label class="field mt-2">{{ 'Note (optional)' | t }}<input maxlength="300" [(ngModel)]="note" /></label>
                  <div class="mt-3 grid grid-cols-2 gap-2 sm:flex">
                    <button type="button" class="btn btn-main" (click)="receive(item)" [disabled]="busy()" data-testid="transfer-receive">{{ 'Receive' | t }}</button>
                    @if (asking() === item.id) {
                      <button type="button" class="btn btn-risk" (click)="cancel(item)" [disabled]="busy()">{{ 'Yes, take it back' | t }}</button>
                    } @else {
                      <button type="button" class="btn" (click)="asking.set(item.id)" [disabled]="busy()">{{ 'Cancel the transfer' | t }}</button>
                    }
                  </div>
                  @if (asking() === item.id) { <p class="m-0 mt-2 text-sm">{{ 'The goods go back into the stock of {place}.' | t: { place: item.fromName } }}</p> }
                }
                @if (item.receivedAt) {
                  <p class="m-0 mt-2 text-xs text-slate-500">{{ 'Received on {date} by {name}' | t: { date: (item.receivedAt | date: 'short') || '', name: item.receivedByName } }}@if (item.receivedNote) { · {{ item.receivedNote }} }</p>
                }
              </div>
            }
          </li>
        } @empty {
          <li class="card border-dashed p-8 text-center text-sm text-slate-600">{{ 'No transfers yet. Choose “Send to another location” in the menu.' | t }}</li>
        }
      </ul>
      @if (last()) { <div class="mt-4 text-center"><button type="button" class="btn" (click)="load(true)">{{ 'Show more' | t }}</button></div> }
    }
  `,
  styles: [FIELD_STYLES],
})
export class TransfersComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly stock = inject(StockService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  protected readonly labels = TRANSFER_LABELS;
  protected readonly pills = PILLS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly list = signal<Transfer[] | null>(null);
  protected readonly last = signal<QueryDocumentSnapshot | null>(null);
  protected readonly open = signal('');
  protected readonly asking = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected received: string[] = [];
  protected note = '';

  constructor() {
    inject(InventoryBar).use({
      items: this.inventory.isManager()
        ? [{ label: 'Send to another location', icon: 'local_shipping', run: () => void this.router.navigate([this.base(), 'stock', 'move'], { queryParams: { kind: 'transfer' } }), id: 'transfer-new' }]
        : [],
    });
    void this.load();
  }

  protected async load(next = false): Promise<void> {
    try {
      const page = await this.stock.transfers(next ? this.last() : null);
      this.list.update((list) => (next ? [...(list ?? []), ...page.items] : page.items));
      this.last.set(page.last);
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    }
  }

  protected toggle(item: Transfer): void {
    this.asking.set('');
    this.note = '';
    this.received = item.lines.map((line) => String(line.qty));
    this.open.set(this.open() === item.id ? '' : item.id);
  }

  protected amount(value: number, line: TransferLine): string {
    return quantity(value, line.unit, this.i18n.language());
  }

  protected async receive(item: Transfer): Promise<void> {
    const received = item.lines.map((line, index) => readQuantity(this.received[index], line.unit, true));
    const wrong = received.findIndex((qty) => qty === null);
    if (wrong >= 0) return this.error.set(this.inventory.message('ZINV-STK-004', '{name}: enter how many arrived, 0 if none.', { name: item.lines[wrong].name }));
    await this.run(() => this.inventory.call('receiveTransfer', { transferId: item.id, received, note: this.note }));
  }

  protected cancel(item: Transfer): Promise<void> {
    return this.run(() => this.inventory.call('cancelTransfer', { transferId: item.id, note: this.note }));
  }

  private async run(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      this.toast.success(this.i18n.t('Saved.'));
      this.open.set('');
      await this.load();
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
