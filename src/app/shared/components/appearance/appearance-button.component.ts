import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AppearanceSettingsComponent } from './appearance-settings.component';

/**
 * Light or dark mode and color in the top bar, for visitors who aren't signed
 * in (signed-in people have it in Profile → Settings). The header shows it
 * only on pages that follow the choice.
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
      [attr.aria-label]="'Appearance' | t"
      [title]="'Appearance' | t"
      class="inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-always-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">contrast</mat-icon>
    </button>

    <mat-menu #panel="matMenu" xPosition="before" class="!min-w-[280px]">
      <!-- The arrow and Tab keys work inside the choices; Escape still closes the menu. -->
      <div class="px-3 py-2" (click)="$event.stopPropagation()" (keydown)="$event.key === 'Escape' || $event.stopPropagation()">
        <app-appearance-settings />
      </div>
    </mat-menu>
  `,
})
export class AppearanceButtonComponent {}
