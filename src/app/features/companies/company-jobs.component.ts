import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageTitleService } from '../../core/services/page-title.service';
import { CompanyFollowService, CompanyPage, CompanyPageService } from './company-page.service';
import { CompanyJobsService, ManagedJob } from './company-jobs.service';

/**
 * /companies/:key/jobs (network plan 2e): the company's jobs for its owners
 * and administrators: every job of the organization (open, drafts, closed),
 * with Post a job, Edit, Close, Reopen and Delete. One callable on open
 * (companyJobAction 'list'), none for the company (the visit's copy).
 */
@Component({
  selector: 'app-company-jobs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, MatIconModule, MatMenuModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-4xl px-3 py-4 sm:px-6 sm:py-6">
      <a [routerLink]="['/companies', key()]" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base !leading-none">arrow_back</mat-icon>{{ company()?.name ?? ('Company page' | t) }}
      </a>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (!organizationId()) {
        <section class="mt-4 rounded-2xl border border-brand-line-soft bg-white p-6 text-center">
          <h1 class="text-lg font-semibold text-navy">{{ 'Manage jobs' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ "Only the organization's owners and administrators can manage its jobs." | t }}</p>
        </section>
      } @else {
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 class="text-xl font-semibold text-navy sm:text-2xl">{{ 'Manage jobs' | t }}</h1>
            <p class="text-sm text-slate-500">{{ '{open} open of {max} at most' | t: { open: openCount(), max: maxOpen() } }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
          <a [routerLink]="['/companies', key(), 'jobs', 'applications']" data-testid="company-job-applications"
            class="inline-flex h-10 items-center gap-1 rounded-full border border-brand px-4 text-sm font-semibold text-brand hover:bg-brand/5">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">assignment_ind</mat-icon>{{ 'Applications' | t }}
          </a>
          <a [routerLink]="['/companies', key(), 'employees']" data-testid="company-employees"
            class="inline-flex h-10 items-center gap-1 rounded-full border border-brand px-4 text-sm font-semibold text-brand hover:bg-brand/5">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">badge</mat-icon>{{ 'Employees' | t }}
          </a>
          <a [routerLink]="['/companies', key(), 'jobs', 'new']" data-testid="company-post-job"
            class="inline-flex h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">add</mat-icon>{{ 'Post a job' | t }}
          </a>
          </div>
        </div>

        @if (jobs().length) {
          <ul class="mt-4 divide-y divide-slate-100 rounded-2xl border border-brand-line-soft bg-white">
            @for (job of jobs(); track job.id) {
              <li class="flex items-start gap-2 px-4 py-3">
                <div class="min-w-0 flex-1">
                  <a [routerLink]="job.status === 'active' ? ['/jobs', job.id] : null" class="block font-semibold text-navy hover:text-brand">{{ job.title }}</a>
                  <p class="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span [class]="statusClass(job)">{{ statusLabel(job) | t }}</span>
                    <span>{{ place(job) }}</span>
                    @if (job.status === 'active' && job.expiresAt) {
                      <span>{{ 'Closes {date}' | t: { date: (job.expiresAt | date: 'mediumDate') } }}</span>
                    }
                    @if (!job.editable) {
                      <span>{{ 'Copied from another site' | t }}</span>
                    }
                  </p>
                </div>
                @if (job.editable) {
                  <button type="button" [matMenuTriggerFor]="jobMenu" [disabled]="busy() === job.id" [attr.aria-label]="'More' | t" [title]="'More' | t"
                    class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-50">
                    <mat-icon aria-hidden="true">more_vert</mat-icon>
                  </button>
                  <mat-menu #jobMenu="matMenu" xPosition="before">
                    <a mat-menu-item [routerLink]="['/companies', key(), 'jobs', job.id]"><mat-icon aria-hidden="true">edit</mat-icon><span>{{ 'Edit' | t }}</span></a>
                    @if (job.status === 'active') {
                      <button mat-menu-item type="button" (click)="act(job, 'close')"><mat-icon aria-hidden="true">block</mat-icon><span>{{ 'Close' | t }}</span></button>
                    } @else if (job.status === 'closed') {
                      <button mat-menu-item type="button" (click)="act(job, 'reopen')"><mat-icon aria-hidden="true">refresh</mat-icon><span>{{ 'Reopen' | t }}</span></button>
                    }
                    <button mat-menu-item type="button" (click)="act(job, 'delete')"><mat-icon aria-hidden="true" class="!text-red-600">delete</mat-icon><span class="text-red-700">{{ 'Delete' | t }}</span></button>
                  </mat-menu>
                }
              </li>
            }
          </ul>
        } @else {
          <p class="mt-4 rounded-2xl border border-dashed border-brand-line bg-white p-6 text-center text-sm text-slate-500">
            {{ 'No jobs yet. Post your first job: it shows on the job board and on your company page.' | t }}
          </p>
        }
        <p class="mt-3 text-xs text-slate-500">{{ 'A new or changed job can take up to 5 minutes to show on the job board. It shows on your company page at once.' | t }}</p>
      }
    </div>
  `,
})
export class CompanyJobsComponent {
  /** Route parameter: the company's slug or organization id. */
  readonly key = input.required<string>();

  private readonly pages = inject(CompanyPageService);
  private readonly follows = inject(CompanyFollowService);
  private readonly service = inject(CompanyJobsService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly pageTitle = inject(PageTitleService);

  protected readonly loading = signal(true);
  protected readonly company = signal<CompanyPage | null>(null);
  protected readonly organizationId = signal<string | null>(null);
  protected readonly jobs = signal<ManagedJob[]>([]);
  protected readonly maxOpen = signal(50);
  protected readonly busy = signal<string | null>(null);

  constructor() {
    effect(() => void this.load(this.key()));
  }

  protected openCount(): number {
    return this.jobs().filter((job) => job.status === 'active').length;
  }

  private async load(key: string): Promise<void> {
    this.loading.set(true);
    try {
      const company = await this.pages.find(key);
      this.company.set(company);
      const organizationId = company ? await this.follows.managedOrganization(company) : null;
      this.organizationId.set(organizationId);
      if (company) this.pageTitle.setDocumentTitle(`${company.name} · ${this.i18n.t('Manage jobs')}`);
      if (organizationId) {
        const result = await this.service.list(organizationId);
        this.jobs.set(result.jobs);
        this.maxOpen.set(result.maxOpen);
      }
    } catch (error) {
      console.error('[Company jobs] Load failed:', error);
      this.toast.error(this.i18n.t((error as { message?: string })?.message || 'Something went wrong. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected place(job: ManagedJob): string {
    return [job.city, job.country].filter(Boolean).join(', ');
  }

  protected statusLabel(job: ManagedJob): string {
    if (job.status === 'draft') return 'Draft';
    if (job.status === 'closed') return job.closedReason === 'expired' ? 'Expired' : 'Closed';
    return 'Open';
  }

  protected statusClass(job: ManagedJob): string {
    const base = 'rounded-full px-2 py-0.5 font-semibold ';
    if (job.status === 'active') return base + 'bg-brand-soft text-brand';
    if (job.status === 'draft') return base + 'bg-amber-50 text-amber-800';
    return base + 'bg-slate-100 text-slate-600';
  }

  protected async act(job: ManagedJob, action: 'close' | 'reopen' | 'delete'): Promise<void> {
    const organizationId = this.organizationId();
    if (!organizationId) return;
    if (action === 'delete' && !window.confirm(this.i18n.t('Delete "{title}"? This cannot be undone.', { title: job.title }))) return;
    this.busy.set(job.id);
    try {
      await this.service.act(organizationId, job.id, action);
      if (action === 'delete') {
        this.jobs.update((jobs) => jobs.filter((item) => item.id !== job.id));
      } else {
        const status = action === 'close' ? 'closed' : 'active';
        this.jobs.update((jobs) => jobs.map((item) => (item.id === job.id ? { ...item, status, closedReason: action === 'close' ? 'manual' : null } : item)));
      }
      this.toast.success(this.i18n.t(action === 'close' ? 'Job closed.' : action === 'reopen' ? 'Job reopened.' : 'Job deleted.'));
    } catch (error) {
      this.toast.error(this.i18n.t((error as { message?: string })?.message || 'Something went wrong. Please try again.'));
    } finally {
      this.busy.set(null);
    }
  }
}
