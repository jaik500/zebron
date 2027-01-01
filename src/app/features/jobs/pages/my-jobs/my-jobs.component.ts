import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { AuthService } from '../../../../core/services/auth.service';
import { JobService } from '../../../../core/services/job.service';
import {
  EmploymentType,
  isJobOpen,
  JOB_ALERT_IDS,
  JobAlert,
  SavedJob,
  WorkArrangement,
} from '../../../../core/models/job.model';
import { JobSeekerService } from '../../job-seeker.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

type SavedState = 'open' | 'closed' | 'removed' | 'checking';

const ARRANGEMENTS: { value: WorkArrangement | ''; label: string }[] = [
  { value: '', label: 'Any' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'on-site', label: 'On-site' },
];

const EMPLOYMENT_TYPES: { value: EmploymentType | ''; label: string }[] = [
  { value: '', label: 'Any' },
  { value: 'full-time', label: 'Full-time' },
  { value: 'part-time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
  { value: 'temporary', label: 'Temporary' },
];

/**
 * /jobs/my: a job seeker's saved jobs and daily job alerts.
 * Free for everyone with a Zebron account.
 */
@Component({
  selector: 'app-my-jobs',
  // Below the fixed global header, like every page (mt-16).
  host: { class: 'block mt-16' },
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, TranslatePipe],
  template: `
    <main class="min-h-screen overflow-x-clip bg-gray-50">
      <!-- The universal header shows the page name ("My jobs"). -->
      <h1 class="sr-only">{{ 'My jobs' | t }}</h1>
      <div class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white shadow-sm">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <a
            routerLink="/jobs"
            class="zb-back-nav inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-medium text-white/90 transition hover:bg-always-white/15 hover:text-white"
          >
            <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">arrow_back</mat-icon>
            {{ 'Job board' | t }}
          </a>
        </div>
      </div>

      <div class="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        @if (auth.isLoading()) {
          <p class="text-sm text-gray-500">{{ 'Loading…' | t }}</p>
        } @else if (!seeker.userId()) {
          <section class="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
            <h2 class="text-lg font-bold text-navy">{{ 'Save jobs and get alerts' | t }}</h2>
            <p class="mt-1 text-sm text-gray-600">{{ 'Sign in to keep a list of jobs and get a daily email when new ones match your search. It\\'s free.' | t }}</p>
            <a
              routerLink="/login"
              [queryParams]="{ returnUrl: '/jobs/my' }"
              class="mt-4 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              {{ 'Sign in' | t }}
            </a>
          </section>
        } @else {
          <a routerLink="/jobs/applications" data-testid="my-applications-link"
            class="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-3 shadow-sm hover:border-brand">
            <mat-icon class="text-brand" aria-hidden="true">assignment_turned_in</mat-icon>
            <span class="flex-1">
              <span class="block text-base font-bold text-navy">{{ 'My applications' | t }}</span>
              <span class="block text-sm text-gray-600">{{ 'Jobs you applied for on Zebron, their status and interviews.' | t }}</span>
            </span>
            <mat-icon class="text-gray-400" aria-hidden="true">chevron_right</mat-icon>
          </a>

          <a routerLink="/jobs/employment" data-testid="my-employment-link"
            class="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-3 shadow-sm hover:border-brand">
            <mat-icon class="text-brand" aria-hidden="true">badge</mat-icon>
            <span class="flex-1">
              <span class="block text-base font-bold text-navy">{{ 'My employment' | t }}</span>
              <span class="block text-sm text-gray-600">{{ 'Your contract and onboarding checklist, when an employer on Zebron records you as an employee.' | t }}</span>
            </span>
            <mat-icon class="text-gray-400" aria-hidden="true">chevron_right</mat-icon>
          </a>

          <!-- Saved jobs -->
          <section class="rounded-xl border border-gray-200 bg-white shadow-sm">
            <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-3">
              <h2 class="text-base font-bold text-navy">{{ 'Saved jobs' | t }}</h2>
              <span class="text-sm text-gray-500">{{ seeker.saved().length }}</span>
            </div>

            @if (seeker.saved().length === 0) {
              <p class="px-5 py-6 text-sm text-gray-500">
                {{ 'No saved jobs yet. Use' | t }} <strong>{{ 'Save' | t }}</strong> {{ 'on any job to keep it here.' | t }}
              </p>
            } @else {
              <ul class="divide-y divide-gray-100">
                @for (item of seeker.saved(); track item.jobId) {
                  <li class="flex items-center gap-3 px-5 py-3">
                    <div class="min-w-0 flex-1">
                      @if (stateOf(item) === 'removed') {
                        <p class="truncate text-sm font-semibold text-gray-500">{{ item.title }}</p>
                      } @else {
                        <a [routerLink]="['/jobs', item.jobId]" class="block truncate text-sm font-semibold text-navy hover:text-brand">
                          {{ item.title }}
                        </a>
                      }
                      <p class="truncate text-xs text-gray-500">
                        {{ item.organizationName }}
                        @if (stateOf(item) === 'closed') {
                          · <span class="font-medium text-amber-700">{{ 'No longer open' | t }}</span>
                        } @else if (stateOf(item) === 'removed') {
                          · <span class="font-medium text-gray-500">{{ 'Removed from the board' | t }}</span>
                        }
                      </p>
                    </div>
                    <button
                      type="button"
                      (click)="unsave(item)"
                      class="inline-flex h-9 items-center rounded-lg px-2 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-red-700"
                      [attr.aria-label]="'Remove {0}' | t: [item.title]"
                    >
                      {{ 'Remove' | t }}
                    </button>
                  </li>
                }
              </ul>
            }
          </section>

          <!-- Job alerts -->
          <section class="rounded-xl border border-gray-200 bg-white shadow-sm">
            <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-3">
              <div>
                <h2 class="text-base font-bold text-navy">{{ 'Job alerts' | t }}</h2>
                <p class="text-xs text-gray-500">{{ 'A daily email when new jobs match. Up to {0}.' | t: [maxAlerts] }}</p>
              </div>
              @if (!editingId() && seeker.canAddAlert()) {
                <button
                  type="button"
                  (click)="startNew()"
                  class="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark"
                >
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">add</mat-icon>
                  {{ 'New alert' | t }}
                </button>
              }
            </div>

            @if (editingId()) {
              <form [formGroup]="form" (ngSubmit)="saveAlert()" class="space-y-3 border-b border-gray-100 bg-gray-50 px-5 py-4">
                <div class="grid gap-3 sm:grid-cols-2">
                  <mat-form-field appearance="outline" class="zb-field">
                    <mat-label>{{ 'Keywords' | t }}</mat-label>
                    <input matInput formControlName="keywords" [placeholder]="'e.g. help desk' | t" maxlength="100" />
                  </mat-form-field>
                  <mat-form-field appearance="outline" class="zb-field">
                    <mat-label>{{ 'State' | t }}</mat-label>
                    <input matInput formControlName="state" [placeholder]="'e.g. VA (blank for any)' | t" maxlength="2" />
                    @if (form.controls.state.invalid) {
                      <mat-error>{{ 'Use the two-letter state code, or leave it blank.' | t }}</mat-error>
                    }
                  </mat-form-field>
                  <mat-form-field appearance="outline" class="zb-field">
                    <mat-label>{{ 'Work arrangement' | t }}</mat-label>
                    <mat-select formControlName="workArrangement">
                      @for (option of arrangements; track option.value) {
                        <mat-option [value]="option.value">{{ option.label | t }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="outline" class="zb-field">
                    <mat-label>{{ 'Job type' | t }}</mat-label>
                    <mat-select formControlName="employmentType">
                      @for (option of employmentTypes; track option.value) {
                        <mat-option [value]="option.value">{{ option.label | t }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                </div>
                @if (alertError()) {
                  <p class="text-sm text-red-600" role="alert">{{ alertError() }}</p>
                }
                <div class="flex justify-end gap-2">
                  <button type="button" (click)="cancel()" class="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-gray-600 hover:bg-gray-200">
                    {{ 'Cancel' | t }}
                  </button>
                  <button
                    type="submit"
                    [disabled]="form.invalid || busy()"
                    class="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                  >
                    {{ (editingId() === 'new' ? 'Create alert' : 'Save alert') | t }}
                  </button>
                </div>
              </form>
            }

            @if (seeker.alerts().length === 0 && !editingId()) {
              <p class="px-5 py-6 text-sm text-gray-500">{{ 'No alerts yet. Create one to hear about new jobs by email.' | t }}</p>
            } @else {
              <ul class="divide-y divide-gray-100">
                @for (alert of seeker.alerts(); track alert.id) {
                  <li class="flex flex-wrap items-center gap-3 px-5 py-3">
                    <div class="min-w-0 flex-1">
                      <p class="truncate text-sm font-semibold text-navy">{{ describe(alert) }}</p>
                      <p class="text-xs text-gray-500">
                        {{ (alert.active ? 'Daily email' : 'Paused') | t }}
                        @if (sentOn(alert); as sent) {
                          {{ '· last sent {0}' | t: [sent] }}
                        }
                      </p>
                    </div>
                    <button type="button" (click)="togglePaused(alert)" class="inline-flex h-9 items-center rounded-lg px-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
                      {{ (alert.active ? 'Pause' : 'Resume') | t }}
                    </button>
                    <button type="button" (click)="edit(alert)" class="inline-flex h-9 items-center rounded-lg px-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
                      {{ 'Edit' | t }}
                    </button>
                    <button type="button" (click)="remove(alert)" class="inline-flex h-9 items-center rounded-lg px-2 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-red-700">
                      {{ 'Delete' | t }}
                    </button>
                  </li>
                }
              </ul>
            }
          </section>
        }
      </div>
    </main>
  `,
})
export class MyJobsComponent {
  protected readonly auth = inject(AuthService);
  protected readonly seeker = inject(JobSeekerService);
  private readonly jobs = inject(JobService);
  private readonly fb = inject(FormBuilder);

