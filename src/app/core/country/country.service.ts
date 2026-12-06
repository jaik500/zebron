import { DOCUMENT, Injectable, PLATFORM_ID, REQUEST_CONTEXT, computed, inject, signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';

import {
  CountryCode,
  DEFAULT_COUNTRY,
  IP_COUNTRY_META,
  ZebronRequestContext,
  ZEBRON_COUNTRIES,
  countryFromTimeZone,
  isCountryCode,
  zebronCountry,
} from './country';

const STORAGE_KEY = 'zebron.country';

/**
 * The last IP country the server sent (a country code, never the address).
 * The installed app's service worker serves its saved page without the
 * server's <meta> tag, so later visits use this. It is not a choice: the
 * person's own choice (STORAGE_KEY) always comes first.
 */
const IP_STORAGE_KEY = 'zebron.ipCountry';

/** Where the visitor's country came from. */
export type CountrySource = 'profile' | 'device' | 'ip' | 'timeZone' | 'default' | 'frontDoor';

/**
 * The visitor's country: which jobs and blog posts they see.
 *
 * 1. The signed-in person's profile (users/{uid}.country), so it follows
 *    them across devices (AuthService.loadUserProfile).
 * 2. The country they chose (header menu), saved on this device.
 * 3. The country of their IP address, worked out by the server
 *    (src/server.ts), so server-rendered pages already use it.
 * 4. The browser's time zone (Africa/Douala → Cameroon).
 * 5. The United States.
 *
 * Search engines and other robots always get the United States.
 */
/** sessionStorage: the visitor in Cameroon chose the global home page for this visit. */
const STAY_GLOBAL_KEY = 'zebron.stayGlobal';

@Injectable({ providedIn: 'root' })
export class CountryService {
  private readonly state = signal<CountryCode>(DEFAULT_COUNTRY);
  private readonly from = signal<CountrySource>('default');

  readonly country = this.state.asReadonly();
  readonly source = this.from.asReadonly();
  readonly current = computed(() => zebronCountry(this.state()));
  readonly countries = ZEBRON_COUNTRIES;

  /** true when the country is the person's own choice (profile or device). */
  readonly chosen = computed(() => this.from() === 'profile' || this.from() === 'device');

  private readonly document = inject(DOCUMENT);

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) {
      const context = inject(REQUEST_CONTEXT, { optional: true }) as ZebronRequestContext | null;
      const fromIp = context?.ipCountry;
      if (isCountryCode(fromIp)) this.use(fromIp, 'ip');
      return;
    }

    const saved = this.read();
    if (saved) {
      this.use(saved, 'device');
      return;
    }
    const fromIp = this.ipCountry();
    if (fromIp) {
      this.use(fromIp, 'ip');
      return;
    }
    const fromTimeZone = countryFromTimeZone(this.browserTimeZone());
    if (fromTimeZone) this.use(fromTimeZone, 'timeZone');
  }

  /** The person chose a country in the header menu: saved on this device. */
  setCountry(code: CountryCode): void {
    if (!isCountryCode(code)) return;
    this.use(code, 'device');
    this.save(code);
  }

  /**
   * The visitor came in through a country's front door (the Cameroon home
   * page, /cm): use that country for this visit, unless the person chose
   * one themselves. Not saved, so the next visit starts as usual.
   */
  useForVisit(code: CountryCode): void {
    // Already this country (for example from the IP address): keep where it came from.
    if (!isCountryCode(code) || this.chosen() || this.state() === code) return;
    this.use(code, 'frontDoor');
  }

  /**
   * The visitor in Cameroon chose "Zebron international" on /cm: the global
   * home page stays for this visit (cameroonFrontDoorGuard), in this tab.
   */
  stayOnGlobalHome(): void {
    try {
      sessionStorage.setItem(STAY_GLOBAL_KEY, '1');
    } catch {
      // Storage blocked: the guard sends them to /cm again.
    }
  }

  /** The visitor chose the global home page during this visit. */
  staysOnGlobalHome(): boolean {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(STAY_GLOBAL_KEY) === '1';
    } catch {
      return false;
    }
  }

  /**
   * The signed-in person's profile has a country: it wins over everything
   * else, and is kept on this device too, so the next visit starts with it.
   */
  useProfileCountry(code: unknown): void {
    if (!isCountryCode(code)) return;
    this.use(code, 'profile');
    this.save(code);
  }

  private use(code: CountryCode, source: CountrySource): void {
    this.state.set(code);
    this.from.set(source);
  }

  private save(code: CountryCode): void {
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

  private ipCountry(): CountryCode | null {
    const value = this.document?.querySelector?.(`meta[name="${IP_COUNTRY_META}"]`)?.getAttribute('content');
    try {
      if (isCountryCode(value)) {
        localStorage.setItem(IP_STORAGE_KEY, value);
        return value;
      }
      const remembered = localStorage.getItem(IP_STORAGE_KEY);
      return isCountryCode(remembered) ? remembered : null;
    } catch {
      return isCountryCode(value) ? value : null;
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
