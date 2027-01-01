import { Component, computed, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { Job } from '../../../core/models/job.model';
import { JobSeekerService } from '../job-seeker.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * Save / Saved toggle for a job board listing. Visitors are sent to sign
 * in and brought back to the page they were on.
 */
@Component({
  selector: 'app-save-job-button',
  standalone: true,
  imports: [MatIconModule, TranslatePipe],
  // A flex item that never shrinks, so the button is never cut off in tight rows.
  host: { class: 'inline-flex shrink-0 flex-col items-center' },
  template: `
    <button
      type="button"
      (click)="toggle()"
      [disabled]="busy()"
      [attr.aria-pressed]="saved()"
      [attr.title]="(iconOnly() ? (saved() ? 'Saved' : 'Save job') : null) | t"
      [attr.aria-label]="(saved() ? 'Remove {0} from saved jobs' : 'Save {0}') | t: [job().title]"
      [class]="
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border text-sm font-semibold transition disabled:opacity-60 ' +
        (iconOnly() ? 'h-9 w-9 p-0 !border-transparent !bg-transparent hover:!bg-gray-100 ' : full() ? 'h-11 w-full px-3 ' : 'h-10 px-3 ') +
        (onDark()
          ? 'text-white hover:!bg-always-white/15'
          : saved()
            ? 'border-brand bg-brand/10 text-brand hover:bg-brand/15'
            : 'border-gray-300 bg-white text-gray-700 hover:border-brand hover:text-brand')
      "
    >
      <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">{{ saved() ? 'bookmark' : 'bookmark_border' }}</mat-icon>
      @if (!iconOnly()) {
        {{ (saved() ? 'Saved' : 'Save') | t }}
      }
    </button>
    @if (error()) {
      <!-- w-min: a long message wraps under the full button instead of widening it. -->
      <p class="mt-1 text-xs text-red-600" [class.w-min]="full()" [class.min-w-full]="full()" role="alert">{{ error() }}</p>
    }
  `,
})
export class SaveJobButtonComponent {
  private readonly seeker = inject(JobSeekerService);
  private readonly router = inject(Router);

  readonly job = input.required<Job>();
  /** Full width (sidebar) instead of a compact button (cards). */
  readonly full = input(false);
  /** Just the bookmark icon (compact list rows and cards). */
  readonly iconOnly = input(false);
  /** White icon, for the teal page bars. */
  readonly onDark = input(false);

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly saved = computed(() => this.seeker.isSaved(this.job().id));

  protected async toggle(): Promise<void> {
    if (!this.seeker.userId()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    this.busy.set(true);
    this.error.set('');
    try {
      await this.seeker.toggleSaved(this.job());
    } catch {
      this.error.set('Could not save this job. Try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
