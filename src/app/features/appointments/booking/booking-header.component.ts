import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { BookingLanguageComponent } from './booking-language.component';
import { BookingBusiness } from './booking.service';

/** Top of the booking pages: the business, with a link to its own website when it gave one. */
@Component({
  selector: 'zb-booking-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, TranslatePipe, BookingLanguageComponent],
  template: `
    <header class="bg-teal-800 text-white">
      <div class="mx-auto flex items-center gap-3 px-4 py-4" [class]="wide() ? 'max-w-5xl' : 'max-w-3xl'">
        @if (business().logoUrl; as logo) {
          <img [src]="logo" alt="" class="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-1" />
        }
        <div class="min-w-0 flex-1">
          <h1 class="truncate text-lg font-semibold sm:text-xl">{{ business().name }}</h1>
          @if (subtitle()) {
            <p class="truncate text-xs text-teal-100 sm:text-sm">{{ subtitle() }}</p>
          }
          @if (business().website; as website) {
            <a [href]="website" target="_blank" rel="noopener nofollow" data-testid="booking-website"
              class="inline-flex items-center gap-1 py-0.5 text-xs font-medium text-white underline underline-offset-2 sm:text-sm">
              {{ 'Visit our website' | t }}<mat-icon class="!h-4 !w-4 !text-base !leading-4" aria-hidden="true">open_in_new</mat-icon>
            </a>
          }
        </div>
        @if (business().phone; as phone) {
          <a mat-icon-button [href]="'tel:' + phone" class="!text-white" [attr.aria-label]="'Call' | t">
            <mat-icon>call</mat-icon>
          </a>
        }
        <zb-booking-language />
      </div>
    </header>
  `,
})
export class BookingHeaderComponent {
  readonly business = input.required<BookingBusiness>();
  readonly subtitle = input('');
  readonly wide = input(false);
}
