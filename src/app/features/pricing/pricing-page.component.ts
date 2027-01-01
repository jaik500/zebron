import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { CountryService } from '../../core/country/country.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { PriceCurrency, PublishedPricing } from '../../core/pricing/pricing-core';
import { SeoService } from '../../core/services/seo.service';
import { PricingViewComponent } from './pricing-view.component';
import { pricingText } from './pricing.i18n';
import { PricingService } from './pricing.service';

// The route loads it from here (resolveWithPage), so it is not in the startup code.
export { pricingResolver } from './pricing.service';

/**
 * Prices of the applications and packages (/pricing), for everyone.
 *
 * Shows what a platform administrator published in Admin → Prices; until
 * then, "being prepared, contact us" (and search engines are told not to
 * list the page). Starts in the visitor's currency (FCFA in Cameroon, US
 * dollars elsewhere); the choice in the page's header (behind ⋮ on phones)
 * changes only this page.
 */
@Component({
  selector: 'app-pricing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, MatIconModule, PricingViewComponent],
  host: {
    '(document:keydown.escape)': 'closeOptions(true)',
    '(document:click)': 'closeOptions()',
  },
  template: `
    <div class="mt-16 min-h-[70vh] bg-slate-50">
      <header class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
        <div class="mx-auto flex max-w-6xl items-start gap-3 px-5 py-2 sm:items-center sm:px-6 lg:px-8">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1">
              <h1 class="text-xl font-black leading-7">{{ t().title }}</h1>
              <!-- Phones: the description is hidden until this button is tapped -->
              <button
                type="button"
                class="-my-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-always-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:hidden"
                aria-controls="pricing-intro"
                [attr.aria-expanded]="introOpen()"
                [attr.aria-label]="introOpen() ? t().hideIntro : t().showIntro"
                (click)="introOpen.set(!introOpen())"
                data-testid="pricing-intro-toggle"
              >
                <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">info</mat-icon>
              </button>
            </div>
            <p id="pricing-intro" class="text-sm leading-5 text-white/90" [class.max-sm:hidden]="!introOpen()">{{ t().intro }}</p>
          </div>

          @if (current()?.content) {
            <div class="hidden shrink-0 sm:block">
              <ng-container [ngTemplateOutlet]="currencyChoice" [ngTemplateOutletContext]="{ id: 'pricing-currency' }" />
            </div>

            <!-- Phones: the currency is behind ⋮ -->
            <div class="relative -mr-2 shrink-0 sm:hidden" (click)="$event.stopPropagation()">
              <button
                #optionsButton
                type="button"
                class="-my-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-always-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-controls="pricing-options"
                [attr.aria-expanded]="optionsOpen()"
                [attr.aria-label]="t().options"
                (click)="optionsOpen.set(!optionsOpen())"
                data-testid="pricing-options-toggle"
              >
                <mat-icon class="!h-6 !w-6 !text-[24px]" aria-hidden="true">more_vert</mat-icon>
              </button>
              @if (optionsOpen()) {
                <div id="pricing-options" class="absolute right-0 top-full z-20 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-3 text-slate-700 shadow-lg" data-testid="pricing-options">
                  <label for="pricing-currency-phone" class="mb-1.5 block text-sm font-semibold">{{ t().currency }}</label>
                  <ng-container [ngTemplateOutlet]="currencyChoice" [ngTemplateOutletContext]="{ id: 'pricing-currency-phone' }" />
                </div>
              }
            </div>
          }
        </div>
      </header>

      <ng-template #currencyChoice let-id="id">
        <select [id]="id" class="h-10 w-full text-sm font-semibold sm:h-9 sm:w-auto" [attr.aria-label]="t().currency" (change)="chooseCurrency($event)">
          <option value="XAF" [selected]="currency() === 'XAF'">{{ t().countryXAF }}</option>
          <option value="USD" [selected]="currency() === 'USD'">{{ t().countryUSD }}</option>
        </select>
      </ng-template>

      <div class="mx-auto max-w-6xl px-5 pb-8 pt-4 sm:px-6 lg:px-8">
        @if (current()?.content; as content) {
          <app-pricing-view [content]="content" [language]="i18n.language()" [currencyChoice]="false" [(currency)]="currency" />
        } @else {
          <section class="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-8" role="status" data-testid="no-prices">
            <mat-icon class="!h-10 !w-10 !text-[40px] text-brand" aria-hidden="true">{{ current() ? 'sell' : 'cloud_off' }}</mat-icon>
            <h2 class="mt-3 text-xl font-black text-navy">{{ current() ? t().preparingTitle : t().errorTitle }}</h2>
            <p class="mt-2 text-slate-600">{{ current() ? t().preparingText : t().errorText }}</p>
            <div class="mt-5 flex flex-wrap justify-center gap-3">
              @if (!current()) {
                <button type="button" class="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60" [disabled]="loading()" (click)="retry()">{{ t().retry }}</button>
              }
              <a routerLink="/contact" class="rounded-xl px-5 py-3 text-sm font-bold" [class]="current() ? 'bg-brand text-white hover:bg-brand-dark' : 'border border-slate-300 text-slate-700 hover:border-brand hover:text-brand'">{{ t().contact }}</a>
            </div>
          </section>
        }
      </div>
    </div>
  `,
})
export class PricingPageComponent {
  protected readonly i18n = inject(I18nService);
  private readonly country = inject(CountryService);
  private readonly service = inject(PricingService);
  private readonly seo = inject(SeoService);
  private readonly meta = inject(Meta);

  /** From pricingResolver; null when the prices could not be read. */
  readonly pricing = input<PublishedPricing | null>(null);

  protected readonly current = linkedSignal(() => this.pricing());
  protected readonly loading = signal(false);
  /** Phones only: whether the description under the title is shown. */
  protected readonly introOpen = signal(false);
  /** Phones only: whether the ⋮ popup with the currency is open. */
  protected readonly optionsOpen = signal(false);
  private readonly optionsButton = viewChild<ElementRef<HTMLButtonElement>>('optionsButton');
  protected readonly t = computed(() => pricingText(this.i18n.language()));
  /** The visitor's currency, until they choose the other one here. */
  protected readonly currency = linkedSignal<PriceCurrency>(() => (this.country.country() === 'CM' ? 'XAF' : 'USD'));

  constructor() {
    const robots = this.meta.getTag('name="robots"')?.content ?? 'index, follow';
    inject(DestroyRef).onDestroy(() => this.meta.updateTag({ name: 'robots', content: robots }));

    effect(() => {
      const text = this.t();
      this.seo.setPage({ title: text.seoTitle, description: text.seoDescription, path: '/pricing' });
      this.meta.updateTag({ name: 'robots', content: this.current()?.published ? robots : 'noindex, follow' });
    });
  }

  protected chooseCurrency(event: Event): void {
    this.currency.set((event.target as HTMLSelectElement).value === 'XAF' ? 'XAF' : 'USD');
    this.closeOptions(true);
  }

  /** Closes the ⋮ popup; the keyboard goes back to its button. */
  protected closeOptions(focusButton = false): void {
    if (!this.optionsOpen()) return;
    this.optionsOpen.set(false);
    if (focusButton) this.optionsButton()?.nativeElement.focus();
  }

  protected async retry(): Promise<void> {
    this.loading.set(true);
    this.current.set(await this.service.load());
    this.loading.set(false);
  }
}
