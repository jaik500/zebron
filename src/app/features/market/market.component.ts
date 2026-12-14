import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { CountryService } from '../../core/country/country.service';
import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { MarketCardComponent } from './market-card.component';
import {
  MARKET_CATEGORIES,
  MARKET_PAGE_SIZE,
  MarketFilters,
  MarketItem,
  NO_FILTERS,
  browseItems,
  cityOptions,
  countryOptions,
} from './market.model';
import { MarketService } from './market.service';

/** The place chosen at the top, kept on this device. */
const PLACE_KEY = 'zebron.market.place';

/**
 * /market (network plan 6a): a photo grid of items for sale, the member's
 * city first (from their profile, or chosen at the top), then the rest of
 * the country, or every country. Category chips, word search, price,
 * condition and delivery filters all run in the browser on the one list
 * download (/api/market); 24 items at a time.
 */
@Component({
  selector: 'app-market',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe, MarketCardComponent],
  template: `
    <div class="zb-page mt-16 py-4 sm:py-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0">
          <h1 class="text-2xl font-semibold text-[#032D42]">{{ 'Market' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ 'Buy and sell near you. You deal directly with the seller.' | t }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (signedIn()) {
            <a routerLink="/market/saved" class="inline-flex h-10 items-center gap-1 rounded-full border border-[#B8D1D3] bg-white px-3 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4]" data-testid="market-saved-link">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">favorite_border</mat-icon>{{ 'Saved' | t }}
            </a>
            <a routerLink="/market/mine" class="inline-flex h-10 items-center rounded-full border border-[#B8D1D3] bg-white px-3 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4]">{{ 'My items' | t }}</a>
          }
          <a [routerLink]="signedIn() ? '/market/sell' : '/login'" data-testid="market-sell"
            class="inline-flex h-10 items-center gap-1 rounded-full bg-[#007979] px-4 text-sm font-semibold text-white hover:bg-[#006666]">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">add</mat-icon>{{ 'Sell' | t }}
          </a>
        </div>
      </div>

      <!-- Place and search -->
      <div class="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label class="relative block min-w-0">
          <span class="sr-only">{{ 'Search Market' | t }}</span>
          <mat-icon aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] !leading-none text-slate-400">search</mat-icon>
          <input type="search" [ngModel]="text()" (ngModelChange)="setText($event)" [placeholder]="'Search Market' | t" data-testid="market-search"
            class="h-11 w-full rounded-full border border-[#B8D1D3] bg-white pl-10 pr-4 text-base outline-none focus:border-[#007979]" />
        </label>
        <div class="flex min-w-0 gap-2">
          <label class="min-w-0 flex-1 sm:w-40 sm:flex-none">
            <span class="sr-only">{{ 'Country' | t }}</span>
            <select [ngModel]="country()" (ngModelChange)="setCountry($event)" data-testid="market-country"
              class="h-11 w-full rounded-full border border-[#B8D1D3] bg-white px-3 text-sm text-[#032D42]">
              @for (c of countries(); track c.country) { <option [value]="c.country">{{ countryLabel(c.country) }}</option> }
              <option value="">{{ 'Every country' | t }}</option>
            </select>
          </label>
          @if (country()) {
            <label class="min-w-0 flex-1 sm:w-44 sm:flex-none">
              <span class="sr-only">{{ 'City' | t }}</span>
              <select [ngModel]="city()" (ngModelChange)="setCity($event)" data-testid="market-city"
                class="h-11 w-full rounded-full border border-[#B8D1D3] bg-white px-3 text-sm font-semibold text-[#032D42]">
                <option value="">{{ 'All of {country}' | t: { country: countryLabel(country()) } }}</option>
                @for (c of cities(); track c.city) { <option [value]="c.city">{{ c.city }} ({{ c.count }})</option> }
                @if (city() && !hasCity()) { <option [value]="city()">{{ city() }} (0)</option> }
              </select>
            </label>
          }
        </div>
      </div>

      <!-- Categories -->
      <div class="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" [attr.aria-label]="'Categories' | t">
        <button type="button" (click)="setCategory('')" [attr.aria-pressed]="!category()"
          class="shrink-0 rounded-full border px-3 py-1.5 text-sm" [class]="!category() ? activeChip : chip">{{ 'All' | t }}</button>
        @for (c of categories; track c.key) {
          <button type="button" (click)="setCategory(c.key)" [attr.aria-pressed]="category() === c.key"
            class="inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-sm" [class]="category() === c.key ? activeChip : chip">
            <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">{{ c.icon }}</mat-icon>{{ c.label | t }}
          </button>
        }
      </div>

      <!-- Filters -->
      <div class="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <button type="button" (click)="filtersOpen.set(!filtersOpen())" [attr.aria-expanded]="filtersOpen()" data-testid="market-filters"
          class="inline-flex h-9 items-center gap-1 rounded-full border border-[#B8D1D3] bg-white px-3 font-semibold text-[#032D42] hover:border-[#007979]">
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">tune</mat-icon>{{ 'Filters' | t }}
          @if (activeFilters()) { <span class="rounded-full bg-[#007979] px-1.5 text-xs text-white">{{ activeFilters() }}</span> }
        </button>
        @if (activeFilters() || text() || category()) {
          <button type="button" (click)="clearFilters()" class="h-9 rounded-full px-3 font-semibold text-[#007979] hover:underline">{{ 'Clear filters' | t }}</button>
        }
        <span class="ml-auto text-slate-500">{{ (shown().items.length === 1 ? '1 item' : '{n} items') | t: { n: shown().items.length } }}</span>
      </div>
      @if (filtersOpen()) {
        <div class="mt-2 grid gap-3 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:grid-cols-3">
          <fieldset class="min-w-0">
            <legend class="text-sm font-semibold text-[#032D42]">{{ 'Price (FCFA)' | t }}</legend>
            <div class="mt-1 flex items-center gap-2">
              <input type="number" min="0" inputmode="numeric" [ngModel]="minPrice()" (ngModelChange)="setPrice('min', $event)" [attr.aria-label]="'Lowest price' | t" [placeholder]="'Min' | t"
                class="h-10 w-full min-w-0 rounded-xl border border-[#B8D1D3] px-3" />
              <span aria-hidden="true">–</span>
              <input type="number" min="0" inputmode="numeric" [ngModel]="maxPrice()" (ngModelChange)="setPrice('max', $event)" [attr.aria-label]="'Highest price' | t" [placeholder]="'Max' | t"
                class="h-10 w-full min-w-0 rounded-xl border border-[#B8D1D3] px-3" />
            </div>
          </fieldset>
          <fieldset>
            <legend class="text-sm font-semibold text-[#032D42]">{{ 'Condition' | t }}</legend>
            <div class="mt-2 flex flex-wrap gap-3 text-sm">
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="" [ngModel]="condition()" (ngModelChange)="setCondition($event)" />{{ 'Any' | t }}</label>
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="new" [ngModel]="condition()" (ngModelChange)="setCondition($event)" />{{ 'Brand new' | t }}</label>
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="used" [ngModel]="condition()" (ngModelChange)="setCondition($event)" />{{ 'Used' | t }}</label>
            </div>
          </fieldset>
          <label class="inline-flex items-center gap-2 self-end text-sm font-semibold text-[#032D42]">
            <input type="checkbox" class="h-5 w-5" [ngModel]="delivery()" (ngModelChange)="setDelivery($event)" />{{ 'Delivery possible' | t }}
          </label>
        </div>
      }

      @if (loading()) {
        <ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" aria-hidden="true">
          @for (n of skeleton; track n) {
            <li><div class="aspect-square animate-pulse rounded-xl bg-[#E5F4F4]"></div><div class="mt-2 h-4 w-2/3 rounded bg-[#E5F4F4]"></div></li>
          }
        </ul>
      } @else if (visible().length) {
        <ul class="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" data-testid="market-grid">
          @for (item of visible(); track item.id; let i = $index) {
            @if (i === shown().elsewhereFrom) {
              <li class="col-span-full border-t border-[#D6E6E7] pt-3 text-sm font-semibold text-[#032D42]" data-testid="market-elsewhere">
                {{ 'Elsewhere in {place}' | t: { place: countryLabel(country()) } }}
              </li>
            }
            <li class="min-w-0">
              <app-market-card [item]="item" [saved]="savedIds() ? savedIds()!.includes(item.id) : null" (toggleSave)="toggleSave($event)" />
            </li>
          }
        </ul>
        @if (shown().items.length > visible().length) {
          <div class="mt-6 text-center">
            <button type="button" (click)="pages.set(pages() + 1)" class="h-11 rounded-full border border-[#B8D1D3] bg-white px-6 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4]">{{ 'Show more' | t }}</button>
          </div>
        }
      } @else {
        <div class="mt-6 rounded-2xl border border-dashed border-[#B8D1D3] bg-white p-6 text-center" data-testid="market-empty">
          <mat-icon aria-hidden="true" class="!h-10 !w-10 !text-[40px] text-[#7FB8B9]">storefront</mat-icon>
          <p class="mt-2 text-sm text-slate-600">{{ (all().length ? 'No items match. Try another word, category or place.' : 'Nothing for sale yet.') | t }}</p>
          @if (city() || category() || text() || activeFilters()) {
            <button type="button" (click)="clearFilters(); setCity('')" class="mt-2 text-sm font-semibold text-[#007979] hover:underline">{{ 'See everything in {place}' | t: { place: country() ? countryLabel(country()) : ('every country' | t) } }}</button>
          }
          <a [routerLink]="signedIn() ? '/market/sell' : '/login'" class="mt-2 block text-sm font-semibold text-[#007979] hover:underline">{{ 'Sell something' | t }}</a>
        </div>
      }

      <p class="mt-8 rounded-2xl bg-[#F3F8F8] p-4 text-xs text-slate-600">
        {{ 'Zebron connects buyers and sellers. It takes no payment and does not deliver: you agree on everything with the seller. Meet in a public place and never send Mobile Money before you have seen the item.' | t }}
      </p>
    </div>
  `,
})
export class MarketComponent {
  private readonly market = inject(MarketService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly visitorCountry = inject(CountryService).country;

  protected readonly categories = MARKET_CATEGORIES;
  protected readonly skeleton = Array.from({ length: 12 }, (_, i) => i);
  protected readonly chip = 'border-[#D6E6E7] bg-white text-[#032D42] hover:border-[#007979]';
  protected readonly activeChip = 'border-[#007979] bg-[#007979] text-white';

  protected readonly loading = signal(true);
  protected readonly all = signal<MarketItem[]>([]);
  protected readonly country = signal('');
  protected readonly city = signal('');
  protected readonly category = signal('');
  protected readonly text = signal('');
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly condition = signal<'' | 'new' | 'used'>('');
  protected readonly delivery = signal(false);
  protected readonly filtersOpen = signal(false);
  protected readonly pages = signal(1);

  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? '');
  protected readonly signedIn = computed(() => !!this.uid());
  protected readonly savedIds = computed(() => (this.uid() ? this.market.saved() : null));

