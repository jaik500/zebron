import { DestroyRef, Injectable, Signal, inject, signal } from '@angular/core';

/**
 * View choices a page offers in the bottom bar's ⋯ menu on phones and
 * tablets (app-nav-bar), such as Cards / List. On computers the page shows
 * its own buttons; the bottom bar isn't there.
 *
 *   // in the page's constructor (removed again when the page closes):
 *   inject(PageViewOptionsService).offer({
 *     options: [{ value: 'cards', label: 'Cards', icon: 'grid_view' }, { value: 'list', label: 'List', icon: 'view_list' }],
 *     value: this.view,
 *     select: (value) => this.setView(value),
 *   });
 */
export interface PageViewOption {
  value: string;
  /** Shown as given: translate it in the menu with the t pipe. */
  label: string;
  icon: string;
}

export interface PageViewOffer {
  /** Menu heading; default "View". */
  heading?: string;
  options: PageViewOption[];
  value: Signal<string>;
  select: (value: string) => void;
}

@Injectable({ providedIn: 'root' })
export class PageViewOptionsService {
  /** What the open page offers, or null. */
  readonly current = signal<PageViewOffer | null>(null);

  /** Offers view choices while the calling page is open (call in an injection context). */
  offer(offer: PageViewOffer): void {
    this.current.set(offer);
    inject(DestroyRef).onDestroy(() => {
      if (this.current() === offer) this.current.set(null);
    });
  }
}
