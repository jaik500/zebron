import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ServiceListing, categoryOf, listingPrice } from './service-listing.model';
import { ServiceListingService } from './service-listing.service';

/** /services/mine (network plan 3a): the member's own listings, any status. Requests and stats come with 3c. */
@Component({
  selector: 'app-my-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-3xl px-3 py-4 sm:px-6 sm:py-6">
      <a routerLink="/services" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">arrow_back</mat-icon>{{ 'Services' | t }}
      </a>
      <div class="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-semibold text-[#032D42]">{{ 'My services' | t }}</h1>
        <a routerLink="/services/new" class="inline-flex h-10 items-center gap-1 rounded-full bg-[#007979] px-4 text-sm font-semibold text-white hover:bg-[#006666]">
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">add</mat-icon>{{ 'Offer a service' | t }}
        </a>
      </div>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (listings().length) {
        <ul class="mt-4 space-y-2" data-testid="my-services">
          @for (listing of listings(); track listing.id) {
            <li class="flex items-center gap-3 rounded-xl border border-[#D6E6E7] bg-white p-3">
              <mat-icon aria-hidden="true" class="shrink-0 text-[#007979]">{{ categoryOf(listing.category).icon }}</mat-icon>
              <a [routerLink]="['/services', listing.id]" class="min-w-0 flex-1">
                <span class="block truncate font-semibold text-[#032D42]">{{ listing.title }}</span>
                <span class="block truncate text-xs text-slate-500">{{ 'From {price}' | t: { price: price(listing) } }}</span>
              </a>
              <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold"
                [class]="listing.status === 'published' ? 'bg-[#E5F4F4] text-[#035B5B]' : listing.status === 'hidden' ? 'bg-red-50 text-red-800' : 'bg-amber-100 text-amber-800'">
                {{ (listing.status === 'published' ? 'Published' : listing.status === 'hidden' ? 'Hidden by Zebron' : 'Paused') | t }}
              </span>
              <a [routerLink]="['/services', listing.id, 'edit']" [attr.aria-label]="'Edit' | t" [title]="'Edit' | t"
                class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#B8D1D3] text-[#007979] hover:bg-[#E5F4F4]">
                <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[20px]">edit</mat-icon>
              </a>
            </li>
          }
        </ul>
      } @else {
        <div class="mt-6 rounded-xl border border-dashed border-[#B8D1D3] bg-white p-6 text-center">
          <p class="text-sm text-slate-500">{{ 'You have not offered a service yet.' | t }}</p>
          <a routerLink="/services/new" class="mt-2 inline-block text-sm font-semibold text-[#007979] hover:underline">{{ 'Offer a service' | t }}</a>
        </div>
      }
    </div>
  `,
})
export class MyServicesComponent {
  private readonly service = inject(ServiceListingService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  protected readonly categoryOf = categoryOf;
  protected readonly loading = signal(true);
  protected readonly listings = signal<ServiceListing[]>([]);

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) void this.load(uid);
    });
  }

  private async load(uid: string): Promise<void> {
    try {
      this.listings.set(await this.service.mine(uid));
    } catch (error) {
      console.error('[My services] Load failed:', error);
    } finally {
      this.loading.set(false);
    }
  }

  protected price(listing: ServiceListing): string {
    return listingPrice(listing, this.i18n.language());
  }
}
