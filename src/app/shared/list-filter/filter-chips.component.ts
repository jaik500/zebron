import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';

import { ListFilter } from './list-filter';

/**
 * The active Show matching / Filter out filters of a list, as removable
 * chips (ServiceNow's breadcrumb): "Status = Published ×", "City ≠ Baltimore ×",
 * then Clear all. Uses the nearest ListFilter (the page's providers).
 *
 *   <zb-filter-chips [shown]="shown().length" [total]="items().length" />
 *
 * With no filters it shows a one-line tip (hint="false" to hide it).
 * Also holds the look of the [zbFilterValue] filter buttons.
 */
@Component({
  selector: 'zb-filter-chips',
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (filter) {
      @if (filter.active()) {
        <div class="zb-filter-chips" role="group" [attr.aria-label]="'Active filters' | t">
          <mat-icon class="zb-filter-chips__icon" aria-hidden="true">filter_alt</mat-icon>
          @for (rule of filter.rules(); track rule.field + rule.operator + rule.value) {
            <span class="zb-filter-chip" [class.zb-filter-chip--out]="rule.operator === 'isNot'">
              <span class="zb-filter-chip__field">{{ rule.fieldLabel }}</span>
              <span aria-hidden="true">{{ rule.operator === 'is' ? '=' : '≠' }}</span>
              <span class="sr-only">{{ (rule.operator === 'is' ? 'is' : 'is not') | t }}</span>
              <b>{{ rule.valueLabel }}</b>
              <button type="button" (click)="filter.remove(rule)" [attr.aria-label]="'Remove filter {0}' | t: [rule.fieldLabel + ' ' + rule.valueLabel]">
                <mat-icon aria-hidden="true">close</mat-icon>
              </button>
            </span>
          }
          <button type="button" class="zb-filter-chips__clear" (click)="filter.clear()">{{ 'Clear all' | t }}</button>
          @if (total() !== null && shown() !== null) {
            <span class="zb-filter-chips__count" role="status">{{ '{0} of {1}' | t: [shown(), total()] }}</span>
          }
        </div>
      } @else if (hint()) {
        <p class="zb-filter-chips__hint">
          <mat-icon aria-hidden="true">filter_alt</mat-icon>
          {{ 'Tip: point at a value and use its filter button to show matching items or filter it out.' | t }}
        </p>
      }
    }
  `,
  styles: `
    .zb-filter-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 10px; }
    .zb-filter-chips__icon { height: 18px !important; width: 18px !important; font-size: 18px !important; color: var(--text-color-brand); }
    .zb-filter-chip {
      display: inline-flex; align-items: center; gap: 5px; max-width: 100%;
      height: 30px; padding: 0 4px 0 10px; border-radius: 9999px;
      border: 1px solid var(--color-brand-line); background: var(--color-brand-faint); color: var(--text-color-brand-dark); font-size: 13px;
    }
    .zb-filter-chip b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
    .zb-filter-chip__field { color: var(--color-ink-soft); }
    .zb-filter-chip--out { border-color: var(--border-color-rose-200, #fecdd3); background: var(--background-color-rose-50, #fff1f2); color: var(--text-color-rose-800, #9f1239); }
    .zb-filter-chip--out .zb-filter-chip__field { color: var(--text-color-rose-700, #be123c); }
    .zb-filter-chip button {
      display: inline-flex; height: 22px; width: 22px; align-items: center; justify-content: center;
      border-radius: 9999px; color: inherit;
    }
    .zb-filter-chip button:hover { background: rgb(0 0 0 / 0.07); }
    .zb-filter-chip button .mat-icon { height: 14px; width: 14px; font-size: 14px; }
    .zb-filter-chips__clear { padding: 0 6px; font-size: 13px; font-weight: 600; color: var(--text-color-brand); text-decoration: underline; }
    .zb-filter-chips__count { margin-left: auto; font-size: 12px; color: var(--text-color-slate-500, #64748b); }
    .zb-filter-chips__hint { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; font-size: 12px; color: var(--text-color-slate-500, #64748b); }
    .zb-filter-chips__hint .mat-icon { height: 16px; width: 16px; font-size: 16px; color: var(--text-color-slate-400, #94a3b8); }

    /* Values marked with [zbFilterValue]: the small filter button after the value.
       It keeps its space when hidden, so nothing moves when it appears. */
    .zb-filter-value__button {
      display: inline-flex; height: 18px; width: 18px; margin-left: 3px; vertical-align: middle;
      align-items: center; justify-content: center; border-radius: 5px;
      background: var(--color-brand-soft); color: var(--text-color-brand); opacity: 0; transition: opacity 0.12s;
      /* Above a card's full-size link, so the button gets the click. */
      position: relative; z-index: 10;
    }
    .zb-filter-value:hover > .zb-filter-value__button,
    .zb-filter-value__button:focus-visible,
    .zb-filter-value__button[aria-expanded='true'] { opacity: 1; }
    .zb-filter-value__button:hover { background: var(--color-brand-line); }
    .zb-filter-value__button:focus-visible { outline: 2px solid var(--ring-color-brand); outline-offset: 1px; }
    /* Touch screens can't point: keep the button visible. */
    @media (hover: none) { .zb-filter-value__button { opacity: 0.85; } }
  `,
})
export class FilterChipsComponent {
  protected readonly filter = inject(ListFilter, { optional: true });

  /** Items shown after filtering, and before: shows "12 of 78". Leave out to hide the count. */
  readonly shown = input<number | null>(null);
  readonly total = input<number | null>(null);
  /** The one-line tip when no filter is on. */
  readonly hint = input(true);
}
