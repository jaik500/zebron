import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** localStorage key: '1' while the person has hidden the Ask for help button on this device. */
export const ASSISTANT_HIDDEN_KEY = 'zebron.assistantHidden';

/**
 * Whether the Ask for help button shows. People can hide it (the small ×
 * on the button); it stays hidden on this device until they bring it back
 * from the footer (computers) or the bottom bar's More menu (phones).
 */
@Injectable({ providedIn: 'root' })
export class AssistantVisibilityService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly hidden = signal(this.browser && this.read() === '1');

  /** Set by show(): the assistant opens once, so bringing it back also answers "where is it?". */
  readonly openRequested = signal(0);

  hide(): void {
    this.hidden.set(true);
    this.write('1');
  }

  show(): void {
    this.hidden.set(false);
    this.write(null);
    this.openRequested.update((count) => count + 1);
  }

  private read(): string | null {
    try {
      return localStorage.getItem(ASSISTANT_HIDDEN_KEY);
    } catch {
      return null;
    }
  }

  private write(value: string | null): void {
    if (!this.browser) return;
    try {
      if (value) localStorage.setItem(ASSISTANT_HIDDEN_KEY, value);
      else localStorage.removeItem(ASSISTANT_HIDDEN_KEY);
    } catch {
      // Private browsing without storage: hidden for this visit only.
    }
  }
}
