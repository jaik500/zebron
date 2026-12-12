import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { LocalizationService } from '../../../core/services/localization.service';
import { CountryService } from '../../../core/country/country.service';
import { AuthService } from '../../../core/services/auth.service';
import { CountryCode } from '../../../core/country/country';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * Country and language picker in the global header. The country decides
 * which jobs and blog posts are shown (CountryService). The menu has a
 * Country row and a Language row showing the current choice; each opens its
 * list in place (the same pattern as the bottom app bar's ⋯ menu).
 *
 * The menu renders in an overlay outside this component, so its styles
 * use Tailwind utility classes (global) rather than component styles.
 */
@Component({
  selector: 'app-language-switcher',
  standalone: true,

  imports: [
    MatIconModule,
    MatMenuModule,
    TranslatePipe,
  ],

  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `
    <!-- Trigger: globe + current language code, white on the dark header -->
    <button
      type="button"
      [matMenuTriggerFor]="languageMenu"
      [attr.aria-label]="'Select country and language' | t"
      [title]="'Select country and language' | t"
      class="inline-flex h-9 items-center gap-0.5 rounded-full border border-white/25 pl-2.5 pr-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:gap-1 sm:px-2.5"
    >
      <!-- The globe shows from small screens up; phones get just the code, to save room. -->
      <mat-icon aria-hidden="true" class="!hidden !h-[18px] !w-[18px] !text-[18px] sm:!inline-block">language</mat-icon>
      <span class="tracking-wide">{{ country.country() }}<span class="px-0.5 opacity-60" aria-hidden="true">·</span>{{ currentLanguageCode() }}</span>
      <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px] opacity-80">expand_more</mat-icon>
    </button>

    <!-- Country and Language: one row each, opening its list in place,
         like the ⋯ menu of the bottom app bar. One list is open at a time. -->
    <mat-menu #languageMenu="matMenu" xPosition="before" class="!min-w-[260px] !rounded-xl" (closed)="closeLists()">
      <button
        mat-menu-item
        type="button"
        [attr.aria-expanded]="countryOpen()"
        (click)="$event.stopPropagation(); countryOpen.set(!countryOpen()); languageOpen.set(false)"
      >
        <mat-icon aria-hidden="true">public</mat-icon>
        <span class="flex w-full items-center gap-2">
          <span>{{ 'Country' | t }}</span>
          <span class="ml-auto whitespace-nowrap font-semibold text-[#007979]">{{ countryName(country.country()) }}</span>
          <mat-icon aria-hidden="true" class="!m-0 text-gray-500">{{ countryOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
        </span>
      </button>
      @if (countryOpen()) {
        <div class="bg-gray-50" role="group" [attr.aria-label]="'Country' | t">
          @for (item of country.countries; track item.code) {
            @let selected = item.code === country.country();
            <button mat-menu-item type="button" class="!pl-14" [attr.aria-current]="selected ? 'true' : null" (click)="selectCountry(item.code)">
              <span class="flex w-full items-center gap-2">
                <span class="min-w-0 flex-1" [class]="selected ? 'font-semibold text-[#007979]' : 'text-gray-900'">{{ countryName(item.code) }}</span>
                @if (selected) {
                  <mat-icon aria-hidden="true" class="!m-0 !text-[#007979]">check</mat-icon>
                }
              </span>
            </button>
          }
        </div>
      }

      <button
        mat-menu-item
        type="button"
        [attr.aria-expanded]="languageOpen()"
        (click)="$event.stopPropagation(); languageOpen.set(!languageOpen()); countryOpen.set(false)"
      >
        <mat-icon aria-hidden="true">translate</mat-icon>
        <span class="flex w-full items-center gap-2">
          <span>{{ 'Language' | t }}</span>
          <span class="ml-auto whitespace-nowrap font-semibold text-[#007979]">{{ localization.currentLanguage().nativeName }}</span>
          <mat-icon aria-hidden="true" class="!m-0 text-gray-500">{{ languageOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
        </span>
      </button>
      @if (languageOpen()) {
        <div class="bg-gray-50" role="group" [attr.aria-label]="'Language' | t">
          @for (language of localization.languages(); track language.code) {
            @let selected = language.code === localization.language();
            <button mat-menu-item type="button" class="!pl-14" [disabled]="!language.enabled" [attr.aria-current]="selected ? 'true' : null" (click)="selectLanguage(language.code)">
              <span class="flex w-full items-center gap-2">
                <span class="min-w-0 flex-1" [class]="selected ? 'font-semibold text-[#007979]' : 'text-gray-900'">{{ language.nativeName }}</span>
                @if (!language.enabled) {
                  <span class="rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-500">{{ 'Soon' | t }}</span>
                } @else if (selected) {
                  <mat-icon aria-hidden="true" class="!m-0 !text-[#007979]">check</mat-icon>
                }
              </span>
            </button>
          }
        </div>
      }
    </mat-menu>
  `,
})
export class LanguageSwitcherComponent {
  protected readonly localization =
    inject(LocalizationService);

  protected readonly country = inject(CountryService);
  private readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);

  /** Which list is open inside the menu (Country or Language); both start closed. */
  protected readonly countryOpen = signal(false);
  protected readonly languageOpen = signal(false);

  protected closeLists(): void {
    this.countryOpen.set(false);
    this.languageOpen.set(false);
  }

  /** Chosen here: kept on this device and, when signed in, on the profile. */
  protected selectCountry(code: CountryCode): void {
    this.country.setCountry(code);
    void this.auth.saveCountry(code);
  }

  protected countryName(code: CountryCode): string {
    const item = this.country.countries.find((c) => c.code === code);
    return item ? (this.i18n.language() === 'fr' ? item.nameFr : item.name) : code;
  }

  protected currentLanguageCode(): string {
    return this.shortCode(this.localization.currentLanguage().code);
  }

  protected shortCode(code: string): string {
    return code.split('-')[0].toUpperCase();
  }

  protected selectLanguage(
    languageCode: string,
  ): void {
    if (
      !this.localization.isLanguageEnabled(
        languageCode,
      )
    ) {
      return;
    }

    this.localization.chooseLanguage(
      languageCode,
    );
  }
}
