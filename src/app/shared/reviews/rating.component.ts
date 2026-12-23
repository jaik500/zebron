import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

import { RATING_SHOWN_FROM, Rating } from './review.model';

/** Five stars for one review. */
@Component({
  selector: 'app-review-stars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    <span class="inline-flex align-middle" role="img" [attr.aria-label]="'Rated {0} out of 5' | t: [value()]">
      @for (star of [1, 2, 3, 4, 5]; track star) {
        <mat-icon
          class="!h-[18px] !w-[18px] !text-[18px] !leading-none"
          [class.text-amber-500]="star <= value()"
          [class.text-slate-300]="star > value()"
          aria-hidden="true"
          >star</mat-icon
        >
      }
    </span>
  `,
})
export class ReviewStarsComponent {
  readonly value = input.required<number>();
}

/**
 * "★ 4.6 (12)" on cards and in lists, from the copy kept on the item. With
 * fewer than three reviews one person's stars would stand for everyone, so it
 * says "New" instead; with none, nothing.
 */
@Component({
  selector: 'app-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    @if (shown(); as rating) {
      <span class="inline-flex items-center gap-0.5 whitespace-nowrap" data-testid="rating">
        <mat-icon class="!h-4 !w-4 !text-[16px] !leading-none text-amber-500" aria-hidden="true">star</mat-icon>
        <span class="sr-only">{{ 'Rated {0} out of 5' | t: [average()] }},</span>
        <span class="font-semibold text-slate-700" aria-hidden="true">{{ average() }}</span>
        <span aria-hidden="true">({{ rating.count }})</span>
        <span class="sr-only">{{ '{0} reviews' | t: [rating.count] }}</span>
      </span>
    } @else if (rating()?.count) {
      <span class="whitespace-nowrap rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-brand">{{ 'New reviews' | t }}</span>
    }
  `,
})
export class RatingComponent {
  private readonly i18n = inject(I18nService);
  readonly rating = input<Rating | null | undefined>(null);

  protected readonly shown = computed(() => {
    const rating = this.rating();
    return rating && rating.count >= RATING_SHOWN_FROM ? rating : null;
  });
  protected readonly average = computed(() => ratingText(this.rating()?.average ?? 0, this.i18n.language()));
}

/** 4.6, or 4,6 in French. */
export function ratingText(average: number, language: string): string {
  return average.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
