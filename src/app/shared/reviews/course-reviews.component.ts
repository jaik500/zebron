import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Rating, ReviewSubject, courseReviewKey } from './review.model';
import { ReviewsComponent } from './reviews.component';

/** Reviews of a course: both languages of a course share one list and one total. */
@Component({
  selector: 'app-course-reviews',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReviewsComponent],
  template: `<app-reviews [subject]="subject()" [percent]="percent()" [formOnly]="formOnly()" />`,
})
export class CourseReviewsComponent {
  readonly course = input.required<{ id: string; organizationId: string | null; translationOf?: string; rating?: Rating }>();
  /** The learner's progress in this copy of the course. */
  readonly percent = input(0);
  /** After the course (summary page): the person's own review and the form only. */
  readonly formOnly = input(false);

  protected readonly subject = computed<ReviewSubject>(() => {
    const { id, organizationId, rating } = this.course();
    return { type: 'course', key: courseReviewKey(this.course()), visibleTo: organizationId, rating, course: { id, organizationId } };
  });
}
