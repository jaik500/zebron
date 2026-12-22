import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';

import { AuthService } from '../../../../core/services/auth.service';
import { JobService } from '../../../../core/services/job.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { isJobOpen, Job, JobApplication } from '../../../../core/models/job.model';
import { applicationFileProblem, JobApplicationService, UploadedApplicationFile } from '../../job-application.service';

type Slot = 'cv' | 'coverLetterFile';

/**
 * /jobs/:id/apply (Apply on Zebron): signed-in people send their CV and a
 * cover letter for a job that takes applications on Zebron. One
 * application per person per job; after sending, the page shows it.
 */
@Component({
  selector: 'app-job-apply',
  host: { class: 'block mt-16' },
  standalone: true,
  imports: [RouterLink, DatePipe, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatCheckboxModule, MatIconModule, TranslatePipe],
  template: `
    <main class="min-h-screen overflow-x-clip bg-gray-50">
      <div class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white shadow-sm">
        <div class="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2 sm:px-6">
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">assignment_ind</mat-icon>
          <h1 class="text-base font-semibold" data-testid="apply-title">{{ 'Submit your application' | t }}</h1>
        </div>
      </div>
      <div class="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:px-6">
        @if (loading() || auth.isLoading()) {
          <p class="text-sm text-gray-500" role="status">{{ 'Loading…' | t }}</p>
        } @else if (!job()) {
          <section class="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
            <h2 class="text-lg font-bold text-navy">{{ 'This job is no longer available.' | t }}</h2>
            <a routerLink="/jobs" class="mt-3 inline-block text-sm font-medium text-brand hover:underline">{{ 'See other jobs' | t }}</a>
          </section>
        } @else {
          @let currentJob = job()!;
          <section class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p class="text-xs font-semibold uppercase tracking-wide text-brand">{{ 'Apply on Zebron' | t }}</p>
            <h2 class="mt-1 text-xl font-bold text-navy" data-testid="apply-job-title">{{ currentJob.title }}</h2>
            <p class="mt-1 text-sm text-gray-600">
              {{ currentJob.organizationName }}
              @if (place()) { · {{ place() }} }
            </p>
            <a [routerLink]="['/jobs', jobId]" class="mt-2 inline-block text-sm font-medium text-brand hover:underline">{{ 'Back to the job' | t }}</a>
          </section>

          @if (!currentJob.applyOnZebron || !open()) {
            <section class="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <p class="text-sm text-gray-700">
                {{ open() ? ('This job takes applications on the employer\\'s site.' | t) : ('This job is closed to new applications.' | t) }}
              </p>
              <a [routerLink]="['/jobs', jobId]" class="mt-3 inline-block text-sm font-medium text-brand hover:underline">{{ 'Back to the job' | t }}</a>
            </section>
          } @else if (!auth.firebaseUser()) {
            <section class="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
              <h2 class="text-lg font-bold text-navy">{{ 'Sign in to apply' | t }}</h2>
              <p class="mt-1 text-sm text-gray-600">{{ 'Your Zebron account keeps your application, so you can see that it arrived. It\\'s free.' | t }}</p>
              <div class="mt-4 flex flex-wrap justify-center gap-2">
                <a routerLink="/login" [queryParams]="{ returnUrl: applyUrl }" class="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
                  {{ 'Sign in' | t }}
                </a>
                <a routerLink="/register" [queryParams]="{ returnUrl: applyUrl }" class="inline-flex h-10 items-center rounded-lg border border-gray-300 px-4 text-sm font-semibold text-navy hover:bg-gray-50">
                  {{ 'Create an account' | t }}
                </a>
              </div>
            </section>
          } @else if (application(); as sent) {
            <section class="rounded-xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm" data-testid="apply-sent">
              <div class="flex items-start gap-3">
                <mat-icon class="text-emerald-700" aria-hidden="true">check_circle</mat-icon>
                <div>
                  <h2 class="text-lg font-bold text-navy">{{ justSent() ? ('Application sent' | t) : ('You applied for this job' | t) }}</h2>
                  <p class="mt-1 text-sm text-gray-700">
                    {{ 'Sent on' | t }} {{ sent.createdAt?.toDate() | date: 'mediumDate' }} · {{ 'CV' | t }}: {{ sent.cv.name }}
                  </p>
                  <p class="mt-2 text-sm text-gray-700">{{ 'We emailed you a confirmation. The employer will contact you if your profile matches.' | t }}</p>
                </div>
              </div>
              <div class="mt-4 flex flex-wrap gap-2">
                <a [routerLink]="['/jobs', jobId]" class="inline-flex h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-navy hover:bg-gray-50">{{ 'Back to the job' | t }}</a>
                <a routerLink="/jobs/applications" data-testid="apply-my-applications" class="inline-flex h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-navy hover:bg-gray-50">{{ 'My applications' | t }}</a>
                <a routerLink="/jobs" class="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">{{ 'See other jobs' | t }}</a>
              </div>
            </section>
          } @else {
            <form [formGroup]="form" (ngSubmit)="send()" class="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm" novalidate>
              <h2 class="text-base font-bold text-navy">{{ 'Your details' | t }}</h2>
              <div class="grid gap-x-4 sm:grid-cols-2">
                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>{{ 'Full name' | t }}</mat-label>
                  <input matInput formControlName="name" autocomplete="name" maxlength="120" />
                  @if (form.controls.name.invalid && form.controls.name.touched) {
                    <mat-error>{{ 'Enter your full name.' | t }}</mat-error>
                  }
                </mat-form-field>
                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>{{ 'Email' | t }}</mat-label>
                  <input matInput type="email" formControlName="email" autocomplete="email" maxlength="254" />
                  @if (form.controls.email.invalid && form.controls.email.touched) {
                    <mat-error>{{ 'Enter a valid email address.' | t }}</mat-error>
                  }
                </mat-form-field>
                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>{{ 'Phone or WhatsApp (optional)' | t }}</mat-label>
                  <input matInput type="tel" formControlName="phone" autocomplete="tel" maxlength="30" />
                </mat-form-field>
                <mat-form-field appearance="outline" class="zb-field">
                  <mat-label>{{ 'City (optional)' | t }}</mat-label>
                  <input matInput formControlName="city" autocomplete="address-level2" maxlength="80" />
                </mat-form-field>
              </div>

              <h2 class="text-base font-bold text-navy">{{ 'CV and cover letter' | t }}</h2>
              <div class="grid gap-4 sm:grid-cols-2">
              @for (slot of slots; track slot) {
                <div class="min-w-0 rounded-lg border border-dashed border-gray-300 p-4">
                  <p class="text-sm font-semibold text-navy">
                    {{ (slot === 'cv' ? 'CV (résumé)' : 'Cover letter file (optional)') | t }}
                    @if (slot === 'cv') { <span class="text-red-600" aria-hidden="true">*</span> }
                  </p>
                  <p class="text-xs text-gray-500">{{ 'PDF or Word, up to 5 MB.' | t }}</p>
                  <div class="mt-2 flex flex-wrap items-center gap-3">
                    <label class="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-navy hover:bg-gray-50">
                      <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">upload_file</mat-icon>
                      {{ (files()[slot] ? 'Change file' : 'Choose file') | t }}
                      <input type="file" class="sr-only" accept=".pdf,.docx,.doc" [attr.data-testid]="'apply-file-' + slot" (change)="pick(slot, $event)" [disabled]="sending()" />
                    </label>
                    @if (files()[slot]; as chosen) {
                      <span class="min-w-0 truncate text-sm text-gray-700">{{ chosen.name }}</span>
                      <button type="button" class="text-sm text-gray-500 underline hover:text-red-600" (click)="clear(slot)" [disabled]="sending()">{{ 'Remove' | t }}</button>
                    }
                  </div>
                  @if (fileErrors()[slot]; as problem) {
                    <p class="mt-2 text-sm text-red-600" role="alert">{{ problem | t }}</p>
                  }
                </div>
              }
              </div>

              <mat-form-field appearance="outline" class="zb-field">
                <mat-label>{{ 'Cover letter or message (optional)' | t }}</mat-label>
                <textarea matInput formControlName="coverLetter" rows="7" maxlength="5000"></textarea>
                <mat-hint align="end">{{ form.controls.coverLetter.value.length }} / 5000</mat-hint>
              </mat-form-field>

              <mat-checkbox formControlName="consent">
                {{ 'I agree that the employer may keep my application and contact me about this job.' | t }}
              </mat-checkbox>

              @if (error()) {
                <p class="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{{ error()! | t }}</p>
              }

              <div class="flex flex-wrap items-center gap-3">
                <button type="submit" data-testid="apply-send" class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark disabled:opacity-60" [disabled]="sending()">
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">send</mat-icon>
                  {{ sending() ? ('Sending…' | t) : ('Send application' | t) }}
                </button>
                @if (sending() && progress() < 100) {
                  <span class="text-sm text-gray-600" role="status">{{ 'Uploading' | t }} {{ progress() }}%</span>
                }
              </div>
            </form>
          }
        }
      </div>
    </main>
  `,
})
export class JobApplyComponent {
  protected readonly auth = inject(AuthService);
  private readonly jobs = inject(JobService);
  private readonly applications = inject(JobApplicationService);
  private readonly fb = inject(FormBuilder);

