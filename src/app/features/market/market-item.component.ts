import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ChatItemHandoffService } from '../community/chat/services/chat-item-handoff.service';
import { MarketFollowService } from './market-follow.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { PageTitleService } from '../../core/services/page-title.service';
import { RatingComponent } from '../../shared/reviews/rating.component';
import { sellerKeyOf } from '../../shared/reviews/review.model';
import { MarketBuyerService } from './market-buyer.service';
import { MarketCardComponent } from './market-card.component';
import {
  MARKET_REPORT_REASONS,
  MarketItem,
  SAFETY_TIPS,
  VEHICLE_FUELS,
  VEHICLE_ORIGINS,
  VEHICLE_SAFETY_TIPS,
  VEHICLE_TRANSMISSIONS,
  VEHICLE_TYPES,
  mileageText,
  vehicleLabel,
  availableMessage,
  chatItemFrom,
  shopRoute,
  canRenew,
  contactMessage,
  daysLeft,
  itemUrl,
  marketCategory,
  offerMessage,
  postedAgo,
  priceText,
  whatsappShareUrl,
} from './market.model';
import { MarketService } from './market.service';

/**
 * /market/:id (network plan 6a): one item. Swipeable photos, price,
 * condition, when it was posted and where (neighbourhood and city, never an
 * address); the seller card with their other items; Is this still
 * available? (sent at once in Messages), Message (a first message in the
 * box), Make an offer, Save, Share (WhatsApp first), safety tips and Report.
 * The seller sees Edit, Mark as sold, Pause, Renew and Delete instead.
 * Opened from a list, the list's copy shows at once and the full item loads
 * behind it.
 */