  protected readonly maxAlerts = JOB_ALERT_IDS.length;
  protected readonly arrangements = ARRANGEMENTS;
  protected readonly employmentTypes = EMPLOYMENT_TYPES;

  /** 'new', an alert id being edited, or null. */
  protected readonly editingId = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly alertError = signal('');

  private readonly states = signal<Record<string, SavedState>>({});

  protected readonly form = this.fb.nonNullable.group({
    keywords: [''],
    state: ['', [Validators.pattern(/^[A-Za-z]{2}$|^$/)]],
    workArrangement: ['' as WorkArrangement | ''],
    employmentType: ['' as EmploymentType | ''],
  });

  private readonly savedIds = computed(() => this.seeker.saved().map((item) => item.jobId).join(','));

  constructor() {
    // Check whether each saved job is still open (one read per saved job).
    effect(() => {
      const ids = this.savedIds();
      if (ids) {
        void this.checkSaved(ids.split(','));
      }
    });
  }

  protected stateOf(item: SavedJob): SavedState {
    return this.states()[item.jobId] ?? 'checking';
  }

  private async checkSaved(ids: string[]): Promise<void> {
    const known = this.states();
    const missing = ids.filter((id) => !known[id]);
    const results = await Promise.all(
      missing.map(async (id): Promise<[string, SavedState]> => {
        try {
          const job = await this.jobs.getJob(id);
          return [id, !job ? 'removed' : isJobOpen(job) ? 'open' : 'closed'];
        } catch {
          // Drafts are not readable: treat as removed from the board.
          return [id, 'removed'];
        }
      }),
    );
    this.states.update((current) => ({ ...current, ...Object.fromEntries(results) }));
  }

