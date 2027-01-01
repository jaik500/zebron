import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { PartnerAccessService } from '../../../core/services/partner-access.service';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { PartsSettingsComponent } from './parts-settings.component';
import { PeopleSettingsComponent } from './people-settings.component';
import { PortalSettingsComponent } from './portal-settings.component';
import { ScaleSettingsComponent } from './scale-settings.component';
import { SchoolFormComponent } from './school-form.component';
import { SubjectSettingsComponent } from './subject-settings.component';
import { YearSettingsComponent } from './year-settings.component';

const SECTIONS = [
  { path: 'school', label: 'School' },
  { path: 'years', label: 'Years and terms' },
  { path: 'subjects', label: 'Subjects' },
  { path: 'marks', label: 'Marking scale' },
  { path: 'people', label: 'People' },
  { path: 'portals', label: 'Portals' },
] as const;

@Component({
  selector: 'app-educore-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe, PartsSettingsComponent, PeopleSettingsComponent, PortalSettingsComponent, ScaleSettingsComponent, SchoolFormComponent, SubjectSettingsComponent, YearSettingsComponent],
  template: `
    @if (!educore.may('settings')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <nav class="mb-3 flex flex-wrap gap-1" [attr.aria-label]="'Settings' | t">
        @for (item of sections; track item.path) {
          <a [routerLink]="[educore.base(), 'settings', item.path]" [attr.aria-current]="section() === item.path ? 'page' : null" [attr.data-testid]="'settings-' + item.path"
            class="rounded-full px-3 py-1.5 text-sm font-medium hover:text-brand" [class]="section() === item.path ? 'bg-brand-soft text-brand' : 'text-slate-600'">{{ item.label | t }}</a>
        }
      </nav>
      @switch (section()) {
        @case ('years') { <app-year-settings /> }
        @case ('subjects') { <app-subject-settings /> }
        @case ('marks') { <app-scale-settings /><app-parts-settings /> }
        @case ('people') { <app-people-settings /> }
        @case ('portals') { <app-portal-settings /> }
        @default {
          <section class="card p-4 sm:p-5">
            <h2 class="mb-4 text-navy">{{ 'School' | t }}</h2>
            <app-school-form [school]="educore.school()" />
          </section>
          <a class="card mt-4 flex items-center gap-3 p-4 text-sm hover:text-brand sm:p-5" [routerLink]="['/partner/org', educore.organizationId(), 'about']" data-testid="settings-about">
            <mat-icon aria-hidden="true" class="shrink-0 text-brand">info</mat-icon>
            <span class="min-w-0 flex-1"><strong class="block">{{ access.aboutPageName() | t }}</strong>{{ 'Mission, vision, motto, team and rules of the school.' | t }}</span>
            <mat-icon aria-hidden="true" class="shrink-0 text-slate-400">chevron_right</mat-icon>
          </a>
          @if (educore.organizationOwner()) {
            <section class="card mt-4 p-4 sm:p-5">
              @if (adding()) {
                <h2 class="mb-4 text-navy">{{ 'Another school' | t }}</h2>
                <app-school-form />
              } @else {
                <p class="m-0 mb-3 text-sm text-slate-600">{{ 'An organization can have several schools. Each has its own classes, people and pupils.' | t }}</p>
                <button type="button" class="btn" (click)="adding.set(true)" data-testid="school-add"><mat-icon>add</mat-icon>{{ 'Add another school' | t }}</button>
              }
            </section>
          }
        }
      }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class EducoreSettingsComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly access = inject(PartnerAccessService);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly sections = SECTIONS;
  protected readonly adding = signal(false);
  protected readonly section = computed(() => SECTIONS.find((item) => item.path === this.params()?.get('section'))?.path ?? 'school');
}
