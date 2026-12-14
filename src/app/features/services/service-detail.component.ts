import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { countryName } from '../../core/country/world';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { SERVICE_REPORT_REASONS, ServiceListing, categoryOf, contactMessage, listingPrice, modeLabel } from './service-listing.model';
import { ServiceListingService } from './service-listing.service';

/**
 * /services/:id (network plan 3a): one listing. Contact opens Messages with
 * the seller and a first message about the listing in the box. The seller
 * sees Edit, Pause or Publish, and Delete instead.
 */
@Component({
  selector: 'app-service-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-3xl px-3 py-4 sm:px-6 sm:py-6">
      <a routerLink="/services" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">arrow_back</mat-icon>{{ 'Services' | t }}
      </a>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (listing(); as item) {
        <article class="mt-3 rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-6">
          <span class="flex items-center gap-1 text-xs font-semibold text-[#007979]">
            <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">{{ categoryOf(item.category).icon }}</mat-icon>
            {{ categoryOf(item.category).label | t }}
          </span>
          <h1 class="mt-1 text-xl font-semibold text-[#032D42] [overflow-wrap:anywhere] sm:text-2xl">{{ item.title }}</h1>
          @if (item.status === 'paused') {
            <p class="mt-2 inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-800">{{ 'Paused: only you can see it' | t }}</p>
          } @else if (item.status === 'hidden') {
            <p class="mt-2 rounded-xl bg-red-50 p-3 text-sm text-red-800" data-testid="service-hidden">{{ 'Hidden by Zebron after reports: buyers cannot see it. To ask for a review, contact Zebron support.' | t }}</p>
          }

          <a [routerLink]="['/community/users', item.sellerId]" class="mt-3 flex items-center gap-3">
            <span aria-hidden="true" class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E5F4F4] text-sm font-bold text-[#007979]">
              @if (item.sellerPhotoUrl) {
                <img [src]="item.sellerPhotoUrl" alt="" class="h-full w-full object-cover" />
              } @else {
                {{ initials(item.sellerName) }}
              }
            </span>
            <span class="min-w-0">
              <span class="block truncate font-semibold text-[#032D42]">{{ item.sellerName }}</span>
              @if (item.sellerUnder18) {
                <span class="block text-xs text-slate-500" data-testid="seller-under-18">{{ 'Young seller (under 18): remote work only, contact through Zebron' | t }}</span>
              }
            </span>
          </a>

          <dl class="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div><dt class="text-xs text-slate-500">{{ 'Starting price' | t }}</dt><dd class="font-semibold text-[#032D42]">{{ price(item) }}</dd></div>
            <div><dt class="text-xs text-slate-500">{{ 'Delivery' | t }}</dt><dd class="font-semibold text-[#032D42]">{{ (item.deliveryDays === 1 ? '1 day' : '{n} days') | t: { n: item.deliveryDays } }}</dd></div>
            <div><dt class="text-xs text-slate-500">{{ 'Where' | t }}</dt><dd class="font-semibold text-[#032D42]">{{ modeLabel(item.mode) | t }}</dd></div>
            <div><dt class="text-xs text-slate-500">{{ 'Location' | t }}</dt><dd class="font-semibold text-[#032D42]">{{ place(item) }}</dd></div>
          </dl>
          @if (item.languages.length) {
            <p class="mt-3 text-sm text-slate-600"><span class="text-slate-500">{{ 'Languages' | t }}:</span> {{ item.languages.join(', ') }}</p>
          }

          <h2 class="mt-5 text-sm font-semibold text-[#032D42]">{{ 'About this service' | t }}</h2>
          <p class="mt-1 whitespace-pre-line text-sm text-slate-700 [overflow-wrap:anywhere]">{{ item.description }}</p>

          @if (item.portfolio.length) {
            <h2 class="mt-5 text-sm font-semibold text-[#032D42]">{{ 'Portfolio' | t }}</h2>
            <ul class="mt-1 space-y-1 text-sm">
              @for (link of item.portfolio; track link) {
                <li><a [href]="link" target="_blank" rel="noopener noreferrer nofollow ugc" class="break-all text-[#007979] hover:underline">{{ link }}</a></li>
              }
            </ul>
          }

          <div class="mt-6 flex flex-wrap gap-2">
            @if (isMine()) {
              <a [routerLink]="['/services', item.id, 'edit']" class="inline-flex h-10 items-center gap-1 rounded-full bg-[#007979] px-4 text-sm font-semibold text-white hover:bg-[#006666]">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">edit</mat-icon>{{ 'Edit' | t }}
              </a>
              @if (item.status !== 'hidden') {
                <button type="button" [disabled]="busy()" (click)="toggleStatus(item)" class="inline-flex h-10 items-center rounded-full border border-[#B8D1D3] px-4 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4] disabled:opacity-60">
                  {{ (item.status === 'published' ? 'Pause' : 'Publish') | t }}
                </button>
              }
              <button type="button" [disabled]="busy()" (click)="remove(item)" class="inline-flex h-10 items-center rounded-full border border-red-200 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">{{ 'Delete' | t }}</button>
            } @else {
              <button type="button" (click)="contact(item)" data-testid="service-contact"
                class="inline-flex h-10 items-center gap-1 rounded-full bg-[#007979] px-5 text-sm font-semibold text-white hover:bg-[#006666]">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">forum</mat-icon>{{ 'Contact' | t }}
              </button>
            }
          </div>
        </article>

        <aside class="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p class="font-semibold">{{ 'Payment happens outside Zebron' | t }}</p>
          <p class="mt-1">{{ 'Agree on the work, price and dates in Messages before you start. Pay in stages for larger jobs, never pay everything in advance to someone you do not know, and report anything suspicious to Zebron support.' | t }}</p>
          @if (!isMine()) {
            @if (reported()) {
              <p class="mt-2 font-semibold" data-testid="service-reported">{{ 'Thank you. Zebron will review this service.' | t }}</p>
            } @else if (!reporting()) {
              <button type="button" (click)="startReport()" class="mt-2 font-semibold underline" data-testid="service-report">{{ 'Report this service' | t }}</button>
            } @else {
              <form class="mt-3 space-y-2" (ngSubmit)="sendReport(item)" data-testid="service-report-form">
                <label class="block font-semibold">{{ 'What is wrong?' | t }}
                  <select name="reason" required [(ngModel)]="reason" class="mt-1 block w-full rounded-xl border border-amber-300 bg-white px-3 py-2 font-normal text-[#032D42]">
                    <option value="" disabled>{{ 'Choose a reason' | t }}</option>
                    @for (r of reasons; track r.key) { <option [value]="r.key">{{ r.label | t }}</option> }
                  </select>
                </label>
                <label class="block font-semibold">{{ 'Details (optional)' | t }}
                  <textarea name="details" rows="3" maxlength="1000" [(ngModel)]="details" class="mt-1 block w-full rounded-xl border border-amber-300 bg-white px-3 py-2 font-normal text-[#032D42]"></textarea>
                </label>
                <div class="flex gap-2">
                  <button type="submit" [disabled]="busy() || !reason" class="h-9 rounded-full bg-amber-800 px-4 font-semibold text-white disabled:opacity-60">{{ 'Send report' | t }}</button>
                  <button type="button" (click)="reporting.set(false)" class="h-9 rounded-full px-4 font-semibold">{{ 'Cancel' | t }}</button>
                </div>
              </form>
            }
          }
        </aside>
      } @else {
        <section class="mt-4 rounded-2xl border border-[#D6E6E7] bg-white p-6 text-center">
          <h1 class="text-lg font-semibold text-[#032D42]">{{ 'Service not found' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ 'This service was removed or paused by its seller.' | t }}</p>
          <a routerLink="/services" class="mt-3 inline-block text-sm font-semibold text-[#007979] hover:underline">{{ 'See all services' | t }}</a>
        </section>
      }
    </div>
  `,
})
export class ServiceDetailComponent {
  readonly id = input.required<string>();

  private readonly service = inject(ServiceListingService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly document = inject(DOCUMENT);

  protected readonly categoryOf = categoryOf;
  protected readonly modeLabel = modeLabel;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly reasons = SERVICE_REPORT_REASONS;
  protected readonly reporting = signal(false);
  protected readonly reported = signal(false);
  protected reason = '';
  protected details = '';
  protected readonly listing = signal<ServiceListing | null>(null);
  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? '');
  protected readonly isMine = computed(() => !!this.uid() && this.listing()?.sellerId === this.uid());

  constructor() {
    // Reload when the id changes or the member signs in (a paused listing is readable only by its seller).
    effect(() => {
      const id = this.id();
      this.uid();
      void this.load(id);
    });
  }

  private async load(id: string): Promise<void> {
    this.loading.set(true);
    this.listing.set(await this.service.get(id));
    this.loading.set(false);
  }

  protected initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('') || '?';
  }

  protected place(item: ServiceListing): string {
    return [item.city, item.country ? countryName(item.country, this.i18n.language()) : ''].filter(Boolean).join(', ');
  }

  protected price(item: ServiceListing): string {
    return listingPrice(item, this.i18n.language());
  }

  protected async contact(item: ServiceListing): Promise<void> {
    if (!this.uid()) {
      await this.router.navigate(['/login']);
      return;
    }
    const origin = this.document.location?.origin ?? 'https://zebron.org';
    await this.router.navigate(['/community/chat'], { queryParams: { to: item.sellerId, text: contactMessage(item, origin) } });
  }

  protected async toggleStatus(item: ServiceListing): Promise<void> {
    const status = item.status === 'published' ? 'paused' : 'published';
    await this.act(async () => {
      await this.service.setStatus(item.id, status);
      this.listing.set({ ...item, status });
      this.toast.success(this.i18n.t(status === 'paused' ? 'Service paused.' : 'Service published.'));
    });
  }

  protected async startReport(): Promise<void> {
    if (!this.uid()) {
      await this.router.navigate(['/login']);
      return;
    }
    this.reporting.set(true);
  }

  protected async sendReport(item: ServiceListing): Promise<void> {
    await this.act(async () => {
      await this.service.report(item.id, this.reason, this.details);
      this.reporting.set(false);
      this.reported.set(true);
    });
  }

  protected async remove(item: ServiceListing): Promise<void> {
    const ok = await this.confirmation.confirm({
      title: this.i18n.t('Delete this service?'),
      message: this.i18n.t('Buyers will no longer see it. This cannot be undone.'),
      confirmText: this.i18n.t('Delete'),
      destructive: true,
    });
    if (!ok) return;
    await this.act(async () => {
      await this.service.remove(item.id);
      this.toast.success(this.i18n.t('Service deleted.'));
      await this.router.navigate(['/services/mine']);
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
