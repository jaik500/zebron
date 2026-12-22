import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { CountryService } from '../country/country.service';
import { I18nService } from '../i18n/i18n.service';
import {
  VITALS_CONNECTIONS,
  VITALS_ENDPOINT,
  VITALS_SAMPLE_RATE,
  VitalsConnection,
  VitalsMetric,
  VitalsRecord,
  routeGroup,
} from './web-vitals';

/**
 * Measures how fast Zebron is for real visitors (Core Web Vitals), on a sample
 * of page loads, and sends the numbers to `POST /api/vitals` when the page is
 * hidden. The `web-vitals` library loads only on measured page loads, after
 * the page is idle, so it adds nothing to the first screen.
 */
@Injectable({ providedIn: 'root' })
export class WebVitalsService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly country = inject(CountryService);
  private readonly i18n = inject(I18nService);

  private started = false;
  private readonly pending: Partial<Record<VitalsMetric, number>> = {};
  private readonly id = Math.random().toString(36).slice(2, 12).padEnd(6, '0');
  private readonly route = this.browser ? routeGroup(this.document.location?.pathname ?? '/') : '/';

  start(): void {
    if (!this.browser || this.started) return;
    this.started = true;
    const win = this.document.defaultView;
    if (!win || typeof navigator.sendBeacon !== 'function' || Math.random() >= VITALS_SAMPLE_RATE) return;

    const load = () =>
      import('web-vitals')
        .then(({ onLCP, onINP, onCLS, onFCP, onTTFB }) => {
          const keep = (metric: { name: string; value: number }) => {
            this.pending[metric.name as VitalsMetric] = metric.value;
            if (this.document.visibilityState === 'hidden') this.flushSoon();
          };
          onLCP(keep);
          onINP(keep);
          onCLS(keep);
          onFCP(keep);
          onTTFB(keep);
          // After web-vitals' own listeners, so its final values are in first.
          this.document.addEventListener('visibilitychange', () => {
            if (this.document.visibilityState === 'hidden') this.flush();
          });
          win.addEventListener('pagehide', () => this.flush());
        })
        .catch(() => undefined);

    const idle = (win as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback;
    if (idle) idle(load, { timeout: 5000 });
    else win.setTimeout(load, 3000);
  }

  private flushScheduled = false;

  /**
   * A value reported while the page is hidden: our own hide listener (added
   * after web-vitals' listeners) normally sends it together with the others;
   * this timer only catches values that arrive later.
   */
  private flushSoon(): void {
    if (this.flushScheduled) return;
    this.flushScheduled = true;
    setTimeout(() => {
      this.flushScheduled = false;
      this.flush();
    }, 0);
  }

  private flush(): void {
    const metrics = { ...this.pending };
    if (!Object.keys(metrics).length) return;
    for (const key of Object.keys(this.pending)) delete this.pending[key as VitalsMetric];

    const nav = navigator as Navigator & { connection?: { effectiveType?: string }; deviceMemory?: number };
    const effective = nav.connection?.effectiveType ?? 'unknown';
    const record: VitalsRecord = {
      id: this.id,
      r: this.route,
      c: this.country.country(),
      l: this.i18n.language() === 'fr' ? 'fr' : 'en',
      n: ((VITALS_CONNECTIONS as readonly string[]).includes(effective) ? effective : 'unknown') as VitalsConnection,
      i: this.document.documentElement.classList.contains('zb-installed'),
      rp: !!navigator.serviceWorker?.controller,
      m: metrics,
    };
    if (typeof nav.deviceMemory === 'number') record.d = nav.deviceMemory;
    try {
      navigator.sendBeacon(VITALS_ENDPOINT, new Blob([JSON.stringify(record)], { type: 'application/json' }));
    } catch {
      // Measuring must never disturb the visit.
    }
  }
}
