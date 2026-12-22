import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import { CountryService } from '../../core/country/country.service';
import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { MarketCardComponent } from './market-card.component';
import {
  CATEGORY_SEARCH_WORDS,
  MARKET_CATEGORIES,
  MARKET_PAGE_SIZE,
  MARKET_SORTS,
  MarketFilters,
  MarketItem,
  MarketSort,
  NO_FILTERS,
  VEHICLE_FUELS,
  VEHICLE_TRANSMISSIONS,
  VehicleFuel,
  VehicleTransmission,
  browseItems,
  cityOptions,
  countryOptions,
  followedItems,
  hasVehicleFilters,
  makeOptions,
} from './market.model';
import { Suggestion, rememberSearch, suggestions } from './market-search';
import { MarketService } from './market.service';
import { MarketFollowService } from './market-follow.service';

/** The place chosen at the top, kept on this device. */
const PLACE_KEY = 'zebron.market.place';
/** Recent searches, kept on this device. */
const RECENT_KEY = 'zebron.market.recent';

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
  imports: [PageBarComponent, FormsModule, RouterLink, MatIconModule, MatMenuModule, TranslatePipe, MarketCardComponent],
  template: `
    <div class="mt-16">
     <app-page-bar icon="storefront" [title]="'Market' | t" [text]="'Buy and sell near you. You deal directly with the seller.' | t">
       @if (signedIn()) {
         <a routerLink="/market/saved" class="zb-bar-action" [attr.aria-label]="'Saved' | t" data-testid="market-saved-link">
           <mat-icon aria-hidden="true">favorite_border</mat-icon><span class="max-sm:hidden">{{ 'Saved' | t }}</span>
         </a>
         <a routerLink="/market/mine" class="zb-bar-action max-sm:!hidden">{{ 'My items' | t }}</a>
       }
       <a [routerLink]="signedIn() ? '/market/sell' : '/login'" data-testid="market-sell" class="zb-bar-action-primary">
         <mat-icon aria-hidden="true">add</mat-icon>{{ 'Sell' | t }}
       </a>
       @if (signedIn()) {
         <!-- Phones: My items in the ⋮ menu. -->
         <button type="button" [matMenuTriggerFor]="marketMenu" [attr.aria-label]="'More' | t" [title]="'More' | t"
           class="inline-flex h-8 w-8 items-center justify-center rounded-full text-white hover:bg-always-white/15 sm:hidden" data-testid="market-more">
           <mat-icon aria-hidden="true">more_vert</mat-icon>
         </button>
         <mat-menu #marketMenu="matMenu" xPosition="before">
           <a mat-menu-item routerLink="/market/mine">
             <mat-icon aria-hidden="true">inventory_2</mat-icon><span>{{ 'My items' | t }}</span>
           </a>
         </mat-menu>
       }
     </app-page-bar>

     <div class="zb-page py-4 sm:py-6">
      <!-- Place and search -->
      <div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label class="relative block min-w-0">
          <span class="sr-only">{{ 'Search Market' | t }}</span>
          <mat-icon aria-hidden="true" class="pointer-events-none absolute left-3 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] !leading-none text-slate-400">search</mat-icon>
          <input type="search" [ngModel]="text()" (ngModelChange)="setText($event)" [placeholder]="'Search Market' | t" data-testid="market-search"
            role="combobox" autocomplete="off" aria-autocomplete="list" aria-controls="market-suggestions" [attr.aria-expanded]="showSuggestions()"
            [attr.aria-activedescendant]="highlighted() >= 0 ? 'market-suggestion-' + highlighted() : null"
            (focus)="searchFocused.set(true)" (blur)="searchFocused.set(false); remember()" (keydown)="onSearchKey($event)"
            class="h-11 w-full rounded-full border border-brand-line bg-white pl-10 pr-4 text-base outline-none focus:border-brand" />
          @if (showSuggestions()) {
            <ul id="market-suggestions" role="listbox" [attr.aria-label]="'Suggestions' | t" data-testid="market-suggestions"
              class="absolute left-0 right-0 top-12 z-30 overflow-hidden rounded-2xl border border-brand-line-soft bg-white py-1 text-sm shadow-lg">
              @for (s of suggested(); track s.kind + s.text; let i = $index) {
                <li [id]="'market-suggestion-' + i" role="option" [attr.aria-selected]="highlighted() === i"
                  (mousedown)="$event.preventDefault(); choose(s)"
                  class="flex cursor-pointer items-center gap-3 px-4 py-2 text-navy" [class.bg-brand-soft]="highlighted() === i">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] !leading-none text-slate-400">{{ s.kind === 'recent' ? 'history' : s.kind === 'category' ? 'category' : 'search' }}</mat-icon>
                  <span class="min-w-0 flex-1 truncate">{{ s.kind === 'category' ? (s.text | t) : s.text }}</span>
                  @if (s.kind === 'category') { <span class="shrink-0 text-xs text-slate-500">{{ 'Category' | t }}</span> }
                  @if (s.count) { <span class="shrink-0 text-xs text-slate-500">{{ s.count }}</span> }
                </li>
              }
            </ul>
          }
        </label>
        <div class="flex min-w-0 gap-2">
          <label class="min-w-0 flex-1 sm:w-40 sm:flex-none">
            <span class="sr-only">{{ 'Country' | t }}</span>
            <select [ngModel]="country()" (ngModelChange)="setCountry($event)" data-testid="market-country"
              class="h-11 w-full rounded-full border border-brand-line bg-white px-3 text-sm text-navy">
              @for (c of countries(); track c.country) { <option [value]="c.country">{{ countryLabel(c.country) }}</option> }
              <option value="">{{ 'Every country' | t }}</option>
            </select>
          </label>
          @if (country()) {
            <label class="min-w-0 flex-1 sm:w-44 sm:flex-none">
              <span class="sr-only">{{ 'City' | t }}</span>
              <select [ngModel]="city()" (ngModelChange)="setCity($event)" data-testid="market-city"
                class="h-11 w-full rounded-full border border-brand-line bg-white px-3 text-sm font-semibold text-navy">
                <option value="">{{ 'All of {country}' | t: { country: countryLabel(country()) } }}</option>
                @for (c of cities(); track c.city) { <option [value]="c.city">{{ c.city }} ({{ c.count }})</option> }
                @if (city() && !hasCity()) { <option [value]="city()">{{ city() }} (0)</option> }
              </select>
            </label>
          }
        </div>
      </div>

      <!-- Categories -->
      <!-- All stays in view; the other chips scroll beside it. -->
      <div class="mt-3 flex items-start gap-2">
        <button type="button" (click)="setCategory('')" [attr.aria-pressed]="!category()"
          data-testid="market-chip-all" class="shrink-0 rounded-full border px-3 py-1.5 text-sm" [class]="!category() ? activeChip : chip">{{ 'All' | t }}</button>
      <div class="relative min-w-0 flex-1">
      @if (chipsLeft()) {
        <button type="button" (click)="scrollChips(-1)" [attr.aria-label]="'Previous categories' | t" data-testid="market-chips-left"
          class="absolute left-0 top-0 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-line-soft bg-white text-navy shadow-md hover:border-brand">
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">chevron_left</mat-icon>
        </button>
      }
      <div #chips (scroll)="updateChipArrows()" class="flex gap-2 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none]" role="group" [attr.aria-label]="'Categories' | t">
        @for (c of categories; track c.key) {
          <button type="button" (click)="setCategory(c.key)" [attr.aria-pressed]="category() === c.key"
            class="inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-sm" [class]="category() === c.key ? activeChip : chip">
            <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">{{ c.icon }}</mat-icon>{{ c.label | t }}
          </button>
        }
      </div>
      @if (chipsRight()) {
        <button type="button" (click)="scrollChips(1)" [attr.aria-label]="'More categories' | t" data-testid="market-chips-right"
          class="absolute right-0 top-0 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-line-soft bg-white text-navy shadow-md hover:border-brand">
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">chevron_right</mat-icon>
        </button>
      }
      </div>
      </div>

      <!-- Filters -->
      <div class="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <button type="button" (click)="filtersOpen.set(!filtersOpen())" [attr.aria-expanded]="filtersOpen()" data-testid="market-filters"
          class="inline-flex h-9 items-center gap-1 rounded-full border border-brand-line bg-white px-3 font-semibold text-navy hover:border-brand">
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">tune</mat-icon>{{ 'Filters' | t }}
          @if (activeFilters()) { <span class="rounded-full bg-brand px-1.5 text-xs text-white">{{ activeFilters() }}</span> }
        </button>
        @if (activeFilters() || text() || category()) {
          <button type="button" (click)="clearFilters()" class="h-9 rounded-full px-3 font-semibold text-brand hover:underline">{{ 'Clear filters' | t }}</button>
        }
        <span class="ml-auto text-slate-500">{{ (shown().items.length === 1 ? '1 item' : '{n} items') | t: { n: shown().items.length } }}</span>
        <label class="inline-flex items-center gap-1 text-slate-600">
          <span class="sr-only">{{ 'Sort' | t }}</span>
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">sort</mat-icon>
          <select [ngModel]="sort()" (ngModelChange)="setSort($event)" data-testid="market-sort"
            class="h-9 rounded-full border border-brand-line bg-white px-2 text-sm text-navy">
            @for (s of sorts; track s.key) { <option [value]="s.key">{{ s.label | t }}</option> }
          </select>
        </label>
      </div>
      @if (text().trim() && !shown().exact && shown().items.length) {
        <p class="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="market-close-matches">
          {{ 'No exact matches for "{text}". Showing similar items.' | t: { text: text().trim() } }}
        </p>
      }
      @if (filtersOpen()) {
        <div class="mt-2 grid gap-3 rounded-2xl border border-brand-line-soft bg-white p-4 sm:grid-cols-3">
          <fieldset class="min-w-0">
            <legend class="text-sm font-semibold text-navy">{{ 'Price (FCFA)' | t }}</legend>
            <div class="mt-1 flex items-center gap-2">
              <input type="number" min="0" inputmode="numeric" [ngModel]="minPrice()" (ngModelChange)="setPrice('min', $event)" [attr.aria-label]="'Lowest price' | t" [placeholder]="'Min' | t"
                class="h-10 w-full min-w-0 rounded-xl border border-brand-line px-3" />
              <span aria-hidden="true">–</span>
              <input type="number" min="0" inputmode="numeric" [ngModel]="maxPrice()" (ngModelChange)="setPrice('max', $event)" [attr.aria-label]="'Highest price' | t" [placeholder]="'Max' | t"
                class="h-10 w-full min-w-0 rounded-xl border border-brand-line px-3" />
            </div>
          </fieldset>
          <fieldset>
            <legend class="text-sm font-semibold text-navy">{{ 'Condition' | t }}</legend>
            <div class="mt-2 flex flex-wrap gap-3 text-sm">
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="" [ngModel]="condition()" (ngModelChange)="setCondition($event)" />{{ 'Any' | t }}</label>
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="new" [ngModel]="condition()" (ngModelChange)="setCondition($event)" />{{ 'Brand new' | t }}</label>
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="used" [ngModel]="condition()" (ngModelChange)="setCondition($event)" />{{ 'Used' | t }}</label>
            </div>
          </fieldset>
          <label class="inline-flex items-center gap-2 self-end text-sm font-semibold text-navy">
            <input type="checkbox" class="h-5 w-5" [ngModel]="delivery()" (ngModelChange)="setDelivery($event)" />{{ 'Delivery possible' | t }}
          </label>
          @if (category() === 'vehicles') {
            <div class="grid gap-3 border-t border-brand-line-soft pt-3 sm:col-span-3 sm:grid-cols-3" data-testid="market-vehicle-filters">
              <label class="block text-sm font-semibold text-navy">{{ 'Make' | t }}
                <select [ngModel]="make()" (ngModelChange)="setVehicle('make', $event)" class="mt-1 block h-10 w-full rounded-xl border border-brand-line bg-white px-3 font-normal">
                  <option value="">{{ 'Any' | t }}</option>
                  @for (m of makes(); track m) { <option [value]="m">{{ m }}</option> }
                </select>
              </label>
              <fieldset class="min-w-0">
                <legend class="text-sm font-semibold text-navy">{{ 'Year' | t }}</legend>
                <div class="mt-1 flex items-center gap-2">
                  <input type="number" inputmode="numeric" [ngModel]="yearMin()" (ngModelChange)="setVehicle('yearMin', $event)" [attr.aria-label]="'From year' | t" [placeholder]="'From' | t" class="h-10 w-full min-w-0 rounded-xl border border-brand-line px-3" />
                  <span aria-hidden="true">–</span>
                  <input type="number" inputmode="numeric" [ngModel]="yearMax()" (ngModelChange)="setVehicle('yearMax', $event)" [attr.aria-label]="'To year' | t" [placeholder]="'To' | t" class="h-10 w-full min-w-0 rounded-xl border border-brand-line px-3" />
                </div>
              </fieldset>
              <label class="block text-sm font-semibold text-navy">{{ 'Highest mileage (km)' | t }}
                <input type="number" min="0" inputmode="numeric" [ngModel]="mileageMax()" (ngModelChange)="setVehicle('mileageMax', $event)" class="mt-1 block h-10 w-full rounded-xl border border-brand-line px-3 font-normal" />
              </label>
              <label class="block text-sm font-semibold text-navy">{{ 'Fuel' | t }}
                <select [ngModel]="fuel()" (ngModelChange)="setVehicle('fuel', $event)" class="mt-1 block h-10 w-full rounded-xl border border-brand-line bg-white px-3 font-normal">
                  <option value="">{{ 'Any' | t }}</option>
                  @for (f of fuels; track f.key) { <option [value]="f.key">{{ f.label | t }}</option> }
                </select>
              </label>
              <label class="block text-sm font-semibold text-navy">{{ 'Gearbox' | t }}
                <select [ngModel]="transmission()" (ngModelChange)="setVehicle('transmission', $event)" class="mt-1 block h-10 w-full rounded-xl border border-brand-line bg-white px-3 font-normal">
                  <option value="">{{ 'Any' | t }}</option>
                  @for (g of transmissions; track g.key) { <option [value]="g.key">{{ g.label | t }}</option> }
                </select>
              </label>
              <label class="inline-flex items-center gap-2 self-end text-sm font-semibold text-navy">
                <input type="checkbox" class="h-5 w-5" [ngModel]="customsCleared()" (ngModelChange)="setVehicle('customsCleared', $event)" />{{ 'Customs cleared' | t }}
              </label>
            </div>
          }
        </div>
      }

      <!-- From sellers you follow: newest items of followed members and company pages (no search or filters). -->
      @if (fromFollowed().length) {
        <section class="mt-4" data-testid="market-followed">
          <h2 class="text-sm font-semibold text-navy">{{ 'From sellers you follow' | t }}</h2>
          <ul class="mt-2 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
            @for (item of fromFollowed(); track item.id) {
              <li class="w-36 shrink-0 sm:w-40">
                <app-market-card [item]="item" [saved]="savedIds() ? savedIds()!.includes(item.id) : null" (toggleSave)="toggleSave($event)" />
              </li>
            }
          </ul>
        </section>
      }

      @if (loading()) {
        <ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" aria-hidden="true">
          @for (n of skeleton; track n) {
            <li><div class="aspect-square animate-pulse rounded-xl bg-brand-soft"></div><div class="mt-2 h-4 w-2/3 rounded bg-brand-soft"></div></li>
          }
        </ul>
      } @else if (visible().length) {
        <ul class="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" data-testid="market-grid">
          @for (item of visible(); track item.id; let i = $index) {
            @if (i === shown().elsewhereFrom) {
              <li class="col-span-full border-t border-brand-line-soft pt-3 text-sm font-semibold text-navy" data-testid="market-elsewhere">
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
            <button type="button" (click)="pages.set(pages() + 1)" class="h-11 rounded-full border border-brand-line bg-white px-6 text-sm font-semibold text-brand hover:bg-brand-soft">{{ 'Show more' | t }}</button>
          </div>
        }
      } @else {
        <div class="mt-6 rounded-2xl border border-dashed border-brand-line bg-white p-6 text-center" data-testid="market-empty">
          <mat-icon aria-hidden="true" class="!h-10 !w-10 !text-[40px] text-[#7FB8B9]">storefront</mat-icon>
          <p class="mt-2 text-sm text-slate-600">{{ (all().length ? 'No items match. Try another word, category or place.' : 'Nothing for sale yet.') | t }}</p>
          @if (city() || category() || text() || activeFilters()) {
            <button type="button" (click)="clearFilters(); setCity('')" class="mt-2 text-sm font-semibold text-brand hover:underline">{{ 'See everything in {place}' | t: { place: country() ? countryLabel(country()) : ('every country' | t) } }}</button>
          }
          <a [routerLink]="signedIn() ? '/market/sell' : '/login'" class="mt-2 block text-sm font-semibold text-brand hover:underline">{{ 'Sell something' | t }}</a>
        </div>
      }

      <p class="mt-8 rounded-2xl bg-canvas p-4 text-xs text-slate-600">
        {{ 'Zebron connects buyers and sellers. It takes no payment and does not deliver: you agree on everything with the seller. Meet in a public place and never send Mobile Money before you have seen the item.' | t }}
      </p>
     </div>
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
  private readonly follows = inject(MarketFollowService);

  protected readonly categories = MARKET_CATEGORIES;
  protected readonly skeleton = Array.from({ length: 12 }, (_, i) => i);
  protected readonly chip = 'border-brand-line-soft bg-white text-navy hover:border-brand';

  // Category chips scroll sideways; the arrows show when more chips are hidden.
  private readonly chipRow = viewChild<ElementRef<HTMLElement>>('chips');
  protected readonly chipsLeft = signal(false);
  protected readonly chipsRight = signal(false);
  private readonly chipArrows = afterNextRender(() => {
    this.updateChipArrows();
    const row = this.chipRow()?.nativeElement;
    if (row && typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.updateChipArrows()).observe(row);
  });

  protected updateChipArrows(): void {
    const row = this.chipRow()?.nativeElement;
    if (!row) return;
    this.chipsLeft.set(row.scrollLeft > 4);
    this.chipsRight.set(row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
  }

  protected scrollChips(direction: 1 | -1): void {
    const row = this.chipRow()?.nativeElement;
    row?.scrollBy({ left: direction * Math.max(160, row.clientWidth * 0.7), behavior: 'smooth' });
  }
  protected readonly activeChip = 'border-brand bg-brand text-white';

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
  protected readonly sort = signal<MarketSort>('best');
  protected readonly sorts = MARKET_SORTS;
  // Vehicle filters (shown under Vehicles).
  protected readonly fuels = VEHICLE_FUELS;
  protected readonly transmissions = VEHICLE_TRANSMISSIONS;
  protected readonly make = signal('');
  protected readonly yearMin = signal<number | null>(null);
  protected readonly yearMax = signal<number | null>(null);
  protected readonly mileageMax = signal<number | null>(null);
  protected readonly fuel = signal<VehicleFuel | ''>('');
  protected readonly transmission = signal<VehicleTransmission | ''>('');
  protected readonly customsCleared = signal(false);
  protected readonly makes = computed(() => makeOptions(this.all()));
  // Suggestions under the search box.
  protected readonly searchFocused = signal(false);
  protected readonly highlighted = signal(-1);
  private readonly recent = signal<string[]>(this.readRecent());
  private readonly categoryWords = MARKET_CATEGORIES.map((c) => ({ key: c.key, label: c.label, words: CATEGORY_SEARCH_WORDS[c.key] ?? '' }));
  protected readonly suggested = computed<Suggestion[]>(() =>
    this.searchFocused() ? suggestions(this.placeItems(), this.text(), this.recent(), this.categoryWords) : [],
  );
  protected readonly showSuggestions = computed(() => this.searchFocused() && this.suggested().length > 0);
  /** Items of the chosen country (suggestions count what the buyer can see). */
  private readonly placeItems = computed(() =>
    this.all().filter((item) => item.status === 'active' && (!this.country() || item.country === this.country())),
  );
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
    sort: this.sort(),
    ...(this.category() === 'vehicles'
      ? {
          make: this.make(),
          yearMin: this.yearMin(),
          yearMax: this.yearMax(),
          mileageMax: this.mileageMax(),
          fuel: this.fuel(),
          transmission: this.transmission(),
          customsCleared: this.customsCleared(),
        }
      : {}),
  }));
  /** Newest items of sellers the member follows, when nothing is searched or filtered. */
  protected readonly fromFollowed = computed(() => {
    const followed = this.follows.followed();
    if (!followed || !this.uid() || this.text().trim() || this.category() || this.activeFilters()) return [];
    return followedItems(this.all(), followed, this.country());
  });
  protected readonly shown = computed(() => browseItems(this.all(), this.filters()));
  protected readonly visible = computed(() => this.shown().items.slice(0, this.pages() * MARKET_PAGE_SIZE));
  protected readonly activeFilters = computed(
    () =>
      (this.minPrice() !== null || this.maxPrice() !== null ? 1 : 0) +
      (this.condition() ? 1 : 0) +
      (this.delivery() ? 1 : 0) +
      (hasVehicleFilters(this.filters()) ? 1 : 0),
  );

  constructor() {
    void this.load();
    // Saved hearts for signed-in members (one read).
    effect(() => {
      const uid = this.uid();
      if (uid) {
        untracked(() => {
          void this.market.loadSaved(uid);
          // Sellers the member follows (two small queries per visit, then kept).
          void this.follows.load(uid);
        });
      }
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
    this.highlighted.set(-1);
    this.pages.set(1);
  }

  protected setSort(value: MarketSort): void {
    this.sort.set(value);
    this.pages.set(1);
  }

  protected setVehicle(which: 'make' | 'yearMin' | 'yearMax' | 'mileageMax' | 'fuel' | 'transmission' | 'customsCleared', value: unknown): void {
    const amount = value === null || value === '' || !Number.isFinite(Number(value)) ? null : Math.max(0, Math.round(Number(value)));
    if (which === 'make') this.make.set(String(value ?? ''));
    else if (which === 'yearMin') this.yearMin.set(amount);
    else if (which === 'yearMax') this.yearMax.set(amount);
    else if (which === 'mileageMax') this.mileageMax.set(amount);
    else if (which === 'fuel') this.fuel.set((value as VehicleFuel | '') ?? '');
    else if (which === 'transmission') this.transmission.set((value as VehicleTransmission | '') ?? '');
    else this.customsCleared.set(!!value);
    this.pages.set(1);
  }

  /** A suggestion picked: a category chip, or the words in the box. */
  protected choose(s: Suggestion): void {
    if (s.kind === 'category' && s.category) {
      this.setCategory(s.category);
      this.setText('');
    } else {
      this.setText(s.text);
      this.remember();
    }
    this.searchFocused.set(false);
  }

  protected onSearchKey(event: KeyboardEvent): void {
    const list = this.suggested();
    if (event.key === 'ArrowDown' && list.length) {
      event.preventDefault();
      this.searchFocused.set(true);
      this.highlighted.set((this.highlighted() + 1) % list.length);
    } else if (event.key === 'ArrowUp' && list.length) {
      event.preventDefault();
      this.highlighted.set(this.highlighted() <= 0 ? list.length - 1 : this.highlighted() - 1);
    } else if (event.key === 'Enter') {
      const picked = list[this.highlighted()];
      if (picked && this.showSuggestions()) {
        event.preventDefault();
        this.choose(picked);
      } else {
        this.remember();
        this.searchFocused.set(false);
      }
    } else if (event.key === 'Escape') {
      this.searchFocused.set(false);
    }
  }

  /** Keeps the search in Recent searches (on this device only). */
  protected remember(): void {
    const next = rememberSearch(this.recent(), this.text());
    if (next.join('|') === this.recent().join('|')) return;
    this.recent.set(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // Not kept: fine.
    }
  }

  private readRecent(): string[] {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as unknown;
      return Array.isArray(list) ? list.filter((s): s is string => typeof s === 'string').slice(0, 6) : [];
    } catch {
      return [];
    }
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
    this.make.set('');
    this.yearMin.set(null);
    this.yearMax.set(null);
    this.mileageMax.set(null);
    this.fuel.set('');
    this.transmission.set('');
    this.customsCleared.set(false);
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
