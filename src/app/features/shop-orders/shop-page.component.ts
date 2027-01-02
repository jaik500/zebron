import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { PageTitleService } from '../../core/services/page-title.service';
import { Basket, basketKey, categoriesOf, emptyBasket, isOld, linesOf, readBasket, searchGoods, sumOf, withQuantity } from './shop-basket';
import { openState } from './shop-hours';
import { Good, Shop, WEEKDAYS, money, nameOf, pictureUrl } from './shop-model';
import { ShopFailure, ShopOrdersService } from './shop-orders.service';

/** What the customer typed: kept for this visit only, because a phone may be shared. */
const FORM_KEY = 'zebron.order-form';
const SEARCH_FROM = 12;

/**
 * /shop/:address (ZEB-PLT-ARC-012, part A): the products a shop shows, and the
 * basket (?basket=1, so the phone's Back button returns to the products).
 * Anyone may look; ordering needs an account.
 */
@Component({
  selector: 'app-shop-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <main class="mt-16 min-h-[calc(100dvh-4rem)] bg-canvas pb-28">
      @if (shop(); as s) {
        <header class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
          <div class="zb-page py-3">
            <h1 class="text-xl font-semibold" data-testid="shop-name">{{ s.name }}</h1>
            <p class="text-sm">
              {{ s.district ? s.district + ', ' + s.city : s.city }} · <span data-testid="shop-open">{{ openText() }}</span>
            </p>
            @if (auth.firebaseUser()) {
              <a routerLink="/orders" class="mt-1 inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-white underline" data-testid="to-my-orders">{{ 'My orders' | t }}</a>
            }
          </div>
        </header>

        @if (!basketOpen()) {
          <div class="zb-page py-4">
            @if (notice(); as text) {
              <p class="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" data-testid="shop-notice">{{ text }}</p>
            }
            @if (s.goods.length > searchFrom) {
              <label class="relative mb-3 block">
                <span class="sr-only">{{ 'Search a product' | t }}</span>
                <mat-icon aria-hidden="true" class="pointer-events-none absolute left-3 top-2.5 text-slate-500">search</mat-icon>
                <input type="search" [ngModel]="typed()" (ngModelChange)="typed.set($event)" [placeholder]="'Search a product' | t" class="h-11 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-3 text-navy" data-testid="shop-search" />
              </label>
            }
            @if (categories().length > 1) {
              <div class="mb-3 flex gap-2 overflow-x-auto pb-1" role="group" [attr.aria-label]="'Categories' | t">
                <button type="button" [attr.aria-pressed]="!category()" (click)="category.set('')" class="chip" [class.on]="!category()">{{ 'All' | t }}</button>
                @for (name of categories(); track name) {
                  <button type="button" [attr.aria-pressed]="category() === name" (click)="category.set(name)" class="chip" [class.on]="category() === name">{{ name }}</button>
                }
              </div>
            }
            <ul class="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5" data-testid="shop-goods">
              @for (good of shown(); track good.i) {
                <li class="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white" [attr.data-testid]="'good-' + good.i">
                  <div class="flex aspect-[4/3] items-center justify-center bg-brand-soft">
                    @if (good.h) {
                      <img [src]="picture(good)" alt="" loading="lazy" decoding="async" class="h-full w-full object-contain" />
                    } @else {
                      <mat-icon aria-hidden="true" class="!h-9 !w-9 !text-[36px] !text-brand">shopping_cart</mat-icon>
                    }
                  </div>
                  <div class="flex flex-1 flex-col p-2.5">
                    <h2 class="break-words text-sm font-semibold text-navy">{{ label(good) }}</h2>
                    <p class="text-xs" [class]="good.a ? 'text-slate-600' : 'text-amber-900'">{{ (good.a ? 'Available' : 'Not available today') | t }}</p>
                    <strong class="mt-1 whitespace-nowrap text-sm text-navy">{{ price(good.p) }}</strong>
                    <!-- The same height with and without a quantity: nothing moves under the thumb. -->
                    <div class="mt-auto flex min-h-12 items-end justify-end">
                      @if (good.a) {
                        @if (quantity(good.i); as qty) {
                          <span class="flex flex-1 items-center justify-between gap-1">
                            <button type="button" class="round" (click)="change(good.i, qty - 1)" [attr.aria-label]="'One less: {name}' | t: { name: label(good) }"><mat-icon aria-hidden="true">remove</mat-icon></button>
                            <span class="min-w-5 text-center text-sm font-semibold text-navy" aria-live="polite">{{ qty }}</span>
                            <button type="button" class="round" (click)="change(good.i, qty + 1)" [attr.aria-label]="'One more: {name}' | t: { name: label(good) }"><mat-icon aria-hidden="true">add</mat-icon></button>
                          </span>
                        } @else {
                          <button type="button" class="round full" (click)="change(good.i, 1)" [attr.aria-label]="'Add to the basket: {name}' | t: { name: label(good) }"><mat-icon aria-hidden="true">add</mat-icon></button>
                        }
                      }
                    </div>
                  </div>
                </li>
              } @empty {
                <li class="col-span-full py-6 text-center text-sm text-slate-600">{{ 'No product found.' | t }}</li>
              }
            </ul>
            <p class="mt-4 text-sm text-slate-600">{{ 'You buy from {shop}, not from Zebron.' | t: { shop: s.name } }} <a [href]="'tel:' + s.phone" class="font-semibold text-brand underline">{{ s.phone }}</a></p>
          </div>

          @if (count()) {
            <div class="basket-bar fixed inset-x-0 z-20 border-t border-slate-200 bg-white py-3 pl-3 pr-20">
              <div class="mx-auto max-w-xl">
                <a [routerLink]="[]" [queryParams]="{ basket: 1 }" class="main" data-testid="see-basket">{{ (count() === 1 ? 'See my basket · 1 item · {total}' : 'See my basket · {n} items · {total}') | t: { n: count(), total: price(sum().goods) } }}</a>
              </div>
            </div>
          }
        } @else {
          <div class="mx-auto w-full max-w-xl px-3 py-4">
            <a [routerLink]="[]" class="mb-3 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand hover:underline" data-testid="back-to-goods"><mat-icon aria-hidden="true">storefront</mat-icon>{{ 'Choose more products' | t }}</a>
            <h2 class="mb-3 text-lg font-semibold text-navy">{{ 'My basket' | t }}</h2>

            @if (parts().lines.length || parts().gone.length) {
              <form (ngSubmit)="send()" class="space-y-4">
                @if (s.pickup && s.areas.length) {
                  <div class="grid grid-cols-2 gap-2" role="radiogroup" [attr.aria-label]="'Delivery or pickup' | t">
                    <button type="button" role="radio" [attr.aria-checked]="way() === 'delivery'" class="pick" [class.on]="way() === 'delivery'" (click)="set({ way: 'delivery' })" data-testid="way-delivery">{{ 'Delivery##shop' | t }}</button>
                    <button type="button" role="radio" [attr.aria-checked]="way() === 'pickup'" class="pick" [class.on]="way() === 'pickup'" (click)="set({ way: 'pickup' })" data-testid="way-pickup">{{ 'Pickup##shop' | t }}</button>
                  </div>
                } @else {
                  <p class="text-sm font-semibold text-navy">{{ (way() === 'pickup' ? 'You pick up this order at the shop.' : 'The shop delivers this order.') | t }}</p>
                }

                <section class="rounded-xl border border-slate-200 bg-white p-3">
                  <ul class="space-y-2">
                    @for (line of parts().lines; track line.good.i) {
                      <li class="flex items-center gap-2">
                        <span class="min-w-0 flex-1 break-words text-sm text-navy">{{ label(line.good) }}</span>
                        <button type="button" class="round" (click)="change(line.good.i, line.qty - 1)" [attr.aria-label]="'One less: {name}' | t: { name: label(line.good) }"><mat-icon aria-hidden="true">remove</mat-icon></button>
                        <span class="w-6 text-center text-sm font-semibold text-navy">{{ line.qty }}</span>
                        <button type="button" class="round" (click)="change(line.good.i, line.qty + 1)" [attr.aria-label]="'One more: {name}' | t: { name: label(line.good) }"><mat-icon aria-hidden="true">add</mat-icon></button>
                        <span class="w-24 shrink-0 text-right text-sm text-navy">{{ price(line.total) }}</span>
                      </li>
                    }
                    @for (line of parts().gone; track line.good.i) {
                      <li class="flex items-center gap-2 text-sm text-amber-900">
                        <span class="min-w-0 flex-1 break-words">{{ label(line.good) }}: {{ 'not available any more, not counted' | t }}</span>
                        <button type="button" class="min-h-10 font-semibold underline" (click)="change(line.good.i, 0)">{{ 'Remove' | t }}</button>
                      </li>
                    }
                  </ul>
                  <dl class="mt-3 space-y-1 border-t border-slate-200 pt-2 text-sm text-slate-700">
                    @if (way() === 'delivery') {
                      <div class="flex justify-between gap-2"><dt>{{ area() ? ('Delivery to {district}' | t: { district: area()!.name }) : ('Delivery: choose your district' | t) }}</dt><dd>{{ area() ? price(sum().fee) : '–' }}</dd></div>
                    }
                    <div class="flex justify-between gap-2 text-base font-bold text-navy"><dt>{{ 'Total' | t }}</dt><dd data-testid="basket-total">{{ price(sum().total) }}</dd></div>
                  </dl>
                </section>

                @if (way() === 'delivery') {
                  <label class="field"><span>{{ 'District' | t }}</span>
                    <select name="area" [ngModel]="form().area" (ngModelChange)="set({ area: $event })" required data-testid="order-area">
                      <option value="">{{ 'Choose your district' | t }}</option>
                      @for (place of s.areas; track place.name) { <option [value]="place.name">{{ place.name }} ({{ price(place.fee) }})</option> }
                    </select>
                  </label>
                  <label class="field"><span>{{ 'Landmark' | t }}</span>
                    <input name="landmark" [ngModel]="form().landmark" (ngModelChange)="set({ landmark: $event })" maxlength="200" required [placeholder]="'For example: blue gate behind the pharmacy' | t" data-testid="order-landmark" />
                  </label>
                }
                <label class="field"><span>{{ 'Your telephone number' | t }}</span>
                  <input name="phone" type="tel" inputmode="tel" autocomplete="tel" [ngModel]="form().phone" (ngModelChange)="set({ phone: $event })" maxlength="30" required data-testid="order-phone" />
                </label>
                <label class="field"><span>{{ 'A note for the shop (optional)' | t }}</span>
                  <input name="note" [ngModel]="form().note" (ngModelChange)="set({ note: $event })" maxlength="300" data-testid="order-note" />
                </label>

                <fieldset>
                  <legend class="mb-1 text-sm font-semibold text-navy">{{ 'How will you pay?' | t }}</legend>
                  <div class="grid grid-cols-2 gap-2">
                    <button type="button" class="pick" [attr.aria-pressed]="form().pay === 'cash'" [class.on]="form().pay === 'cash'" (click)="set({ pay: 'cash' })">{{ 'Cash' | t }}</button>
                    <button type="button" class="pick" [attr.aria-pressed]="form().pay === 'mobile'" [class.on]="form().pay === 'mobile'" (click)="set({ pay: 'mobile' })">Mobile Money</button>
                  </div>
                  <p class="mt-2 text-sm text-slate-600">{{ 'You pay {shop} when you receive your order. You buy from the shop, not from Zebron, and Zebron takes no payment.' | t: { shop: s.name } }}</p>
                </fieldset>

                @if (auth.firebaseUser()) {
                  <label class="flex items-start gap-2 text-sm text-navy">
                    <input type="checkbox" name="adult" class="mt-0.5 h-5 w-5 shrink-0" [ngModel]="form().adult" (ngModelChange)="set({ adult: $event })" data-testid="order-adult" />
                    <span>{{ 'I am 18 or older.' | t }}</span>
                  </label>
                }
                @if (sum().short && area()) {
                  <p class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" data-testid="order-short">{{ 'The smallest order for {district} is {minimum}. Add products for {short} more.' | t: { district: area()!.name, minimum: price(area()!.minimum), short: price(sum().short) } }}</p>
                }
                @if (notice(); as text) { <p class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{{ text }}</p> }
                @if (failed(); as text) { <p role="alert" class="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" data-testid="order-failed">{{ text }}</p> }

                @if (auth.firebaseUser()) {
                  <button type="submit" class="main" [disabled]="!ready()" data-testid="send-order">{{ (busy() ? 'Sending…' : 'Send the order · {total}') | t: { total: price(sum().total) } }}</button>
                } @else {
                  <a routerLink="/login" [queryParams]="{ returnUrl: '/shop/' + s.address + '?basket=1' }" class="main" data-testid="sign-in-to-order">{{ 'Sign in to order' | t }}</a>
                  <p class="text-center text-sm text-slate-600">{{ 'Your basket stays on this phone.' | t }}</p>
                }
              </form>
            } @else {
              <p class="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">{{ 'Your basket is empty.' | t }}</p>
            }
          </div>
        }
      } @else if (state() === 'loading') {
        <div class="zb-page py-6" aria-busy="true"><p class="text-sm text-slate-600">{{ 'Loading…' | t }}</p></div>
      } @else if (state() === 'missing') {
        <div class="zb-page py-10 text-center" data-testid="shop-missing">
          <h1 class="text-xl font-semibold text-navy">{{ 'This shop does not take orders on Zebron now.' | t }}</h1>
          <p class="mt-2 text-sm text-slate-600">{{ 'Check the link, or ask the shop.' | t }}</p>
        </div>
      } @else {
        <div class="zb-page py-10 text-center">
          <p class="text-sm text-slate-700">{{ failed() }}</p>
          <button type="button" class="main mx-auto mt-4 max-w-xs" (click)="load()">{{ 'Try again' | t }}</button>
        </div>
      }
    </main>
  `,
  styles: `
    /* Above the bottom bar of phones while it shows. */
    .basket-bar { bottom: var(--zb-app-nav-offset, 0px); transition: bottom 0.3s ease-out; }
    .chip { min-height: 2.5rem; white-space: nowrap; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 999px; background: var(--background-color-white, var(--color-white)); padding: 0 1rem; font-size: 0.875rem; font-weight: 600; color: var(--text-color-navy, var(--color-navy)); }
    .chip.on { border-color: var(--color-brand); background: var(--color-brand); color: #fff; }
    .round { display: inline-flex; height: 2.5rem; width: 2.5rem; align-items: center; justify-content: center; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 999px; color: var(--text-color-navy, var(--color-navy)); }
    .round.full { border-color: var(--color-brand); background: var(--color-brand); color: #fff; }
    .pick { min-height: 2.75rem; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 0.75rem; background: var(--background-color-white, var(--color-white)); font-weight: 600; color: var(--text-color-navy, var(--color-navy)); }
    .pick.on { border-color: var(--color-brand); background: var(--color-brand-soft); box-shadow: inset 0 0 0 1px var(--color-brand); }
    .main { display: flex; min-height: 3rem; width: 100%; align-items: center; justify-content: center; border-radius: 999px; background: var(--color-brand); padding: 0 1rem; text-align: center; font-weight: 600; color: #fff; }
    .main:disabled { opacity: 0.55; }
    .field { display: block; }
    .field > span { display: block; margin-bottom: 0.25rem; font-size: 0.875rem; font-weight: 600; color: var(--text-color-navy, var(--color-navy)); }
    .field > input, .field > select { min-height: 2.75rem; width: 100%; border: 1px solid var(--border-color-slate-300, var(--color-slate-300)); border-radius: 0.75rem; background: var(--background-color-white, var(--color-white)); padding: 0 0.75rem; color: var(--text-color-navy, var(--color-navy)); }
  `,
})
export class ShopPageComponent {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ShopOrdersService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly title = inject(PageTitleService);
  private readonly route = inject(ActivatedRoute);

  private readonly address = this.route.snapshot.paramMap.get('address') ?? '';
  private readonly query = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  protected readonly basketOpen = computed(() => this.query().has('basket'));
  protected readonly searchFrom = SEARCH_FROM;

  protected readonly state = signal<'loading' | 'ready' | 'missing' | 'failed'>('loading');
  protected readonly shop = signal<Shop | null>(null);
  protected readonly failed = signal('');
  protected readonly busy = signal(false);
  protected readonly typed = signal('');
  protected readonly category = signal('');
  private readonly now = signal(Date.now());
  private readonly basket = signal<Basket>(emptyBasket());
  protected readonly form = signal({ way: 'delivery' as 'delivery' | 'pickup', area: '', landmark: '', phone: '', note: '', pay: 'cash' as 'cash' | 'mobile', adult: false });

  protected readonly categories = computed(() => categoriesOf(this.shop()?.goods ?? []));
  protected readonly shown = computed(() => searchGoods(this.shop()?.goods ?? [], this.typed(), this.category()));
  protected readonly parts = computed(() => linesOf(this.basket(), this.shop()?.goods ?? []));
  protected readonly count = computed(() => this.parts().lines.reduce((sum, line) => sum + line.qty, 0));
  protected readonly way = computed(() => {
    const shop = this.shop();
    return !shop?.areas.length ? 'pickup' : !shop.pickup ? 'delivery' : this.form().way;
  });
  protected readonly area = computed(() => (this.way() === 'delivery' ? (this.shop()?.areas.find((area) => area.name === this.form().area) ?? null) : null));
  protected readonly sum = computed(() => sumOf(this.parts().lines, this.area()));
  private readonly open = computed(() => {
    const shop = this.shop();
    return shop ? openState(shop.hours, shop.timeZone, this.now()) : { open: false };
  });
  protected readonly openText = computed(() => {
    const { open, closesAt, opensAt, opensIn, opensDay } = this.open();
    if (this.shop()?.paused) return this.i18n.t('No orders at the moment');
    if (open) return this.i18n.t('Open until {time}', { time: closesAt ?? '' });
    if (!opensAt) return this.i18n.t('Closed##shop');
    if (!opensIn) return this.i18n.t('Opens at {time}', { time: opensAt });
    return this.i18n.t('Opens on {day} at {time}', { day: this.i18n.t(WEEKDAYS[opensDay ?? 0]).toLowerCase(), time: opensAt });
  });
  protected readonly notice = computed(() => {
    if (this.shop()?.paused) return this.i18n.t('The shop takes no orders at the moment. Try again later, or call it.');
    return this.open().open ? '' : `${this.i18n.t('You can fill your basket now and send your order when the shop is open.')} ${this.openText()}.`;
  });
  protected readonly ready = computed(() => {
    const { landmark, phone } = this.form();
    return !this.busy() && !this.notice() && this.parts().lines.length > 0 && !this.sum().short && !!phone.trim() && (this.way() === 'pickup' || (!!this.area() && !!landmark.trim()));
  });

  constructor() {
    if (typeof localStorage === 'undefined') return;
    this.basket.set(readBasket(localStorage.getItem(basketKey(this.address))));
    try {
      this.form.update((form) => ({ ...form, ...JSON.parse(sessionStorage.getItem(FORM_KEY) ?? '{}') }));
    } catch {
      // Nothing typed yet.
    }
    effect(() => {
      const shop = this.shop();
      if (shop) this.title.setTitle(shop.name);
    });
    void this.load();
  }

  protected async load(): Promise<void> {
    this.state.set('loading');
    this.failed.set('');
    try {
      const shop = await this.api.shop(this.address);
      this.show(shop);
      // The page is there at once; today's prices follow when the copy is old.
      if (shop && isOld(shop)) this.show(await this.api.freshShop(this.address).catch(() => shop));
    } catch (error) {
      this.failed.set((error as Error).message);
      this.state.set('failed');
    }
  }

  private show(shop: Shop | null): void {
    this.now.set(Date.now());
    this.shop.set(shop);
    this.state.set(shop ? 'ready' : 'missing');
  }

  protected label = (good: Good): string => nameOf(good, this.i18n.language());
  protected price = (amount: number): string => money(amount, this.i18n.language());
  protected picture = (good: Good): string => pictureUrl(this.shop()?.organizationId ?? '', good.h ?? '');
  protected quantity = (id: string): number => this.basket().lines[id] ?? 0;

  protected change(id: string, qty: number): void {
    this.failed.set('');
    this.keep(withQuantity(this.basket(), id, qty));
  }

  private keep(basket: Basket): void {
    this.basket.set(basket);
    this.store(basket);
  }

  private store(basket: Basket): void {
    try {
      localStorage.setItem(basketKey(this.address), JSON.stringify(basket));
    } catch {
      // A full or closed storage: the basket lives as long as the page.
    }
  }

  protected set(change: Partial<ReturnType<typeof this.form>>): void {
    this.form.update((form) => ({ ...form, ...change }));
    this.failed.set('');
    try {
      sessionStorage.setItem(FORM_KEY, JSON.stringify(this.form()));
    } catch {
      // As above.
    }
  }

  protected async send(): Promise<void> {
    const shop = this.shop();
    if (!shop || !this.ready()) return;
    this.busy.set(true);
    this.failed.set('');
    const { area, landmark, phone, note, pay, adult } = this.form();
    const lines = this.parts().lines.map(({ good, qty }) => ({ productId: good.i, qty }));
    const content = JSON.stringify([lines, this.way(), area, this.sum().total]);
    // Before sending: if the phone stops now, the next try has the same ID.
    this.keep({ ...this.basket(), sent: this.basket().sent ?? content });
    const first = this.basket().sent;
    try {
      const { order, again } = await this.api.send({
        organizationId: shop.organizationId, storeId: shop.storeId, orderId: this.basket().orderId, lines, way: this.way(), area, landmark, phone, note, pay, adult,
        total: this.sum().total, language: this.i18n.language() === 'fr' ? 'fr' : 'en',
      });
      if (again && first !== content) this.toast.info(this.i18n.t('Your first order had already arrived. This is what the shop received.'), { duration: 10_000 });
      // Only the saved basket: the page still says Sending until the order opens, never that the basket is empty.
      this.store(emptyBasket());
      await this.router.navigate(['/orders', order.id], { replaceUrl: true });
    } catch (error) {
      const { id, message } = error as ShopFailure;
      if (!id) {
        this.failed.set(this.i18n.t('The connection was lost, and we do not know whether the shop has your order. Press Send again: it is never ordered twice.'));
        return;
      }
      // Zebron answered no: nothing was ordered.
      const { orderId, lines: kept } = this.basket();
      this.keep({ orderId, lines: kept });
      this.failed.set(message);
      if (['ZORD-ORD-001', 'ZORD-ORD-002', 'ZORD-ORD-003', 'ZORD-ORD-007', 'ZORD-ORD-008', 'ZORD-ORD-012'].includes(id)) await this.refresh(error as ShopFailure);
    } finally {
      this.busy.set(false);
    }
  }

  /** Prices or stock changed since the page was opened: the newest copy, and what the refusal said about it. */
  private async refresh(failure: ShopFailure): Promise<void> {
    const shop = await this.api.freshShop(this.address).catch(() => this.shop());
    const missing = (failure.details['missing'] ?? []) as { productId: string; none: boolean }[];
    const prices = (failure.details['prices'] ?? {}) as Record<string, number>;
    if (shop) {
      const none = new Set(missing.filter((entry) => entry.none).map((entry) => entry.productId));
      this.show({ ...shop, goods: shop.goods.map((good) => ({ ...good, a: none.has(good.i) ? 0 : good.a, p: prices[good.i] ?? good.p })) });
    }
    const fewer = missing.filter((entry) => !entry.none).map((entry) => this.shop()?.goods.find((good) => good.i === entry.productId)).filter((good) => !!good);
    if (fewer.length) this.failed.update((text) => `${text} ${this.i18n.t('Take fewer: {names}.', { names: fewer.map((good) => this.label(good)).join(', ') })}`);
  }
}
