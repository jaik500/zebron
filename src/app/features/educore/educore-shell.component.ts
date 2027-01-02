import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { EDUCORE_NAME } from '../../core/config/educore-name';
import { isDemoOrganization } from '../../core/demo/demo-page';
import { isProductionEnvironment } from '../../core/environment/environments';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { ROLE_LABELS, schoolDay } from './educore-model';
import { EDUCORE_STYLES } from './educore-ui';
import { PartnerAccessService } from '../../core/services/partner-access.service';
import { PartnerOrganizationContextService } from '../../core/services/partner-organization-context.service';
import { EducoreService } from './educore.service';
import { SchoolFormComponent } from './settings/school-form.component';

/** The frame of the school application: the school's name and year, the pages a role allows, and opening the first school. */
@Component({
  selector: 'app-educore-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, RouterOutlet, TranslatePipe, PageBarComponent, SchoolFormComponent],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24">
      <app-page-bar icon="school" [title]="name" [text]="name" />
      @if (preview()) {
        <p class="m-0 border-b border-amber-300 bg-amber-50 px-3 py-2 text-center text-sm text-amber-900 print:hidden" role="note" data-testid="preview-note">
          <strong>{{ 'Preview for Zebron administrators only.' | t }}</strong>
          {{ 'Customers cannot see or use it. Enter invented pupils only, never a real one.' | t }}
        </p>
      } @else if (demo() && open() === 'pupils') {
        <p class="m-0 border-b border-amber-300 bg-amber-50 px-3 py-2 text-center text-sm text-amber-900 print:hidden" role="note" data-testid="demo-pupils-note">
          {{ 'Enter invented pupils only, never a real one.' | t }}
        </p>
      }
      @if (educore.state() === 'ready' && educore.school(); as school) {
        <!-- Stays under Zebron's own header (56 px) while the page scrolls. -->
        <header class="sticky top-14 z-20 bg-always-navy text-white print:static" data-testid="school-band">
          <div class="mx-auto flex max-w-7xl items-center gap-3 px-2 py-1.5 sm:px-6 sm:py-2 lg:px-8">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-always-white text-base font-bold text-always-navy" aria-hidden="true">{{ school.name.charAt(0) }}</span>
            <div class="min-w-0 flex-1">
              <p class="m-0 truncate text-base font-bold" translate="no">{{ school.name }}</p>
              <p class="m-0 text-xs text-slate-200">
                @if (educore.year(); as year) { {{ 'School year {name}' | t: { name: year.name } }} · @if (term(); as now) { {{ educore.name(now) }} · } }
                <span data-testid="my-roles">{{ myRoles() }}</span>
              </p>
            </div>
            @if (educore.schools().length > 1) {
              <select #picker class="h-9 max-w-[9rem] rounded-lg border border-slate-300 bg-always-white px-2 text-sm text-always-navy" [ngModel]="school.id" (ngModelChange)="choose($event, picker)" [attr.aria-label]="'School' | t" data-testid="school-picker">
                @for (item of educore.schools(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }
              </select>
            }
          </div>
        </header>
        <nav class="border-b border-slate-200 bg-white" [attr.aria-label]="'School' | t">
          <div class="mx-auto flex max-w-7xl overflow-x-auto px-2 sm:gap-1 sm:px-6 lg:px-8">
            @for (tab of tabs(); track tab.path) {
              <a [routerLink]="tab.path ? [educore.base(), tab.path] : [educore.base()]" [attr.aria-current]="open() === tab.path ? 'page' : null" [attr.data-testid]="'tab-' + (tab.path || 'home')"
                class="my-1.5 inline-flex min-h-9 items-center gap-1.5 shrink-0 rounded-lg px-2.5 sm:px-3 text-sm font-semibold"
                [class]="open() === tab.path ? 'bg-brand text-white' : 'text-slate-600 hover:text-brand'">
                <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px]" [class]="tabs().length > 4 ? 'max-sm:!hidden' : ''">{{ tab.icon }}</mat-icon>{{ tab.label | t }}
              </a>
            }
            <!-- The organization's own page: mission, vision, team, rules. A plain member with a role here reads it too. -->
            @if (aboutPage()) {
              <a [routerLink]="['/partner/org', educore.organizationId(), 'about']" data-testid="tab-about"
                class="my-1.5 inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-slate-600 hover:text-brand sm:px-3">
                <mat-icon aria-hidden="true" class="!h-[18px] !w-[18px] !text-[18px]" [class]="tabs().length > 4 ? 'max-sm:!hidden' : ''">info</mat-icon>{{ access.aboutPageName() | t }}
              </a>
            }
          </div>
        </nav>
      }
      <div class="mx-auto w-full max-w-7xl px-2 py-3 sm:px-6 sm:py-6 lg:px-8">
        @switch (educore.state()) {
          @case ('loading') { <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> }
          @case ('error') {
            <div class="card p-6 text-sm">
              <p class="m-0">{{ 'The school could not be opened. Check your connection and try again.' | t }}</p>
              <button type="button" class="btn btn-main mt-3" (click)="reload()">{{ 'Try again' | t }}</button>
            </div>
          }
          @case ('off') { <p class="card m-0 p-6 text-sm" data-testid="educore-off">{{ 'The school application is not switched on for this organization.' | t }} <span translate="no">(ZEDU-ACC-001)</span></p> }
          @case ('no-role') { <p class="card m-0 p-6 text-sm" data-testid="educore-no-role">{{ 'You have no role in a school of this organization. Ask the owner or the head to give you one, under Settings, People.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p> }
          @case ('new') {
            <section class="card mx-auto max-w-xl p-5" data-testid="educore-setup">
              <h2 class="text-navy">{{ 'Open your school' | t }}</h2>
              <p class="mb-4 mt-1 text-sm text-slate-600">{{ 'The school starts with a school year of three terms, some subjects and marks out of 20. You can change all of it under Settings.' | t }}</p>
              <app-school-form />
            </section>
          }
          @case ('ready') { <router-outlet /> }
        }
      </div>
    </div>
  `,
  styles: [EDUCORE_STYLES],
})
export class EducoreShellComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly access = inject(PartnerAccessService);
  private readonly organization = inject(PartnerOrganizationContextService).organization;
  /** The organization can switch its page off; owners and administrators still find it. */
  protected readonly aboutPage = computed(() => this.access.can('organization.configure') || this.organization()?.aboutPage === 'on');
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  /** The term of today; none between terms. */
  protected readonly term = computed(() => this.educore.year()?.terms.find((term) => term.startsOn <= schoolDay() && schoolDay() <= term.endsOn));
  protected readonly name = EDUCORE_NAME;
  private readonly i18n = inject(I18nService);
  protected readonly myRoles = computed(() => this.educore.roles().map((role) => this.i18n.t(ROLE_LABELS[role])).join(', '));
  private readonly organizationId = computed(() => this.params()?.get('organizationId') ?? '');
  protected readonly demo = computed(() => isDemoOrganization(this.organizationId()));
  /** On zebron.org it is not released: only Zebron's administrators open it, and customers in their demo. */
  protected readonly preview = computed(() => isProductionEnvironment() && !this.demo());

  protected readonly tabs = computed(() => [
    { path: '', label: 'Home', icon: 'home' },
    { path: 'pupils', label: 'Pupils', icon: 'groups' },
    { path: 'classes', label: 'Classes', icon: 'meeting_room' },
    { path: 'life', label: 'School life', icon: 'event' },
    ...(this.educore.may('marks') ? [{ path: 'marks', label: 'Marks', icon: 'grading' }] : []),
    ...(this.educore.may('seeFees') ? [{ path: 'fees', label: 'Fees', icon: 'payments' }] : []),
    ...(this.educore.may('settings') ? [{ path: 'settings', label: 'Settings', icon: 'settings' }] : []),
  ]);
  protected readonly open = computed(() => {
    const page = this.url().split('?')[0].split('/educore/')[1]?.split('/')[0] ?? '';
    if (page === 'pupil' || page === 'import' || page === 'families' || page === 'portal') return 'pupils';
    return ['pupils', 'classes', 'life', 'marks', 'fees', 'settings'].includes(page) ? page : '';
  });

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      const id = this.organizationId();
      untracked(() => void this.educore.open(id));
    });
  }

  protected reload(): void {
    void this.educore.open(this.organizationId(), true);
  }

  /** The page open belongs to the other school: start at its home. */
  protected async choose(schoolId: string, picker: HTMLSelectElement): Promise<void> {
    await this.router.navigate([this.educore.base()]);
    // Marks, comments or the home not saved: the person chose to stay.
    if (this.url().split('?')[0] !== this.educore.base()) {
      picker.value = this.educore.schoolId();
      return;
    }
    await this.educore.chooseSchool(schoolId);
  }
}
