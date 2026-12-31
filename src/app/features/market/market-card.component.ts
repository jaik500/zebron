import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RatingComponent } from '../../shared/reviews/rating.component';
import { MarketItem, priceText, vehicleSummary } from './market.model';

/**
 * One item in a Market photo grid: a square photo, the price in bold, the
 * title, then neighbourhood and city. The heart saves it (shown when
 * `saved` is not null).
 */
@Component({
  selector: 'app-market-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe, RatingComponent],
  template: `
    @let it = item();
    <article class="group relative flex min-w-0 flex-col">
      <div class="relative aspect-square overflow-hidden rounded-xl bg-brand-soft">
        @if (it.photos[0]; as photo) {
          <img [src]="photo.url" alt="" loading="lazy" decoding="async" class="h-full w-full object-cover transition group-hover:scale-[1.02]" />
        } @else {
          <span class="flex h-full w-full items-center justify-center text-[#7FB8B9]">
            <mat-icon aria-hidden="true" class="!h-10 !w-10 !text-[40px]">image</mat-icon>
          </span>
        }
        @if (it.status === 'sold') {
          <span class="absolute left-2 top-2 rounded-full bg-navy px-2 py-0.5 text-xs font-semibold text-white">{{ 'Sold' | t }}</span>
        }
      </div>
      <a [routerLink]="['/market', it.id]" class="mt-2 block min-w-0 after:absolute after:inset-0 focus-visible:outline-none" [attr.aria-label]="it.title + ', ' + price()">
        <span class="block truncate text-base font-bold text-navy">{{ price() }}</span>
        <span class="block truncate text-sm text-navy">{{ it.title }}</span>
      </a>
      @if (vehicleLine()) {
        <span class="block truncate text-xs font-medium text-brand-dark">{{ vehicleLine() }}</span>
      }
      <span class="block truncate text-xs text-slate-500">{{ place() }}</span>
      @if (it.sellerRating) {
        <span class="mt-0.5 block text-xs text-slate-500"><span class="sr-only">{{ 'Seller' | t }}: </span><app-rating [rating]="it.sellerRating" /></span>
      }
      @if (saved() !== null) {
        <button
          type="button"
          (click)="toggleSave.emit(it.id)"
          class="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-navy shadow-sm hover:bg-white"
          [attr.aria-pressed]="saved()"
          [attr.aria-label]="(saved() ? 'Remove from saved items' : 'Save') | t"
        >
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none" [class.text-rose-600]="saved()">{{ saved() ? 'favorite' : 'favorite_border' }}</mat-icon>
        </button>
      }
    </article>
  `,
  styles: [':host { display: block; min-width: 0; }'],
})
export class MarketCardComponent {
  readonly item = input.required<MarketItem>();
  /** null: no heart (signed out). */
  readonly saved = input<boolean | null>(null);
  readonly toggleSave = output<string>();

  private readonly i18n = inject(I18nService);

  protected readonly price = computed(() => this.i18n.t(priceText(this.item(), this.i18n.language())));
  /** Vehicles: "2012 · 145,000 km · Diesel · Automatic". */
  protected readonly vehicleLine = computed(() =>
    vehicleSummary(this.item().vehicle, this.i18n.language())
      .map((part) => (part.key ? this.i18n.t(part.text) : part.text))
      .join(' · '),
  );
  protected readonly place = computed(() => [this.item().neighbourhood, this.item().city].filter(Boolean).join(', '));
}
