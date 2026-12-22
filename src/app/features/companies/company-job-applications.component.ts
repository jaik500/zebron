import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageTitleService } from '../../core/services/page-title.service';
import { ApplicationReviewListComponent } from '../jobs/review/application-review-list.component';
import { firebaseAuth } from '../../core/services/firebase-config';
import { CompanyPage, CompanyPageService } from './company-page.service';
import { reviewableOrganization } from './company-posters';

/**
 * /companies/:key/jobs/applications: applications to the organization's
 * jobs that take applications on Zebron. For its owners, administrators
 * and managers (checked again by jobApplicationAction).
 */
@Component({
  selector: 'app-company-job-applications',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe, ApplicationReviewListComponent],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <a [routerLink]="['/companies', key(), 'jobs']" class="text-sm font-semibold text-brand hover:underline">← {{ 'Manage jobs' | t }}</a>
      <a [routerLink]="['/companies', key(), 'employees']" class="ml-4 text-sm font-semibold text-brand hover:underline">{{ 'Employees' | t }}</a>
      <h1 class="mt-2 text-2xl font-bold text-navy dark:text-slate-100">
        {{ 'Applications' | t }}@if (company(); as page) { · {{ page.name }} }
      </h1>
      @if (loading()) {
        <div class="mt-6 h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-slate-800" aria-hidden="true"></div>
      } @else if (!organizationId()) {
        <p class="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {{ "Only the organization's owners, administrators and managers can see its job applications." | t }}
        </p>
      } @else {
        <p class="mt-1 text-sm text-gray-600 dark:text-slate-300">
          {{ 'Applications to your jobs that take applications on Zebron. Notes are for your team only; candidates see a simple status and any interview you schedule.' | t }}
        </p>
        <app-application-review-list [organizationId]="organizationId()" />
      }
    </div>
  `,
})
export class CompanyJobApplicationsComponent {
  readonly key = input.required<string>();

  private readonly pages = inject(CompanyPageService);
  private readonly i18n = inject(I18nService);
  private readonly pageTitle = inject(PageTitleService);

  protected readonly loading = signal(true);
  protected readonly company = signal<CompanyPage | null>(null);
  protected readonly organizationId = signal<string | null>(null);

  constructor() {
    effect(() => void this.load(this.key()));
  }

  private async load(key: string): Promise<void> {
    this.loading.set(true);
    try {
      const [company, token] = await Promise.all([
        this.pages.find(key).catch(() => null),
        firebaseAuth.currentUser?.getIdTokenResult() ?? Promise.resolve(null),
      ]);
      this.company.set(company);
      const organizationId = token ? reviewableOrganization(token.claims, key, company?.organizationIds ?? []) : null;
      this.organizationId.set(organizationId);
      if (company) this.pageTitle.setDocumentTitle(`${company.name} · ${this.i18n.t('Applications')}`);
    } catch (error) {
      console.error('[Company applications] Load failed:', error);
    } finally {
      this.loading.set(false);
    }
  }
}
