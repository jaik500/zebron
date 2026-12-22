import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * A row of filter chips that scrolls sideways, with ‹ › arrows when chips are
 * hidden. The chip marked `chipFixed` (usually "All") stays in view at the
 * start; the others scroll.
 *
 *   <app-chip-scroller label="Categories">
 *     <button chipFixed …>All</button>
 *     @for (…) { <button …>…</button> }
 *   </app-chip-scroller>
 *
 * Used by Market and the blog topics.
 */
@Component({
  selector: 'app-chip-scroller',
  standalone: true,
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-start gap-2">
      <ng-content select="[chipFixed]" />
      <div class="relative min-w-0 flex-1">
        @if (canLeft()) {
          <button type="button" (click)="scroll(-1)" [attr.aria-label]="'Previous' | t" data-testid="chips-left"
            class="absolute left-0 top-0 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-line-soft bg-white text-navy shadow-md hover:border-brand">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">chevron_left</mat-icon>
          </button>
        }
        <div #row (scroll)="update()" class="flex gap-2 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none]" role="group" [attr.aria-label]="label() | t">
          <ng-content />
        </div>
        @if (canRight()) {
          <button type="button" (click)="scroll(1)" [attr.aria-label]="'More' | t" data-testid="chips-right"
            class="absolute right-0 top-0 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-line-soft bg-white text-navy shadow-md hover:border-brand">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">chevron_right</mat-icon>
          </button>
        }
      </div>
    </div>
  `,
})
export class ChipScrollerComponent {
  /** What the chips filter (read to screen readers). */
  readonly label = input('Filters');

  private readonly row = viewChild<ElementRef<HTMLElement>>('row');
  protected readonly canLeft = signal(false);
  protected readonly canRight = signal(false);

  constructor() {
    afterNextRender(() => {
      const row = this.row()?.nativeElement;
      if (!row) return;
      this.update();
      // Chips arrive later (data) and the window resizes: check again.
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.update()).observe(row);
      if (typeof MutationObserver !== 'undefined') new MutationObserver(() => this.update()).observe(row, { childList: true, subtree: true });
    });
  }

  protected update(): void {
    const row = this.row()?.nativeElement;
    if (!row) return;
    this.canLeft.set(row.scrollLeft > 4);
    this.canRight.set(row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
  }

  protected scroll(direction: 1 | -1): void {
    const row = this.row()?.nativeElement;
    row?.scrollBy({ left: direction * Math.max(160, row.clientWidth * 0.7), behavior: 'smooth' });
  }
}
