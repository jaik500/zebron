import { Injectable, computed, inject, signal } from '@angular/core';

import { FeatureConfigService } from '../services/feature-config.service';
import { SITE_OPEN, SiteStatus, cleanSiteStatus } from './site-status';

const REFRESH_MS = 60_000;

/**
 * The switches as visitors get them (/api/site-status, one small cached
 * answer). Read at the start and, at most once a minute, on navigation or
 * when the page comes back to the front. When it can't be read, the last
 * known answer stays: a failed request never closes Zebron.
 */
@Injectable({ providedIn: 'root' })
export class SiteStatusService {
  private readonly features = inject(FeatureConfigService);
  private readonly state = signal<SiteStatus>(SITE_OPEN);
  private readAt = 0;

  readonly status = this.state.asReadonly();
  /** Links to /pricing show only once an administrator has published prices. */
  readonly pricesPublished = computed(() => this.state().pricing);

  /** Browser only. */
  start(): void {
    if (typeof window === 'undefined') return;
    void this.refresh();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.refresh();
    });
  }

  async refresh(force = false): Promise<void> {
    if (typeof window === 'undefined' || (!force && Date.now() - this.readAt < REFRESH_MS)) return;
    this.readAt = Date.now();
    try {
      const response = await fetch('/api/site-status', force ? { cache: 'reload' } : undefined);
      if (!response.ok) return;
      const status = cleanSiteStatus(await response.json());
      this.state.set(status);
      this.features.applyVisitorStatus(status.off);
    } catch {
      // Offline or the server is busy: keep the last answer.
    }
  }
}