@Component({
  selector: 'app-market-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe, MarketCardComponent, RatingComponent],
  template: `
    <div class="mx-auto mt-16 w-full max-w-5xl px-2 py-3 sm:px-6 sm:py-6">
      <a routerLink="/market" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">arrow_back</mat-icon>{{ 'Market' | t }}
      </a>

      @if (item(); as it) {
        <div class="mt-3 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <!-- Photos: swipe on phones, arrows on computers -->
          <section class="min-w-0" [attr.aria-label]="'Photos' | t">
            <div class="relative overflow-hidden rounded-2xl bg-navy">
              <div #strip class="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]" (scroll)="onScroll()" data-testid="market-photos">
                @for (photo of it.photos; track photo.url; let i = $index) {
                  <img [src]="photo.url" [alt]="i === 0 ? it.title : ''" class="aspect-square w-full shrink-0 snap-center object-contain sm:aspect-[4/3]" [attr.loading]="i ? 'lazy' : 'eager'" />
                } @empty {
                  <div class="flex aspect-square w-full items-center justify-center text-white/60 sm:aspect-[4/3]"><mat-icon aria-hidden="true" class="!h-12 !w-12 !text-[48px]">image</mat-icon></div>
                }
              </div>
              @if (it.photos.length > 1) {
                <button type="button" (click)="go(-1)" [disabled]="photo() === 0" class="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy shadow disabled:opacity-0 sm:flex" [attr.aria-label]="'Previous photo' | t">
                  <mat-icon aria-hidden="true">chevron_left</mat-icon>
                </button>
                <button type="button" (click)="go(1)" [disabled]="photo() === it.photos.length - 1" class="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy shadow disabled:opacity-0 sm:flex" [attr.aria-label]="'Next photo' | t">
                  <mat-icon aria-hidden="true">chevron_right</mat-icon>
                </button>
                <div class="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5" aria-hidden="true">
                  @for (p of it.photos; track p.url; let i = $index) {
                    <!-- always-white: the dots lie on the photo, in dark mode too; the ring shows them on pale photos. -->
                    <span class="h-2 w-2 rounded-full ring-1 ring-black/40" [class]="i === photo() ? 'bg-always-white' : 'bg-always-white/50'"></span>
                  }
                </div>
                <span class="sr-only" aria-live="polite">{{ 'Photo {n} of {total}' | t: { n: photo() + 1, total: it.photos.length } }}</span>
              }
              @if (it.status === 'sold') {
                <span class="absolute left-3 top-3 rounded-full bg-navy px-3 py-1 text-sm font-semibold text-white">{{ 'Sold' | t }}</span>
              }
            </div>
          </section>

          <section class="min-w-0">
            <div class="rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-5">
              <p class="text-2xl font-bold text-navy" data-testid="market-price">{{ price() }}</p>
              @if (it.negotiable && it.price > 0) {
                <span class="mt-1 inline-block rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-dark">{{ 'Negotiable' | t }}</span>
              }
              <h1 class="mt-1 text-lg font-semibold text-navy [overflow-wrap:anywhere] sm:text-xl">{{ it.title }}</h1>
              <p class="mt-1 text-sm text-slate-600">
                {{ ago() }} · {{ place() }}
              </p>
              <dl class="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div class="rounded-xl bg-canvas p-2"><dt class="text-xs text-slate-600">{{ 'Condition' | t }}</dt><dd class="font-semibold text-navy">{{ (it.condition === 'new' ? 'Brand new' : 'Used') | t }}</dd></div>
                <div class="rounded-xl bg-canvas p-2"><dt class="text-xs text-slate-600">{{ 'Category' | t }}</dt><dd class="truncate font-semibold text-navy">{{ category().label | t }}</dd></div>
                <div class="col-span-2 rounded-xl bg-canvas p-2"><dt class="sr-only">{{ 'Delivery or pickup' | t }}</dt><dd class="flex items-center gap-1 font-semibold text-navy">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">{{ it.delivery ? 'local_shipping' : 'storefront' }}</mat-icon>
                  {{ (it.delivery ? 'Delivery possible' : 'Pickup only') | t }}
                </dd></div>
              </dl>
              @if (vehicleRows().length) {
                <h2 class="mt-4 text-sm font-semibold text-navy">{{ 'Vehicle details' | t }}</h2>
                <dl class="mt-2 grid grid-cols-2 gap-2 text-sm" data-testid="market-vehicle-details">
                  @for (row of vehicleRows(); track row.label) {
                    <div class="rounded-xl bg-canvas p-2"><dt class="text-xs text-slate-600">{{ row.label | t }}</dt><dd class="truncate font-semibold text-navy">{{ row.translate ? (row.value | t) : row.value }}</dd></div>
                  }
                </dl>
              }

              @switch (it.status) {
                @case ('paused') { <p class="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{{ 'Paused: only you can see it.' | t }}</p> }
                @case ('expired') { <p class="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{{ 'Expired: buyers no longer see it. Renew it to list it for 30 more days.' | t }}</p> }
                @case ('hidden') { <p class="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800" data-testid="market-hidden">{{ 'Hidden by Zebron after reports: buyers cannot see it. To ask for a review, contact Zebron support.' | t }}</p> }
                @case ('sold') { <p class="mt-3 rounded-xl bg-canvas p-3 text-sm text-slate-700">{{ 'This item has been sold.' | t }}</p> }
              }

              @if (isMine()) {
                <!-- Seller tools -->
                <div class="mt-4 flex flex-wrap gap-2">
                  <a [routerLink]="['/market', it.id, 'edit']" class="inline-flex h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
                    <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">edit</mat-icon>{{ 'Edit' | t }}
                  </a>
                  @if (it.status === 'active' || it.status === 'paused') {
                    <button type="button" [disabled]="busy()" (click)="setStatus(it, 'sold')" class="h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">{{ 'Mark as sold' | t }}</button>
                    <button type="button" [disabled]="busy()" (click)="setStatus(it, it.status === 'active' ? 'paused' : 'active')" class="h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">{{ (it.status === 'active' ? 'Pause' : 'List again') | t }}</button>
                  }
                  @if (it.status === 'sold') {
                    <button type="button" [disabled]="busy()" (click)="setStatus(it, 'active')" class="h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">{{ 'Mark as available' | t }}</button>
                    <button type="button" [disabled]="busy()" (click)="buyers.ask(it.id, it.title, false)" data-testid="market-who-bought" class="h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">{{ 'Who bought it?' | t }}</button>
                  }
                  @if (renewable()) {
                    <button type="button" [disabled]="busy()" (click)="renew(it)" class="h-10 rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">{{ 'Renew' | t }}</button>
                  }
                  <button type="button" [disabled]="busy()" (click)="remove(it)" class="h-10 rounded-full border border-red-200 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">{{ 'Delete' | t }}</button>
                </div>
                @if (it.status === 'active' && it.expiresAt) {
                  <p class="mt-2 text-xs text-slate-600">{{ 'Listed for {n} more days.' | t: { n: left() } }}</p>
                }
              } @else if (it.status === 'active') {
                <!-- Buyer actions -->
                <div class="mt-4 space-y-2">
                  <button type="button" [disabled]="busy()" (click)="askAvailable(it)" data-testid="market-available"
                    class="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-4 text-base font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
                    <mat-icon aria-hidden="true">send</mat-icon>{{ 'Is this still available?' | t }}
                  </button>
                  <div class="grid grid-cols-2 gap-2">
                    <button type="button" (click)="message(it)" data-testid="market-message" class="flex h-11 items-center justify-center gap-1 rounded-full border border-brand-line bg-white text-sm font-semibold text-brand hover:bg-brand-soft">
                      <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">forum</mat-icon>{{ 'Message' | t }}
                    </button>
                    <button type="button" (click)="startOffer(it)" [attr.aria-expanded]="offering()" data-testid="market-offer" class="flex h-11 items-center justify-center gap-1 rounded-full border border-brand-line bg-white text-sm font-semibold text-brand hover:bg-brand-soft">
                      <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">local_offer</mat-icon>{{ 'Make an offer' | t }}
                    </button>
                  </div>
                  @if (offering()) {
                    <form class="flex gap-2" (ngSubmit)="sendOffer(it)">
                      <label class="min-w-0 flex-1">
                        <span class="sr-only">{{ 'Your offer ({currency})' | t: { currency: it.currency === 'XAF' ? 'FCFA' : it.currency } }}</span>
                        <input #offerInput type="number" name="offer" min="1" inputmode="numeric" required [(ngModel)]="offer" [placeholder]="'Your offer ({currency})' | t: { currency: it.currency === 'XAF' ? 'FCFA' : it.currency }"
                          class="h-11 w-full rounded-full border border-brand-line px-4" />
                      </label>
                      <button type="submit" [disabled]="busy() || !offer || offer <= 0" class="h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white disabled:opacity-60">{{ 'Send' | t }}</button>
                    </form>
                  }
                </div>
              }

              <div class="mt-3 flex gap-2">
                @if (!isMine()) {
                  <button type="button" (click)="toggleSave(it)" [attr.aria-pressed]="isSaved()" data-testid="market-save" class="flex h-10 flex-1 items-center justify-center gap-1 rounded-full border border-brand-line-soft text-sm font-semibold text-navy hover:border-brand">
                    <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none" [class.text-rose-600]="isSaved()">{{ isSaved() ? 'favorite' : 'favorite_border' }}</mat-icon>{{ (isSaved() ? 'Saved' : 'Save') | t }}
                  </button>
                }
                <a [href]="whatsapp()" target="_blank" rel="noopener" data-testid="market-whatsapp" class="flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-green-700 text-sm font-semibold text-white hover:bg-green-800">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">share</mat-icon>WhatsApp
                </a>
                <button type="button" (click)="share(it)" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-line-soft text-navy hover:border-brand" [attr.aria-label]="'Share' | t">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">ios_share</mat-icon>
                </button>
              </div>
            </div>

            <!-- Seller -->
            <div class="mt-3 rounded-2xl border border-brand-line-soft bg-white p-4" data-testid="market-seller">
              <h2 class="text-sm font-semibold text-slate-600">{{ 'Seller' | t }}</h2>
              <a [routerLink]="it.company?.slug ? ['/companies', it.company!.slug] : ['/community/users', it.sellerId]" class="mt-2 flex items-center gap-3">
                <span aria-hidden="true" class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-sm font-bold text-brand">
                  @if (it.company?.logoUrl || (!it.company && it.sellerPhotoUrl)) {
                    <img [src]="it.company?.logoUrl || it.sellerPhotoUrl" alt="" class="h-full w-full object-cover" />
                  } @else {
                    {{ initials(it.company?.name || it.sellerName) }}
                  }
                </span>
                <span class="min-w-0">
                  <span class="block truncate font-semibold text-navy">{{ it.company?.name || it.sellerName }}</span>
                  @if (it.company) { <span class="block truncate text-xs text-slate-600">{{ 'Listed by {name}' | t: { name: it.sellerName } }}</span> }
                  @if (since()) { <span class="block text-xs text-slate-600">{{ 'On Zebron since {date}' | t: { date: since() } }}</span> }
                </span>
              </a>
              <a [routerLink]="shop()" fragment="reviews-place" class="mt-2 inline-flex min-h-8 items-center gap-1 text-sm text-slate-600 hover:underline" data-testid="market-seller-reviews">
                @if (sellerRating(); as rating) { <app-rating [rating]="rating" /> } @else { <span>{{ 'New seller' | t }}</span> }
                <span class="font-semibold text-brand">· {{ 'Reviews' | t }}</span>
              </a>
              <div class="mt-2 flex flex-wrap gap-1.5 text-xs">
                @if (it.company?.verified) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-brand-dark"><mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">verified</mat-icon>{{ 'Verified business' | t }}</span>
                }
                @if (it.sellerEmailVerified) {
                  <span class="inline-flex items-center gap-1 rounded-full bg-canvas px-2 py-0.5 font-semibold text-slate-700"><mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">mark_email_read</mat-icon>{{ 'Email verified' | t }}</span>
                }
              </div>
              <div class="mt-3 flex flex-wrap gap-2">
                <a [routerLink]="shop()" data-testid="market-shop-link"
                  class="inline-flex h-9 items-center gap-1 rounded-full border border-brand-line bg-white px-3 text-sm font-semibold text-brand hover:bg-brand-soft">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">storefront</mat-icon>{{ 'See all items' | t }}
                </a>
                @if (!isMine()) {
                  <button type="button" (click)="toggleFollow(it)" [disabled]="following() === null || followBusy()" [attr.aria-pressed]="!!following()" data-testid="market-item-follow"
                    class="inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold disabled:opacity-60"
                    [class]="following() ? 'border border-brand-line bg-white text-navy hover:bg-brand-soft' : 'bg-brand text-white hover:bg-brand-dark'">
                    <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">{{ following() ? 'check' : 'add' }}</mat-icon>
                    {{ (following() ? 'Following' : 'Follow') | t }}
                  </button>
                }
              </div>
            </div>

            <!-- Safety -->
            <aside class="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" data-testid="market-safety">
              <h2 class="flex items-center gap-1 font-semibold"><mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">shield</mat-icon>{{ 'Stay safe' | t }}</h2>
              <ul class="mt-2 list-disc space-y-1 pl-5">
                @for (tip of tips; track tip) { <li>{{ tip | t }}</li> }
                @if (it.category === 'vehicles') {
                  @for (tip of vehicleTips; track tip) { <li>{{ tip | t }}</li> }
                }
              </ul>
              @if (!isMine()) {
                @if (reported()) {
                  <p class="mt-3 font-semibold" data-testid="market-reported">{{ 'Thank you. Zebron will review this item.' | t }}</p>
                } @else if (!reporting()) {
                  <button type="button" (click)="startReport()" class="mt-3 font-semibold underline" data-testid="market-report">{{ 'Report this item' | t }}</button>
                } @else {
                  <form class="mt-3 space-y-2" (ngSubmit)="sendReport(it)">
                    <label class="block font-semibold">{{ 'What is wrong?' | t }}
                      <select name="reason" required [(ngModel)]="reason" class="mt-1 block w-full rounded-xl border border-amber-300 bg-white px-3 py-2 font-normal text-navy">
                        <option value="" disabled>{{ 'Choose a reason' | t }}</option>
                        @for (r of reasons; track r.key) { <option [value]="r.key">{{ r.label | t }}</option> }
                      </select>
                    </label>
                    <label class="block font-semibold">{{ 'Details (optional)' | t }}
                      <textarea name="details" rows="3" maxlength="1000" [(ngModel)]="details" class="mt-1 block w-full rounded-xl border border-amber-300 bg-white px-3 py-2 font-normal text-navy"></textarea>
                    </label>
                    <div class="flex gap-2">
                      <button type="submit" [disabled]="busy() || !reason" class="h-9 rounded-full bg-amber-800 px-4 font-semibold text-white disabled:opacity-60">{{ 'Send report' | t }}</button>
                      <button type="button" (click)="reporting.set(false)" class="h-9 rounded-full px-4 font-semibold">{{ 'Cancel' | t }}</button>
                    </div>
                  </form>
                }
              }
            </aside>
          </section>
        </div>

        <!-- Description -->
        <section class="mt-4 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-5">
          <h2 class="text-sm font-semibold text-navy">{{ 'Description' | t }}</h2>
          @if (full()) {
            <p class="mt-1 whitespace-pre-line text-sm text-slate-700 [overflow-wrap:anywhere]">{{ it.description || ('No description.' | t) }}</p>
          } @else {
            <div class="mt-2 h-4 w-2/3 animate-pulse rounded bg-brand-soft" aria-hidden="true"></div>
          }
        </section>

        @if (others().length) {
          <section class="mt-6">
            <div class="flex items-baseline justify-between gap-2">
              <h2 class="text-base font-semibold text-navy">{{ 'More from this seller' | t }}</h2>
              <a [routerLink]="shop()" class="text-sm font-semibold text-brand hover:underline">{{ 'See all' | t }}</a>
            </div>
            <ul class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              @for (other of others(); track other.id) {
                <li class="min-w-0"><app-market-card [item]="other" /></li>
              }
            </ul>
          </section>
        }
      } @else if (loading()) {
        <div class="mt-3 grid gap-4 lg:grid-cols-[3fr_2fr]" aria-hidden="true">
          <div class="aspect-square animate-pulse rounded-2xl bg-brand-soft sm:aspect-[4/3]"></div>
          <div class="h-48 animate-pulse rounded-2xl bg-brand-soft"></div>
        </div>
      } @else {
        <section class="mt-4 rounded-2xl border border-brand-line-soft bg-white p-6 text-center">
          <h1 class="text-lg font-semibold text-navy">{{ 'Item not found' | t }}</h1>
          <p class="mt-1 text-sm text-slate-600">{{ 'This item was removed, paused or has expired.' | t }}</p>
          <a routerLink="/market" class="mt-3 inline-block text-sm font-semibold text-brand hover:underline">{{ 'See everything on Market' | t }}</a>
        </section>
      }
    </div>
  `,
})
export class MarketItemComponent {
  readonly id = input.required<string>();

