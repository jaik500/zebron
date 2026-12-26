import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { EducoreService } from '../educore.service';

/** The three views of the fees: who owes, the money of a day, the fee lists. */
@Component({
  selector: 'app-fees-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <nav class="mb-3 inline-flex max-w-full rounded-full border border-slate-200 bg-white p-1 text-sm font-semibold" [attr.aria-label]="'Fees' | t">
      @for (view of views; track view.path) {
        <a [routerLink]="[educore.base(), 'fees'].concat(view.path ? [view.path] : [])" routerLinkActive="!bg-brand !text-white" [routerLinkActiveOptions]="{ exact: !view.path }" ariaCurrentWhenActive="page"
          class="rounded-full px-3 py-1.5 text-slate-700" [attr.data-testid]="'fees-' + (view.path || 'owing')">{{ view.label | t }}</a>
      }
    </nav>
  `,
})
export class FeesNavComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly views = [{ path: '', label: 'Who owes' }, { path: 'day', label: 'Payments of a day' }, { path: 'lists', label: 'Fee lists' }];
}
