import { Injectable, PLATFORM_ID, computed, effect, inject, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { doc, getDoc } from 'firebase/firestore';

import { CountryService } from '../country/country.service';
import { I18nService } from '../i18n/i18n.service';
import { firestore } from '../services/firebase-config';
import { ZebronSettings, emergencyLine, resolveSettings } from './settings-register';

/**
 * The settings that apply where the person is (ZEB-PLT-ARC-003, phase 1):
 * code defaults for their country (instant, also when the server renders),
 * then the country's saved changes from countryProfiles/{code}, read once
 * per country per visit in the browser (and kept by the Firestore cache).
 */
@Injectable({ providedIn: 'root' })
export class ConfigurationService {
  private readonly country = inject(CountryService);
  private readonly i18n = inject(I18nService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Saved changes per country code, once loaded. */
  private readonly changes = signal<Record<string, Record<string, unknown> | null>>({});

  readonly settings = computed<ZebronSettings>(() => {
    const code = this.country.country();
    return resolveSettings({ country: code, countryChanges: this.changes()[code] ?? null });
  });

  readonly emergencyNumbers = computed(() => this.settings()['safety.emergencyNumbers']);
  readonly localHelpLine = computed(() => this.settings()['safety.localHelpLine']);
  /** "Police 117 · SAMU 119" in the page's language. */
  readonly emergencyLine = computed(() => emergencyLine(this.settings(), this.i18n.language()));

  constructor() {
    effect(() => {
      const code = this.country.country();
      if (this.browser) untracked(() => void this.load(code));
    });
  }

  private async load(code: string): Promise<void> {
    if (code in this.changes()) return;
    this.changes.update((all) => ({ ...all, [code]: null }));
    try {
      const snapshot = await getDoc(doc(firestore, 'countryProfiles', code));
      const saved = (snapshot.data()?.['settings'] as Record<string, unknown> | undefined) ?? null;
      if (saved) this.changes.update((all) => ({ ...all, [code]: saved }));
    } catch {
      // The defaults stay; they are always safe.
    }
  }

  /** For Admin → Country profiles after a save. */
  forget(code: string): void {
    this.changes.update((all) => {
      const next = { ...all };
      delete next[code];
      return next;
    });
    if (this.country.country() === code) void this.load(code);
  }
}
