import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageTitleService } from '../../core/services/page-title.service';
import { CompanyFollowService, CompanyPage, CompanyPageService } from './company-page.service';
import {
  COMPANY_JOB_ARRANGEMENTS,
  COMPANY_JOB_CATEGORIES,
  COMPANY_JOB_TYPES,
  CompanyJobInput,
  CompanyJobsService,
  jobToInput,
  jobsRefusal,
} from './company-jobs.service';

/**
 * /companies/:key/jobs/new and /companies/:key/jobs/:jobId (network plan
 * 2e): post or edit one of the company's jobs. Saved by companyJobAction,
 * which checks everything again (company-jobs-policy.ts).
 */
@Component({
  selector: 'app-company-job-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-3xl px-3 py-4 sm:px-6 sm:py-6">
      <a [routerLink]="['/companies', key(), 'jobs']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base !leading-none">arrow_back</mat-icon>{{ 'Manage jobs' | t }}
      </a>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (!organizationId()) {
        <p class="mt-6 rounded-2xl border border-brand-line-soft bg-white p-6 text-center text-sm text-slate-500">{{ refusal(key()) | t }}</p>
      } @else {
        <h1 class="mt-3 text-xl font-semibold text-navy sm:text-2xl">{{ (jobId() ? 'Edit job' : 'Post a job') | t }}</h1>
        <p class="text-sm text-slate-500">{{ company()?.name }}</p>

        <form class="mt-4 space-y-4 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-6" (ngSubmit)="save()" #jobForm="ngForm" novalidate>
          <label class="block text-sm font-semibold text-navy">{{ 'Job title' | t }}
            <input name="title" required minlength="3" maxlength="120" [(ngModel)]="form.title" [placeholder]="'For example: Sales representative' | t" class="mt-1 block h-11 w-full rounded-xl border border-brand-line px-3 font-normal" />
          </label>

          <div class="grid gap-3 sm:grid-cols-3">
            <label class="block text-sm font-semibold text-navy">{{ 'Job type' | t }}
              <select name="employmentType" [(ngModel)]="form.employmentType" class="mt-1 block h-11 w-full rounded-xl border border-brand-line bg-white px-3 font-normal">
                @for (option of types; track option.value) { <option [value]="option.value">{{ option.label | t }}</option> }
              </select>
            </label>
            <label class="block text-sm font-semibold text-navy">{{ 'Workplace' | t }}
              <select name="workArrangement" [(ngModel)]="form.workArrangement" class="mt-1 block h-11 w-full rounded-xl border border-brand-line bg-white px-3 font-normal">
                @for (option of arrangements; track option.value) { <option [value]="option.value">{{ option.label | t }}</option> }
              </select>
            </label>
            <label class="block text-sm font-semibold text-navy">{{ 'Category' | t }}
              <select name="categoryName" required [(ngModel)]="form.categoryName" class="mt-1 block h-11 w-full rounded-xl border border-brand-line bg-white px-3 font-normal">
                <option value="" disabled>{{ 'Choose a category' | t }}</option>
                @for (name of categories; track name) { <option [value]="name">{{ name | t }}</option> }
              </select>
            </label>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <label class="block text-sm font-semibold text-navy">{{ 'Country' | t }}
              <select name="country" [ngModel]="form.country" (ngModelChange)="setCountry($event)" class="mt-1 block h-11 w-full rounded-xl border border-brand-line bg-white px-3 font-normal">
                <option value="CM">{{ 'Cameroon' | t }}</option>
                <option value="US">{{ 'United States' | t }}</option>
              </select>
            </label>
            <label class="block text-sm font-semibold text-navy">{{ 'City' | t }}
              <input name="city" maxlength="60" [(ngModel)]="form.city" [placeholder]="(form.workArrangement === 'remote' ? 'Optional for remote jobs' : 'For example: Douala') | t" class="mt-1 block h-11 w-full rounded-xl border border-brand-line px-3 font-normal" />
            </label>
            <label class="block text-sm font-semibold text-navy">{{ (form.country === 'CM' ? 'Region (optional)' : 'State (optional)') | t }}
              <input name="state" maxlength="60" [(ngModel)]="form.state" class="mt-1 block h-11 w-full rounded-xl border border-brand-line px-3 font-normal" />
            </label>
          </div>

          <fieldset>
            <legend class="text-sm font-semibold text-navy">{{ 'Pay (optional)' | t }} <span class="font-normal text-slate-500">{{ (form.country === 'CM' ? 'in FCFA' : 'in US dollars') | t }}</span></legend>
            <div class="mt-1 grid grid-cols-3 gap-3">
              <input name="payMin" inputmode="numeric" [(ngModel)]="form.payMin" [placeholder]="'From' | t" [attr.aria-label]="'Lowest pay' | t" class="block h-11 w-full rounded-xl border border-brand-line px-3" />
              <input name="payMax" inputmode="numeric" [(ngModel)]="form.payMax" [placeholder]="'To' | t" [attr.aria-label]="'Highest pay' | t" class="block h-11 w-full rounded-xl border border-brand-line px-3" />
              <select name="payPeriod" [(ngModel)]="form.payPeriod" [attr.aria-label]="'Pay period' | t" class="block h-11 w-full rounded-xl border border-brand-line bg-white px-3">
                <option value="month">{{ 'a month' | t }}</option>
                <option value="year">{{ 'a year' | t }}</option>
                <option value="hour">{{ 'an hour' | t }}</option>
              </select>
            </div>
          </fieldset>

          <label class="block text-sm font-semibold text-navy">{{ 'Description' | t }}
            <textarea name="description" required minlength="30" maxlength="8000" rows="8" [(ngModel)]="form.description"
              [placeholder]="'What the person will do, what you ask for (experience, diplomas, languages), and what you offer.' | t"
              class="mt-1 block w-full rounded-xl border border-brand-line px-3 py-2 font-normal"></textarea>
          </label>

          <label class="block text-sm font-semibold text-navy">{{ 'Skills (optional, separated by commas)' | t }}
            <input name="skills" maxlength="700" [(ngModel)]="form.skills" [placeholder]="'For example: Sales, Excel, English' | t" class="mt-1 block h-11 w-full rounded-xl border border-brand-line px-3 font-normal" />
          </label>

          <label class="flex items-start gap-2 rounded-xl border border-brand-line p-3 text-sm">
            <input type="checkbox" name="applyOnZebron" [(ngModel)]="form.applyOnZebron" class="mt-1 h-4 w-4" data-testid="company-job-apply-on-zebron" />
            <span>
              <span class="block font-semibold text-navy">{{ 'Take applications on Zebron' | t }}</span>
              <span class="block text-gray-600">{{ 'Candidates send their CV and cover letter on Zebron. You review them under Manage jobs → Applications and can schedule interviews.' | t }}</span>
            </span>
          </label>

          <div class="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <label class="block text-sm font-semibold text-navy">{{ (form.applyOnZebron ? 'Other way to apply (optional): a link or an email address' : 'How to apply: a link or an email address') | t }}
              <input name="applyTo" [required]="!form.applyOnZebron" maxlength="500" [(ngModel)]="form.applyTo" [placeholder]="'For example: jobs@yourcompany.cm' | t" class="mt-1 block h-11 w-full rounded-xl border border-brand-line px-3 font-normal" />
            </label>
            <label class="block text-sm font-semibold text-navy">{{ 'Deadline (optional)' | t }}
              <input type="date" name="deadline" [min]="today" [(ngModel)]="form.deadline" class="mt-1 block h-11 w-full rounded-xl border border-brand-line px-3 font-normal" />
            </label>
          </div>
          <p class="text-xs text-slate-500">{{ 'The job closes on its own 5 days after the deadline, or 60 days after you post it when there is no deadline.' | t }}</p>

          @if (error()) {
            <p class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ error() }}</p>
          }

          <div class="flex flex-wrap justify-end gap-2 pt-1">
            @if (canDraft()) {
              <button type="button" (click)="save('draft')" [disabled]="saving()" class="inline-flex h-10 items-center rounded-full border border-brand-line px-4 text-sm font-semibold text-brand hover:bg-teal-50 disabled:opacity-60">{{ 'Save as draft' | t }}</button>
            }
            <button type="submit" [disabled]="saving()" data-testid="company-job-save" class="inline-flex h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
              {{ (saving() ? 'Saving…' : jobId() && status() !== 'draft' ? 'Save changes' : 'Publish job') | t }}
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class CompanyJobFormComponent {
  /** Route parameters. */
  readonly key = input.required<string>();
  readonly jobId = input<string | undefined>(undefined);

  private readonly pages = inject(CompanyPageService);
  private readonly follows = inject(CompanyFollowService);
  private readonly service = inject(CompanyJobsService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly router = inject(Router);
  private readonly pageTitle = inject(PageTitleService);

  protected readonly types = COMPANY_JOB_TYPES;
  protected readonly arrangements = COMPANY_JOB_ARRANGEMENTS;
  protected readonly categories = COMPANY_JOB_CATEGORIES;
  protected readonly today = new Date().toISOString().slice(0, 10);

  protected readonly refusal = jobsRefusal;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly company = signal<CompanyPage | null>(null);
  protected readonly organizationId = signal<string | null>(null);
  /** The stored job's status ('' for a new job). */
  protected readonly status = signal('');
  protected readonly canDraft = computed(() => !this.jobId() || this.status() === 'draft');
  protected form: CompanyJobInput = jobToInput(null, 'CM');

  constructor() {
    effect(() => void this.load(this.key(), this.jobId()));
  }

  private async load(key: string, jobId: string | undefined): Promise<void> {
    this.loading.set(true);
    try {
      const company = await this.pages.find(key);
      this.company.set(company);
      const organizationId = company ? await this.follows.managedOrganization(company) : null;
      this.organizationId.set(organizationId);
      this.pageTitle.setDocumentTitle(this.i18n.t(jobId ? 'Edit job' : 'Post a job'));
      if (!organizationId) return;
      const job = jobId ? await this.service.get(organizationId, jobId) : null;
      this.status.set(job?.status ?? '');
      this.form = jobToInput(job, company?.country ?? '');
      if (!this.form.payPeriod) this.form.payPeriod = this.form.country === 'CM' ? 'month' : 'year';
    } catch (error) {
      this.error.set(this.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  /** Cameroon jobs are paid by the month, in FCFA; others by the year. */
  protected setCountry(country: string): void {
    this.form.country = country;
    if (country === 'CM' && this.form.payPeriod === 'year') this.form.payPeriod = 'month';
    if (country !== 'CM' && this.form.payPeriod === 'month') this.form.payPeriod = 'year';
  }

  protected async save(status: 'active' | 'draft' = 'active'): Promise<void> {
    const organizationId = this.organizationId();
    if (!organizationId || this.saving()) return;
    // Quick checks here; the function checks everything again.
    const form = this.form;
    if (form.title.trim().length < 3) return this.error.set(this.i18n.t('Give the job a title of 3 to 120 characters.'));
    if (!form.categoryName) return this.error.set(this.i18n.t('Choose a category.'));
    if (form.description.trim().length < 30) return this.error.set(this.i18n.t('Describe the job in 30 to 8,000 characters.'));
    if (!form.applyTo.trim() && !form.applyOnZebron) return this.error.set(this.i18n.t('Give a link or an email address where people apply.'));
    this.error.set('');
    this.saving.set(true);
    try {
      await this.service.save(organizationId, this.jobId() ?? null, { ...form, status });
      this.toast.success(this.i18n.t(status === 'draft' ? 'Draft saved.' : this.jobId() ? 'Job saved.' : 'Job published.'));
      await this.router.navigate(['/companies', this.key(), 'jobs']);
    } catch (error) {
      this.error.set(this.message(error));
    } finally {
      this.saving.set(false);
    }
  }

  private message(error: unknown): string {
    const text = (error as { message?: string })?.message;
    return this.i18n.t(text && !/^internal$/i.test(text) ? text : 'Something went wrong. Please try again.');
  }
}
