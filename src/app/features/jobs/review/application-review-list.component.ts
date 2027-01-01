import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { HotToastService } from '@ngxpert/hot-toast';
import { firebaseAuth } from '../../../core/services/firebase-config';
import { EmployeeFormDialogComponent, EmployeeFormData } from '../../companies/employee-form-dialog.component';
import { EmployeeInput, EmployeesService } from '../../companies/employees.service';
import { OfferLetterDialogComponent, OfferLetterDialogData } from './offer-letter-dialog.component';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  INTERVIEW_MODES,
  InterviewMode,
  JOB_APPLICATION_STATUSES,
  JobApplicationStatus,
  ReviewedApplication,
} from '../../../core/models/job.model';
import { JobApplicationService } from '../job-application.service';
import { REVIEW_STATUS_LABELS, interviewTime } from '../job-application-display';

interface InterviewDraft {
  date: string;
  time: string;
  minutes: number;
  mode: InterviewMode;
  place: string;
  link: string;
  contact: string;
  message: string;
}

const MODE_LABELS: Record<InterviewMode, string> = { 'in-person': 'In person', video: 'Video call', phone: 'Phone call' };

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Applications sent with Apply on Zebron, for reviewers: Zebron platform
 * administrators (organizationId null: every application) and an
 * organization's owners, administrators and managers (its own jobs).
 * Status, notes and interviews go through jobApplicationAction. Notes are
 * for staff only; candidates see a simple status and interview details.
 */
