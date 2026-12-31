import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { CountryService } from '../../core/country/country.service';
import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { RatingComponent } from '../../shared/reviews/rating.component';
import { SERVICE_CATEGORIES, ServiceListing, categoryOf, countryFirst, listingPrice, modeLabel } from './service-listing.model';
import { ServiceListingService } from './service-listing.service';

/**
 * /services: the services marketplace (network plan 3a). The newest
 * published listings in one query, the visitor's country first, with
 * category chips filtering in the browser. Search and filters come with 3b.
 */
@Component({
  selector: 'app-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe, RatingComponent],
  template: `
    <div class="mx-auto mt-16 w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-navy">{{ 'Services' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ 'Find people and companies who can do the work.' | t }}</p>
        </div>
        <div class="flex gap-2">
          @if (signedIn()) {
            <a routerLink="/services/mine" class="inline-flex h-10 items-center rounded-full border border-brand-line bg-white px-4 text-sm font-semibold text-brand hover:bg-brand-soft">{{ 'My services' | t }}</a>
          }
          <a [routerLink]="signedIn() ? '/services/new' : '/login'" data-testid="offer-service"
            class="inline-flex h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">add</mat-icon>{{ 'Offer a service' | t }}
          </a>
        </div>
      </div>

      <div class="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap" role="group" [attr.aria-label]="'Categories' | t">
        <button type="button" (click)="category.set('')" [attr.aria-pressed]="!category()"
          class="shrink-0 rounded-full border px-3 py-1 text-sm" [class]="!category() ? activeChip : chip">{{ 'All' | t }}</button>
        @for (item of categories; track item.key) {
          <button type="button" (click)="category.set(item.key)" [attr.aria-pressed]="category() === item.key"
            class="shrink-0 rounded-full border px-3 py-1 text-sm" [class]="category() === item.key ? activeChip : chip">{{ item.label | t }}</button>
        }
      </div>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (shown().length) {
        <ul class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="service-list">
          @for (listing of shown(); track listing.id) {
            <li class="relative flex flex-col rounded-xl border border-brand-line-soft bg-white p-4 hover:border-brand">
              <span class="flex items-center gap-1 text-xs font-semibold text-brand">
                <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">{{ categoryOf(listing.category).icon }}</mat-icon>
                {{ categoryOf(listing.category).label | t }}
              </span>
              <a [routerLink]="['/services', listing.id]" class="mt-1 line-clamp-2 font-semibold text-navy after:absolute after:inset-0">{{ listing.title }}</a>
              <span class="mt-1 truncate text-sm text-slate-500">{{ listing.sellerName }}</span>
              @if (listing.rating) { <app-rating class="mt-1 block text-xs text-slate-500" [rating]="listing.rating" /> }
              <span class="mt-auto pt-3 flex items-center justify-between gap-2 text-sm">
                <span class="truncate text-slate-500">{{ place(listing) }}</span>
                <span class="shrink-0 font-semibold text-navy">{{ 'From {price}' | t: { price: price(listing) } }}</span>
              </span>
            </li>
          }
        </ul>
      } @else {
        <div class="mt-6 rounded-xl border border-dashed border-brand-line bg-white p-6 text-center">
          <p class="text-sm text-slate-500">{{ (category() ? 'No services in this category yet.' : 'No services yet.') | t }}</p>
          <a [routerLink]="signedIn() ? '/services/new' : '/login'" class="mt-2 inline-block text-sm font-semibold text-brand hover:underline">{{ 'Be the first to offer one' | t }}</a>
        </div>
      }
    </div>
  `,
})
export class ServicesComponent {
  private readonly service = inject(ServiceListingService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly country = inject(CountryService).country;

  protected readonly categories = SERVICE_CATEGORIES;
  protected readonly categoryOf = categoryOf;
  protected readonly chip = 'border-brand-line-soft bg-white text-navy hover:border-brand';
  protected readonly activeChip = 'border-brand bg-brand text-white';
  protected readonly loading = signal(true);
  protected readonly category = signal('');
  private readonly listings = signal<ServiceListing[]>([]);
  protected readonly signedIn = computed(() => !!this.auth.firebaseUser());
  protected readonly shown = computed(() =>
    countryFirst(this.listings(), this.country()).filter((l) => !this.category() || l.category === this.category()),
  );

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.listings.set(await this.service.latest());
    } catch (error) {
      console.error('[Services] Load failed:', error);
    } finally {
      this.loading.set(false);
    }
  }

  protected place(listing: ServiceListing): string {
    const where = [listing.city, listing.country ? countryName(listing.country, this.i18n.language()) : ''].filter(Boolean).join(', ');
    return listing.mode === 'remote' ? this.i18n.t(modeLabel('remote')) : where;
  }

  protected price(listing: ServiceListing): string {
    return listingPrice(listing, this.i18n.language());
  }
}