  protected readonly countries = computed(() => countryOptions(this.all(), this.country() || this.visitorCountry() || 'CM'));
  protected readonly cities = computed(() => cityOptions(this.all(), this.country()));
  protected readonly hasCity = computed(() => this.cities().some((c) => c.city.toLowerCase() === this.city().toLowerCase()));
  protected readonly filters = computed<MarketFilters>(() => ({
    ...NO_FILTERS,
    country: this.country(),
    city: this.city(),
    category: this.category(),
    text: this.text(),
    minPrice: this.minPrice(),
    maxPrice: this.maxPrice(),
    condition: this.condition(),
    delivery: this.delivery(),
  }));
  protected readonly shown = computed(() => browseItems(this.all(), this.filters()));
  protected readonly visible = computed(() => this.shown().items.slice(0, this.pages() * MARKET_PAGE_SIZE));
  protected readonly activeFilters = computed(
    () => (this.minPrice() !== null || this.maxPrice() !== null ? 1 : 0) + (this.condition() ? 1 : 0) + (this.delivery() ? 1 : 0),
  );

  constructor() {
    void this.load();
    // Saved hearts for signed-in members (one read).
    effect(() => {
      const uid = this.uid();
      if (uid) untracked(() => void this.market.loadSaved(uid));
    });
  }

