import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  InjectionToken,
  Injector,
  inject,
} from '@angular/core';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

import { FilterTarget, ListFilter, normalizeFilterValues } from './list-filter';

/** What the menu acts on. */
interface ListFilterMenuData {
  filter: ListFilter;
  target: FilterTarget;
  close: () => void;
}

const LIST_FILTER_MENU_DATA = new InjectionToken<ListFilterMenuData>('LIST_FILTER_MENU_DATA');

/**
 * The small menu that opens on a filterable value: Show matching, Filter
 * out, Copy and (when filters are on) Clear all filters. Styled like the
 * platform's Material menus; arrow keys move, Escape closes.
 */
@Component({
  selector: 'zb-list-filter-menu',
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKeydown($event)' },
  template: `
    <div class="zb-lf-menu" role="menu" [attr.aria-label]="'Filter by {0}' | t: [data.target.fieldLabel]">
      <p class="zb-lf-menu__title">
        <span>{{ data.target.fieldLabel }}</span>
        <b>{{ valueLabel }}</b>
      </p>
      <button type="button" role="menuitem" class="zb-lf-menu__item" (click)="showMatching()">
        <mat-icon aria-hidden="true">filter_alt</mat-icon>{{ 'Show matching' | t }}
      </button>
      <button type="button" role="menuitem" class="zb-lf-menu__item" (click)="filterOut()">
        <mat-icon aria-hidden="true">filter_alt_off</mat-icon>{{ 'Filter out' | t }}
      </button>
      <button type="button" role="menuitem" class="zb-lf-menu__item" (click)="copy()">
        <mat-icon aria-hidden="true">content_copy</mat-icon>{{ 'Copy' | t }}
      </button>
      @if (data.filter.active()) {
        <div class="zb-lf-menu__divider" role="separator"></div>
        <button type="button" role="menuitem" class="zb-lf-menu__item" (click)="clearAll()">
          <mat-icon aria-hidden="true">filter_list_off</mat-icon>{{ 'Clear all filters' | t }}
        </button>
      }
    </div>
  `,
  styles: `
    .zb-lf-menu {
      min-width: 13rem;
      max-width: min(20rem, calc(100vw - 16px));
      padding: 6px;
      border: 1px solid var(--border-color-slate-200, #e2e8f0);
      border-radius: 14px;
      background: var(--background-color-white);
      box-shadow: 0 16px 32px -10px rgba(15, 23, 42, 0.28), 0 4px 10px -4px rgba(15, 23, 42, 0.1);
      font-size: var(--text-sm, 0.875rem);
    }
    .zb-lf-menu__title {
      margin: 0 0 4px;
      padding: 6px 10px 8px;
      border-bottom: 1px solid var(--background-color-slate-100, #f1f5f9);
      font-size: 12px;
      color: var(--text-color-slate-500, #64748b);
      overflow-wrap: anywhere;
    }
    .zb-lf-menu__title b { display: block; color: var(--text-color-slate-900, #0f172a); font-size: 13px; }
    .zb-lf-menu__item {
      display: flex;
      width: 100%;
      min-height: 40px;
      align-items: center;
      gap: 12px;
      padding: 0 10px;
      border-radius: 9px;
      color: var(--text-color-slate-800, #1e293b);
      font-weight: 500;
      text-align: left;
    }
    .zb-lf-menu__item:hover, .zb-lf-menu__item:focus-visible { background: var(--background-color-slate-100, #f1f5f9); outline: none; }
    .zb-lf-menu__item .mat-icon {
      height: 20px; width: 20px; font-size: 20px; margin-left: 5px;
      border-radius: 6px; background: var(--background-color-slate-100, #f1f5f9); box-shadow: 0 0 0 5px var(--background-color-slate-100, #f1f5f9); color: var(--text-color-slate-600, #475569);
    }
    .zb-lf-menu__item:hover .mat-icon, .zb-lf-menu__item:focus-visible .mat-icon { background: var(--background-color-white); box-shadow: 0 0 0 5px #fff; }
    .zb-lf-menu__divider { height: 1px; margin: 4px 6px; background: var(--background-color-slate-100, #f1f5f9); }
    @media (max-width: 767.98px) { .zb-lf-menu__item { min-height: 44px; } }
  `,
})
export class ListFilterMenuComponent implements AfterViewInit {
  protected readonly data = inject(LIST_FILTER_MENU_DATA);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(I18nService);

  protected readonly valueLabel =
    this.data.target.valueLabel?.trim() || (normalizeFilterValues(this.data.target.value)[0] ? String(this.data.target.value) : this.i18n.t('(empty)'));

  ngAfterViewInit(): void {
    this.items()[0]?.focus();
  }

  protected showMatching(): void {
    this.data.filter.showMatching(this.data.target);
    this.data.close();
  }

  protected filterOut(): void {
    this.data.filter.filterOut(this.data.target);
    this.data.close();
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.valueLabel);
    } catch {
      // Clipboard blocked: nothing else to do.
    }
    this.data.close();
  }

  protected clearAll(): void {
    this.data.filter.clear();
    this.data.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const items = this.items();
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      this.data.close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      (event.key === 'Home' ? items[0] : items[items.length - 1])?.focus();
    }
  }

  private items(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  }
}

/** Opens the menu under a value's filter button. */
@Injectable({ providedIn: 'root' })
export class ListFilterMenuService {
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private ref: OverlayRef | null = null;
  private returnFocus: HTMLElement | null = null;
  private onClose: (() => void) | null = null;

  open(point: { x: number; y: number }, filter: ListFilter, target: FilterTarget, onClose?: () => void): void {
    this.close();
    this.returnFocus = document.activeElement as HTMLElement | null;
    this.onClose = onClose ?? null;

    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(point)
      .withViewportMargin(8)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
        { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
        { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
      ]);

    const ref = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.close(),
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
    });
    this.ref = ref;
    ref.backdropClick().subscribe(() => this.close());

    const injector = Injector.create({
      parent: this.injector,
      providers: [{ provide: LIST_FILTER_MENU_DATA, useValue: { filter, target, close: () => this.close() } satisfies ListFilterMenuData }],
    });
    ref.attach(new ComponentPortal(ListFilterMenuComponent, null, injector));
  }

  close(): void {
    if (!this.ref) return;
    this.ref.dispose();
    this.ref = null;
    this.returnFocus?.focus?.();
    this.returnFocus = null;
    this.onClose?.();
    this.onClose = null;
  }
}
