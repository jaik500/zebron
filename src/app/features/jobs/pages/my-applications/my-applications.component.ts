import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { JobApplication, JobInterview } from '../../../../core/models/job.model';
import { AuthService } from '../../../../core/services/auth.service';
import { JobApplicationService } from '../../job-application.service';
import { candidateStatus, interviewGoogleCalendarUrl, interviewIcs, interviewTime } from '../../job-application-display';

interface Row {
  application: JobApplication;
  status: string;
  interview: JobInterview | null;
}

const STATUS_STYLES: Record<string, string> = {
  Sent: 'bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-200',
  'In review': 'bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
  Interview: 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
  Offer: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  Hired: 'bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200',
  'Not selected': 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300',
};

/**
 * My applications (/jobs/applications): the jobs the signed-in person
 * applied for with Apply on Zebron, a simple status (staff notes are never
 * here) and any interview with Add to calendar.
 */
@Component({
  selector: 'app-my-applications',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <main class="min-h-screen bg-gray-50 dark:bg-slate-950">
      <div class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white shadow-sm">
        <div class="mx-auto max-w-3xl px-4 py-2 sm:px-6">
          <h1 class="text-lg font-bold">{{ 'My applications' | t }}</h1>
        </div>
      </div>

      <div class="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <a routerLink="/jobs/my" class="text-sm font-semibold text-brand hover:underline">← {{ 'My jobs' | t }}</a>

        @if (loading()) {
          <div class="mt-4 h-32 animate-pulse rounded-2xl bg-gray-100 dark:bg-slate-800" aria-hidden="true"></div>
        } @else if (error()) {
          <p class="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200" role="alert">{{ error()! | t }}</p>
        } @else if (!rows().length) {
          <section class="mt-4 rounded-xl border border-gray-200 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
            <p class="text-sm text-gray-600 dark:text-slate-300">{{ "You haven't applied for a job on Zebron yet." | t }}</p>
            <a routerLink="/jobs" class="mt-3 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white">{{ 'Find a job' | t }}</a>
          </section>
        } @else {
          <ul class="mt-4 space-y-3">
            @for (row of rows(); track row.application.id) {
              <li class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900" data-testid="my-application">
                <div class="flex flex-wrap items-start gap-2">
                  <div class="min-w-0 flex-1">
                    <a [routerLink]="['/jobs', row.application.jobId]" class="font-semibold text-navy hover:underline dark:text-slate-100">{{ row.application.jobTitle }}</a>
                    <p class="text-sm text-gray-600 dark:text-slate-300">{{ row.application.organizationName }}</p>
                    <p class="mt-1 text-xs text-gray-500 dark:text-slate-400">
                      {{ 'Sent {date}' | t: { date: (row.application.createdAt?.toDate() | date: 'mediumDate') ?? '' } }}
                      · {{ 'CV' | t }}: {{ row.application.cv.name }}
                    </p>
                  </div>
                  <span class="rounded-full px-3 py-1 text-xs font-semibold" [class]="styles[row.status]" data-testid="my-application-status">{{ row.status | t }}</span>
                </div>

                @if (row.interview; as interview) {
                  <div class="mt-3 rounded-lg bg-teal-50 p-3 text-sm text-teal-900 dark:bg-teal-950 dark:text-teal-100">
                    <p class="font-semibold">{{ 'Interview' | t }}: {{ when(interview.startsAt) }} ({{ zone }})</p>
                    <p>{{ '{0} min' | t: [interview.minutes] }} ·
                      @if (interview.mode === 'video') {
                        {{ 'Video call' | t }}: <a [href]="interview.link" target="_blank" rel="noopener" class="font-semibold underline">{{ 'Join link' | t }}</a>
                      } @else if (interview.mode === 'phone') {
                        {{ 'Phone call' | t }}@if (interview.place) {: {{ interview.place }}}
                      } @else {
                        {{ 'In person' | t }}: {{ interview.place }}
                      }
                    </p>
                    @if (interview.message) { <p class="mt-1 whitespace-pre-line">{{ interview.message }}</p> }
                    @if (interview.contact) { <p class="mt-1">{{ 'Contact' | t }}: {{ interview.contact }}</p> }
                    <div class="mt-2 flex flex-wrap gap-2">
                      <a [href]="google(row)" target="_blank" rel="noopener"
                        class="inline-flex h-9 items-center gap-1 rounded-lg bg-white px-3 text-sm font-semibold text-teal-800 shadow-sm dark:bg-slate-900 dark:text-teal-200">
                        <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">event</mat-icon> {{ 'Google Calendar' | t }}
                      </a>
                      <button type="button" (click)="download(row)"
                        class="inline-flex h-9 items-center gap-1 rounded-lg bg-white px-3 text-sm font-semibold text-teal-800 shadow-sm dark:bg-slate-900 dark:text-teal-200">
                        <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">download</mat-icon> {{ 'Calendar file (Apple, Outlook)' | t }}
                      </button>
                    </div>
                  </div>
                }
              </li>
            }
          </ul>
        }
      </div>
    </main>
  `,
})
export class MyApplicationsComponent {
  private readonly service = inject(JobApplicationService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  protected readonly styles = STATUS_STYLES;
  protected readonly zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  protected readonly rows = signal<Row[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.auth.firebaseUser()) void this.load();
    });
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const applications = await this.service.allMine();
      this.rows.set(
        applications.map((application) => ({
          application,
          status: candidateStatus(application.status),
          interview: application.interview
            ? { ...application.interview, startsAt: application.interview.startsAt.toMillis(), contact: application.interview.contact ?? '' }
            : null,
        })),
      );
      this.error.set(null);
    } catch (error) {
      console.error('Loading my applications failed:', error);
      this.error.set('Your applications could not be loaded. Check your connection and reload the page.');
    } finally {
      this.loading.set(false);
    }
  }

  protected when(startsAt: number): string {
    return interviewTime(startsAt, this.zone, this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB');
  }

  private employer(row: Row): string {
    return row.application.organizationName || 'Zebron';
  }

  protected google(row: Row): string {
    return row.interview ? interviewGoogleCalendarUrl(row.application.jobTitle, this.employer(row), row.interview) : '';
  }

  protected download(row: Row): void {
    if (!row.interview) return;
    const blob = new Blob([interviewIcs(row.application.id, row.application.jobTitle, this.employer(row), row.interview)], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'zebron-interview.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
