import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { InventoryBar } from '../inventory-bar.service';
import { CURRENCIES, money, todayText } from '../inventory-model';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService, requestId } from '../inventory.service';
import { StockUnit, readQuantity } from '../stock/stock-model';
import { StockService } from '../stock/stock.service';
import { CatalogueFindComponent } from './catalogue-find.component';
import { CatalogueChoice, MAX_LINES, Supplier, countedIn, lineTotal, quantityToOrder, readPrice, sumMoney } from './purchase-model';
import { PurchaseService } from './purchase.service';

interface Line {
  itemId: string;
  name: string;
  unit: StockUnit;
  per: number | null;
  perName: string;
  qty: string;
  price: string;
  supplierId: string;
}
interface Form {
  id: string;
  lines: Line[];
  storeId: string;
  reason: string;
  neededBy: string;
  currency: string;
}

const emptyLine = (): Line => ({ itemId: '', name: '', unit: 'unit', per: null, perName: '', qty: '1', price: '', supplierId: '' });

/** Asks for something to be bought: what, how many, about how much, for where and why. Kept on the device until it is sent. */
@Component({
  selector: 'app-purchase-request-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, CatalogueFindComponent],
  template: `
    <a [routerLink]="[base(), 'requests']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'All requests' | t }}</a>
    @if (loading()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else {
      <form class="mt-3 grid grid-cols-1 gap-3" (ngSubmit)="save(true)" data-testid="request-form">
        <h2 class="m-0 text-lg font-semibold text-navy">{{ (existing() ? 'Change the request' : 'New purchase request') | t }}</h2>
        @for (line of form().lines; track $index; let index = $index) {
          <section class="card grid grid-cols-2 gap-2 p-3 sm:grid-cols-4" data-testid="request-line">
            <div class="col-span-2 flex items-start gap-2 sm:col-span-4">
              <app-catalogue-find class="min-w-0 flex-1" [value]="line.name" (valueChange)="rename(index, $event)" [search]="inventory.isStaff()" (picked)="pick(index, $event)" />
              @if (form().lines.length > 1) { <button type="button" class="rounded-md p-2 text-slate-500 hover:bg-slate-100" (click)="remove(index)" [attr.aria-label]="'Remove' | t"><mat-icon>close</mat-icon></button> }
            </div>
            <label class="field">{{ (line.unit === 'kg' && !line.per ? 'Quantity (kg)' : 'Quantity') | t }}
              <input [name]="'qty' + index" inputmode="decimal" autocomplete="off" [ngModel]="line.qty" (ngModelChange)="edit(index, { qty: $event })" data-testid="request-qty" />
              @if (line.per) { <span class="hint">{{ line.perName || ('carton' | t) }} × {{ line.per }}{{ kilos(line) }}</span> }
            </label>
            <label class="field">{{ (line.per ? 'Price of one pack' : 'Price of one, or your best estimate') | t }}
              <input [name]="'price' + index" inputmode="decimal" autocomplete="off" [ngModel]="line.price" (ngModelChange)="edit(index, { price: $event })" data-testid="request-price" />
            </label>
            @if (inventory.isManager() && suppliers().length) {
              <label class="field">{{ 'Supplier (optional)' | t }}
                <select [name]="'supplier' + index" [ngModel]="line.supplierId" (ngModelChange)="setSupplier(index, $event)">
                  <option value="">{{ 'Choose later' | t }}</option>
                  @for (item of suppliers(); track item.id) { @if (item.active || item.id === line.supplierId) { <option [value]="item.id">{{ item.name }}</option> } }
                </select>
              </label>
            }
            <p class="col-span-2 m-0 self-end pb-2 text-right text-sm font-semibold sm:col-span-1 sm:col-start-4">{{ amountOf(line) }}</p>
          </section>
        }
        @if (form().lines.length < max) { <button type="button" class="btn justify-self-start" (click)="addLine()" data-testid="request-add-line"><mat-icon>add</mat-icon>{{ 'Add a line' | t }}</button> }

        <section class="card grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
          @if (inventory.isStaff()) {
            <label class="field">{{ 'For which location' | t }}
              <select name="place" [ngModel]="form().storeId" (ngModelChange)="set({ storeId: $event })" data-testid="request-place">
                <option value="">{{ 'Not decided yet' | t }}</option>
                @for (item of inventory.locations(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
              </select>
            </label>
            <label class="field">{{ 'Currency' | t }}
              <select name="currency" [ngModel]="form().currency" (ngModelChange)="set({ currency: $event })">
                @for (item of currencies; track item) { <option translate="no" [value]="item">{{ item === 'XAF' ? 'FCFA (XAF)' : item }}</option> }
              </select>
            </label>
          }
          @if (!inventory.isStaff()) { <p class="hint m-0 sm:col-span-2">{{ 'Write prices in the usual currency of the organization.' | t }}</p> }
          <label class="field">{{ 'Needed by (optional)' | t }}<input name="needed" type="date" [min]="day" [ngModel]="form().neededBy" (ngModelChange)="set({ neededBy: $event })" /></label>
          <label class="field sm:col-span-2">{{ 'Why it is needed' | t }}<textarea name="reason" rows="2" maxlength="500" [ngModel]="form().reason" (ngModelChange)="set({ reason: $event })" data-testid="request-reason"></textarea></label>
        </section>

        @if (total() !== null) { <p class="m-0 text-right text-base font-semibold text-navy" data-testid="request-total">{{ 'Total: {amount}' | t: { amount: price(total()!) } }}</p> }
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <div class="sticky bottom-[var(--zb-app-nav-offset,0px)] z-10 -mx-2 flex flex-wrap gap-2 border-t border-slate-200 bg-white py-3 pl-2 pr-20 transition-[bottom] duration-300 motion-reduce:transition-none sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
          <button type="submit" class="btn btn-main flex-1 sm:flex-none" [disabled]="busy()" data-testid="request-send">{{ (busy() ? 'Sending…' : 'Send for approval') | t }}</button>
          <button type="button" class="btn" (click)="save(false)" [disabled]="busy()" data-testid="request-draft">{{ 'Save as draft' | t }}</button>
        </div>
      </form>
    }
  `,
  styles: [FIELD_STYLES],
})
export class PurchaseRequestFormComponent {
  protected readonly inventory = inject(InventoryService);
  private readonly purchases = inject(PurchaseService);
  private readonly stock = inject(StockService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  protected readonly max = MAX_LINES;
  protected readonly currencies = CURRENCIES;
  protected readonly day = todayText();
  protected readonly base = computed(() => `/partner/org/${this.inventory.organizationId()}/inventory`);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly existing = signal(false);
  protected readonly suppliers = signal<Supplier[]>([]);
  protected readonly form = signal<Form>(this.empty());
  private readonly key = `zb-purchase-request ${this.inventory.organizationId()} ${this.purchases.uid()}`;

  protected readonly total = computed(() => {
    const { lines, currency } = this.form();
    const totals = lines.map((line) => this.totalOf(line));
    return totals.some((value) => value === null) ? null : sumMoney(totals as number[], currency);
  });

  constructor() {
    inject(InventoryBar).use({});
    const route = inject(ActivatedRoute).snapshot;
    void this.start(route.paramMap.get('requestId') ?? '', route.queryParamMap.get('low') ?? '');
  }

  /** A member does not see the settings: the currency is then empty here, and the server takes the organization's. */
  private empty(): Form {
    return { id: requestId(), lines: [emptyLine()], storeId: '', reason: '', neededBy: '', currency: this.inventory.settings()?.currency ?? '' };
  }

  private async start(id: string, low: string): Promise<void> {
    try {
      if (this.inventory.isStaff()) await this.inventory.loadLists();
      if (this.inventory.isManager()) this.purchases.suppliers().then((list) => this.suppliers.set(list), () => undefined);
      if (id) {
        const request = await this.purchases.request(id);
        if (!request || request.requesterUid !== this.purchases.uid() || !['draft', 'changes_requested'].includes(request.status)) {
          void this.router.navigate([this.base(), 'requests', id], { replaceUrl: true });
          return;
        }
        this.existing.set(true);
        this.form.set({
          id, storeId: request.storeId, reason: request.reason, neededBy: request.neededBy, currency: request.currency,
          lines: request.lines.map((line) => ({ itemId: line.itemId, name: line.name, unit: line.unit, per: line.per, perName: line.perName, qty: String(line.qty), price: String(line.unitPrice), supplierId: line.supplierId })),
        });
      } else if (low && this.inventory.isStaff()) this.form.set(await this.whatIsLow(low));
      else {
        const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null') as Form | null;
        if (saved?.lines?.length) {
          this.form.set(saved);
          this.toast.info(this.i18n.t('Your unfinished request is back.'));
        }
      }
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  /** One line for each product that is low at a location, with the quantity that fills it up again. */
  private async whatIsLow(storeId: string): Promise<Form> {
    const products = (await this.stock.low(storeId)).filter((product) => product.itemId).slice(0, MAX_LINES);
    const choices = new Map((await this.purchases.choices(products.map((product) => product.itemId))).map((choice) => [choice.itemId, choice]));
    const lines = products.flatMap((product): Line[] => {
      const choice = choices.get(product.itemId);
      return choice ? [{ ...this.lineOf(choice), qty: String(quantityToOrder(product, choice.per, choice.unit)) }] : [];
    });
    return { ...this.empty(), storeId, ...(lines.length ? { lines } : {}) };
  }

  private lineOf(choice: CatalogueChoice): Line {
    const own = this.form().currency === this.inventory.settings()?.currency;
    return { itemId: choice.itemId, name: choice.name, unit: choice.unit, per: choice.per, perName: choice.perName, qty: '1', price: own && choice.price ? String(choice.price) : '', supplierId: this.inventory.isManager() ? choice.usualSupplierId : '' };
  }

  protected set(patch: Partial<Form>): void {
    this.form.update((form) => ({ ...form, ...patch }));
    if (this.existing()) return;
    try {
      localStorage.setItem(this.key, JSON.stringify(this.form()));
    } catch {
      // Not kept: the form lasts until the page closes.
    }
  }
  protected edit(index: number, patch: Partial<Line>): void {
    this.set({ lines: this.form().lines.map((line, at) => (at === index ? { ...line, ...patch } : line)) });
  }
  protected addLine(): void {
    this.set({ lines: [...this.form().lines, emptyLine()] });
  }
  protected remove(index: number): void {
    this.set({ lines: this.form().lines.filter((_, at) => at !== index) });
  }

  /** Another name is another thing: the line no longer means the catalogue entry chosen before. */
  protected rename(index: number, name: string): void {
    const line = this.form().lines[index];
    if (name === line.name) return;
    this.edit(index, line.itemId ? { ...emptyLine(), name, qty: line.qty, price: line.price, supplierId: line.supplierId } : { name });
  }

  protected async pick(index: number, choice: CatalogueChoice): Promise<void> {
    const qty = this.form().lines[index].qty || '1';
    this.edit(index, { ...this.lineOf(choice), qty });
    if (choice.usualSupplierId && this.inventory.isManager()) await this.setSupplier(index, choice.usualSupplierId);
  }

  /** The supplier's own price, when there is one in the currency of the request. */
  protected async setSupplier(index: number, supplierId: string): Promise<void> {
    this.edit(index, { supplierId });
    const { itemId } = this.form().lines[index];
    if (!supplierId || !itemId) return;
    const price = await this.purchases.price(supplierId, itemId).catch(() => null);
    const line = this.form().lines[index];
    if (price && price.currency === this.form().currency && line?.itemId === itemId && line.supplierId === supplierId) this.edit(index, { price: String(price.unitPrice) });
  }

  private totalOf(line: Line): number | null {
    const qty = readQuantity(line.qty, countedIn(line));
    const unitPrice = readPrice(line.price);
    return qty === null || unitPrice === null ? null : lineTotal(qty, unitPrice, this.form().currency);
  }
  /** The unit after the size of a pack, for goods sold by weight. */
  protected kilos(line: Line): string {
    return line.unit === 'kg' ? ' kg' : '';
  }
  protected amountOf(line: Line): string {
    const total = this.totalOf(line);
    return total === null ? '' : this.price(total);
  }
  protected price(value: number): string {
    return money(value, this.form().currency, this.i18n.language()).trim();
  }

  protected async save(submit: boolean): Promise<void> {
    if (this.busy()) return;
    const { id, lines, ...rest } = this.form();
    this.error.set('');
    const ready: Record<string, unknown>[] = [];
    for (const line of lines) {
      if (line.name.trim().length < 2) return this.error.set(this.inventory.message('ZINV-REQ-005', 'Say what each line is.'));
      const qty = readQuantity(line.qty, countedIn(line));
      if (qty === null) return this.error.set(this.inventory.message('ZINV-STK-004', countedIn(line) === 'unit' ? '{name}: enter a whole quantity above zero.' : '{name}: enter a quantity above zero.', { name: line.name }));
      const unitPrice = readPrice(line.price);
      if (unitPrice === null) return this.error.set(this.inventory.message('ZINV-REQ-005', '{name}: enter the price of one, or your best estimate.', { name: line.name }));
      ready.push({ itemId: line.itemId, name: line.name, qty, unitPrice, supplierId: line.supplierId });
    }
    this.busy.set(true);
    try {
      const { number } = await this.inventory.call<{ number: string }>('saveRequest', { requestId: id, submit, request: { ...rest, lines: ready } });
      localStorage.removeItem(this.key);
      this.toast.success(submit ? this.i18n.t('Sent for approval as {number}.', { number }) : this.i18n.t('Saved.'));
      void this.router.navigate([this.base(), 'requests', id], { replaceUrl: true });
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
