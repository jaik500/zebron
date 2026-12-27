import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { InventoryDialogs } from '../inventory-dialogs.service';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { CameraViewComponent } from '../scan/camera-view.component';
import { ADJUST_REASONS, Batch, MAX_MOVE_LINES, MOVE_TITLES, MoveKindOfStock, STOCK_MOVES, StockItem, StockUnit, WHY_LABELS, allocate, quantity, readQuantity, Names, nameIn } from './stock-model';
import { StockService } from './stock.service';

type Kind = MoveKindOfStock | 'transfer';

interface Line {
  itemId: string;
  productId: string;
  name: string;
  unit: StockUnit;
  /** In stock at the location when it was added. */
  stock: number;
  tracksBatches: boolean;
  purchaseUnit: string;
  per: number | null;
  /** Quantity typed; in cartons when `cartons`. */
  qty: string;
  cartons: boolean;
  minus: boolean;
  unitCost: string;
  batchNo: string;
  expiry: string;
  batches: Batch[];
}

/** Kept on this device until it is saved, so a closed browser loses nothing. */
interface Draft {
  requestId: string;
  kind: Kind;
  storeId: string;
  toId: string;
  source: string;
  note: string;
  why: string;
  lines: Line[];
}

/** Receive, transfer, write off, take back or correct: scan or search the items, then save once. */
@Component({
  selector: 'app-stock-move',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, CameraViewComponent],
  template: `
    @if (!inventory.isManager()) {
      <p class="card m-0 p-4 text-sm">{{ 'Only managers, administrators and owners can do this.' | t }} <span translate="no">(ZINV-ACC-003)</span></p>
    } @else {
      <a [routerLink]="[base(), 'stock']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All stock' | t }}</a>
      <form class="mt-3 grid grid-cols-1 gap-3" (ngSubmit)="save()" data-testid="stock-move">
        <section class="card grid grid-cols-2 gap-3 p-3">
          <label class="field">{{ 'What happened' | t }}
            <select name="kind" [ngModel]="draft().kind" (ngModelChange)="set({ kind: $event })" data-testid="move-kind">
              @for (item of kinds; track item) { <option [value]="item">{{ titles[item] | t }}</option> }
            </select>
          </label>
          <label class="field">{{ (draft().kind === 'transfer' ? 'From' : 'Location') | t }}
            <select name="place" [ngModel]="draft().storeId" (ngModelChange)="setPlace($event)" data-testid="move-place">
              @for (item of inventory.locations(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
            </select>
          </label>
          @if (draft().kind === 'transfer') {
            <label class="field col-span-2">{{ 'To' | t }}
              <select name="to" [ngModel]="draft().toId" (ngModelChange)="set({ toId: $event })" required data-testid="move-to">
                <option value="">{{ 'Choose…' | t }}</option>
                @for (item of inventory.locations(); track item.id) { @if (item.id !== draft().storeId) { <option [value]="item.id">{{ item.name }}</option> } }
              </select>
            </label>
          }
          @if (draft().kind === 'received') {
            <label class="field col-span-2">{{ 'Supplier or delivery note (optional)' | t }}<input name="source" maxlength="120" [ngModel]="draft().source" (ngModelChange)="set({ source: $event })" /></label>
          }
          @if (draft().kind === 'adjusted') {
            <label class="field col-span-2">{{ 'Reason' | t }}
              <select name="why" [ngModel]="draft().why" (ngModelChange)="set({ why: $event })" data-testid="move-why">
                @for (item of reasons; track item) { <option [value]="item">{{ whys[item] | t }}</option> }
              </select>
            </label>
          }
        </section>

        <section class="card p-3">
          @if (camera()) {
            <app-camera-view (scanned)="read($event)" />
            <button type="button" class="btn mt-2 w-full" (click)="camera.set(false)"><mat-icon>videocam_off</mat-icon>{{ 'Close the camera' | t }}</button>
          }
          <div class="flex gap-2" [class.mt-2]="camera()">
            <input name="find" type="search" [ngModel]="find()" (ngModelChange)="typed($event)" (keydown.enter)="$event.preventDefault(); read(find())" autocomplete="off" [placeholder]="'Item name or code' | t" [attr.aria-label]="'Item name or code' | t"
              class="h-11 min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 text-sm" data-testid="move-find" />
            @if (!camera()) { <button type="button" class="btn !min-h-11 !px-3" (click)="camera.set(true)" [attr.aria-label]="'Scan with the camera' | t"><mat-icon>photo_camera</mat-icon></button> }
          </div>
          @if (matches().length) {
            <ul class="m-0 mt-2 list-none divide-y divide-slate-100 rounded-xl border border-slate-200 p-0 text-sm" data-testid="move-matches">
              @for (item of matches(); track item.id) { <li><button type="button" class="w-full px-3 py-2.5 text-left hover:bg-brand-faint" (click)="add(item)">{{ nameOf(item) }} <span class="text-xs text-slate-500">{{ item.barcodes[0] || item.internalCode }}</span></button></li> }
            </ul>
          }
          @if (unknown(); as code) {
            <p class="m-0 mt-2 flex flex-wrap items-center gap-2 text-sm"><span class="flex-1">{{ 'Nothing in the stock catalogue has this code: {code}' | t: { code: code } }}</span>
              <button type="button" class="btn btn-small" (click)="create(code)"><mat-icon>add</mat-icon>{{ 'New stock item' | t }}</button></p>
          }
          @if (message()) { <p class="error mt-2" role="alert">{{ message() }}</p> }
        </section>

        <!-- New lines go on top, so the fields are named after the item: with the index, two fields share a name for a moment and one shows the other's value. -->
        @for (line of draft().lines; track line.itemId; let index = $index) {
          <section class="card grid grid-cols-2 gap-2 p-3" data-testid="move-line">
            <div class="col-span-2 flex items-start gap-2">
              <p class="m-0 min-w-0 flex-1 text-sm"><strong class="text-navy">{{ line.name }}</strong><span class="block text-xs text-slate-500">{{ 'In stock here: {qty}' | t: { qty: amount(line.stock, line.unit) } }}</span></p>
              <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="remove(index)" [attr.aria-label]="'Remove' | t"><mat-icon>close</mat-icon></button>
            </div>
            <label class="field">{{ (line.unit === 'kg' ? 'Quantity (kg)' : 'Quantity') | t }}
              <span class="flex gap-1">
                @if (draft().kind === 'adjusted') {
                  <button type="button" class="btn !min-h-10 !px-3" (click)="edit(index, { minus: !line.minus })" [attr.aria-label]="(line.minus ? 'Take away' : 'Add') | t">{{ line.minus ? '−' : '+' }}</button>
                }
                <input [name]="'qty ' + line.itemId" inputmode="decimal" autocomplete="off" [ngModel]="line.qty" (ngModelChange)="edit(index, { qty: $event })" data-testid="move-qty" />
              </span>
            </label>
            @if (line.per && draft().kind === 'received') {
              <label class="field">{{ 'Counted in' | t }}
                <select [name]="'cartons ' + line.itemId" [ngModel]="line.cartons" (ngModelChange)="edit(index, { cartons: $event })">
                  <option [ngValue]="false">{{ (line.unit === 'kg' ? 'kilograms' : 'units') | t }}</option>
                  <option [ngValue]="true">{{ line.purchaseUnit || ('carton' | t) }} × {{ line.per }}</option>
                </select>
              </label>
            }
            @if (draft().kind === 'received') {
              <label class="field">{{ 'Cost of one (optional)' | t }}<input [name]="'cost ' + line.itemId" inputmode="decimal" autocomplete="off" [ngModel]="line.unitCost" (ngModelChange)="edit(index, { unitCost: $event })" /></label>
              @if (line.tracksBatches) {
                <label class="field">{{ 'Expiry date' | t }}<input [name]="'expiry ' + line.itemId" type="date" [ngModel]="line.expiry" (ngModelChange)="edit(index, { expiry: $event })" /></label>
                <label class="field">{{ 'Batch number (optional)' | t }}<input [name]="'batch ' + line.itemId" maxlength="40" [ngModel]="line.batchNo" (ngModelChange)="edit(index, { batchNo: $event })" /></label>
              }
            }
            @if (line.batches.length && (draft().kind === 'damaged' || (draft().kind === 'adjusted' && line.minus))) {
              <label class="field">{{ 'Batch' | t }}
                <select [name]="'from ' + line.itemId" [ngModel]="line.batchNo + '|' + line.expiry" (ngModelChange)="pickBatch(index, $event)">
                  <option value="|">{{ 'The first to expire' | t }}</option>
                  @for (batch of line.batches; track $index) { <option [value]="batch.no + '|' + batch.expiry">{{ batch.no }} {{ batch.expiry }} ({{ amount(batch.qty, line.unit) }})</option> }
                </select>
              </label>
            }
          </section>
        } @empty {
          <p class="m-0 p-4 text-center text-sm text-slate-600">{{ 'Scan an item or type its name to add it.' | t }}</p>
        }

        @if (draft().lines.length) {
          <label class="field">{{ (draft().kind === 'adjusted' && draft().why === 'other' ? 'Note' : 'Note (optional)') | t }}<input name="note" maxlength="300" [ngModel]="draft().note" (ngModelChange)="set({ note: $event })" /></label>
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <div class="sticky bottom-[var(--zb-app-nav-offset,0px)] z-10 -mx-2 flex flex-wrap gap-2 border-t border-slate-200 bg-white py-3 pl-2 pr-20 transition-[bottom] duration-300 motion-reduce:transition-none sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
            <button type="submit" class="btn btn-main flex-1 sm:flex-none" [disabled]="busy()" data-testid="move-save">{{ (busy() ? 'Saving…' : draft().kind === 'transfer' ? 'Send' : 'Save') | t }} ({{ draft().lines.length }})</button>
            <button type="button" class="btn" (click)="clear()" [disabled]="busy()">{{ 'Start again' | t }}</button>
          </div>
        }
      </form>
    }
  `,
  styles: [FIELD_STYLES],
})
export class StockMoveComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly stock = inject(StockService);
  private readonly dialogs = inject(InventoryDialogs);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  protected readonly kinds: Kind[] = ['received', 'transfer', 'damaged', 'returned', 'adjusted'];
  protected readonly titles = MOVE_TITLES;
  protected readonly reasons = ADJUST_REASONS;
  protected readonly whys = WHY_LABELS;
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly draft = signal<Draft>(this.empty());
  protected readonly camera = signal(false);
  protected readonly find = signal('');
  protected readonly matches = signal<StockItem[]>([]);
  protected readonly unknown = signal('');
  protected readonly message = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;
  private reading = false;
  private readonly key = `zb-stock-move ${this.inventory.organizationId()}`;

  constructor() {
    inject(InventoryBar).use({});
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    void this.start(inject(ActivatedRoute).snapshot.queryParamMap);
    // Codes from a USB or Bluetooth scanner.
    effect(() => {
      const scan = this.inventory.scanned();
      if (!scan) return;
      untracked(() => {
        this.inventory.scanned.set(null);
        void this.read(scan.code);
      });
    });
  }

  private empty(kind: Kind = 'received', storeId = ''): Draft {
    return { requestId: requestId(), kind, storeId, toId: '', source: '', note: '', why: 'correction', lines: [] };
  }

  private async start(asked: { get(name: string): string | null }): Promise<void> {
    if (!this.inventory.isManager()) return;
    try {
      await this.inventory.loadLists();
      const kind = [...STOCK_MOVES, 'transfer' as const].find((item) => item === asked.get('kind')) ?? 'received';
      const places = this.inventory.locations();
      const place = places.find((item) => item.id === (asked.get('place') || localStorage.getItem('zb-inventory-place')))?.id ?? places[0]?.id ?? '';
      const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null') as Draft | null;
      // Unfinished work of the same kind goes on where it stopped.
      if (saved?.lines.length && saved.kind === kind && places.some((item) => item.id === saved.storeId)) {
        this.draft.set(saved);
        this.toast.info(this.i18n.t('Your unfinished list is back.'));
      } else this.draft.set(this.empty(kind, place));
      const itemId = asked.get('item');
      const item = itemId && !this.draft().lines.some((line) => line.itemId === itemId) ? await this.stock.item(itemId) : null;
      if (item) await this.add(item);
    } catch (error) {
      this.message.set(this.inventory.explain(error));
    }
  }

  protected set(patch: Partial<Draft>): void {
    this.draft.update((draft) => ({ ...draft, ...patch }));
    try {
      localStorage.setItem(this.key, JSON.stringify(this.draft()));
    } catch {
      // Not kept: the list lasts until the page closes.
    }
  }

  /** The quantities in stock belong to a location: the lines are read again. */
  protected async setPlace(storeId: string): Promise<void> {
    const lines = this.draft().lines;
    this.set({ storeId, toId: '', lines: [] });
    for (const line of lines) {
      const item = await this.stock.item(line.itemId).catch(() => null);
      if (item) await this.add(item, line.qty);
    }
  }

  protected edit(index: number, patch: Partial<Line>): void {
    this.set({ lines: this.draft().lines.map((line, at) => (at === index ? { ...line, ...patch } : line)) });
  }
  protected remove(index: number): void {
    this.set({ lines: this.draft().lines.filter((_, at) => at !== index) });
  }
  protected pickBatch(index: number, value: string): void {
    const [batchNo, expiry] = value.split('|');
    this.edit(index, { batchNo, expiry });
  }
  protected clear(): void {
    localStorage.removeItem(this.key);
    this.draft.set(this.empty(this.draft().kind, this.draft().storeId));
    this.error.set('');
  }

  protected typed(value: string): void {
    this.find.set(value);
    this.unknown.set('');
    clearTimeout(this.timer);
    if (value.trim().length < 2) return this.matches.set([]);
    this.timer = setTimeout(() => {
      this.stock.items(value, null, 8).then(
        (page) => value === this.find() && this.matches.set(page.items.filter((item) => item.active)),
        (error) => this.message.set(this.inventory.explain(error)),
      );
    }, 400);
  }

  protected async read(code: string): Promise<void> {
    if (!code.trim() || this.reading) return;
    this.reading = true;
    this.message.set('');
    this.unknown.set('');
    try {
      const item = await this.stock.byCode(code);
      if (item) await this.add(item);
      else if (!this.matches().length) this.unknown.set(code.trim());
    } catch (error) {
      this.message.set(this.inventory.explain(error));
    } finally {
      this.reading = false;
    }
  }

  protected async create(code: string): Promise<void> {
    const itemId = await this.dialogs.stockItem({ barcode: /^\d{8,14}$/.test(code) ? code : '' });
    const item = itemId ? await this.stock.item(itemId) : null;
    if (item) await this.add(item);
  }

  protected async add(item: StockItem, qty = ''): Promise<void> {
    clearTimeout(this.timer);
    this.find.set('');
    this.matches.set([]);
    this.unknown.set('');
    const { storeId, lines, kind } = this.draft();
    // Scanned again: one more of the same.
    const same = lines.findIndex((line) => line.itemId === item.id);
    if (same >= 0) {
      const before = readQuantity(lines[same].qty, item.unit, true) ?? 0;
      if (item.unit === 'unit') this.edit(same, { qty: String(before + 1) });
      return;
    }
    if (lines.length >= MAX_MOVE_LINES) {
      this.message.set(this.i18n.t('At most {max} lines at a time. Save these first.', { max: MAX_MOVE_LINES }));
      return;
    }
    const product = item.stocked[storeId] ? await this.stock.product(storeId, item.stocked[storeId]) : null;
    // Added meanwhile (two quick scans): an item has one line only.
    if (this.draft().lines.some((line) => line.itemId === item.id)) return this.add(item, qty);
    if (!product && kind !== 'received') {
      this.message.set(this.inventory.message('ZINV-STK-001', '“{name}” is not stocked at this location.', { name: this.nameOf(item) }));
      return;
    }
    this.set({
      lines: [
        { itemId: item.id, productId: product?.id ?? '', name: this.nameOf(item), unit: item.unit, stock: product?.stock ?? 0, tracksBatches: item.tracksBatches, purchaseUnit: item.purchaseUnit, per: item.perPurchaseUnit, qty: qty || (item.unit === 'unit' ? '1' : ''), cartons: false, minus: true, unitCost: '', batchNo: '', expiry: '', batches: allocate(product?.batches ?? [], product?.stock ?? 0) },
        ...this.draft().lines,
      ],
    });
  }

  protected nameOf(item: Names): string {
    return nameIn(item, this.i18n.language());
  }
  protected amount(value: number, unit: StockUnit): string {
    return quantity(value, unit, this.i18n.language());
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    const draft = this.draft();
    this.error.set('');
    if (draft.kind === 'transfer' && !draft.toId) return this.error.set(this.i18n.t('Choose where the stock goes.'));
    const lines: Record<string, unknown>[] = [];
    for (const line of draft.lines) {
      const cartons = line.cartons && line.per && draft.kind === 'received';
      const typed = readQuantity(line.qty, cartons ? 'kg' : line.unit);
      const qty = typed === null ? null : readQuantity(cartons ? typed * (line.per ?? 1) : typed, line.unit);
      if (qty === null) return this.error.set(this.inventory.message('ZINV-STK-004', line.unit === 'unit' ? '{name}: enter a whole quantity above zero.' : '{name}: enter a quantity above zero.', { name: line.name }));
      const cost = line.unitCost.trim() ? readQuantity(line.unitCost, 'kg', true) : null;
      const named = draft.kind === 'received' || draft.kind === 'damaged' || (draft.kind === 'adjusted' && line.minus);
      lines.push({ productId: line.productId, itemId: line.itemId, qty: draft.kind === 'adjusted' && line.minus ? -qty : qty, unitCost: draft.kind === 'received' ? cost : null, batchNo: named ? line.batchNo : '', expiry: named ? line.expiry : '' });
    }
    this.busy.set(true);
    try {
      if (draft.kind === 'transfer') {
        const { number } = await this.inventory.call<{ number: string }>('sendTransfer', { requestId: draft.requestId, fromId: draft.storeId, toId: draft.toId, lines, note: draft.note });
        this.toast.success(this.i18n.t('Sent as {number}. Receive it at the other location when it arrives.', { number }));
      } else {
        await this.inventory.call('stockMove', { requestId: draft.requestId, kind: draft.kind, storeId: draft.storeId, lines, note: draft.note, source: draft.source, why: draft.why });
        this.toast.success(this.i18n.t('Saved.'));
      }
      localStorage.removeItem(this.key);
      const only = draft.lines.length === 1 ? draft.lines[0].itemId : '';
      void this.router.navigate(draft.kind === 'transfer' ? [this.base(), 'transfers'] : only ? [this.base(), 'stock', 'item', only] : [this.base(), 'stock'], { queryParams: draft.kind === 'transfer' ? {} : { place: draft.storeId } });
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
