import { DestroyRef, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import { APPEARANCE_STORAGE_KEY, Appearance, DEFAULT_APPEARANCE, appearanceClasses, cleanAppearance } from './appearance';

/**
 * The person's light or dark mode and color.
 *
 * Kept on the device (localStorage) and, when signed in, in the `appearance`
 * field of users/{uid}, which AuthService already reads at sign-in: no extra
 * read. AuthService saves it there (this service never injects AuthService).
 *
 * src/index.html sets the same classes before the first paint; the app root
 * calls setPage() whenever the address changes.
 */
@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly device = this.browser ? (window.matchMedia?.('(prefers-color-scheme: dark)') ?? null) : null;
  private readonly state = signal<Appearance>(DEFAULT_APPEARANCE);

  readonly choice = this.state.asReadonly();

  /** true when a choice is kept on this device. */
  private kept = false;
  private page = '';
  private printing = false;

  constructor() {
    if (!this.browser) return;

    this.page = window.location.pathname;
    this.readDevice();

    const apply = () => this.apply();
    const beforePrint = () => this.setPrinting(true);
    const afterPrint = () => this.setPrinting(false);
    // The choice changed in another tab.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== APPEARANCE_STORAGE_KEY) return;
      this.readDevice();
      this.apply();
    };
    this.device?.addEventListener?.('change', apply);
    window.addEventListener('storage', onStorage);
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    inject(DestroyRef).onDestroy(() => {
      this.device?.removeEventListener?.('change', apply);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    });
  }

  /** The open page: only converted pages follow the choice. */
  setPage(url: string): void {
    this.page = url;
    this.apply();
  }

  /** The person changed the mode or the color: shown now, kept on this device. */
  choose(change: Partial<Appearance>): Appearance {
    this.use(cleanAppearance({ ...this.state(), ...change }));
    return this.state();
  }

  /** true when there is a choice to copy to an account that has none. */
  chosen(): boolean {
    return this.kept;
  }

  /** The signed-in person's account has a choice: it wins and is kept here too. */
  useAccountChoice(value: unknown): void {
    this.use(cleanAppearance(value));
  }

  private use(choice: Appearance): void {
    this.state.set(choice);
    this.kept = true;
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, `${choice.mode}:${choice.accent}`);
    } catch {
      // Storage blocked: the choice lasts until the page is closed.
    }
    this.apply();
  }

  private readDevice(): void {
    try {
      const saved = localStorage.getItem(APPEARANCE_STORAGE_KEY);
      this.kept = saved !== null;
      const [mode, accent] = (saved ?? '').split(':');
      this.state.set(cleanAppearance({ mode, accent }));
    } catch {
      // Storage blocked: the defaults.
    }
  }

  /** Paper is white: prints are always light. */
  private setPrinting(printing: boolean): void {
    this.printing = printing;
    this.apply();
  }

  private apply(): void {
    if (!this.browser) return;
    const wanted = this.printing ? [] : appearanceClasses(this.state(), this.page, this.device?.matches ?? false);
    const root = document.documentElement;
    for (const name of Array.from(root.classList)) {
      if ((name === 'zb-dark' || name.startsWith('zb-accent-')) && !wanted.includes(name)) root.classList.remove(name);
    }
    if (wanted.length) root.classList.add(...wanted);
  }
}
