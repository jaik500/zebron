import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PartnerAccessService } from '../../core/services/partner-access.service';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { WorkStore } from './work.store';

const TYPES: Record<string, string> = { employee: 'Employee', contractor: 'Independent contractor', intern: 'Intern', volunteer: 'Volunteer' };

/** The person's job in this organization, and the way to their contract, onboarding, courses and profile. */
@Component({
  selector: 'app-work-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (store.page(); as page) {
      <section class="card mb-3 p-4" data-testid="work-me">
        <h2 class="m-0 text-lg font-bold text-navy" translate="no">{{ page.me.name }}</h2>
        @if (page.me.job; as job) {
          <p class="m-0 text-sm text-slate-600"><span translate="no">{{ job.title }}</span> · {{ typeName(job.type) | t }}</p>
          <dl class="m-0 mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            @if (job.startDate) { <dt class="text-slate-600">{{ 'Start date' | t }}</dt><dd class="m-0">{{ job.startDate | date: 'longDate' }}</dd> }
            @if (job.manager) { <dt class="text-slate-600">{{ 'Manager' | t }}</dt><dd class="m-0" translate="no">{{ job.manager }}</dd> }
            @for (team of page.me.teams; track $index) { <dt class="text-slate-600">{{ 'Team' | t }}</dt><dd class="m-0"><span translate="no">{{ team.name }}</span> ({{ 'led by {name}' | t: { name: team.leadName } }})</dd> }
          </dl>
        } @else {
          @for (team of page.me.teams; track $index) { <p class="m-0 mt-1 text-sm">{{ 'Team' | t }}: <span translate="no">{{ team.name }}</span> ({{ 'led by {name}' | t: { name: team.leadName } }})</p> }
          <p class="m-0 mt-2 text-sm text-slate-600" data-testid="work-no-job">{{ 'Your organization has not recorded your job on Zebron yet. Ask a manager to add you under Employees, with the email address you sign in with.' | t }}</p>
        }
      </section>
      <nav class="card divide-y divide-slate-100 overflow-hidden" [attr.aria-label]="'My profile' | t">
        @for (link of links(); track link.route) {
          <a [routerLink]="link.route" class="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-slate-50">
            <mat-icon aria-hidden="true" class="shrink-0 !text-brand">{{ link.icon }}</mat-icon>
            <span class="min-w-0 flex-1"><span class="block text-sm font-semibold text-navy">{{ link.label | t }}</span><span class="block text-xs text-slate-600">{{ link.text | t: link.params }}</span></span>
            <mat-icon aria-hidden="true" class="shrink-0 !text-slate-400">chevron_right</mat-icon>
          </a>
        }
      </nav>
    } @else if (store.error()) {
      <div class="card p-5 text-sm" role="alert"><p class="m-0">{{ store.error() }}</p><button type="button" class="btn btn-main mt-3" (click)="store.load()">{{ 'Try again' | t }}</button></div>
    } @else { <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> }
  `,
  styles: [FIELD_STYLES],
})
export class WorkProfileComponent {
  protected readonly store = inject(WorkStore);
  private readonly access = inject(PartnerAccessService);
  protected readonly typeName = (type: string): string => TYPES[type] ?? type;
  protected readonly links = computed(() => {
    const job = this.store.page()?.me.job;
    const about = { icon: 'info', label: this.access.aboutPageName(), text: 'Mission, team and rules', route: `/partner/org/${this.store.organizationId()}/about`, params: {} };
    return [
      ...(job ? [{ icon: 'description', label: 'My contract and onboarding', text: job.contract ? 'Contract added. Onboarding: {done} of {total} steps done' : 'No contract added yet. Onboarding: {done} of {total} steps done', route: '/jobs/employment', params: { done: job.stepsDone, total: job.steps } }] : []),
      ...(this.access.seesAboutPage() ? [about] : []),
      { icon: 'account_circle', label: 'My Zebron profile', text: 'Photo, details, courses and certificates', route: '/profile', params: {} },
    ];
  });
}
