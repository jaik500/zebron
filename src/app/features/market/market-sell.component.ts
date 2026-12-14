import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { CountryService } from '../../core/country/country.service';
import { WORLD_COUNTRY_CODES, countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { CompanyFollowService } from '../companies/company-page.service';
import {
  MARKET_CATEGORIES,
  MAX_MARKET_PHOTOS,
  MarketCondition,
  MarketPhoto,
  PROHIBITED_ITEMS,
  VEHICLE_FUELS,
  VEHICLE_MAKES,
  VEHICLE_ORIGINS,
  VEHICLE_TRANSMISSIONS,
  VEHICLE_TYPES,
  titleForCategory,
} from './market.model';
import { MarketSeller, MarketService } from './market.service';

/** Cities offered while typing (any city can be typed). */
const CAMEROON_CITIES = [
  'Douala', 'Yaoundé', 'Bafoussam', 'Bamenda', 'Garoua', 'Maroua', 'Ngaoundéré', 'Bertoua', 'Buea', 'Limbe',
  'Kribi', 'Ebolowa', 'Kumba', 'Nkongsamba', 'Edéa', 'Dschang', 'Foumban', 'Mbalmayo', 'Sangmélima', 'Tiko',
];

interface PhotoSlot {
  /** Already stored (editing). */
  stored?: MarketPhoto;
  /** Picked now, shrunk, not uploaded yet. */
  prepared?: { blob: Blob; width: number; height: number };
  previewUrl: string;
}

/**
 * /market/sell and /market/:id/edit (network plan 6a): the quick sell form,
 * phone first. The first time, the member confirms they are 18 or older
 * (the date of birth given for Services, or a new one) and accepts the
 * prohibited items list. Photos (up to 5) are shrunk in the browser to about
 * 150 KB each and uploaded when the item is saved; marketItemAction checks
 * everything again.
 */
@Component({
  selector: 'app-market-sell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-2xl px-3 py-4 sm:px-6 sm:py-6">
      <a [routerLink]="id() ? ['/market', id()] : '/market'" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">arrow_back</mat-icon>{{ 'Back' | t }}
      </a>
      <h1 class="mt-2 text-2xl font-semibold text-[#032D42]">{{ (id() ? 'Edit your item' : 'Sell an item') | t }}</h1>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (seller()?.hasBirthDate && !seller()?.adult) {
        <p class="mt-4 rounded-2xl border border-[#D6E6E7] bg-white p-4 text-sm text-slate-700" data-testid="market-under-18">
          {{ 'You must be 18 or older to sell on Market. You can still browse and save items.' | t }}
        </p>
      } @else if (!seller()?.accepted) {
        <!-- First time: age and the prohibited items list -->
        <form class="mt-4 space-y-4 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-6" (ngSubmit)="accept()" data-testid="market-rules-form">
          <p class="text-sm text-slate-700">{{ 'Before your first item: Market is for people aged 18 or older, and some things may not be sold.' | t }}</p>
          @if (!seller()?.hasBirthDate) {
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Date of birth' | t }}
                <input type="date" name="birthDate" required [(ngModel)]="birthDate" [max]="today" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] px-3 font-normal" />
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Country' | t }}
                <select name="sellerCountry" required [(ngModel)]="sellerCountry" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  @for (c of countries(); track c.code) { <option [value]="c.code">{{ c.label }}</option> }
                </select>
              </label>
            </div>
            <p class="text-xs text-slate-500">{{ 'Your date of birth is not shown to anyone. It is also used for Services, and you cannot change it later yourself.' | t }}</p>
          }
          <div class="rounded-xl bg-[#FFF7ED] p-3">
            <h2 class="text-sm font-semibold text-[#7C2D12]">{{ 'Not allowed on Market' | t }}</h2>
            <ul class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-[#7C2D12]" data-testid="market-prohibited">
              @for (p of prohibited; track p) { <li>{{ p | t }}</li> }
            </ul>
          </div>
          <label class="flex items-start gap-2 text-sm font-semibold text-[#032D42]">
            <input type="checkbox" name="agree" required [(ngModel)]="agree" class="mt-0.5 h-5 w-5 shrink-0" />
            {{ 'I am 18 or older and I will not sell these items. Zebron may remove items and accounts that break these rules.' | t }}
          </label>
          <button type="submit" [disabled]="busy() || !agree || (!seller()?.hasBirthDate && (!birthDate || !sellerCountry))" class="h-11 rounded-full bg-[#007979] px-5 text-sm font-semibold text-white hover:bg-[#006666] disabled:opacity-60">{{ 'Continue' | t }}</button>
        </form>
      } @else {
        <form class="mt-4 space-y-4 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-6" (ngSubmit)="save()" data-testid="market-form">
          <!-- Photos -->
          <fieldset>
            <legend class="text-sm font-semibold text-[#032D42]">{{ 'Photos ({n} of {max})' | t: { n: photos().length, max: maxPhotos } }}</legend>
            <p class="text-xs text-slate-500">{{ 'The first photo is shown in the list. Clear photos in daylight sell faster.' | t }}</p>
            <ul class="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              @for (p of photos(); track p.previewUrl; let i = $index) {
                <li class="relative aspect-square overflow-hidden rounded-xl bg-[#E5F4F4]">
                  <img [src]="p.previewUrl" [alt]="'Photo {n}' | t: { n: i + 1 }" class="h-full w-full object-cover" />
                  @if (i === 0) { <span class="absolute bottom-1 left-1 rounded-full bg-[#032D42]/80 px-2 text-xs font-semibold text-white">{{ 'Cover' | t }}</span> }
                  <span class="absolute right-1 top-1 flex gap-1">
                    @if (i > 0) {
                      <button type="button" (click)="makeCover(i)" class="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#032D42]" [attr.aria-label]="'Make photo {n} the cover' | t: { n: i + 1 }">
                        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">star</mat-icon>
                      </button>
                    }
                    <button type="button" (click)="removePhoto(i)" class="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-red-700" [attr.aria-label]="'Remove photo {n}' | t: { n: i + 1 }">
                      <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">close</mat-icon>
                    </button>
                  </span>
                </li>
              }
              @if (photos().length < maxPhotos) {
                <li>
                  <label class="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#B8D1D3] text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4]">
                    <mat-icon aria-hidden="true">{{ preparing() ? 'hourglass_top' : 'add_a_photo' }}</mat-icon>
                    {{ (preparing() ? 'Preparing…' : 'Add photos') | t }}
                    <input type="file" accept="image/*" multiple class="sr-only" (change)="pick($event)" [disabled]="preparing()" data-testid="market-photo-input" />
                  </label>
                </li>
              }
            </ul>
          </fieldset>

          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Title' | t }}
            <input name="title" required minlength="3" maxlength="100" [(ngModel)]="title" [placeholder]="(category === 'vehicles' ? 'For example: Toyota Corolla 2012, clean' : 'For example: Samsung Galaxy A14, 128 GB') | t" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] px-3 font-normal" />
          </label>
          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Category' | t }}
            <select name="category" required [ngModel]="category" (ngModelChange)="chooseCategory($event)" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
              <option value="" disabled>{{ 'Choose a category' | t }}</option>
              @for (c of categories; track c.key) { <option [value]="c.key">{{ c.label | t }}</option> }
            </select>
          </label>
          <!-- Vehicles: the details buyers ask first (checkVehicle in functions/src/market-items-policy.ts). -->
          @if (category === 'vehicles') {
            <fieldset class="grid gap-3 rounded-2xl border border-[#D6E6E7] bg-[#F7FBFB] p-4 sm:grid-cols-2" data-testid="market-vehicle">
              <legend class="px-1 text-sm font-semibold text-[#032D42]">{{ 'Vehicle details' | t }}</legend>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Type' | t }}
                <select name="vehicleType" required [(ngModel)]="vehicleType" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  <option value="" disabled>{{ 'Choose' | t }}</option>
                  @for (v of vehicleTypes; track v.key) { <option [value]="v.key">{{ v.label | t }}</option> }
                </select>
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Make' | t }}
                <input name="vehicleMake" required minlength="2" maxlength="30" [(ngModel)]="vehicleMake" list="market-makes" [placeholder]="'For example: Toyota' | t" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal" />
                <datalist id="market-makes">@for (m of vehicleMakes; track m) { <option [value]="m"></option> }</datalist>
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Model' | t }}
                <input name="vehicleModel" maxlength="40" [(ngModel)]="vehicleModel" [placeholder]="'For example: Corolla' | t" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal" />
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Year' | t }}
                <input type="number" name="vehicleYear" required min="1950" [max]="latestYear" inputmode="numeric" [(ngModel)]="vehicleYear" [placeholder]="'For example: 2012' | t" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal" />
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Mileage (km)' | t }}
                <input type="number" name="vehicleMileage" min="0" max="2000000" inputmode="numeric" [(ngModel)]="vehicleMileage" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal" />
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Fuel' | t }}
                <select name="vehicleFuel" [(ngModel)]="vehicleFuel" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  <option value="">{{ 'Not said' | t }}</option>
                  @for (v of vehicleFuels; track v.key) { <option [value]="v.key">{{ v.label | t }}</option> }
                </select>
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Gearbox' | t }}
                <select name="vehicleTransmission" [(ngModel)]="vehicleTransmission" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  <option value="">{{ 'Not said' | t }}</option>
                  @for (v of vehicleTransmissions; track v.key) { <option [value]="v.key">{{ v.label | t }}</option> }
                </select>
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Where it comes from' | t }}
                <select name="vehicleOrigin" [(ngModel)]="vehicleOrigin" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  <option value="">{{ 'Not said' | t }}</option>
                  @for (v of vehicleOrigins; track v.key) { <option [value]="v.key">{{ v.label | t }}</option> }
                </select>
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Customs cleared' | t }}
                <select name="vehicleCustoms" [(ngModel)]="vehicleCustoms" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  <option value="">{{ 'Not said' | t }}</option>
                  <option value="yes">{{ 'Yes' | t }}</option>
                  <option value="no">{{ 'No' | t }}</option>
                </select>
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Registration papers in your name' | t }}
                <select name="vehiclePapers" [(ngModel)]="vehiclePapers" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  <option value="">{{ 'Not said' | t }}</option>
                  <option value="yes">{{ 'Yes' | t }}</option>
                  <option value="no">{{ 'No' | t }}</option>
                </select>
              </label>
            </fieldset>
          }

          @if (category !== 'free') {
            <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Price ({currency})' | t: { currency: currency === 'XAF' ? 'FCFA' : currency } }}
                <input type="number" name="price" min="0" inputmode="numeric" [(ngModel)]="price" [required]="!negotiable" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] px-3 font-normal" />
              </label>
              <label class="block text-sm font-semibold text-[#032D42]">{{ 'Currency' | t }}
                <select name="currency" [(ngModel)]="currency" class="mt-1 block h-11 rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                  <option value="XAF">FCFA</option>
                  <option value="USD">USD</option>
                </select>
              </label>
            </div>
            <label class="flex items-center gap-2 text-sm text-[#032D42]">
              <input type="checkbox" name="negotiable" [(ngModel)]="negotiable" class="h-5 w-5" />{{ 'Negotiable (leave the price at 0 to show only "Negotiable")' | t }}
            </label>
          }

          <fieldset>
            <legend class="text-sm font-semibold text-[#032D42]">{{ 'Condition' | t }}</legend>
            <div class="mt-1 flex gap-4 text-sm">
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="new" [(ngModel)]="condition" />{{ 'Brand new' | t }}</label>
              <label class="inline-flex items-center gap-1"><input type="radio" name="condition" value="used" [(ngModel)]="condition" />{{ 'Used' | t }}</label>
            </div>
          </fieldset>

          <div class="grid gap-3 sm:grid-cols-3">
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'Country' | t }}
              <select name="country" required [(ngModel)]="country" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal">
                @for (c of countries(); track c.code) { <option [value]="c.code">{{ c.label }}</option> }
              </select>
            </label>
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'City' | t }}
              <input name="city" required minlength="2" maxlength="60" [(ngModel)]="city" list="market-cities" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] px-3 font-normal" />
              <datalist id="market-cities">@for (c of cityList; track c) { <option [value]="c"></option> }</datalist>
            </label>
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'Neighbourhood' | t }}
              <input name="neighbourhood" maxlength="60" [(ngModel)]="neighbourhood" [placeholder]="'For example: Akwa' | t" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] px-3 font-normal" />
            </label>
          </div>
          <p class="-mt-2 text-xs text-slate-500">{{ 'Only the neighbourhood and city are shown. Never put your exact address.' | t }}</p>

          <fieldset>
            <legend class="text-sm font-semibold text-[#032D42]">{{ 'Delivery or pickup' | t }}</legend>
            <div class="mt-1 flex flex-wrap gap-4 text-sm">
              <label class="inline-flex items-center gap-1"><input type="radio" name="delivery" [value]="true" [(ngModel)]="delivery" />{{ 'Delivery possible' | t }}</label>
              <label class="inline-flex items-center gap-1"><input type="radio" name="delivery" [value]="false" [(ngModel)]="delivery" />{{ 'Pickup only' | t }}</label>
            </div>
          </fieldset>

          <label class="block text-sm font-semibold text-[#032D42]">{{ 'Description (optional)' | t }}
            <textarea name="description" rows="4" maxlength="3000" [(ngModel)]="description" [placeholder]="'Size, model, what is included, any defects.' | t" class="mt-1 block w-full rounded-xl border border-[#B8D1D3] px-3 py-2 font-normal"></textarea>
          </label>

          @if (companies().length) {
            <label class="block text-sm font-semibold text-[#032D42]">{{ 'Sell as' | t }}
              <select name="companyId" [(ngModel)]="companyId" class="mt-1 block h-11 w-full rounded-xl border border-[#B8D1D3] bg-white px-3 font-normal" data-testid="market-sell-as">
                <option value="">{{ 'Myself' | t }}</option>
                @for (c of companies(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
              </select>
            </label>
          }

          <p class="text-xs text-slate-500">{{ 'Zebron takes no payment and does not deliver. Your item is listed for 30 days; you can renew it from My items.' | t }}</p>
          <button type="submit" [disabled]="busy() || preparing() || !photos().length" data-testid="market-save" class="h-11 w-full rounded-full bg-[#007979] px-5 text-sm font-semibold text-white hover:bg-[#006666] disabled:opacity-60 sm:w-auto">
            {{ (busy() ? 'Saving…' : id() ? 'Save changes' : 'Publish') | t }}
          </button>
        </form>
      }
    </div>
  `,
})
export class MarketSellComponent implements OnDestroy {
  /** The item to edit (route /market/:id/edit); empty for a new one. */
  readonly id = input<string>('');

  private readonly market = inject(MarketService);
  private readonly companiesService = inject(CompanyFollowService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly visitorCountry = inject(CountryService).country;

  protected readonly categories = MARKET_CATEGORIES;
  protected readonly prohibited = PROHIBITED_ITEMS;
  protected readonly maxPhotos = MAX_MARKET_PHOTOS;
  protected readonly cityList = CAMEROON_CITIES;
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly preparing = signal(false);
  protected readonly seller = signal<MarketSeller | null>(null);
  protected readonly photos = signal<PhotoSlot[]>([]);
  protected readonly companies = signal<{ id: string; name: string }[]>([]);
  protected readonly countries = computed(() => {
    const language = this.i18n.language();
    const collator = new Intl.Collator(language === 'fr' ? 'fr' : 'en');
    return WORLD_COUNTRY_CODES.map((code) => ({ code, label: countryName(code, language) })).sort((a, b) => collator.compare(a.label, b.label));
  });

  protected birthDate = '';
  protected sellerCountry = '';
  protected agree = false;
  protected title = '';
  protected category = '';

  /** Choosing a category fills a generic title (e.g. "Phone for sale") unless the seller wrote their own. */
  protected chooseCategory(category: string): void {
    this.category = category;
    this.title = titleForCategory(this.title, category, (text) => this.i18n.t(text));
  }
  protected description = '';
  protected price: number | null = null;
  protected negotiable = false;
  protected currency = 'XAF';
  protected condition: MarketCondition = 'used';
  protected country = '';
  protected city = '';
  protected neighbourhood = '';
  protected delivery = false;
  protected companyId = '';

  // Vehicle details (category Vehicles).
  protected readonly vehicleTypes = VEHICLE_TYPES;
  protected readonly vehicleFuels = VEHICLE_FUELS;
  protected readonly vehicleTransmissions = VEHICLE_TRANSMISSIONS;
  protected readonly vehicleOrigins = VEHICLE_ORIGINS;
  protected readonly vehicleMakes = VEHICLE_MAKES;
  protected readonly latestYear = new Date().getFullYear() + 1;
  protected vehicleType = '';
  protected vehicleMake = '';
  protected vehicleModel = '';
  protected vehicleYear: number | null = null;
  protected vehicleMileage: number | null = null;
  protected vehicleFuel = '';
  protected vehicleTransmission = '';
  protected vehicleOrigin = '';
  protected vehicleCustoms: '' | 'yes' | 'no' = '';
  protected vehiclePapers: '' | 'yes' | 'no' = '';
  /** The id photos are uploaded under (a new id for a new item). */
  private itemId = '';
  private removedStored: MarketPhoto[] = [];

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      const id = this.id();
      if (uid) untracked(() => void this.load(uid, id));
    });
  }

  ngOnDestroy(): void {
    this.photos().forEach((p) => p.prepared && URL.revokeObjectURL(p.previewUrl));
  }

  private async load(uid: string, id: string): Promise<void> {
    this.loading.set(true);
    try {
      const [seller, item, companies] = await Promise.all([
        this.market.seller(uid),
        id ? this.market.get(id) : Promise.resolve(null),
        this.companiesService.companiesToPostAs(),
      ]);
      this.seller.set(seller);
      this.companies.set(companies.map((c) => ({ id: c.id, name: c.name })));
      const home = this.visitorCountry() || seller.country || 'CM';
      this.sellerCountry = seller.country || home;
      this.country = home;
      this.currency = home === 'US' ? 'USD' : 'XAF';
      if (id && (!item || item.sellerId !== uid)) {
        this.toast.error(this.i18n.t('This item no longer exists.'));
        await this.router.navigate(['/market/mine']);
        return;
      }
      if (item) {
        this.itemId = item.id;
        this.title = item.title;
        this.category = item.category;
        this.description = item.description;
        this.price = item.price;
        this.negotiable = item.negotiable;
        this.currency = item.currency;
        this.condition = item.condition;
        this.country = item.country;
        this.city = item.city;
        this.neighbourhood = item.neighbourhood;
        this.delivery = item.delivery;
        this.companyId = item.company?.id ?? '';
        if (item.vehicle) {
          const v = item.vehicle;
          const yesNo = (b: boolean | null) => (b === true ? 'yes' : b === false ? 'no' : '');
          this.vehicleType = v.type;
          this.vehicleMake = v.make;
          this.vehicleModel = v.model;
          this.vehicleYear = v.year;
          this.vehicleMileage = v.mileage;
          this.vehicleFuel = v.fuel;
          this.vehicleTransmission = v.transmission;
          this.vehicleOrigin = v.origin;
          this.vehicleCustoms = yesNo(v.customsCleared);
          this.vehiclePapers = yesNo(v.papersInName);
        }
        this.photos.set(item.photos.map((stored) => ({ stored, previewUrl: stored.url })));
      } else {
        this.itemId = this.market.newId();
        const profile = await this.market.profileCity(uid);
        if (profile.city) this.city = profile.city;
      }
    } catch (error) {
      console.error('[Market sell] Load failed:', error);
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async accept(): Promise<void> {
    await this.run(async () => {
      const hasBirth = this.seller()?.hasBirthDate;
      await this.market.acceptRules(hasBirth ? undefined : { birthDate: this.birthDate, country: this.sellerCountry });
      this.seller.set({ hasBirthDate: true, adult: true, accepted: true, country: this.seller()?.country || this.sellerCountry });
    });
  }

  protected async pick(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []).slice(0, MAX_MARKET_PHOTOS - this.photos().length);
    inputEl.value = '';
    if (!files.length) return;
    this.preparing.set(true);
    try {
      for (const file of files) {
        try {
          const prepared = await this.market.preparePhoto(file);
          this.photos.update((list) => [...list, { prepared, previewUrl: prepared.previewUrl }]);
        } catch (error) {
          this.toast.error(this.i18n.t(error instanceof Error ? error.message : 'This photo could not be opened. Try another one.'));
        }
      }
    } finally {
      this.preparing.set(false);
    }
  }

  protected removePhoto(index: number): void {
    const slot = this.photos()[index];
    if (slot.prepared) URL.revokeObjectURL(slot.previewUrl);
    if (slot.stored) this.removedStored.push(slot.stored);
    this.photos.update((list) => list.filter((_, i) => i !== index));
  }

  protected makeCover(index: number): void {
    this.photos.update((list) => [list[index], ...list.filter((_, i) => i !== index)]);
  }

  protected async save(): Promise<void> {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid) return;
    await this.run(async () => {
      const uploaded: MarketPhoto[] = [];
      try {
        const photos: MarketPhoto[] = [];
        for (const [index, slot] of this.photos().entries()) {
          if (slot.stored) {
            photos.push(slot.stored);
          } else if (slot.prepared) {
            const photo = await this.market.uploadPhoto(uid, this.itemId, slot.prepared, index);
            uploaded.push(photo);
            photos.push(photo);
          }
        }
        const id = await this.market.save({
          id: this.itemId,
          title: this.title,
          category: this.category,
          description: this.description,
          price: this.category === 'free' ? 0 : Number(this.price ?? 0),
          negotiable: this.category !== 'free' && this.negotiable,
          currency: this.currency,
          condition: this.condition,
          country: this.country,
          city: this.city,
          neighbourhood: this.neighbourhood,
          delivery: !!this.delivery,
          photos,
          ...(this.companyId ? { companyId: this.companyId } : {}),
          ...(this.category === 'vehicles' ? { vehicle: this.vehicleInput() } : {}),
        });
        // Stored photos taken out are deleted by the server; the slots now hold what was saved.
        this.photos.set(photos.map((stored) => ({ stored, previewUrl: stored.url })));
        this.removedStored = [];
        this.toast.success(this.i18n.t(this.id() ? 'Changes saved.' : 'Your item is listed.'));
        await this.router.navigate(['/market', id]);
      } catch (error) {
        await this.market.removePhotos(uploaded);
        throw error;
      }
    });
  }

  private vehicleInput(): Record<string, unknown> {
    const yesNo = (value: string) => (value === 'yes' ? true : value === 'no' ? false : null);
    const mileage = this.vehicleMileage === null || (this.vehicleMileage as unknown) === '' ? null : Number(this.vehicleMileage);
    return {
      type: this.vehicleType,
      make: this.vehicleMake,
      model: this.vehicleModel,
      year: Number(this.vehicleYear ?? 0),
      mileage,
      fuel: this.vehicleFuel,
      transmission: this.vehicleTransmission,
      origin: this.vehicleOrigin,
      customsCleared: yesNo(this.vehicleCustoms),
      papersInName: yesNo(this.vehiclePapers),
    };
  }

  private async run(work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await work();
    } catch (error) {
      this.toast.error(this.i18n.t((error instanceof Error && error.message) || 'Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
