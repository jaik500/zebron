import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, computed, input, model, signal, viewChild } from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** One choice in a zb-select. */
export interface ZbSelectOption<T = string> {
  value: T;
  /** Shown as given: translate it first if it is interface text. */
  label: string;
  /** A small count on the right, such as the number of matching items. */
  count?: number | null;
  /** A coloured dot before the label (CSS colour), such as a status colour. */
  dot?: string | null;
  disabled?: boolean;
}

/**
 * The Zebron dropdown: Angular Material's select with the platform look
 * (panel styles in _zebron-material.scss).
 *
 *   <zb-select label="Status" [options]="statusOptions()" [(value)]="statusFilter" clearValue="" />
 *
 * - label: a small word inside the button ("Status", "Program").
 * - clearValue: the "everything" value. When another value is chosen, the
 *   button turns light teal and shows × to go back to it.
 * - search: a search box at the top of the list, shown automatically when
 *   there are more than 8 options ('auto'), always (true) or never (false).
 * - block: full width (forms); otherwise as wide as its content.
 * - The open list is as wide as its longest option (16rem to 26rem, never
 *   wider than the screen), so long names stay on one line.
 *
 * Keyboard, screen readers and phones work as in any mat-select.
 */
@Component({
  selector: 'zb-select',
  imports: [MatSelectModule, MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'zb-select-host',
    '[class.zb-select-host--block]': 'block()',
  },
  template: `
    <div class="zb-select" [class.zb-select--active]="active()" [class.zb-select--open]="open()" [class.zb-select--disabled]="disabled()">
      <mat-select
        class="zb-select__control"
        panelClass="zb-select-panel"
        [panelWidth]="null"
        [value]="value()"
        (selectionChange)="value.set($event.value)"
        (openedChange)="onOpenedChange($event)"
        [disabled]="disabled()"
        [aria-label]="(ariaLabel() || label()) | t"
        [placeholder]="placeholder() | t"
        disableOptionCentering
      >
        <mat-select-trigger>
          <span class="zb-select__trigger">
            @if (label()) {
              <span class="zb-select__label">{{ label() | t }}</span>
            }
            <span class="zb-select__value">{{ selected()?.label ?? (placeholder() | t) }}</span>
            @if (!active() && selected()?.count != null) {
              <span class="zb-select__count">{{ selected()!.count }}</span>
            }
          </span>
        </mat-select-trigger>

        @if (showSearch()) {
          <div class="zb-select__search">
            <mat-icon aria-hidden="true">search</mat-icon>
            <input
              #searchBox
              type="text"
              autocomplete="off"
              [placeholder]="(searchPlaceholder() || 'Search') | t"
              [attr.aria-label]="(searchPlaceholder() || 'Search') | t"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
              (keydown)="onSearchKeydown($event)"
            />
          </div>
        }

        @for (option of shownOptions(); track option.value) {
          <mat-option [value]="option.value" [disabled]="!!option.disabled">
            <span class="zb-select__option">
              @if (option.dot) {
                <span class="zb-select__dot" [style.background]="option.dot" aria-hidden="true"></span>
              }
              <span class="zb-select__text">{{ option.label | t }}</span>
              @if (option.count != null) {
                <span class="zb-select__count">{{ option.count }}</span>
              }
            </span>
          </mat-option>
        } @empty {
          <p class="zb-select__empty">{{ 'No matches' | t }}</p>
        }
      </mat-select>

      @if (active() && clearable()) {
        <button type="button" class="zb-select__clear" (click)="clear()" [attr.aria-label]="'Clear {0}' | t: [((label() || ariaLabel()) | t)]" [title]="'Clear' | t">
          <mat-icon aria-hidden="true">close</mat-icon>
        </button>
      }
    </div>
  `,
  styles: `
    .zb-select-host { display: inline-block; max-width: 100%; min-width: 0; vertical-align: middle; }
    .zb-select-host--block { display: block; width: 100%; }
    .zb-select { position: relative; display: flex; align-items: center; }

    .zb-select__control.mat-mdc-select {
      display: flex;
      align-items: center;
      height: 40px;
      min-width: 8.5rem;
      padding: 0 10px 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #fff;
      color: #0f172a;
      font-size: var(--text-sm, 0.875rem);
      transition: border-color 0.15s, box-shadow 0.15s, background-color 0.15s;
    }
    .zb-select__control .mat-mdc-select-trigger { flex: 1; min-width: 0; }
    .zb-select__control .mat-mdc-select-value { min-width: 0; }
    .zb-select__control:hover { border-color: #94a3b8; }
    .zb-select__control:focus-visible,
    .zb-select--open .zb-select__control {
      outline: none;
      border-color: #007979;
      box-shadow: 0 0 0 3px rgb(0 121 121 / 0.15);
    }
    .zb-select--open .mat-mdc-select-arrow { color: #007979; }
    .zb-select--active .zb-select__control { border-color: #99d1d1; background: #f0f9f9; color: #006666; padding-right: 36px; }
    .zb-select--active .mat-mdc-select-arrow { color: #007979; }
    .zb-select--disabled .zb-select__control { opacity: 0.6; }

    .zb-select__trigger { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .zb-select__label { flex: none; font-size: 11px; color: #64748b; }
    .zb-select__value { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
    .zb-select__count { flex: none; margin-left: auto; border-radius: 9999px; background: #f1f5f9; padding: 1px 8px; font-size: 12px; line-height: 18px; color: #64748b; }

    .zb-select__clear {
      position: absolute;
      right: 30px;
      display: inline-flex;
      height: 24px;
      width: 24px;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      color: #007979;
    }
    .zb-select__clear:hover { background: rgb(0 121 121 / 0.1); }
    .zb-select__clear .mat-icon { height: 16px; width: 16px; font-size: 16px; }

    /* In the panel (overlay): as wide as the longest option (not just the
       button), within 16rem–26rem and never wider than the screen. */
    div.zb-select-panel {
      min-width: 16rem !important;
      max-width: min(26rem, calc(100vw - 16px)) !important;
    }
    .zb-select-panel .mat-mdc-option .mdc-list-item__primary-text { white-space: nowrap; }
    .zb-select-panel .zb-select__option { display: flex; width: 100%; align-items: center; gap: 10px; }
    .zb-select-panel .zb-select__text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .zb-select-panel .zb-select__dot { flex: none; height: 8px; width: 8px; border-radius: 9999px; }
    .zb-select-panel .mdc-list-item--selected .zb-select__count { background: #fff; color: #006666; }
    .zb-select-panel .mat-mdc-option .mdc-list-item__primary-text { flex: 1; min-width: 0; }
    .zb-select__search {
      position: sticky;
      top: -4px;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 6px;
      margin: -4px -4px 4px;
      padding: 8px;
      background: #fff;
      border-bottom: 1px solid #f1f5f9;
    }
    .zb-select__search .mat-icon { height: 18px; width: 18px; font-size: 18px; color: #94a3b8; }
    .zb-select__search input {
      flex: 1;
      min-width: 0;
      height: 34px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #f8fafc;
      padding: 0 8px;
      font-size: max(16px, 0.875rem);
      outline: none;
    }
    .zb-select__search input:focus { border-color: #007979; background: #fff; }
    .zb-select__empty { margin: 0; padding: 10px 12px; font-size: 13px; color: #64748b; }
  `,
})
export class ZbSelectComponent<T = string> {
  readonly options = input.required<ZbSelectOption<T>[]>();
  readonly value = model.required<T>();
  readonly label = input('');
  readonly ariaLabel = input('');
  readonly placeholder = input('Choose');
  /** The "everything" value: choosing anything else shows × to come back to it. */
  readonly clearValue = input<T | undefined>(undefined);
  readonly search = input<'auto' | boolean>('auto');
  readonly searchPlaceholder = input('');
  readonly block = input(false);
  readonly disabled = input(false);