  private async load(): Promise<void> {
    await this.choosePlace();
    try {
      this.all.set(await this.market.list());
    } catch (error) {
      console.error('[Market] Load failed:', error);
      this.toast.error(this.i18n.t('Market could not be loaded. Check your connection and try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  /** The place chosen before on this device, else the member's profile city, else the visitor's country. */
  private async choosePlace(): Promise<void> {
    try {
      const kept = JSON.parse(localStorage.getItem(PLACE_KEY) ?? 'null') as { country?: string; city?: string } | null;
      if (kept && typeof kept.country === 'string') {
        this.country.set(kept.country);
        this.city.set(typeof kept.city === 'string' ? kept.city : '');
        return;
      }
    } catch {
      // No storage: defaults below.
    }
    this.country.set(this.visitorCountry() || 'CM');
    const uid = this.auth.firebaseUser()?.uid;
    if (uid) {
      const profile = await this.market.profileCity(uid);
      if (/^[A-Z]{2}$/.test(profile.country)) this.country.set(profile.country);
      if (profile.city && (!profile.country || profile.country === this.country() || !/^[A-Z]{2}$/.test(profile.country))) this.city.set(profile.city);
    }
  }

  private keepPlace(): void {
    try {
      localStorage.setItem(PLACE_KEY, JSON.stringify({ country: this.country(), city: this.city() }));
    } catch {
      // Not kept: fine.
    }
  }

  protected countryLabel(code: string): string {
    return code ? countryName(code, this.i18n.language()) : this.i18n.t('Every country');
  }

  protected setCountry(value: string): void {
    this.country.set(value);
    this.city.set('');
    this.pages.set(1);
    this.keepPlace();
  }

  protected setCity(value: string): void {
    this.city.set(value);
    this.pages.set(1);
    this.keepPlace();
  }

  protected setCategory(value: string): void {
    this.category.set(value);
    this.pages.set(1);
  }

  protected setText(value: string): void {
    this.text.set(value ?? '');
    this.pages.set(1);
  }

  protected setPrice(which: 'min' | 'max', value: unknown): void {
    const amount = value === null || value === '' || !Number.isFinite(Number(value)) ? null : Math.max(0, Number(value));
    (which === 'min' ? this.minPrice : this.maxPrice).set(amount);
    this.pages.set(1);
  }

  protected setCondition(value: '' | 'new' | 'used'): void {
    this.condition.set(value);
    this.pages.set(1);
  }

  protected setDelivery(value: boolean): void {
    this.delivery.set(!!value);
    this.pages.set(1);
  }

  protected clearFilters(): void {
    this.category.set('');
    this.text.set('');
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.condition.set('');
    this.delivery.set(false);
    this.pages.set(1);
  }

  protected async toggleSave(id: string): Promise<void> {
    const uid = this.uid();
    if (!uid) {
      await this.router.navigate(['/login']);
      return;
    }
    try {
      const saved = await this.market.toggleSaved(uid, id);
      this.toast.success(this.i18n.t(saved ? 'Saved. Find it under Saved.' : 'Removed from saved items.'));
    } catch {
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    }
  }
}
