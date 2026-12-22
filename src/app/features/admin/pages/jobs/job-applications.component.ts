import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { JOB_APPLICATION_STATUSES, JobApplication, JobApplicationStatus } from '../../../../core/models/job.model';
import { JobApplicationService } from '../../../jobs/job-application.service';

const STATUS_LABELS: Record<JobApplicationStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offer: 'Offer',
  hired: 'Hired',
  rejected: 'Not selected',
};

/**
 * Admin → Jobs → Applications (/admin/jobs/applications, ?job=<id> for one
 * job): applications sent with Apply on Zebron. Platform administrators
 * open the CV and cover letter, set a status and keep notes. Applicants
 * don't see the status or notes.
 */
@Component({
  selector: 'app-job-applications',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, RouterLink, MatIconModule],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <a routerLink="/admin/jobs" class="text-sm font-semibold text-brand hover:underline">← Jobs</a>
      <h1 class="mt-2 text-2xl font-bold text-navy">Applications</h1>
      <p class="mt-1 text-sm text-gray-600">
        Sent with Apply on Zebron (jobs with "Take applications on Zebron" ticked). Status and notes are for Zebron staff only.
      </p>

      <div class="mt-5 flex flex-wrap items-end gap-3">
        <label class="text-sm">
          <span class="block text-xs font-semibold text-gray-600">Job</span>
          <select class="mt-1 h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm" [ngModel]="jobFilter()" (ngModelChange)="chooseJob($event)" data-testid="applications-job">
            <option value="">All jobs</option>
            @for (job of jobs(); track job.id) {
              <option [value]="job.id">{{ job.title }} ({{ job.count }})</option>
            }
          </select>
        </label>
        <label class="text-sm">
          <span class="block text-xs font-semibold text-gray-600">Status</span>
          <select class="mt-1 h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
            <option value="">Any status</option>
            @for (status of statuses; track status) {
              <option [value]="status">{{ labels[status] }}</option>
            }
          </select>
        </label>
        <p class="ml-auto text-sm text-gray-500">{{ shown().length }} of {{ applications().length }}</p>
      </div>

      @if (loading()) {
        <div class="mt-6 h-40 animate-pulse rounded-2xl bg-gray-100" aria-hidden="true"></div>
      } @else if (error()) {
        <p class="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{{ error() }}</p>
      } @else if (!shown().length) {
        <p class="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">No applications yet.</p>
      } @else {
        <ul class="mt-5 space-y-3">
          @for (application of shown(); track application.id) {
            <li class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm" data-testid="application-row">
              <div class="flex flex-wrap items-start gap-3">
                <div class="min-w-0 flex-1">
                  <p class="font-semibold text-navy">{{ application.name }}</p>
                  <p class="text-sm text-gray-600">
                    <a [href]="'mailto:' + application.email" class="text-brand hover:underline">{{ application.email }}</a>
                    @if (application.phone) { · {{ application.phone }} }
                    @if (application.city) { · {{ application.city }} }
                  </p>
                  <p class="mt-1 text-xs text-gray-500">
                    <a [routerLink]="['/jobs', application.jobId]" class="hover:underline">{{ application.jobTitle }}</a>
                    · {{ application.createdAt?.toDate() | date: 'medium' }}
                  </p>
                </div>
                <select class="h-9 rounded-lg border border-gray-300 bg-white px-2 text-sm"
                  [attr.aria-label]="'Status of ' + application.name"
                  [ngModel]="application.status" (ngModelChange)="save(application, $event, application.notes)">
                  @for (status of statuses; track status) {
                    <option [value]="status">{{ labels[status] }}</option>
                  }
                </select>
              </div>

              <div class="mt-3 flex flex-wrap gap-2">
                <button type="button" class="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-navy hover:bg-gray-50" (click)="open(application.cv.path)">
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">description</mat-icon> CV: {{ application.cv.name }}
                </button>
                @if (application.coverLetterFile; as letter) {
                  <button type="button" class="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-navy hover:bg-gray-50" (click)="open(letter.path)">
                    <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">mail</mat-icon> Cover letter: {{ letter.name }}
                  </button>
                }
              </div>

              @if (application.coverLetter) {
                <details class="mt-3">
                  <summary class="cursor-pointer text-sm font-semibold text-brand">Cover letter (written)</summary>
                  <p class="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700">{{ application.coverLetter }}</p>
                </details>
              }

              <label class="mt-3 block text-sm">
                <span class="block text-xs font-semibold text-gray-600">Notes (staff only)</span>
                <textarea rows="2" maxlength="4000" class="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm"
                  [ngModel]="application.notes" (blur)="saveNotes(application, $event)"></textarea>
              </label>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class JobApplicationsComponent {
  private readonly service = inject(JobApplicationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly statuses = JOB_APPLICATION_STATUSES;
  protected readonly labels = STATUS_LABELS;
  protected readonly applications = signal<JobApplication[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly jobFilter = signal(this.route.snapshot.queryParamMap.get('job') ?? '');
  protected readonly statusFilter = signal('');

  /** The jobs that have applications, with counts, for the filter. */
  protected readonly jobs = computed(() => {
    const byJob = new Map<string, { id: string; title: string; count: number }>();
    for (const application of this.applications()) {
      const entry = byJob.get(application.jobId) ?? { id: application.jobId, title: application.jobTitle, count: 0 };
      entry.count++;
      byJob.set(application.jobId, entry);
    }
    return [...byJob.values()].sort((a, b) => a.title.localeCompare(b.title));
  });

  protected readonly shown = computed(() =>
    this.applications().filter(
      (application) =>
        (!this.jobFilter() || application.jobId === this.jobFilter()) &&
        (!this.statusFilter() || application.status === this.statusFilter()),
    ),
  );

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.applications.set(await this.service.list());
      this.error.set(null);
    } catch (error) {
      console.error('Loading applications failed:', error);
      this.error.set('Applications could not be loaded. Check your connection and reload the page.');
    } finally {
      this.loading.set(false);
    }
  }

  protected chooseJob(jobId: string): void {
    this.jobFilter.set(jobId);
    void this.router.navigate([], { queryParams: { job: jobId || null }, replaceUrl: true });
  }

  protected saveNotes(application: JobApplication, event: Event): void {
    const notes = (event.target as HTMLTextAreaElement).value;
    if (notes !== application.notes) void this.save(application, application.status, notes);
  }

  protected async save(application: JobApplication, status: JobApplicationStatus, notes: string): Promise<void> {
    try {
      await this.service.update(application.id, status, notes);
      this.applications.update((list) => list.map((item) => (item.id === application.id ? { ...item, status, notes } : item)));
    } catch (error) {
      console.error('Saving the application failed:', error);
      this.error.set('The change could not be saved. Reload the page and try again.');
    }
  }

  protected async open(path: string): Promise<void> {
    // Opened at once so the browser doesn't block it; the address follows.
    const tab = window.open('', '_blank');
    try {
      const url = await this.service.fileUrl(path);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      console.error('Opening the file failed:', error);
      this.error.set('The file could not be opened.');
    }
  }
}
