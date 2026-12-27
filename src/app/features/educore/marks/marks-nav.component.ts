import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { EducoreService } from '../educore.service';

/** The three views of the marks, for those who see the results. A teacher only enters marks. */
@Component({
  selector: 'app-marks-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    @if (educore.may('results')) {
      <nav class="mb-3 inline-flex max-w-full overflow-x-auto rounded-full border border-slate-200 bg-white p-1 text-[13px] font-semibold sm:text-sm" [attr.aria-label]="'Marks' | t">
        @for (view of views; track view.path) {
          <a [routerLink]="[educore.base(), 'marks'].concat(view.path ? [view.path] : [])" queryParamsHandling="merge" routerLinkActive="!bg-brand !text-white"
            [routerLinkActiveOptions]="{ paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' }" ariaCurrentWhenActive="page"
            class="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-slate-700" [attr.data-testid]="'marks-' + (view.path || 'enter')">{{ view.label | t }}</a>
        }
      </nav>
    }
  `,
})
export class MarksNavComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly views = [{ path: '', label: 'Enter marks' }, { path: 'results', label: 'Averages and ranks' }, { path: 'cards', label: 'Report cards' }];
}