  protected readonly jobId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  protected readonly applyUrl = `/jobs/${this.jobId}/apply`;
  protected readonly slots: Slot[] = ['cv', 'coverLetterFile'];

  protected readonly job = signal<Job | null>(null);
  protected readonly loading = signal(true);
  protected readonly application = signal<JobApplication | null>(null);
  protected readonly justSent = signal(false);
  protected readonly files = signal<Record<Slot, File | null>>({ cv: null, coverLetterFile: null });
  protected readonly fileErrors = signal<Record<Slot, string | null>>({ cv: null, coverLetterFile: null });
  protected readonly sending = signal(false);
  protected readonly progress = signal(0);
  protected readonly error = signal<string | null>(null);

  protected readonly open = computed(() => {
    const job = this.job();
    return !!job && isJobOpen(job);
  });
  protected readonly place = computed(() => {
    const location = this.job()?.location;
    return [location?.city, location?.state, location?.country].filter(Boolean).join(', ');
  });

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    phone: ['', [Validators.maxLength(30)]],
    city: ['', [Validators.maxLength(80)]],
    coverLetter: ['', [Validators.maxLength(5000)]],
    consent: [false, [Validators.requiredTrue]],
  });

  constructor() {
    void this.loadJob();
    // Once signed in: fill the form from the profile and look for an earlier application.
    effect(() => {
      const firebaseUser = this.auth.firebaseUser();
      const profile = this.auth.user();
      if (!firebaseUser) return;
      untracked(() => {
        const name = profile?.displayName || [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || firebaseUser.displayName || '';
        this.form.patchValue({
          name: this.form.controls.name.value || name,
          email: this.form.controls.email.value || profile?.email || firebaseUser.email || '',
          phone: this.form.controls.phone.value || profile?.phone || '',
          city: this.form.controls.city.value || profile?.city || '',
        });
        void this.applications.mine(this.jobId).then((found) => this.application.set(found)).catch(() => undefined);
      });
    });
  }

  private async loadJob(): Promise<void> {
    try {
      const job = await this.jobs.getJob(this.jobId);
      this.job.set(job && (job.status === 'active' || job.status === 'closed') ? job : null);
    } catch {
      this.job.set(null);
    } finally {
      this.loading.set(false);
    }
  }

  protected pick(slot: Slot, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (!file) return;
    const problem = applicationFileProblem(file);
    this.fileErrors.update((errors) => ({ ...errors, [slot]: problem }));
    this.files.update((files) => ({ ...files, [slot]: problem ? files[slot] : file }));
  }

  protected clear(slot: Slot): void {
    this.files.update((files) => ({ ...files, [slot]: null }));
    this.fileErrors.update((errors) => ({ ...errors, [slot]: null }));
  }

  protected async send(): Promise<void> {
    this.error.set(null);
    this.form.markAllAsTouched();
    const { cv, coverLetterFile } = this.files();
    if (!cv) {
      this.fileErrors.update((errors) => ({ ...errors, cv: 'Attach your CV (PDF or Word, up to 5 MB).' }));
    }
    if (this.form.controls.consent.invalid) {
      this.error.set('Tick the box to agree before sending.');
    }
    if (this.form.invalid || !cv) return;

    this.sending.set(true);
    this.progress.set(0);
    try {
      const total = cv.size + (coverLetterFile?.size ?? 0);
      const uploadedCv = await this.applications.upload(this.jobId, cv, (percent) => this.progress.set(Math.round((percent * cv.size) / total)));
      let uploadedLetter: UploadedApplicationFile | null = null;
      if (coverLetterFile) {
        uploadedLetter = await this.applications.upload(this.jobId, coverLetterFile, (percent) =>
          this.progress.set(Math.round((cv.size + (percent * coverLetterFile.size) / 100) / total * 100)),
        );
      }
      this.progress.set(100);
      const value = this.form.getRawValue();
      await this.applications.submit({
        jobId: this.jobId,
        name: value.name.trim(),
        email: value.email.trim(),
        phone: value.phone.trim(),
        city: value.city.trim(),
        coverLetter: value.coverLetter.trim(),
        cv: uploadedCv,
        coverLetterFile: uploadedLetter,
      });
      this.application.set(await this.applications.mine(this.jobId));
      this.justSent.set(true);
    } catch (error) {
      const message = (error as { message?: string }).message ?? '';
      this.error.set(message && !/^(internal|INTERNAL)$/.test(message) && !message.startsWith('Firebase') ? message : 'Your application couldn\'t be sent. Please try again.');
    } finally {
      this.sending.set(false);
    }
  }
}
