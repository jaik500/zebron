import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { LoggerService } from '../../../../core/services/logger.service';
import { ListedNote, ListedReview } from '../../../../shared/reviews/review.model';
import { ReviewCardsComponent, ReviewNotesComponent } from '../../../../shared/reviews/review-cards.component';
import { SharedReviewsService, reviewErrorMessage } from '../../../../shared/reviews/shared-reviews.service';

type Tab = 'queue' | 'recent' | 'private';

/**
 * Admin → Reviews, first tab: reviews of courses, Market sellers and
 * services held or reported (to decide), the latest 100, and private feedback on Zebron's own courses.
 */
@Component({
  selector: 'app-course-review-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, ReviewCardsComponent, ReviewNotesComponent],
  template: `
    <div class="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3" role="group" [attr.aria-label]="'Show' | t">
      @for (item of tabs(); track item.key) {
        <button
          type="button"
          class="rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007979]"
          [style.border-color]="tab() === item.key ? '#007979' : null"
          [style.background-color]="tab() === item.key ? '#ecfdf5' : null"
          [attr.aria-pressed]="tab() === item.key"
          (click)="tab.set(item.key)"
        >
          <p class="text-xs font-medium text-gray-500">{{ item.label | t }}</p>
          <p class="mt-1 text-2xl font-bold text-gray-900">{{ item.count }}</p>
        </button>
      }
    </div>
    @if (error()) {
      <p class="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">
        {{ error()! | t }} <button type="button" class="font-semibold underline" (click)="load()">{{ 'Try again' | t }}</button>
      </p>
    } @else if (loading()) {
      <p class="p-6 text-center text-sm text-gray-500">{{ 'Loading…' | t }}</p>
    } @else if (tab() === 'private' ? !notes().length : !shown().length) {
      <p class="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
        {{ (tab() === 'queue' ? 'Nothing to check.' : 'Nothing here yet.') | t }}
      </p>
    } @else if (tab() === 'private') {
      <app-review-notes [notes]="notes()" (changed)="noteChanged($event)" />
    } @else {
      <app-review-cards [reviews]="shown()" [admin]="true" (changed)="reviewChanged($event)" />
    }
  `,
})
export class CourseReviewAdminComponent {
  private readonly service = inject(SharedReviewsService);
  private readonly logger = inject(LoggerService);

  private readonly queue = signal<ListedReview[]>([]);
  private readonly recent = signal<ListedReview[]>([]);
  protected readonly notes = signal<ListedNote[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly tab = signal<Tab>('queue');

  protected readonly shown = computed(() => (this.tab() === 'queue' ? this.queue() : this.recent()));
  protected readonly tabs = computed(() => [
    { key: 'queue' as Tab, label: 'To check (held or reported)', count: this.queue().filter((review) => !!review.held || !!review.reports).length },
    { key: 'recent' as Tab, label: 'Latest reviews', count: this.recent().length },
    { key: 'private' as Tab, label: 'Private feedback on Zebron courses', count: this.notes().filter((note) => !note.done).length },
  ]);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const { queue, recent, notes } = await this.service.adminList();
      this.queue.set(queue);
      this.recent.set(recent);
      this.notes.set(notes);
    } catch (error) {
      this.logger.error('CourseReviewAdmin', 'Could not load the reviews.', error);
      this.error.set(reviewErrorMessage(error, 'The reviews could not be loaded (ZPLT-REV-001).'));
    } finally {
      this.loading.set(false);
    }
  }

  protected reviewChanged(review: ListedReview): void {
    const swap = (reviews: ListedReview[]) => reviews.map((item) => (item.id === review.id ? review : item));
    this.queue.update(swap);
    this.recent.update(swap);
  }

  protected noteChanged(note: ListedNote): void {
    this.notes.update((notes) => notes.map((item) => (item.id === note.id ? note : item)));
  }
}
