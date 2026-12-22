import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApplicationReviewListComponent } from '../../../jobs/review/application-review-list.component';

/**
 * Admin → Jobs → Applications (/admin/jobs/applications, ?job=<id> for one
 * job): every application sent with Apply on Zebron. Platform
 * administrators open the CV and cover letter, set a status, keep notes
 * and schedule interviews (the list is shared with the organization page).
 */
@Component({
  selector: 'app-job-applications',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ApplicationReviewListComponent],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <a routerLink="/admin/jobs" class="text-sm font-semibold text-brand hover:underline">← Jobs</a>
      <h1 class="mt-2 text-2xl font-bold text-navy dark:text-slate-100">Applications</h1>
      <p class="mt-1 text-sm text-gray-600 dark:text-slate-300">
        Every application sent with Apply on Zebron, including organizations' own jobs. Notes are for staff only; candidates see a simple status and any interview on My applications.
      </p>
      <app-application-review-list [organizationId]="null" />
    </div>
  `,
})
export class JobApplicationsComponent {}
