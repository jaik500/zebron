import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { APPEARANCE_ACCENTS, APPEARANCE_MODES, Appearance } from '../../../core/appearance/appearance';
import { AppearanceService } from '../../../core/appearance/appearance.service';
import { AuthService } from '../../../core/services/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

let nextId = 0;

/**
 * Light or dark mode and color. Used in Profile → Settings and, for visitors
 * who aren't signed in, in the site footer on computers (AppearanceButtonComponent). A choice
 * shows at once; there is no Save button.
 */
@Component({
  selector: 'app-appearance-settings',
  standalone: true,
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset>
      <legend class="text-sm font-semibold text-gray-900">{{ 'Mode' | t }}</legend>
      <div class="mt-2 flex flex-wrap gap-2">
        @for (mode of modes; track mode.key) {
          <label
            class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium transition focus-within:ring-2 focus-within:ring-brand/40"
            [class]="appearance.choice().mode === mode.key ? 'border-brand bg-brand-soft text-brand' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'"
          >
            <input type="radio" class="sr-only" [name]="id + '-mode'" [value]="mode.key" [checked]="appearance.choice().mode === mode.key" (change)="choose({ mode: mode.key })" />
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">{{ mode.icon }}</mat-icon>
            {{ mode.label | t }}
          </label>
        }
      </div>
    </fieldset>

    <fieldset class="mt-4">
      <legend class="text-sm font-semibold text-gray-900">
        {{ 'Color' | t }}<span class="font-normal text-gray-500">: {{ accentLabel() }}</span>
      </legend>
      <div class="mt-2 flex flex-wrap gap-1">
        @for (accent of accents; track accent.key) {
          <label class="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full focus-within:ring-2 focus-within:ring-brand" [title]="accent.label | t">
            <input type="radio" class="sr-only" [name]="id + '-color'" [value]="accent.key" [checked]="appearance.choice().accent === accent.key" [attr.aria-label]="accent.label | t" (change)="choose({ accent: accent.key })" />
            <span class="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 text-white" [style.background-color]="accent.color">
              @if (appearance.choice().accent === accent.key) {
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-xl">check</mat-icon>
              }
            </span>
          </label>
        }
      </div>
    </fieldset>

    <p class="mt-3 text-xs leading-5 text-gray-500">
      {{ 'Used in RondConnect, Market, Companies, Services, Rewards, Notifications and your profile. Other pages stay light for now, and an organization’s pages keep its own color.' | t }}
    </p>
  `,
})
export class AppearanceSettingsComponent {
  protected readonly appearance = inject(AppearanceService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  protected readonly modes = APPEARANCE_MODES;
  protected readonly accents = APPEARANCE_ACCENTS;
  /** Radio group names must differ between two copies on one page. */
  protected readonly id = `zb-appearance-${nextId++}`;

  protected accentLabel(): string {
    const accent = APPEARANCE_ACCENTS.find((item) => item.key === this.appearance.choice().accent);
    return this.i18n.t((accent ?? APPEARANCE_ACCENTS[0]).label);
  }

  /** Kept on this device and, when signed in, on the account. */
  protected choose(change: Partial<Appearance>): void {
    void this.auth.saveAppearance(this.appearance.choose(change));
  }
}
