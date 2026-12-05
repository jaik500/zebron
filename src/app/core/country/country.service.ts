import { Injectable, computed, signal } from '@angular/core';

import {
  CountryCode,
  DEFAULT_COUNTRY,
  ZEBRON_COUNTRIES,
  countryFromTimeZone,
  isCountryCode,
  zebronCountry,
} from './country';

const STORAGE_KEY = 'zebron.country';

/**
 * The visitor's country: which jobs and blog posts they see.
 *
 * 1. The country they chose (header menu), saved on this device.
 * 2. Otherwise the browser's time zone (Africa/Douala → Cameroon).
 * 3. Otherwise the United States.
 *
 * The server renders with the default; the browser switches on start-up.
 */
@Injectable({ providedIn: 'root' })
export class CountryService {
  private readonly state = signal<CountryCode>(DEFAULT_COUNTRY);

  readonly country = this.state.asReadonly();
  readonly current = computed(() => zebronCountry(this.state()));
  readonly countries = ZEBRON_COUNTRIES;

  /** true when the person chose the country themselves. */
  readonly chosen = signal(false);

  constructor() {
    const saved = this.read();
    if (saved) {
      this.state.set(saved);
      this.chosen.set(true);
      return;
    }
    const detected = countryFromTimeZone(this.browserTimeZone());
    if (detected) this.state.set(detected);
  }

  setCountry(code: CountryCode): void {
    if (!isCountryCode(code)) return;
    this.state.set(code);
    this.chosen.set(true);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Storage blocked: the choice lasts until the page is closed.
    }
  }

  private read(): CountryCode | null {
    try {
      const value = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
      return isCountryCode(value) ? value : null;
    } catch {
      return null;
    }
  }

  private browserTimeZone(): string | null {
    try {
      return typeof Intl === 'undefined' ? null : Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return null;
    }
  }
}
