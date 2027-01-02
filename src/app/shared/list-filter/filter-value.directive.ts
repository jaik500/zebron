import { Directive, ElementRef, OnDestroy, OnInit, Renderer2, inject, input } from '@angular/core';

import { I18nService } from '../../core/i18n/i18n.service';

import { FilterTarget, ListFilter } from './list-filter';
import { ListFilterMenuService } from './list-filter-menu';

/** A small funnel icon (no icon font needed). */
const FUNNEL_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4 5h16l-6 7.5V19l-4 1v-7.5z"/></svg>';

const BUTTON_CLASS = 'zb-filter-value__button';

/**
 * Marks a value in a list as filterable:
 *
 *   <span [zbFilterValue]="{ field: 'city', fieldLabel: 'City', value: item.city }">{{ item.city }}</span>
 *
 * Adds a small filter button after the value. It shows when the value is
 * pointed at or the button has keyboard focus, and always on touch screens.
 * The button opens Show matching / Filter out / Copy for that value.
 * Right-click is left alone: the browser's own menu still opens.
 *
 * The ListFilter comes from the nearest provider (the page's
 * `providers: [ListFilter]`); without one, no button is added.
 */
@Directive({
  selector: '[zbFilterValue]',
  host: { class: 'zb-filter-value' },
})
export class FilterValueDirective implements OnInit, OnDestroy {
  readonly zbFilterValue = input.required<FilterTarget>();

  private readonly filter = inject(ListFilter, { optional: true });
  private readonly menu = inject(ListFilterMenuService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly i18n = inject(I18nService);

  private button: HTMLButtonElement | null = null;
  private stopListening: (() => void) | null = null;

  ngOnInit(): void {
    if (!this.filter) return;
    const target = this.zbFilterValue();
    const label = this.i18n.t('Filter by {0}: {1}', [target.fieldLabel, target.valueLabel || String(target.value ?? '')]);

    // On a page drawn by the server the button is already there: a second one would leave a gap.
    const host = this.host.nativeElement;
    const drawn = Array.from(host.children).find((child) => child.classList.contains(BUTTON_CLASS)) as HTMLButtonElement | undefined;
    const button = drawn ?? (this.renderer.createElement('button') as HTMLButtonElement);
    this.renderer.setAttribute(button, 'type', 'button');
    this.renderer.setAttribute(button, 'class', BUTTON_CLASS);
    this.renderer.setAttribute(button, 'aria-label', label);
    this.renderer.setAttribute(button, 'aria-haspopup', 'menu');
    this.renderer.setAttribute(button, 'title', label);
    this.renderer.setProperty(button, 'innerHTML', FUNNEL_SVG);
    if (!drawn) this.renderer.appendChild(host, button);
    this.button = button;

    this.stopListening = this.renderer.listen(button, 'click', (event: MouseEvent) => {
      // Values often sit inside a link or a clickable row: only open the menu.
      event.preventDefault();
      event.stopPropagation();
      const box = button.getBoundingClientRect();
      this.renderer.setAttribute(button, 'aria-expanded', 'true');
      this.menu.open({ x: box.left, y: box.bottom }, this.filter!, this.zbFilterValue(), () =>
        this.renderer.setAttribute(button, 'aria-expanded', 'false'),
      );
    });
  }

  ngOnDestroy(): void {
    this.stopListening?.();
    if (this.button) {
      this.renderer.removeChild(this.host.nativeElement, this.button);
    }
  }
}
