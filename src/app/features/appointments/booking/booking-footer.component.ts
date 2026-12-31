import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** Bottom of the booking pages: the way to Zebron for customers, who don't see Zebron's header there. */
@Component({
  selector: 'zb-booking-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    <footer class="flex flex-col items-center gap-1 px-4 py-6 text-center text-xs text-slate-500">
      <p>{{ 'Online booking by' | t }} Zebron</p>
      <a mat-button routerLink="/" data-testid="booking-to-zebron">{{ 'Go to Zebron' | t }}<mat-icon iconPositionEnd>arrow_forward</mat-icon></a>
    </footer>
  `,
})
export class BookingFooterComponent {}
