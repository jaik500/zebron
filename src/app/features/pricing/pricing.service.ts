import { Injectable, PLATFORM_ID, REQUEST_CONTEXT, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ResolveFn } from '@angular/router';

import { ZebronRequestContext } from '../../core/country/country';
import { PublishedPricing, readPublishedPricing } from '../../core/pricing/pricing-core';

/**
 * The published prices: /api/pricing in the browser, the server's own copy
 * when the page renders there. No visitor reads Firestore.
 */
@Injectable({ providedIn: 'root' })
export class PricingService {
  private readonly context = inject(REQUEST_CONTEXT, { optional: true }) as ZebronRequestContext | null;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** null when the prices can't be read (offline, server busy). */
  async load(): Promise<PublishedPricing | null> {
    try {
      if (!this.isBrowser) return (await this.context?.pricing?.()) ?? null;
      const response = await fetch('/api/pricing', { headers: { accept: 'application/json' } });
      return response.ok ? readPublishedPricing(await response.json()) : null;
    } catch {
      return null;
    }
  }
}

/** Loads the prices before /pricing renders, so the server's page holds them. Never fails. */
export const pricingResolver: ResolveFn<PublishedPricing | null> = () => inject(PricingService).load();