@Component({
  selector: 'app-application-review-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="mt-5 flex flex-wrap items-end gap-3">
      <label class="text-sm">
        <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Job' | t }}</span>
        <select class="mt-1 h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          [ngModel]="jobFilter()" (ngModelChange)="chooseJob($event)" data-testid="applications-job">
          <option value="">{{ 'All jobs' | t }}</option>
          @for (job of jobs(); track job.id) {
            <option [value]="job.id">{{ job.title }} ({{ job.count }})</option>
          }
        </select>
      </label>
      <label class="text-sm">
        <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Status' | t }}</span>
        <select class="mt-1 h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
          <option value="">{{ 'Any status' | t }}</option>
          @for (status of statuses; track status) {
            <option [value]="status">{{ labels[status] | t }}</option>
          }
        </select>
      </label>
      <p class="ml-auto text-sm text-gray-500 dark:text-slate-400">{{ '{0} of {1}' | t: [shown().length, applications().length] }}</p>
    </div>

    @if (error()) {
      <p class="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200" role="alert">{{ error()! | t }}</p>
    }
    @if (loading()) {
      <div class="mt-6 h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-slate-800" aria-hidden="true"></div>
    } @else if (!shown().length) {
      <p class="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">{{ 'No applications yet.' | t }}</p>
    } @else {
      <ul class="mt-5 space-y-3">
        @for (application of shown(); track application.id) {
          <li class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900" data-testid="application-row">
            <div class="flex flex-wrap items-start gap-3">
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-navy dark:text-slate-100">{{ application.name }}</p>
                <p class="text-sm text-gray-600 dark:text-slate-300">
                  <a [href]="'mailto:' + application.email" class="text-brand hover:underline">{{ application.email }}</a>
                  @if (application.phone) { · {{ application.phone }} }
                  @if (application.city) { · {{ application.city }} }
                </p>
                <p class="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  <a [routerLink]="['/jobs', application.jobId]" class="hover:underline">{{ application.jobTitle }}</a>
                  · {{ application.createdAt | date: 'medium' }}
                </p>
              </div>
              <select class="h-9 rounded-lg border border-gray-300 bg-white px-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                [attr.aria-label]="'Status of {name}' | t: { name: application.name }"
                [ngModel]="application.status" (ngModelChange)="save(application, $event, application.notes)">
                @for (status of statuses; track status) {
                  <option [value]="status">{{ labels[status] | t }}</option>
                }
              </select>
            </div>

            <div class="mt-3 flex flex-wrap gap-2">
              @if (application.cv; as cv) {
                <button type="button" class="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-navy hover:bg-gray-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800" (click)="open(application, 'cv')">
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">description</mat-icon> {{ 'CV' | t }}: {{ cv.name }}
                </button>
              }
              @if (application.coverLetterFile; as letter) {
                <button type="button" class="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-navy hover:bg-gray-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800" (click)="open(application, 'coverLetterFile')">
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">mail</mat-icon> {{ 'Cover letter' | t }}: {{ letter.name }}
                </button>
              }
              <button type="button" class="inline-flex h-9 items-center gap-1 rounded-lg border border-brand px-3 text-sm font-semibold text-brand hover:bg-brand/5"
                (click)="startInterview(application)" data-testid="application-schedule">
                <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">event</mat-icon>
                {{ (application.interview ? 'Change interview' : 'Schedule interview') | t }}
              </button>
              @if (application.status === 'offer' || application.status === 'hired' || application.offerLetter) {
                <button type="button" class="inline-flex h-9 items-center gap-1 rounded-lg border border-brand px-3 text-sm font-semibold text-brand hover:bg-brand/5"
                  (click)="openOfferLetter(application)" data-testid="application-offer-letter">
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">description</mat-icon> {{ 'Offer letter' | t }}
                  @if (application.offerLetter; as letter) {
                    <span class="rounded-full px-2 py-0.5 text-xs" [class]="letter.notDelivered ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200' : letter.sentAt ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'">
                      {{ letter.notDelivered ? ('Not delivered' | t) : letter.sentAt ? ('Sent {date}' | t: { date: (letter.sentAt | date: 'mediumDate') ?? '' }) : ('Revision {n}, not sent' | t: { n: letter.revision }) }}
                    </span>
                  }
                </button>
              }
              @if (application.employeeId) {
                <a [routerLink]="['/companies', application.employerOrganizationId || application.organizationId, 'employees']"
                  class="inline-flex h-9 items-center gap-1 rounded-lg border border-emerald-600 px-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950" data-testid="application-employee-link">
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">badge</mat-icon> {{ 'Employee record' | t }}
                </a>
              } @else if (application.status === 'hired') {
                <button type="button" class="inline-flex h-9 items-center gap-1 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark"
                  (click)="createEmployee(application)" data-testid="application-create-employee">
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">person_add</mat-icon> {{ 'Create employee' | t }}
                </button>
              }
            </div>

            @if (application.interview; as interview) {
              <div class="mt-3 rounded-lg bg-teal-50 p-3 text-sm text-teal-900 dark:bg-teal-950 dark:text-teal-100">
                <p class="font-semibold">
                  {{ 'Interview' | t }}: {{ when(interview.startsAt, interview.timeZone) }} ({{ interview.timeZone }}) · {{ '{0} min' | t: [interview.minutes] }}
                </p>
                <p>{{ modeLabels[interview.mode] | t }}: {{ interview.mode === 'video' ? interview.link : interview.place }}</p>
                <button type="button" class="mt-1 text-sm font-semibold text-red-700 hover:underline dark:text-red-300" (click)="cancelInterview(application)">
                  {{ 'Cancel interview' | t }}
                </button>
              </div>
            }

            @if (editing() === application.id) {
              <form class="mt-3 grid gap-3 rounded-lg border border-gray-200 p-3 sm:grid-cols-2 dark:border-slate-700" (ngSubmit)="sendInterview(application)" data-testid="interview-form">
                <label class="text-sm">
                  <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Date' | t }}</span>
                  <input type="date" required class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.date" name="date" />
                </label>
                <label class="text-sm">
                  <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Time ({zone})' | t: { zone: timeZone } }}</span>
                  <input type="time" required class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.time" name="time" />
                </label>
                <label class="text-sm">
                  <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Length' | t }}</span>
                  <select class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.minutes" name="minutes">
                    @for (minutes of lengths; track minutes) {
                      <option [ngValue]="minutes">{{ '{0} min' | t: [minutes] }}</option>
                    }
                  </select>
                </label>
                <label class="text-sm">
                  <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'How' | t }}</span>
                  <select class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.mode" name="mode">
                    @for (mode of modes; track mode) {
                      <option [value]="mode">{{ modeLabels[mode] | t }}</option>
                    }
                  </select>
                </label>
                @if (draft.mode === 'video') {
                  <label class="text-sm sm:col-span-2">
                    <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Video call link' | t }}</span>
                    <input type="url" required maxlength="500" placeholder="https://" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.link" name="link" />
                  </label>
                } @else {
                  <label class="text-sm sm:col-span-2">
                    <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">
                      {{ (draft.mode === 'phone' ? 'Phone number you will call from (optional)' : 'Address') | t }}
                    </span>
                    <input type="text" [required]="draft.mode === 'in-person'" maxlength="300" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.place" name="place" />
                  </label>
                }
                <label class="text-sm sm:col-span-2">
                  <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Contact for the candidate (email or phone, optional)' | t }}</span>
                  <input type="text" maxlength="200" class="mt-1 h-10 w-full rounded-lg border border-gray-300 px-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.contact" name="contact" />
                </label>
                <label class="text-sm sm:col-span-2">
                  <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Message (optional)' | t }}</span>
                  <textarea rows="2" maxlength="2000" class="mt-1 w-full rounded-lg border border-gray-300 p-2 dark:border-slate-600 dark:bg-slate-800" [(ngModel)]="draft.message" name="message"></textarea>
                </label>
                <p class="text-xs text-gray-500 sm:col-span-2 dark:text-slate-400">
                  {{ 'The candidate gets one email with the details and a calendar link, and a notification on their phone.' | t }}
                </p>
                <div class="flex gap-2 sm:col-span-2">
                  <button type="submit" class="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50" [disabled]="busy()">
                    {{ (application.interview ? 'Send the new details' : 'Send invitation') | t }}
                  </button>
                  <button type="button" class="h-10 rounded-lg px-4 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800" (click)="editing.set(null)">{{ 'Cancel' | t }}</button>
                </div>
              </form>
            }

            @if (application.coverLetter) {
              <details class="mt-3">
                <summary class="cursor-pointer text-sm font-semibold text-brand">{{ 'Cover letter (written)' | t }}</summary>
                <p class="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700 dark:text-slate-300">{{ application.coverLetter }}</p>
              </details>
            }

            <label class="mt-3 block text-sm">
              <span class="block text-xs font-semibold text-gray-600 dark:text-slate-300">{{ 'Notes (staff only, never shown to the candidate)' | t }}</span>
              <textarea rows="2" maxlength="4000" class="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                [ngModel]="application.notes" (blur)="saveNotes(application, $event)"></textarea>
            </label>
          </li>
        }
      </ul>
    }
  `,
})
export class ApplicationReviewListComponent {
  private readonly service = inject(JobApplicationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(HotToastService);
  private readonly employees = inject(EmployeesService);

  /** The organization whose applications to show; null: every application (Zebron administrators). */
  readonly organizationId = input<string | null>(null);

  protected readonly statuses = JOB_APPLICATION_STATUSES;
  protected readonly labels = REVIEW_STATUS_LABELS;
  protected readonly modes = INTERVIEW_MODES;
  protected readonly modeLabels = MODE_LABELS;
  protected readonly lengths = [15, 30, 45, 60, 90, 120];
  protected readonly timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  protected readonly applications = signal<ReviewedApplication[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editing = signal<string | null>(null);
  protected readonly jobFilter = signal(this.route.snapshot.queryParamMap.get('job') ?? '');
  protected readonly statusFilter = signal('');
  protected draft: InterviewDraft = this.blankDraft();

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
    effect(() => void this.load(this.organizationId()));
  }

  private async load(organizationId: string | null): Promise<void> {
    this.loading.set(true);
    try {
      this.applications.set(await this.service.review(organizationId));
      this.error.set(null);
    } catch (error) {
      console.error('Loading applications failed:', error);
      this.error.set((error as { message?: string })?.message || 'Applications could not be loaded. Check your connection and reload the page.');
    } finally {
      this.loading.set(false);
    }
  }

  protected when(startsAt: number, timeZone: string): string {
    return interviewTime(startsAt, timeZone, this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB');
  }

  protected chooseJob(jobId: string): void {
    this.jobFilter.set(jobId);
    void this.router.navigate([], { queryParams: { job: jobId || null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected saveNotes(application: ReviewedApplication, event: Event): void {
    const notes = (event.target as HTMLTextAreaElement).value;
    if (notes !== application.notes) void this.save(application, application.status, notes);
  }

  protected async save(application: ReviewedApplication, status: JobApplicationStatus, notes: string): Promise<void> {
    try {
      await this.service.update(application.id, status, notes);
      this.patch(application.id, { status, notes });
      this.error.set(null);
    } catch (error) {
      console.error('Saving the application failed:', error);
      this.error.set('The change could not be saved. Reload the page and try again.');
    }
  }

  protected async open(application: ReviewedApplication, which: 'cv' | 'coverLetterFile'): Promise<void> {
    // Opened at once so the browser doesn't block it; the address follows.
    const tab = window.open('', '_blank');
    try {
      const url = await this.service.fileUrl(application.id, which);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      console.error('Opening the file failed:', error);
      this.error.set('The file could not be opened.');
    }
  }

  private blankDraft(): InterviewDraft {
    return { date: '', time: '10:00', minutes: 30, mode: 'in-person', place: '', link: '', contact: '', message: '' };
  }

  protected startInterview(application: ReviewedApplication): void {
    const current = application.interview;
    if (current) {
      // Shown in this device's time zone.
      const start = new Date(current.startsAt);
      this.draft = {
        date: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`,
        time: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
        minutes: current.minutes,
        mode: current.mode,
        place: current.place,
        link: current.link,
        contact: current.contact ?? '',
        message: current.message,
      };
    } else {
      this.draft = this.blankDraft();
    }
    this.editing.set(application.id);
  }

  protected async sendInterview(application: ReviewedApplication): Promise<void> {
    const startsAt = new Date(`${this.draft.date}T${this.draft.time}`).getTime();
    if (!Number.isFinite(startsAt)) {
      this.error.set('Choose a date and time in the coming year.');
      return;
    }
    const interview = {
      startsAt,
      minutes: Number(this.draft.minutes),
      mode: this.draft.mode,
      place: this.draft.place.trim(),
      link: this.draft.link.trim(),
      contact: this.draft.contact.trim(),
      message: this.draft.message.trim(),
      timeZone: this.timeZone,
    };
    this.busy.set(true);
    try {
      await this.service.scheduleInterview(application.id, interview);
      this.patch(application.id, { status: 'interview', interview });
      this.editing.set(null);
      this.error.set(null);
    } catch (error) {
      console.error('Scheduling the interview failed:', error);
      this.error.set((error as { message?: string })?.message || 'The interview could not be saved. Try again.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async cancelInterview(application: ReviewedApplication): Promise<void> {
    if (!confirm(this.i18n.t('Cancel this interview? The candidate is not emailed; tell them yourself.'))) return;
    try {
      await this.service.cancelInterview(application.id);
      this.patch(application.id, { interview: null, status: application.status === 'interview' ? 'shortlisted' : application.status });
    } catch (error) {
      console.error('Cancelling the interview failed:', error);
      this.error.set('The change could not be saved. Reload the page and try again.');
    }
  }

  /** Offer letter (ZEB-PLT-ARC-004 phase 3): written by owners and administrators, sent by hand. */
  protected openOfferLetter(application: ReviewedApplication): void {
    this.dialog.open<OfferLetterDialogComponent, OfferLetterDialogData>(OfferLetterDialogComponent, {
      width: '1100px',
      maxWidth: '98vw',
      autoFocus: 'first-tabbable',
      data: { application, changed: (offerLetter) => this.patch(application.id, { offerLetter }) },
    });
  }

  /**
   * Create an employee record from a Hired application (ZEB-PLT-ARC-004);
   * pay fields for owners, administrators and Zebron administrators. When the
   * application has an offer letter, its job title, type, start date,
   * manager and pay fill the form, so nothing is typed twice.
   */
  protected async createEmployee(application: ReviewedApplication): Promise<void> {
    const token = await firebaseAuth.currentUser?.getIdTokenResult().catch(() => null);
    const claims = (token?.claims ?? {}) as Record<string, unknown>;
    const roles = (claims['zorg'] ?? {}) as Record<string, string>;
    const role = application.organizationId ? roles[application.organizationId] : '';
    const canSeePay = claims['zpa'] === true || role === 'org_owner' || role === 'org_admin';
    let fromLetter: Partial<EmployeeInput> = {};
    if (application.offerLetter) {
      const letter = (await this.service.offerLetter(application.id).catch(() => null))?.letter;
      if (letter) {
        fromLetter = { jobTitle: letter.jobTitle, type: letter.type, startDate: letter.startDate, manager: letter.manager, ...(canSeePay ? { pay: letter.pay } : {}) };
      }
    }
    this.dialog.open<EmployeeFormDialogComponent, EmployeeFormData>(EmployeeFormDialogComponent, {
      width: '720px',
      maxWidth: '96vw',
      autoFocus: 'first-tabbable',
      data: {
        title: 'Create employee',
        canSeePay,
        employee: {
          name: application.name,
          email: application.email,
          phone: application.phone,
          city: application.city,
          jobTitle: application.jobTitle,
          type: 'contractor',
          startDate: Date.now(),
          ...fromLetter,
        },
        save: async (employee) => {
          const result = await this.employees.create(employee, { applicationId: application.id });
          this.patch(application.id, { employeeId: result.employeeId, employerOrganizationId: result.organizationId });
          this.toast.success(this.i18n.t('Employee record created.'));
        },
      },
    });
  }

  private patch(id: string, change: Partial<ReviewedApplication>): void {
    this.applications.update((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }
}
