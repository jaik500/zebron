import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { I18nService } from '../../../core/i18n/i18n.service';
import { LocalizationService } from '../../../core/services/localization.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** English / Français switch on the booking pages (Zebron's header isn't shown there). */
@Component({
  imports: [TranslatePipe],
  selector: 'zb-booking-language',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex shrink-0 overflow-hidden rounded-full border border-white/40 text-xs font-semibold" role="group" [attr.aria-label]="'Language / Langue' | t">
      <button type="button" (click)="set('en-US')" [attr.aria-pressed]="i18n.language() !== 'fr'" lang="en"
        class="px-2.5 py-1" [class]="i18n.language() !== 'fr' ? 'bg-white text-teal-900' : 'text-white hover:bg-white/10'">EN</button>
      <button type="button" (click)="set('fr')" [attr.aria-pressed]="i18n.language() === 'fr'" lang="fr"
        class="px-2.5 py-1" [class]="i18n.language() === 'fr' ? 'bg-white text-teal-900' : 'text-white hover:bg-white/10'">FR</button>
    </div>
  `,
})
export class BookingLanguageComponent {
  protected readonly i18n = inject(I18nService);
  private readonly localization = inject(LocalizationService);

  protected set(code: string): void {
    this.localization.chooseLanguage(code);
  }
}
