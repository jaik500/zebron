import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocalizationService } from '../../../core/services/localization.service';
import { BookingLanguageComponent } from './booking-language.component';
import { BookingBusiness } from './booking.service';

/** Top of the booking pages: the business, with a link to its own website when it gave one. On phones, Call and the language are in the ⋮ menu. */
@Component({
  selector: 'zb-booking-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatMenuModule, TranslatePipe, BookingLanguageComponent],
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
        <!-- Computers and tablets -->
        <div class="hidden shrink-0 items-center gap-3 sm:flex">
          @if (business().phone; as phone) {
            <a mat-icon-button [href]="'tel:' + phone" class="!text-white" [attr.aria-label]="'Call' | t">
              <mat-icon>call</mat-icon>
            </a>
          }
          <zb-booking-language />
        </div>
        <!-- Phones -->
        <div class="-mr-2 shrink-0 sm:hidden">
          <button mat-icon-button type="button" class="!text-white" [matMenuTriggerFor]="more" #trigger="matMenuTrigger" [attr.aria-label]="'More' | t" data-testid="booking-more">
            <mat-icon>more_vert</mat-icon>
          </button>
          <mat-menu #more="matMenu" xPosition="before">
            @if (business().phone; as phone) {
              <a mat-menu-item [href]="'tel:' + phone" (keydown.tab)="$event.stopPropagation()" data-testid="booking-call"><mat-icon>call</mat-icon>{{ 'Call' | t }} <span class="whitespace-nowrap text-sm">{{ phone }}</span></a>
            }
            <!-- A list inside a menu: keep the menu's own click and keys away from it. -->
            <label class="flex min-h-12 items-center gap-3 px-3 text-sm text-slate-900" (click)="$event.stopPropagation()" (keydown)="$event.key !== 'Escape' && $event.key !== 'Tab' && $event.stopPropagation()">
              <mat-icon class="shrink-0 text-slate-600" aria-hidden="true">language</mat-icon>
              <span class="flex-1">{{ 'Language' | t }}</span>
              <select class="h-10 rounded-md border border-slate-300 bg-white px-2 text-base text-slate-900" data-testid="booking-language-list"
                [value]="i18n.language() === 'fr' ? 'fr' : 'en-US'" (change)="setLanguage($any($event.target).value); trigger.closeMenu()">
                @for (language of languages; track language.code) {
                  <option [value]="language.code" [attr.lang]="language.code" [selected]="(i18n.language() === 'fr') === (language.code === 'fr')">{{ language.name }}</option>
                }
              </select>
            </label>
          </mat-menu>
        </div>
      </div>
    </header>
  `,
})
export class BookingHeaderComponent {
  readonly business = input.required<BookingBusiness>();
  readonly subtitle = input('');
  readonly wide = input(false);
  protected readonly i18n = inject(I18nService);
  /** Each language in its own words, so not translated. */
  protected readonly languages = [{ code: 'en-US', name: 'English' }, { code: 'fr', name: 'Français' }];
  private readonly localization = inject(LocalizationService);

  protected setLanguage(code: string): void {
    this.localization.chooseLanguage(code);
  }
}