  protected async unsave(item: SavedJob): Promise<void> {
    await this.seeker.toggleSaved({ id: item.jobId, title: item.title, organizationName: item.organizationName });
  }

  protected describe(alert: JobAlert): string {
    const arrangement = ARRANGEMENTS.find((option) => option.value === alert.workArrangement && option.value)?.label;
    const type = EMPLOYMENT_TYPES.find((option) => option.value === alert.employmentType && option.value)?.label;
    const parts = [alert.keywords ? `"${alert.keywords}"` : '', alert.state, arrangement ?? '', type ?? ''].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'All new jobs';
  }

  protected sentOn(alert: JobAlert): string {
    return alert.lastSentAt ? alert.lastSentAt.toDate().toLocaleDateString() : '';
  }

  protected startNew(): void {
    this.form.reset({ keywords: '', state: '', workArrangement: '', employmentType: '' });
    this.alertError.set('');
    this.editingId.set('new');
  }

  protected edit(alert: JobAlert): void {
    this.form.reset({
      keywords: alert.keywords,
      state: alert.state,
      workArrangement: alert.workArrangement,
      employmentType: alert.employmentType,
    });
    this.alertError.set('');
    this.editingId.set(alert.id);
  }

  protected cancel(): void {
    this.editingId.set(null);
  }

  protected async saveAlert(): Promise<void> {
    const id = this.editingId();
    if (!id || this.form.invalid) {
      return;
    }
    const existing = this.seeker.alerts().find((alert) => alert.id === id);
    this.busy.set(true);
    this.alertError.set('');
    try {
      await this.seeker.saveAlert({ ...this.form.getRawValue(), active: existing?.active ?? true }, id === 'new' ? undefined : id);
      this.editingId.set(null);
    } catch (error) {
      this.alertError.set(error instanceof Error ? error.message : 'Could not save this alert. Try again.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async togglePaused(alert: JobAlert): Promise<void> {
    await this.seeker.saveAlert({ ...alert, active: !alert.active }, alert.id);
  }

  protected async remove(alert: JobAlert): Promise<void> {
    await this.seeker.deleteAlert(alert.id);
    if (this.editingId() === alert.id) {
      this.editingId.set(null);
    }
  }
}
