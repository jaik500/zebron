import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { RatingComponent } from '../../../shared/reviews/rating.component';

import { Course, COURSE_COVERS, COURSE_LEVEL_LABELS, CourseExamRecord, CourseProgress, formatMinutes, hasCertificate, isCourseComplete } from '../course.model';

/** A course in a grid: cover, provider, title, length, skills and progress. */
@Component({
  selector: 'app-course-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe, RatingComponent],
  template: `
    <a
      [routerLink]="link()"
      class="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand/50"
    >
      <div class="relative h-20 shrink-0" [style.background]="cover()">
        <span
          class="absolute left-3 top-3 max-w-[85%] truncate rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-brand"
        >
          {{ course().providerName || ('Organization' | t) }}
        </span>
        @if (completed()) {
          <span class="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-emerald-700">
            <mat-icon class="!h-3.5 !w-3.5 !text-[14px]" aria-hidden="true">workspace_premium</mat-icon>{{ 'Completed' | t }}
          </span>
        }
        @if (course().program || course().topic) {
          <!-- Program and step (or topic) on the cover; a soft shade keeps white text readable on every cover color -->
          <div class="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/40 to-transparent" aria-hidden="true"></div>
          <span class="absolute inset-x-3 bottom-2 truncate text-[11px] font-bold uppercase tracking-wide text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.5)]">
            @if (course().program) {
              {{ course().program }}@if (course().programOrder) { · {{ 'Step {0}' | t: [course().programOrder] }} }
            } @else {
              {{ course().topic }}
            }
          </span>
        }
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
        <h3 class="break-words text-base font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere] group-hover:text-brand">{{ course().title }}</h3>
        <p class="text-xs text-slate-500">
          {{ levelLabel() | t }} · {{ duration() }} · {{ course().lessonCount }} {{ (course().lessonCount === 1 ? 'lesson' : 'lessons') | t }}
          <app-rating class="ml-1" [rating]="course().rating" />
        </p>

        @if (course().skills.length) {
          <div class="flex flex-wrap gap-1">
            @for (skill of course().skills.slice(0, 3); track skill) {
              <span class="rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] text-brand">{{ skill }}</span>
            }
          </div>
        }

        @if (progress(); as record) {
          <div class="mt-auto pt-2">
            <div class="h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" [attr.aria-valuenow]="record.percent" aria-valuemin="0" aria-valuemax="100">
              <div class="h-full rounded-full bg-gradient-to-r from-brand to-brand-end" [style.width.%]="record.percent"></div>
            </div>
            <p class="mt-1 text-xs text-slate-500">
              {{ statusText() | t: { percent: record.percent } }}
            </p>
          </div>
        }
      </div>
    </a>
  `,
})
export class CourseCardComponent {
  readonly course = input.required<Course>();
  readonly progress = input<CourseProgress | null>(null);
  readonly exam = input<CourseExamRecord | null>(null);
  readonly link = input.required<string>();

  protected readonly cover = computed(() => COURSE_COVERS[this.course().cover] ?? COURSE_COVERS.teal);
  protected readonly levelLabel = computed(() => COURSE_LEVEL_LABELS[this.course().level]);
  protected readonly duration = computed(() => formatMinutes(this.course().estimatedMinutes));
  protected readonly completed = computed(() => isCourseComplete(this.progress(), this.exam()));

  protected readonly statusText = computed(() => {
    const progress = this.progress();
    if (hasCertificate(progress, this.exam())) {
      return 'Completed · certificate earned';
    }
    if (this.completed()) {
      return 'Completed';
    }
    return progress?.status === 'completed' ? 'Lessons done · final exam next' : '{percent}% complete';
  });
}
