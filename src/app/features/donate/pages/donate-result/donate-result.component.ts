import { Component, DestroyRef, computed, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { PageTitleService } from '../../../../core/services/page-title.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

/** Where Stripe Checkout sends the donor back (createDonationCheckout). */
export type DonateOutcome = 'success' | 'cancel';

/**
 * The pages a donor lands on after Stripe Checkout:
 *
 * - /donate/success?session_id=…: the payment went through. Stripe emails
 *   the receipt; Zebron stores nothing, so the page doesn't show the amount.
 * - /donate/cancel: the donor left Checkout; nothing was charged.
 *
 * The outcome comes from the route data. Both pages ask search engines not
 * to index them.
 */
@Component({
  selector: 'app-donate-result',
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <main class="mt-16 flex min-h-[calc(100vh-4rem)] items-start justify-center bg-gray-50 px-4 py-12 sm:py-20">
      <section class="w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white text-center shadow-lg">
        @if (outcome() === 'success') {
          <div class="bg-[#2A835F] px-6 py-8 text-white">
            <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
              <mat-icon aria-hidden="true" class="!h-8 !w-8 !text-[32px]">favorite</mat-icon>
            </span>
            <h1 class="mt-4 text-2xl font-bold sm:text-3xl">{{ 'Thank you for your donation' | t }}</h1>
          </div>
          <div class="px-6 py-8 sm:px-10">
            <p class="text-base leading-7 text-gray-700">
              {{ 'Your payment went through. Your support helps Zebron connect people with trusted resources, services, organizations and opportunities.' | t }}
            </p>
            <p class="mt-3 text-sm leading-6 text-gray-500">
              {{ 'Stripe emails your receipt to the address you gave. Keep it for your records.' | t }}
            </p>
            <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <a routerLink="/" class="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#007979] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006666]">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">home</mat-icon>
                {{ 'Back to Zebron' | t }}
              </a>
              <a routerLink="/resources" class="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 text-sm font-semibold text-gray-800 transition hover:border-[#007979] hover:text-[#007979]">
                {{ 'Explore resources' | t }}
              </a>
            </div>
          </div>
        } @else {
          <div class="px-6 py-10 sm:px-10">
            <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <mat-icon aria-hidden="true" class="!h-8 !w-8 !text-[32px]">undo</mat-icon>
            </span>
            <h1 class="mt-4 text-2xl font-bold text-[#032D42] sm:text-3xl">{{ 'Your donation was cancelled' | t }}</h1>
            <p class="mt-3 text-base leading-7 text-gray-700">{{ 'No payment was made. You can give whenever you like.' | t }}</p>
            <div class="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <a routerLink="/donate" class="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2A835F] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#236f50]">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">favorite</mat-icon>
                {{ 'Try again' | t }}
              </a>
              <a routerLink="/" class="inline-flex h-11 items-center justify-center rounded-lg border border-gray-300 px-5 text-sm font-semibold text-gray-800 transition hover:border-[#007979] hover:text-[#007979]">
                {{ 'Back to Zebron' | t }}
              </a>
            </div>
          </div>
        }
      </section>
    </main>
  `,
})
export class DonateResultComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly meta = inject(Meta);

  protected readonly outcome = computed<DonateOutcome>(() =>
    this.route.snapshot.data['outcome'] === 'success' ? 'success' : 'cancel',
  );

  constructor() {
    inject(PageTitleService).setTitle(this.outcome() === 'success' ? 'Thank you' : 'Donation cancelled');
    inject(Title).setTitle(this.outcome() === 'success' ? 'Thank you for your donation | Zebron' : 'Donation cancelled | Zebron');
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
    // Back to the site default (index.html) when leaving.
    inject(DestroyRef).onDestroy(() => this.meta.updateTag({ name: 'robots', content: 'index, follow' }));
  }
}
