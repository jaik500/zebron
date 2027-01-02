import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import type { Hours } from '../shop-hours';
import { Area, ShopSettings, TillProduct, WEEKDAYS, money, nameOf, shopLink } from '../shop-model';
import { ShopOrdersService } from '../shop-orders.service';
import { qrPicture } from './shop-qr';

const MAX_PRODUCTS = 300;
const SHOWN = 60;
const WHY: Record<string, string> = { weight: 'Sold by weight: not online at first', price: 'No price', kind: 'Alcohol, tobacco or medicine: not online' };

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const fresh = (name: string) => ({
  receive: false, paused: false, name, phone: '', district: '', city: '', pickup: true,
  hours: WEEKDAYS.map((_, day) => (day < 6 ? { from: '08:00', to: '20:00' } : null)) as Hours,
  areas: [] as Area[], products: [] as string[],
});

/** The manager's settings of one store (drawing 6), and the link and QR code of its page. */
@Component({
  selector: 'app-shop-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    @if (settings(); as saved) {
      <section class="card" data-testid="share-shop">
        <h2>{{ 'Your shop’s link' | t }}</h2>
        <p class="break-all font-semibold text-brand">{{ link() }}</p>
        @if (!saved.receive) { <p class="text-amber-900">{{ 'The link works once you receive orders.' | t }}</p> }
        <div class="flex flex-wrap gap-2">
          <a class="button" [href]="link()" target="_blank" rel="noopener">{{ 'Open my page' | t }}</a>
          <button type="button" class="button" (click)="copy()">{{ 'Copy the link' | t }}</button>
          <a class="button" [href]="whatsapp()" target="_blank" rel="noopener">{{ 'Share on WhatsApp' | t }}</a>
          @if (!qr()) { <button type="button" class="button" (click)="drawQr()" data-testid="qr-button">{{ 'QR code to print' | t }}</button> }
        </div>
        @if (qr()) {
          <img [src]="qr()" [alt]="'QR code of your shop’s page' | t" class="w-48 rounded-xl border border-slate-200" />
          <a class="button" [href]="qr()" [download]="saved.address + '.png'">{{ 'Save the picture' | t }}</a>
        }
      </section>
    }

    <form (ngSubmit)="save()" data-testid="shop-settings">
      <section class="card">
        <label class="check"><input type="checkbox" name="receive" [ngModel]="draft().receive" (ngModelChange)="set({ receive: $event })" data-testid="receive" /><span><strong>{{ 'Receive orders' | t }}</strong><br />{{ 'Anyone with the link sees your products. Customers signed in to Zebron can order.' | t }}</span></label>
      </section>

      <section class="card">
        <h2>{{ 'Your shop' | t }}</h2>
        <div class="grid gap-3 sm:grid-cols-2">
          <label>{{ 'Name of the shop' | t }}<input class="box" name="name" maxlength="80" required [ngModel]="draft().name" (ngModelChange)="set({ name: $event })" /></label>
          <label>{{ 'Telephone customers call' | t }}<input class="box" name="phone" type="tel" maxlength="30" required [ngModel]="draft().phone" (ngModelChange)="set({ phone: $event })" data-testid="shop-phone" /></label>
          <label>{{ 'District' | t }}<input class="box" name="district" maxlength="60" [ngModel]="draft().district" (ngModelChange)="set({ district: $event })" /></label>
          <label>{{ 'Town' | t }}<input class="box" name="city" maxlength="60" required [ngModel]="draft().city" (ngModelChange)="set({ city: $event })" data-testid="shop-city" /></label>
        </div>
      </section>

      <section class="card">
        <h2>{{ 'Opening hours for orders' | t }}</h2>
        @for (day of weekdays; track day; let index = $index) {
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <label class="check w-32"><input type="checkbox" [name]="'open' + index" [ngModel]="!!draft().hours[index]" (ngModelChange)="setDay(index, $event ? { from: '08:00', to: '20:00' } : null)" /><span>{{ day | t }}</span></label>
            @if (draft().hours[index]; as open) {
              <input class="box !w-28" type="time" [name]="'from' + index" [attr.aria-label]="('Opens##hours' | t) + ', ' + (day | t)" [ngModel]="open.from" (ngModelChange)="setDay(index, { from: $event, to: open.to })" />
              <span aria-hidden="true">–</span>
              <input class="box !w-28" type="time" [name]="'to' + index" [attr.aria-label]="('Closes##hours' | t) + ', ' + (day | t)" [ngModel]="open.to" (ngModelChange)="setDay(index, { from: open.from, to: $event })" />
            } @else { <span class="text-slate-600">{{ 'Closed##shop' | t }}</span> }
          </div>
        }
        <button type="button" class="button" (click)="sameHours()">{{ 'Monday’s hours for every open day' | t }}</button>
      </section>

      <section class="card">
        <h2>{{ 'Pickup and delivery' | t }}</h2>
        <label class="check"><input type="checkbox" name="pickup" [ngModel]="draft().pickup" (ngModelChange)="set({ pickup: $event })" data-testid="pickup" /><span>{{ 'Customers may pick up their order at the shop' | t }}</span></label>
        <p>{{ 'Districts where your own people deliver, in FCFA:' | t }}</p>
        @for (area of draft().areas; track $index; let index = $index) {
          <div class="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-2 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
            <label class="col-span-2 sm:col-span-1">{{ 'District' | t }}<input class="box" [name]="'area' + index" maxlength="60" [ngModel]="area.name" (ngModelChange)="setArea(index, { name: $event })" /></label>
            <label>{{ 'Delivery fee' | t }}<input class="box" type="number" min="0" step="1" [name]="'fee' + index" [ngModel]="area.fee" (ngModelChange)="setArea(index, { fee: $event })" /></label>
            <label>{{ 'Smallest order' | t }}<input class="box" type="number" min="0" step="1" [name]="'minimum' + index" [ngModel]="area.minimum" (ngModelChange)="setArea(index, { minimum: $event })" /></label>
            <button type="button" class="button col-span-2 sm:col-span-1" (click)="removeArea(index)">{{ 'Remove' | t }}</button>
          </div>
        }
        @if (draft().areas.length < 30) { <button type="button" class="button" (click)="addArea()" data-testid="add-area">{{ 'Add a district' | t }}</button> }
      </section>

      <section class="card">
        <h2>{{ 'Products customers can order' | t }} ({{ draft().products.length }})</h2>
        <p>{{ 'Names, prices and pictures come from Zebron POS. Customers see whether a product is available, never how many you have.' | t }}</p>
        @if (products(); as all) {
          <input type="search" name="find" class="box" [placeholder]="'Search a product' | t" [attr.aria-label]="'Search a product' | t" [ngModel]="typed()" (ngModelChange)="typed.set($event)" data-testid="find-product" />
          <div class="flex flex-wrap gap-2">
            <button type="button" class="button" (click)="chooseFound()" data-testid="choose-all">{{ 'Choose all of these' | t }}</button>
            <button type="button" class="button" (click)="set({ products: [] })">{{ 'Choose none' | t }}</button>
          </div>
          <ul class="divide-y divide-slate-200">
            @for (product of found().slice(0, shown); track product.id) {
              <li>
                <label class="check py-2"><input type="checkbox" [name]="'product-' + product.id" [disabled]="!!why(product)" [ngModel]="chosen().has(product.id)" (ngModelChange)="choose(product.id, $event)" />
                  <span class="min-w-0 flex-1 break-words text-navy">{{ name(product) }}@if (why(product)) { <span class="block text-xs text-amber-900">{{ why(product) | t }}</span> } @else if (!product.available) { <span class="block text-xs text-amber-900">{{ 'Not available today' | t }}</span> }</span>
                  <span class="shrink-0">{{ price(product.price) }}</span></label>
              </li>
            } @empty { <li class="py-3">{{ 'No product found.' | t }}</li> }
          </ul>
          @if (found().length > shown) { <p>{{ '{n} more: search to find them.' | t: { n: found().length - shown } }}</p> }
        } @else if (productsFailed()) {
          <p role="alert">{{ productsFailed() }}</p>
          <button type="button" class="button" (click)="loadProducts()">{{ 'Try again' | t }}</button>
        } @else { <p aria-busy="true">{{ 'Loading…' | t }}</p> }
        <label class="check"><input type="checkbox" name="allowed" [ngModel]="allowedGoods()" (ngModelChange)="allowedGoods.set($event)" data-testid="allowed-goods" /><span>{{ 'None of the chosen products is alcohol, tobacco or a medicine.' | t }}</span></label>
      </section>

      @if (failed()) { <p role="alert" class="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" data-testid="settings-failed">{{ failed() }}</p> }
      <button type="submit" class="button on w-full" [disabled]="busy() || !products()" data-testid="save-shop">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
    </form>
  `,
  styles: `
    .card { margin-bottom: 0.75rem; display: grid; gap: 0.75rem; border: 1px solid var(--border-color-slate-200, var(--color-slate-200)); border-radius: 0.75rem; background: var(--background-color-white, var(--color-white)); padding: 1rem; font-size: 0.875rem; color: var(--text-color-slate-700, var(--color-slate-700)); }
    .card h2 { font-size: 1rem; font-weight: 600; color: var(--text-color-navy, var(--color-navy)); }
    .box { display: block; min-height: 2.75rem; width: 100%; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 0.75rem; background: var(--background-color-white, var(--color-white)); padding: 0 0.75rem; color: var(--text-color-navy, var(--color-navy)); }
    .check { display: flex; align-items: flex-start; gap: 0.6rem; }
    .check input { margin-top: 0.1rem; height: 1.25rem; width: 1.25rem; flex-shrink: 0; }
    .button { display: inline-flex; min-height: 2.75rem; align-items: center; justify-content: center; justify-self: start; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 999px; background: var(--background-color-white, var(--color-white)); padding: 0 1rem; font-size: 0.875rem; font-weight: 600; color: var(--text-color-navy, var(--color-navy)); }
    .button.on { border-color: var(--color-brand); background: var(--color-brand); color: #fff; }
    .button:disabled { opacity: 0.55; }
  `,
})
export class ShopSettingsComponent implements OnInit {
  private readonly api = inject(ShopOrdersService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);

  readonly organizationId = input.required<string>();
  readonly storeId = input.required<string>();
  readonly storeName = input('');
  readonly settings = input<ShopSettings | null>(null);
  readonly saved = output<ShopSettings>();

  protected readonly weekdays = WEEKDAYS;
  protected readonly shown = SHOWN;
  protected readonly draft = signal(fresh(''));
  protected readonly allowedGoods = signal(false);
  protected readonly products = signal<TillProduct[] | null>(null);
  protected readonly productsFailed = signal('');
  protected readonly typed = signal('');
  protected readonly failed = signal('');
  protected readonly busy = signal(false);
  protected readonly qr = signal('');

  protected readonly link = computed(() => shopLink(this.settings()?.address ?? ''));
  protected readonly whatsapp = computed(() => `https://wa.me/?text=${encodeURIComponent(`${this.i18n.t('Order from {shop} here:', { shop: this.settings()?.name ?? '' })} ${this.link()}`)}`);
  protected readonly chosen = computed(() => new Set(this.draft().products));
  protected readonly found = computed(() => {
    const words = plain(this.typed()).split(/\s+/).filter(Boolean);
    return (this.products() ?? []).filter((product) => words.every((word) => plain(`${product.fr} ${product.en}`).includes(word)));
  });

  ngOnInit(): void {
    const saved = this.settings();
    if (saved) {
      const { receive, paused, name, phone, district, city, pickup, hours, areas, products } = saved;
      this.draft.set({ receive, paused, name, phone, district, city, pickup, hours, areas, products });
    } else {
      this.draft.set(fresh(this.storeName()));
    }
    void this.loadProducts();
  }

  protected async loadProducts(): Promise<void> {
    this.productsFailed.set('');
    try {
      const products = await this.api.products(this.organizationId(), this.storeId());
      const names = new Intl.Collator(this.i18n.language());
      products.sort((a, b) => names.compare(this.name(a), this.name(b)));
      this.products.set(products);
      // Products deleted at the till, or that may not be sold here any more, leave the choice.
      const possible = new Set(products.filter((product) => !['weight', 'kind'].includes(product.why)).map((product) => product.id));
      this.set({ products: this.draft().products.filter((id) => possible.has(id)) });
    } catch (error) {
      this.productsFailed.set((error as Error).message);
    }
  }

  protected set(change: Partial<ReturnType<typeof fresh>>): void {
    this.draft.update((draft) => ({ ...draft, ...change }));
    this.failed.set('');
  }

  protected setDay(index: number, open: Hours[number]): void {
    this.set({ hours: this.draft().hours.map((day, at) => (at === index ? open : day)) });
  }

  protected sameHours(): void {
    const { hours } = this.draft();
    const first = hours.find((day) => day);
    if (first) this.set({ hours: hours.map((day) => day && { ...first }) });
  }

  protected addArea(): void {
    this.set({ areas: [...this.draft().areas, { name: '', fee: 500, minimum: 0 }] });
  }
  protected setArea(index: number, change: Partial<Area>): void {
    this.set({ areas: this.draft().areas.map((area, at) => (at === index ? { ...area, ...change } : area)) });
  }
  protected removeArea(index: number): void {
    this.set({ areas: this.draft().areas.filter((_, at) => at !== index) });
  }

  protected choose(id: string, on: boolean): void {
    // Another choice: the manager confirms it again.
    this.allowedGoods.set(false);
    const others = this.draft().products.filter((entry) => entry !== id);
    this.set({ products: on ? [...others, id] : others });
  }
  protected chooseFound(): void {
    this.allowedGoods.set(false);
    const all = [...new Set([...this.draft().products, ...this.found().filter((product) => !product.why).map((product) => product.id)])];
    this.set({ products: all.slice(0, MAX_PRODUCTS) });
    if (all.length > MAX_PRODUCTS) this.failed.set(this.i18n.t('Choose 300 products at most.'));
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.failed.set('');
    try {
      // The order of the till's names, so the page does not follow the order of the taps.
      const order = new Map((this.products() ?? []).map((product, index) => [product.id, index]));
      const products = [...this.draft().products].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
      // Paused with the button meanwhile: that choice stays.
      const paused = this.settings()?.paused ?? false;
      const saved = await this.api.save(this.organizationId(), this.storeId(), { ...this.draft(), products, paused, allowedGoods: this.allowedGoods() });
      this.saved.emit(saved);
      this.toast.success(this.i18n.t('Saved. Customers see it within about a minute.'));
    } catch (error) {
      this.failed.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.link());
      this.toast.success(this.i18n.t('Link copied.'));
    } catch {
      this.toast.error(this.i18n.t('The link could not be copied. Select it and copy it yourself.'));
    }
  }

  protected drawQr(): void {
    this.qr.set(qrPicture(this.link(), this.settings()?.name ?? ''));
  }

  protected why = (product: TillProduct): string => WHY[product.why] ?? '';
  protected price = (amount: number): string => money(amount, this.i18n.language());
  protected name = (product: TillProduct): string => nameOf(product, this.i18n.language());
}
