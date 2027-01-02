import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AboutService } from '../../about/about.service';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { HomeGridComponent } from './home-grid.component';
import { newTypes, savedWidgets, visibleWidgets } from './home-model';

/** The first page of a school, arranged by the school itself (ZEB-EDU-ARC-002 section 5). */
@Component({
  selector: 'app-educore-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe, HomeGridComponent],
  template: `
    @if (educore.may('settings')) {
      <div class="mb-3 flex flex-wrap items-center justify-end gap-2">
        @if (fresh()) { <span class="pill bg-brand-soft text-brand" data-testid="home-new">{{ 'New blocks: {count}' | t: { count: fresh() } }}</span> }
        <a class="btn btn-small" [routerLink]="[educore.base(), 'arrange']" data-testid="home-arrange"><mat-icon aria-hidden="true">dashboard_customize</mat-icon>{{ 'Arrange this page' | t }}</a>
      </div>
    }
    @if (any()) {
      <app-home-grid [widgets]="widgets()" [roles]="educore.roles()" />
    } @else {
      <p class="card m-0 p-6 text-sm" data-testid="home-none">{{ 'Your school shows nothing here for your role. Use the tabs above.' | t }}</p>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class EducoreHomeComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly widgets = computed(() => savedWidgets(this.educore.school()?.home ?? null));
  protected readonly any = computed(() => visibleWidgets(this.widgets(), this.educore.roles()).length > 0);
  protected readonly fresh = computed(() => newTypes(this.educore.school()?.home ?? null).length);

  constructor() {
    // Back from writing the page About our school: its motto and rules are on the school's record.
    const about = inject(AboutService);
    if (!about.changed) return;
    about.changed = false;
    void this.educore.loadSchools().catch(() => (about.changed = true));
  }
}