  private readonly market = inject(MarketService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly itemHandoff = inject(ChatItemHandoffService);
  private readonly follows = inject(MarketFollowService);
  private readonly toast = inject(HotToastService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly pageTitle = inject(PageTitleService);
  private readonly document = inject(DOCUMENT);
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');
  private readonly offerInput = viewChild<ElementRef<HTMLInputElement>>('offerInput');

  protected readonly buyers = inject(MarketBuyerService);
  protected readonly tips = SAFETY_TIPS;
  protected readonly vehicleTips = VEHICLE_SAFETY_TIPS;

  /** The vehicle's details as label / value rows (labels and set values are translation keys). */
  protected readonly vehicleRows = computed(() => {
    const v = this.item()?.vehicle;
    if (!v) return [];
    const yesNo = (b: boolean | null) => (b === true ? 'Yes' : b === false ? 'No' : '');
    const rows: { label: string; value: string; translate: boolean }[] = [
      { label: 'Type', value: vehicleLabel(VEHICLE_TYPES, v.type), translate: true },
      { label: 'Make', value: v.make, translate: false },
      { label: 'Model', value: v.model, translate: false },
      { label: 'Year', value: String(v.year), translate: false },
      { label: 'Mileage', value: v.mileage === null ? '' : mileageText(v.mileage, this.i18n.language()), translate: false },
      { label: 'Fuel', value: vehicleLabel(VEHICLE_FUELS, v.fuel), translate: true },
      { label: 'Gearbox', value: vehicleLabel(VEHICLE_TRANSMISSIONS, v.transmission), translate: true },
      { label: 'Where it comes from', value: vehicleLabel(VEHICLE_ORIGINS, v.origin), translate: true },
      { label: 'Customs cleared', value: yesNo(v.customsCleared), translate: true },
      { label: 'Registration papers in the seller\'s name', value: yesNo(v.papersInName), translate: true },
    ];
    return rows.filter((row) => row.value);
  });
  protected readonly reasons = MARKET_REPORT_REASONS;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly item = signal<MarketItem | null>(null);
  /** The full document is in (not only the list's copy). */
  protected readonly full = signal(false);
  protected readonly photo = signal(0);
  protected readonly offering = signal(false);
  protected readonly reporting = signal(false);
  protected readonly reported = signal(false);
  private readonly list = signal<MarketItem[]>([]);
  protected offer: number | null = null;
  protected reason = '';
  protected details = '';

  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? '');
  private readonly origin = this.document.location?.origin ?? 'https://zebron.org';
  protected readonly isMine = computed(() => !!this.uid() && this.item()?.sellerId === this.uid());
  protected readonly isSaved = computed(() => !!this.item() && (this.market.saved() ?? []).includes(this.item()!.id));
  protected readonly category = computed(() => marketCategory(this.item()?.category ?? ''));
  protected readonly price = computed(() => (this.item() ? this.i18n.t(priceText(this.item()!, this.i18n.language())) : ''));
  protected readonly place = computed(() => {
    const it = this.item();
    if (!it) return '';
    const country = it.country && it.country !== 'CM' ? countryName(it.country, this.i18n.language()) : '';
    return [it.neighbourhood, it.city, country].filter(Boolean).join(', ');
  });
  protected readonly ago = computed(() => {
    const it = this.item();
    if (!it?.listedAt) return '';
    const { key, n } = postedAgo(it.listedAt, Date.now());
    return this.i18n.t(key, { n });
  });
  protected readonly since = computed(() => {
    const ms = this.item()?.sellerSince;
    return ms ? new Intl.DateTimeFormat(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { month: 'long', year: 'numeric' }).format(ms) : '';
  });
  protected readonly left = computed(() => daysLeft(this.item()?.expiresAt ?? null, Date.now()));
  protected readonly renewable = computed(() => !!this.item() && canRenew(this.item()!, Date.now()));
  protected readonly whatsapp = computed(() => {
    const it = this.item();
    return it ? whatsappShareUrl(it.title, this.price(), itemUrl(this.origin, it.id)) : '';
  });
  /** The seller's shop (/market/seller/:id or /market/company/:slug). */
  protected readonly shop = computed(() => {
    const it = this.item();
    return it ? shopRoute(it) : ['/market'];
  });
  /** Whether the member follows the seller (or its company page); null while unknown or signed out. */
  protected readonly following = computed(() => {
    const it = this.item();
    if (!it || !this.uid() || !this.follows.followed()) return this.uid() ? null : false;
    return it.company?.slug ? this.follows.isFollowing('company', it.company.slug) : this.follows.isFollowing('member', it.sellerId);
  });
  protected readonly followBusy = signal(false);

  protected async toggleFollow(it: MarketItem): Promise<void> {
    if (!(await this.signedInOrLogin())) return;
    this.followBusy.set(true);
    try {
      const kind = it.company?.slug ? 'company' : 'member';
      const key = it.company?.slug || it.sellerId;
      const follow = !this.following();
      await this.follows.set(this.uid(), kind, key, follow);
      const name = it.company?.name || it.sellerName;
      this.toast.success(this.i18n.t(follow ? 'You follow {name}. Their new items show at the top of Market.' : 'You no longer follow {name}.', { name }));
    } catch {
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.followBusy.set(false);
    }
  }

  /** The seller's stars, from the list already downloaded (an item page opened alone has them too, once the list is in). */
  protected readonly sellerRating = computed(() => {
    const it = this.item();
    if (!it) return undefined;
    const key = sellerKeyOf(it);
    return it.sellerRating ?? this.list().find((other) => sellerKeyOf(other) === key)?.sellerRating;
  });

  protected readonly others = computed(() => {
    const it = this.item();
    if (!it) return [];
    return this.list()
      .filter((other) => other.id !== it.id && other.status === 'active' && (it.company ? other.company?.id === it.company.id : other.sellerId === it.sellerId))
      .slice(0, 6);
  });

  constructor() {
    // Reload when the id changes or the member signs in (paused items are readable only by their seller).
    effect(() => {
      const id = this.id();
      this.uid();
      untracked(() => void this.load(id));
    });
    effect(() => {
      const uid = this.uid();
      if (uid) untracked(() => {
        void this.market.loadSaved(uid);
        // Follow in the Seller box (two small queries per visit, then kept).
        void this.follows.load(uid);
      });
    });
    effect(() => {
      const it = this.item();
      if (it) untracked(() => this.pageTitle.setDocumentTitle(`${it.title} · Market`));
    });
  }

  private async load(id: string): Promise<void> {
    const preview = this.market.preview(id);
    this.full.set(false);
    this.photo.set(0);
    this.item.set(preview);
    this.loading.set(!preview);
    const [item] = await Promise.all([this.market.get(id), this.market.list().then((all) => this.list.set(all)).catch(() => undefined)]);
    if (this.id() !== id) return;
    // undefined: the read failed (offline): keep the list's copy.
    this.item.set(item === undefined ? preview : item);
    this.full.set(!!item);
    this.loading.set(false);
  }

  protected initials(name: string): string {
    return (name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('') || '?';
  }

  protected onScroll(): void {
    const strip = this.strip()?.nativeElement;
    if (strip?.clientWidth) this.photo.set(Math.round(strip.scrollLeft / strip.clientWidth));
  }

  protected go(step: number): void {
    const strip = this.strip()?.nativeElement;
    if (!strip) return;
    strip.scrollTo({ left: (this.photo() + step) * strip.clientWidth, behavior: 'smooth' });
  }

  private async signedInOrLogin(): Promise<boolean> {
    if (this.uid()) return true;
    await this.router.navigate(['/login']);
    return false;
  }

  private t = (key: string, params?: Record<string, string | number>) => this.i18n.t(key, params);

  /** One tap: the question is sent in Messages straight away. */
  protected async askAvailable(it: MarketItem): Promise<void> {
    if (!(await this.signedInOrLogin())) return;
    this.itemHandoff.pendingItem.set(chatItemFrom(it));
    await this.router.navigate(['/community/chat'], { queryParams: { to: it.sellerId, text: availableMessage(it, this.origin, this.t), send: 1 } });
  }

  /** A first message in the box, not sent. */
  protected async message(it: MarketItem): Promise<void> {
    if (!(await this.signedInOrLogin())) return;
    this.itemHandoff.pendingItem.set(chatItemFrom(it));
    await this.router.navigate(['/community/chat'], { queryParams: { to: it.sellerId, text: contactMessage(it, this.origin, this.t) } });
  }

  protected async startOffer(it: MarketItem): Promise<void> {
    if (!(await this.signedInOrLogin())) return;
    this.offering.set(!this.offering());
    if (this.offering() && this.offer === null && it.price > 0) this.offer = Math.round(it.price * 0.9);
    setTimeout(() => this.offerInput()?.nativeElement.focus());
  }

  protected async sendOffer(it: MarketItem): Promise<void> {
    const amount = Number(this.offer);
    if (!(amount > 0)) return;
    const text = offerMessage(it, amount, this.i18n.language(), this.origin, this.t);
    this.itemHandoff.pendingItem.set(chatItemFrom(it));
    await this.router.navigate(['/community/chat'], { queryParams: { to: it.sellerId, text, send: 1 } });
  }

  protected async toggleSave(it: MarketItem): Promise<void> {
    if (!(await this.signedInOrLogin())) return;
    try {
      const saved = await this.market.toggleSaved(this.uid(), it.id);
      this.toast.success(this.i18n.t(saved ? 'Saved. Find it under Saved.' : 'Removed from saved items.'));
    } catch {
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    }
  }

  /** The phone's share sheet, or the link copied. */
  protected async share(it: MarketItem): Promise<void> {
    const url = itemUrl(this.origin, it.id);
    const nav = this.document.defaultView?.navigator;
    try {
      if (nav?.share) {
        await nav.share({ title: it.title, text: `${it.title} · ${this.price()}`, url });
        return;
      }
      await nav?.clipboard.writeText(url);
      this.toast.success(this.i18n.t('Link copied.'));
    } catch {
      // Share sheet closed: nothing to do.
    }
  }

  protected async startReport(): Promise<void> {
    if (await this.signedInOrLogin()) this.reporting.set(true);
  }

  protected async sendReport(it: MarketItem): Promise<void> {
    await this.act(async () => {
      await this.market.report(it.id, this.reason, this.details);
      this.reporting.set(false);
      this.reported.set(true);
    });
  }

  protected async setStatus(it: MarketItem, status: 'active' | 'paused' | 'sold'): Promise<void> {
    await this.act(async () => {
      await this.market.setStatus(it.id, status);
      this.item.set({ ...it, status });
      this.toast.success(this.i18n.t(status === 'sold' ? 'Marked as sold.' : status === 'paused' ? 'Item paused.' : 'Item listed again.'));
    });
    if (status === 'sold' && this.item()?.status === 'sold') await this.buyers.ask(it.id, it.title);
  }

  protected async renew(it: MarketItem): Promise<void> {
    await this.act(async () => {
      const expiresAt = await this.market.renew(it.id);
      this.item.set({ ...it, status: it.status === 'expired' ? 'active' : it.status, expiresAt, listedAt: Date.now() });
      this.toast.success(this.i18n.t('Renewed for 30 days.'));
    });
  }

  protected async remove(it: MarketItem): Promise<void> {
    const ok = await this.confirmation.confirm({
      title: this.i18n.t('Delete this item?'),
      message: this.i18n.t('It and its photos will be deleted. This cannot be undone.'),
      confirmText: this.i18n.t('Delete'),
      destructive: true,
    });
    if (!ok) return;
    await this.act(async () => {
      await this.market.remove(it.id);
      this.toast.success(this.i18n.t('Item deleted.'));
      await this.router.navigate(['/market/mine']);
    });
  }

  private async act(run: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await run();
    } catch (error) {
      this.toast.error(this.i18n.t((error instanceof Error && error.message) || 'Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
