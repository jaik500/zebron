import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { AnnouncementsComponent } from './announcements.component';
import { CalendarComponent } from './calendar.component';
import { ClubsComponent } from './clubs.component';
import { LibraryComponent } from './library.component';

const SECTIONS = [{ path: 'announcements', label: 'Announcements' }, { path: 'calendar', label: 'Calendar' }, { path: 'clubs', label: 'Clubs' }, { path: 'library', label: 'Library' }] as const;

/** What happens in the school, for everyone who works there. The office changes it. */
@Component({
  selector: 'app-school-life',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe, AnnouncementsComponent, CalendarComponent, ClubsComponent, LibraryComponent],
  template: `
    <nav class="mb-3 flex flex-wrap gap-1" [attr.aria-label]="'School life' | t">
      @for (item of sections; track item.path) {
        <a [routerLink]="[educore.base(), 'life', item.path]" [attr.aria-current]="section() === item.path ? 'page' : null" [attr.data-testid]="'life-' + item.path"
          class="rounded-full px-3 py-1.5 text-sm font-medium hover:text-brand" [class]="section() === item.path ? 'bg-brand-soft text-brand' : 'text-slate-600'">{{ item.label | t }}</a>
      }
    </nav>
    @switch (section()) {
      @case ('calendar') { <app-school-calendar /> }
      @case ('clubs') { <app-school-clubs /> }
      @case ('library') { <app-school-library /> }
      @default { <app-school-announcements /> }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class SchoolLifeComponent {
  protected readonly educore = inject(EducoreService);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly sections = SECTIONS;
  protected readonly section = computed(() => SECTIONS.find((item) => item.path === this.params()?.get('section'))?.path ?? 'announcements');
}
