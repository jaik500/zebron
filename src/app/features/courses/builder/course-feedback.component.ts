import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LoggerService } from '../../../core/services/logger.service';
import { ListedNote, ListedReview } from '../../../shared/reviews/review.model';
import { ReviewCardsComponent, ReviewNotesComponent } from '../../../shared/reviews/review-cards.component';
import { SharedReviewsService, reviewErrorMessage } from '../../../shared/reviews/shared-reviews.service';
import { useLearningHeaderTitle } from '../../test-center/learner-route';

import { CourseHeaderComponent } from '../components/course-header.component';
import { courseContextFromRoute } from '../course.model';

type Tab = 'reviews' | 'low' | 'unanswered' | 'private';

/**
 * Reviews and feedback on an organization's own courses, for its managers
 * and above: answer in public, hide for a reason, and read private feedback.
 * Route: /partner/org/:organizationId/courses/manage/reviews. One function
 * run loads the latest 100 reviews and 60 private notes.
 */
@Component({
  selector: 'app-course-feedback',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, CourseHeaderComponent, ReviewCardsComponent, ReviewNotesComponent],
  template: `
    <main class="mt-16 min-h-screen overflow-x-clip bg-slate-50">
      <app-course-header
        [basePath]="context.basePath"
        [backLink]="context.basePath + '/manage'"
        [crumbs]="[
          { label: 'Learning', link: context.basePath },
          { label: 'Manage courses', link: context.basePath + '/manage' },
          { label: 'Reviews and feedback' }
        ]"
        [activeTab]="'manage'"
        [canManage]="true"
      />
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 class="text-lg font-semibold text-slate-900">{{ 'Reviews and feedback' | t }}</h1>
        <p class="text-sm text-slate-500">
          {{ 'What learners say about your own courses (only your members see it), and what buyers say about your shop on Market (public). Private feedback is only on this page and carries no name.' | t }}
        </p>

        <div class="mt-4 flex flex-wrap gap-2" role="group" [attr.aria-label]="'Show' | t">
          @for (item of tabs(); track item.key) {
            <button
              type="button"
              class="min-h-10 rounded-full border px-4 text-sm"
              [class]="tab() === item.key ? 'border-brand bg-teal-50 font-semibold text-brand' : 'border-slate-300 bg-white text-slate-700'"
              [attr.aria-pressed]="tab() === item.key"
              (click)="tab.set(item.key)"
            >
              {{ item.label | t }} ({{ item.count }})
            </button>
          }
        </div>

        <div class="mt-4">
          @if (loading()) {
            <p class="p-6 text-center text-sm text-slate-500">{{ 'Loading…' | t }}</p>
          } @else if (error()) {
            <p class="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">
              {{ error()! | t }}
              <button type="button" class="font-semibold underline" (click)="load()">{{ 'Try again' | t }}</button>
            </p>
          } @else if (tab() === 'private' ? !notes().length : !shown().length) {
            <p class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">{{ 'Nothing here yet.' | t }}</p>
          } @else if (tab() === 'private') {
            <app-review-notes [notes]="notes()" (changed)="noteChanged($event)" />
          } @else {
            <app-review-cards [reviews]="shown()" (changed)="reviewChanged($event)" />
          }
        </div>
      </div>
    </main>
  `,
})
export class CourseFeedbackComponent {
  private readonly service = inject(SharedReviewsService);
  private readonly logger = inject(LoggerService);
  private readonly route = inject(ActivatedRoute);
  private readonly headerTitle = useLearningHeaderTitle(this.route);
  protected readonly context = courseContextFromRoute(this.route);

  protected readonly reviews = signal<ListedReview[]>([]);
  protected readonly notes = signal<ListedNote[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly tab = signal<Tab>('reviews');

  private readonly low = computed(() => this.reviews().filter((review) => review.rating <= 2));
  private readonly unanswered = computed(() => this.reviews().filter((review) => review.status === 'published' && !!review.text && !review.reply));
  protected readonly shown = computed(() => (this.tab() === 'low' ? this.low() : this.tab() === 'unanswered' ? this.unanswered() : this.reviews()));
  protected readonly tabs = computed(() => [
    { key: 'reviews' as Tab, label: 'All reviews', count: this.reviews().length },
    { key: 'low' as Tab, label: '1 or 2 stars', count: this.low().length },
    { key: 'unanswered' as Tab, label: 'Without a reply', count: this.unanswered().length },
    { key: 'private' as Tab, label: 'Private feedback', count: this.notes().filter((note) => !note.done).length },
  ]);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    if (!this.context.organizationId) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const { reviews, notes } = await this.service.inbox(this.context.organizationId);
      this.reviews.set(reviews);
      this.notes.set(notes);
    } catch (error) {
      this.logger.error('CourseFeedback', 'Could not load reviews and feedback.', error);
      this.error.set(reviewErrorMessage(error, 'The reviews could not be loaded (ZPLT-REV-001).'));
    } finally {
      this.loading.set(false);
    }
  }

  protected reviewChanged(review: ListedReview): void {
    this.reviews.update((reviews) => reviews.map((item) => (item.id === review.id ? review : item)));
  }

  protected noteChanged(note: ListedNote): void {
    this.notes.update((notes) => notes.map((item) => (item.id === note.id ? note : item)));
  }
}