  protected readonly open = signal(false);
  protected readonly query = signal('');
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');

  protected readonly selected = computed(() => this.options().find((option) => option.value === this.value()) ?? null);
  protected readonly clearable = computed(() => this.clearValue() !== undefined);
  protected readonly active = computed(() => this.clearable() && this.value() !== this.clearValue());
  protected readonly showSearch = computed(() => {
    const search = this.search();
    return search === 'auto' ? this.options().length > 8 : search;
  });

  /** Options matching every word of the search (the "everything" option always stays first). */
  protected readonly shownOptions = computed(() => {
    const words = normalize(this.query()).split(' ').filter(Boolean);
    if (!words.length) return this.options();
    return this.options().filter(
      (option) => option.value === this.clearValue() || words.every((word) => normalize(option.label).includes(word)),
    );
  });

  protected clear(): void {
    const clearValue = this.clearValue();
    if (clearValue !== undefined) {
      this.value.set(clearValue);
    }
  }

  protected onOpenedChange(open: boolean): void {
    this.open.set(open);
    if (open) {
      queueMicrotask(() => this.searchBox()?.nativeElement.focus());
    } else {
      this.query.set('');
    }
  }

  /** Typing goes to the search box; arrows, Enter, Tab and Escape still move through the list. */
  protected onSearchKeydown(event: KeyboardEvent): void {
    if (!['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Tab', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      event.stopPropagation();
    }
  }
}

/** Lower case, accents removed, single spaces: so "securite" finds "Sécurité". */
function normalize(value: string): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
