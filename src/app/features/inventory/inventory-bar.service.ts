import { DestroyRef, Injectable, Signal, inject, signal } from '@angular/core';

/** One line of the three-dots menu: a page to open or something to do. */
export interface BarItem {
  label: string;
  icon: string;
  link?: unknown[];
  query?: Record<string, string>;
  run?: () => void;
  id?: string;
}

export interface BarSearch {
  label: string;
  value: Signal<string>;
  change: (text: string) => void;
}

/**
 * What the open page puts in the application's bar: its search (an icon that
 * opens a line of its own, so phones keep their space) and the entries of
 * the three-dots menu at the far right.
 */
@Injectable({ providedIn: 'root' })
export class InventoryBar {
  readonly search = signal<BarSearch | null>(null);
  readonly searchOpen = signal(false);
  readonly items = signal<BarItem[]>([]);
  private owner: object | null = null;

  /** Called from a page's constructor; everything goes away with the page. */
  use(parts: { search?: BarSearch; items?: BarItem[] }): void {
    const owner = (this.owner = {});
    this.search.set(parts.search ?? null);
    this.searchOpen.set(Boolean(parts.search?.value()));
    this.items.set(parts.items ?? []);
    inject(DestroyRef).onDestroy(() => {
      if (this.owner !== owner) return;
      this.search.set(null);
      this.searchOpen.set(false);
      this.items.set([]);
    });
  }

  toggleSearch(): void {
    const open = !this.searchOpen();
    this.searchOpen.set(open);
    if (!open && this.search()?.value()) this.search()?.change('');
  }
}
