import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { APPEARANCE_MODES } from '../../../core/appearance/appearance';
import { AppearanceService } from '../../../core/appearance/appearance.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AppearanceSettingsComponent } from './appearance-settings.component';

/**
 * Light or dark mode and color as a dropdown in the site footer, for
 * visitors on computers. Phones and tablets have Mode in the bottom bar's ⋯
 * menu (app-nav-bar); signed-in people have Profile → Settings. The footer
 * shows it only on pages that follow the choice.
 */
@Component({
  selector: 'app-appearance-button',
  standalone: true,
  imports: [MatIconModule, MatMenuModule, TranslatePipe, AppearanceSettingsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [matMenuTriggerFor]="panel"
      data-testid="footer-mode"
      class="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 px-3 text-xs font-medium text-white/85 transition hover:bg-always-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px]">{{ mode().icon }}</mat-icon>
      <span>{{ 'Mode' | t }}: {{ mode().label | t }}</span>
      <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px]">expand_more</mat-icon>
    </button>

    <mat-menu #panel="matMenu" yPosition="above" class="!min-w-[280px]">
      <!-- The arrow and Tab keys work inside the choices; Escape still closes the menu. -->
      <div class="px-3 py-2" (click)="$event.stopPropagation()" (keydown)="$event.key === 'Escape' || $event.stopPropagation()">
        <app-appearance-settings />
      </div>
    </mat-menu>
  `,
})
export class AppearanceButtonComponent {
  private readonly appearance = inject(AppearanceService);

  protected readonly mode = computed(
    () => APPEARANCE_MODES.find((item) => item.key === this.appearance.choice().mode) ?? APPEARANCE_MODES[0],
  );
}
