import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';

import { MatIconModule } from '@angular/material/icon';

import { QueryDocumentSnapshot } from 'firebase/firestore';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { LoggerService } from '../../core/services/logger.service';

import {
  COURSE_REVIEW_PERCENT,
  RATING_SHOWN_FROM,
  REVIEW_LIMITS,
  REVIEW_REASON_KEYS,
  Review,
  ReviewDecision,
  ReviewReason,
  ReviewSubject,
  ReviewTotals,
  evidenceLabel,
  kindOf,
  reasonText,
} from './review.model';
import { ReviewStarsComponent, ratingText } from './rating.component';
import { SharedReviewsService, reviewErrorMessage } from './shared-reviews.service';

const FIRST_PAGE = 3;
const NEXT_PAGE = 10;

/**
 * Reviews of anything on Zebron (a course, a Market seller, a service): the
 * totals, the latest reviews, and the form for people who may write one.
 * Learners who did less than half of a course send private feedback instead;
 * whether someone dealt with a seller is asked only when they want to write.
 * On their own shop or service, a seller answers here.
 *
 * Load it with @defer (on viewport). An item without reviews costs a visitor
 * no read at all when its count is known (subject.rating); otherwise one read
 * for the totals and one per review shown. Courses: app-course-reviews.
 */
@Component({
  selector: 'app-reviews',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe, ReviewStarsComponent],
  template: `
    <section id="reviews" class="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="item-reviews-title">
      <div class="flex flex-wrap items-start justify-between gap-3">
        @if (!formOnly()) {
          <h2 id="item-reviews-title" class="text-lg font-semibold text-slate-900">{{ kind().title | t }}</h2>
        } @else {
          <div class="min-w-0">
            <h2 id="item-reviews-title" class="font-semibold text-slate-900">{{ (own() ? 'Your review' : kind().ask) | t }}</h2>
            @if (!own()) {
              <p class="text-sm text-slate-600">{{ kind().why | t }}</p>
            }
          </div>
        }
        @if (mayWrite() && ownLoaded() && !formOpen()) {
          <button
            type="button"
            class="inline-flex h-10 items-center gap-1 rounded-lg border border-brand px-4 text-sm font-semibold text-brand hover:bg-teal-50"
            data-testid="write-review"
            [disabled]="busy()"
            (click)="start()"
          >
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">rate_review</mat-icon>
            {{ (own() ? 'Edit your review' : mayReview() ? 'Write a review' : 'Send private feedback') | t }}
          </button>
        }
      </div>

      @if (!formOnly()) {
        @if (totals(); as stats) {
          <div class="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            @if (stats.count >= shownFrom) {
              <div class="shrink-0">
                <p class="text-4xl font-bold leading-none text-slate-900">{{ averageText() }}</p>
                <app-review-stars class="mt-1 block" [value]="rounded()" />
                <p class="mt-1 text-sm text-slate-500">{{ '{0} reviews' | t: [stats.count] }}</p>
              </div>
              <dl class="m-0 flex min-w-0 max-w-sm flex-1 flex-col gap-1">
                @for (star of [5, 4, 3, 2, 1]; track star) {
                  <div class="flex items-center gap-2 text-xs text-slate-600">
                    <dt class="w-3 text-right" [attr.aria-label]="(star === 1 ? '1 star' : '{0} stars') | t: [star]">{{ star }}</dt>
                    <dd class="m-0 flex min-w-0 flex-1 items-center gap-2">
                      <span class="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                        <span class="block h-full rounded-full bg-amber-500" [style.width.%]="share(star)"></span>
                      </span>
                      <span class="w-6 text-right">{{ stats.stars[star] || 0 }}</span>
                    </dd>
                  </div>
                }
              </dl>
            } @else {
              <p class="text-sm text-slate-600">
                {{ (stats.count === 1 ? '1 review' : '{0} reviews') | t: [stats.count] }}. {{ 'The average appears from {0} reviews.' | t: [shownFrom] }}
              </p>
            }
          </div>
          @if (topTags().length) {
            <ul class="mt-3 flex list-none flex-wrap gap-1.5 p-0">
              @for (tag of topTags(); track tag.key) {
                <li class="rounded-full bg-teal-50 px-2.5 py-1 text-xs text-brand">{{ tag.label | t }} · {{ tag.count }}</li>
              }
            </ul>
          }
        } @else if (loaded() && !own() && !loadFailed()) {
          <p class="mt-2 text-sm text-slate-600">{{ 'No reviews yet.' | t }}</p>
        }
        @if (loadFailed()) {
          <p class="mt-2 text-sm text-slate-600" role="status">
            {{ 'The reviews could not be loaded (ZPLT-REV-001).' | t }}
            <button type="button" class="font-semibold text-brand hover:underline" (click)="reload()">{{ 'Try again' | t }}</button>
          </p>
        }
        @if (!signedIn()) {
          <p class="mt-2 text-sm text-slate-500">{{ kind().who | t }}</p>
        } @else if (refused(); as why) {
          <p class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">{{ why | t }}</p>
        } @else if (!mayReview() && !own()) {
          <p class="mt-2 text-sm text-slate-500">{{ 'You can review this course once you have done half of the lessons.' | t }}</p>
        }
      }

      @if (message()) {
        <p class="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" role="status" aria-live="polite">{{ message()! | t }}</p>
      }

      <!-- The form -->
      @if (formOpen()) {
        <form class="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5" (submit)="$event.preventDefault(); save()">
          <h3 #formTitle tabindex="-1" class="font-semibold text-slate-900 focus:outline-none">
            {{ (!mayReview() && !own() ? 'Private feedback' : own() ? 'Edit your review' : 'Write a review') | t }}
          </h3>

          @if (mayReview() || own()) {
            <fieldset class="mt-3">
              <legend class="text-sm font-semibold text-slate-800">{{ 'Your rating' | t }}</legend>
              <div class="mt-1 flex gap-1">
                @for (star of [1, 2, 3, 4, 5]; track star) {
                  <label class="cursor-pointer rounded-md p-1 focus-within:ring-2 focus-within:ring-brand" [title]="(star === 1 ? '1 star' : '{0} stars') | t: [star]">
                    <input
                      type="radio"
                      name="item-review-rating"
                      class="sr-only"
                      [checked]="rating() === star"
                      [attr.aria-label]="(star === 1 ? '1 star' : '{0} stars') | t: [star]"
                      (change)="rating.set(star)"
                    />
                    <mat-icon class="!h-9 !w-9 !text-[36px] !leading-none" [class]="star <= rating() ? '!text-amber-500' : '!text-slate-300'" aria-hidden="true">star</mat-icon>
                  </label>
                }
              </div>
            </fieldset>

            <fieldset class="mt-3">
              <legend class="text-sm font-semibold text-slate-800">{{ 'What describes it? (up to 3)' | t }}</legend>
              <div class="mt-2 flex flex-wrap gap-2">
                @for (tag of allTags(); track tag.key) {
                  <button
                    type="button"
                    class="min-h-9 rounded-full border px-3 py-1 text-sm disabled:opacity-50"
                    [class]="tags().includes(tag.key) ? 'border-brand bg-teal-50 font-semibold text-brand' : 'border-slate-300 bg-white text-slate-700'"
                    [attr.aria-pressed]="tags().includes(tag.key)"
                    [disabled]="!tags().includes(tag.key) && tags().length >= limits.tags"
                    (click)="toggleTag(tag.key)"
                  >
                    {{ tag.label | t }}
                  </button>
                }
              </div>
            </fieldset>

            <label for="item-review-text" class="mt-4 block text-sm font-semibold text-slate-800">{{ 'Your review (optional, everyone can read it)' | t }}</label>
            <textarea
              #textBox
              id="item-review-text"
              rows="4"
              class="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:text-sm"
              [maxLength]="limits.text"
              [value]="text()"
              [attr.placeholder]="kind().placeholder | t"
              (input)="text.set(textBox.value)"
            ></textarea>
            <p class="mt-1 text-xs text-slate-500">
              {{ text().trim().length }}/{{ limits.text }}. {{ 'Your first name and the first letter of your last name are shown. Leave out phone numbers, email addresses and links.' | t }}
            </p>
          }

          @if (isCourse()) {
          <label for="course-review-note" class="mt-4 block text-sm font-semibold text-slate-800">
            {{ (mayReview() || own() ? 'Private note to the course team (optional)' : 'What should we improve?') | t }}
          </label>
          <textarea
            #noteBox
            id="course-review-note"
            rows="3"
            class="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:text-sm"
            [maxLength]="limits.note"
            [value]="note()"
            (input)="note.set(noteBox.value)"
          ></textarea>
          <p class="mt-1 flex gap-1 text-xs text-slate-500">
            <mat-icon class="!h-4 !w-4 shrink-0 !text-[16px]" aria-hidden="true">lock</mat-icon>
            {{ 'Only the course team reads this, without your name. In a small group they may still guess who wrote it.' | t }}
          </p>
          }

          @if (formError()) {
            <p class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{{ formError()! | t }}</p>
          }

          <div class="mt-4 flex flex-wrap items-center gap-2">
            <button type="submit" class="h-11 rounded-lg bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50" [disabled]="busy()">
              {{ (busy() ? 'Sending…' : mayReview() || own() ? 'Publish review' : 'Send feedback') | t }}
            </button>
            <button type="button" class="h-11 rounded-lg px-4 text-sm font-medium text-slate-700 hover:bg-slate-200" (click)="formOpen.set(false)">{{ 'Cancel' | t }}</button>
            @if (own() || hadNote()) {
              <button type="button" class="h-11 rounded-lg px-4 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 sm:ml-auto" [disabled]="busy()" (click)="deleteOwn()">
                {{ (own() ? 'Delete my review' : 'Delete my feedback') | t }}
              </button>
            }
          </div>
        </form>
      }

      <!-- The person's own review first, then the latest -->
      <ul class="m-0 mt-2 list-none divide-y divide-slate-100 p-0">
        @for (review of shownReviews(); track review.id) {
          <li class="py-4">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <app-review-stars [value]="review.rating" />
              <span class="text-sm font-semibold text-slate-900">{{ review.authorName }}</span>
              @if (review.id === own()?.id) {
                <span class="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{{ 'Your review' | t }}</span>
              }
              <span class="inline-flex items-center gap-0.5 text-xs text-emerald-700">
                <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">verified</mat-icon>
                <span>{{ evidence(subject().type, review.evidence) | t }}@if (review.about) {{{ ': {about}' | t: { about: review.about } }}}</span>
              </span>
              <span class="text-xs text-slate-500">{{ dateOf(review) }}@if (review.edited) { · {{ 'edited' | t }} }</span>
            </div>
            @if (review.id === own()?.id && review.status !== 'published') {
              <div class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
                @if (review.status === 'held') {
                  {{ 'Only you can see this review for now: Zebron reads it before it is published.' | t }}
                } @else {
                  {{ 'This review is not shown to others. You can change it and send it again, or delete it.' | t }}
                  @if (decision(); as why) {
                    @if (why.reason) {
                      <span class="block">{{ 'Reason: {0}' | t: [reasonLabel(why.reason)] }}</span>
                    }
                    @if (why.note) {
                      <span class="block">{{ why.note }}</span>
                    }
                  }
                }
              </div>
            }
            @if (review.textPending && review.id === own()?.id) {
              <p class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">{{ 'Your stars are shown. Zebron reads your text before others can see it.' | t }}</p>
            }
            @if (review.tags.length) {
              <p class="mt-1 text-xs text-slate-500">{{ tagsText(review) }}</p>
            }
            @if (review.text) {
              <p class="mt-1 whitespace-pre-line break-words text-sm leading-6 text-slate-700 [overflow-wrap:anywhere]" [attr.lang]="review.language">{{ review.text }}</p>
            }
            @if (review.reply; as reply) {
              <div class="mt-3 rounded-lg border-l-4 border-brand bg-slate-50 px-3 py-2">
                <p class="text-xs font-semibold text-slate-700">{{ 'Reply from {0}' | t: [reply.name] }}</p>
                <p class="mt-0.5 whitespace-pre-line break-words text-sm text-slate-700 [overflow-wrap:anywhere]">{{ reply.text }}</p>
                @if (reply.beforeEdit) {
                  <p class="mt-1 text-xs text-slate-500">{{ 'Written before the review was changed.' | t }}</p>
                }
              </div>
            }
            @if (subject().own) {
              @if (replying() === review.id) {
                <form class="mt-3" (submit)="$event.preventDefault(); sendReply(review, replyBox.value)">
                  <label class="block text-sm font-semibold text-slate-800" for="review-reply">{{ 'Your public reply' | t }}</label>
                  <textarea #replyBox id="review-reply" rows="3" class="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:text-sm" [maxLength]="limits.reply" [value]="review.reply?.text ?? ''"></textarea>
                  <p class="mt-1 text-xs text-slate-500">{{ 'Everyone who sees the review can read it. Leave it empty to remove your reply.' | t }}</p>
                  @if (replyError()) {
                    <p class="mt-2 text-sm text-rose-700" role="alert">{{ replyError()! | t }}</p>
                  }
                  <div class="mt-2 flex gap-2">
                    <button type="submit" class="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50" [disabled]="busy()">{{ 'Publish reply' | t }}</button>
                    <button type="button" class="h-10 rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-200" (click)="replying.set(null)">{{ 'Cancel' | t }}</button>
                  </div>
                </form>
              } @else {
                <button type="button" class="mr-4 mt-2 inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-brand hover:underline" data-testid="review-reply" (click)="replyError.set(null); replying.set(review.id)">
                  <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">reply</mat-icon>{{ (review.reply ? 'Edit reply' : 'Reply') | t }}
                </button>
              }
            }
            @if (signedIn() && review.id !== own()?.id) {
              @if (reporting() === review.id) {
                <form class="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3" (submit)="$event.preventDefault(); sendReport(review)">
                  <fieldset>
                    <legend class="text-sm font-semibold text-slate-800">{{ 'What is wrong with this review?' | t }}</legend>
                    @for (reason of reasons; track reason) {
                      <label class="flex min-h-9 items-center gap-2 text-sm text-slate-700">
                        <input type="radio" name="review-report-reason" class="h-4 w-4 accent-brand" [checked]="reportReason() === reason" (change)="reportReason.set(reason)" />
                        {{ reasonText(subject().type, reason) | t }}
                      </label>
                    }
                  </fieldset>
                  <p class="mt-1 text-xs text-slate-500">{{ 'A low rating is not a reason to remove a review.' | t }}</p>
                  <label for="review-report-details" class="mt-2 block text-sm text-slate-700">{{ 'Details (optional)' | t }}</label>
                  <input #details id="review-report-details" type="text" class="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm" [maxLength]="limits.details" />
                  @if (reportError()) {
                    <p class="mt-2 text-sm text-rose-700" role="alert">{{ reportError()! | t }}</p>
                  }
                  <div class="mt-3 flex gap-2">
                    <button type="submit" class="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50" [disabled]="busy() || !reportReason()">{{ 'Send report' | t }}</button>
                    <button type="button" class="h-10 rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-200" (click)="reporting.set(null)">{{ 'Cancel' | t }}</button>
                  </div>
                </form>
              } @else if (reported().has(review.id)) {
                <p class="mt-2 text-xs text-slate-600" role="status">{{ 'Thank you. Zebron will check this review.' | t }}</p>
              } @else {
                <button type="button" class="mt-2 inline-flex min-h-8 items-center gap-1 text-xs text-slate-500 hover:text-slate-800 hover:underline" (click)="startReport(review)">
                  <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">flag</mat-icon>{{ 'Report' | t }}
                </button>
              }
            }
          </li>
        }
      </ul>
      @if (!formOnly() && more()) {
        <button type="button" class="mt-2 h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50" [disabled]="busy()" (click)="showMore()">
          {{ 'Show more reviews' | t }}
        </button>
      }
    </section>
  `,
})
export class ReviewsComponent {
  private readonly service = inject(SharedReviewsService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly logger = inject(LoggerService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly injector = inject(Injector);

  readonly subject = input.required<ReviewSubject>();
  /** Courses: the learner's progress in this copy. */
  readonly percent = input(0);
  /** After the course (summary page): the person's own review and the form only. */
  readonly formOnly = input(false);

  protected readonly shownFrom = RATING_SHOWN_FROM;
  protected readonly limits = REVIEW_LIMITS;
  protected readonly reasons = REVIEW_REASON_KEYS;
  protected readonly reasonText = reasonText;
  protected readonly evidence = evidenceLabel;
  protected readonly kind = computed(() => kindOf(this.subject().type));
  protected readonly isCourse = computed(() => this.subject().type === 'course');
  protected readonly allTags = computed(() => Object.entries(this.kind().tags).map(([key, label]) => ({ key, label })));

  protected readonly totals = signal<ReviewTotals | null>(null);
  protected readonly reviews = signal<Review[]>([]);
  protected readonly more = signal(false);
  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  private last: QueryDocumentSnapshot | null = null;

  protected readonly own = signal<Review | null>(null);
  protected readonly ownLoaded = signal(false);
  protected readonly decision = signal<ReviewDecision | null>(null);

  protected readonly formOpen = signal(false);
  protected readonly rating = signal(0);
  protected readonly tags = signal<string[]>([]);
  protected readonly text = signal('');
  protected readonly note = signal('');
  protected readonly hadNote = signal(false);
  protected readonly busy = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  /** Why the person may not review this seller or service. */
  protected readonly refused = signal<string | null>(null);
  protected readonly replying = signal<string | null>(null);
  protected readonly replyError = signal<string | null>(null);
  protected readonly reporting = signal<string | null>(null);
  protected readonly reportReason = signal<ReviewReason | null>(null);
  protected readonly reportError = signal<string | null>(null);
  protected readonly reported = signal<ReadonlySet<string>>(new Set());

  private readonly formTitle = viewChild<ElementRef<HTMLElement>>('formTitle');
  private readonly details = viewChild<ElementRef<HTMLInputElement>>('details');

  /** Same string while the same item is open, so a new input object does not load again. */
  private readonly key = computed(() => `${this.subject().type}_${this.subject().key}`);
  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? null);
  protected readonly signedIn = computed(() => this.uid() !== null);
  /** Anyone who started may send private feedback; the server checks again. */
  protected readonly mayWrite = computed(() => this.signedIn() && !this.subject().own && (!this.isCourse() || this.percent() > 0 || !!this.own()));
  protected readonly mayReview = computed(() => !this.isCourse() || this.percent() >= COURSE_REVIEW_PERCENT);

  protected readonly averageText = computed(() => ratingText(this.totals()?.average ?? 0, this.i18n.language()));
  protected readonly rounded = computed(() => Math.round(this.totals()?.average ?? 0));
  protected readonly topTags = computed(() => {
    const counts = this.totals()?.tags ?? {};
    return this.allTags()
      .map((tag) => ({ ...tag, count: counts[tag.key] ?? 0 }))
      .filter((tag) => tag.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  });
  protected readonly shownReviews = computed(() => {
    const own = this.own();
    const others = this.formOnly() ? [] : this.reviews().filter((review) => review.id !== own?.id);
    return own && !this.formOpen() ? [own, ...others] : others;
  });

  constructor() {
    effect(() => {
      this.key();
      untracked(() => void this.reload());
    });
    // The person's own review: read once they have started the course.
    effect(() => {
      const key = this.key();
      const uid = this.uid();
      const started = this.isCourse() ? this.percent() > 0 : !this.subject().own;
      untracked(() => void this.loadOwn(key, started ? uid : null));
    });
  }

  protected async reload(): Promise<void> {
    const key = this.key();
    this.totals.set(null);
    this.reviews.set([]);
    this.more.set(false);
    this.last = null;
    this.loadFailed.set(false);
    // The count is on the item, so an item without reviews needs no read. null: not known here.
    const rating = this.subject().rating;
    if (this.formOnly() || (rating !== null && !rating?.count)) {
      this.loaded.set(true);
      return;
    }
    await this.loadPublic(key);
  }

  private async loadPublic(key: string): Promise<void> {
    try {
      const subject = this.subject();
      // Without a known count, the totals tell whether there is a list to read.
      const known = subject.rating !== null ? this.service.list(subject, FIRST_PAGE) : null;
      const totals = await this.service.totals(subject);
      const page = await (known ?? (totals ? this.service.list(subject, FIRST_PAGE) : { reviews: [], last: null, more: false }));
      if (key !== this.key()) return;
      this.totals.set(totals);
      this.reviews.set(page.reviews);
      this.last = page.last;
      this.more.set(page.more && (totals?.count ?? 0) > page.reviews.length);
      this.loadFailed.set(false);
    } catch (error) {
      this.logger.error('Reviews', 'Could not load reviews.', error);
      this.loadFailed.set(true);
    } finally {
      this.loaded.set(true);
    }
  }

  protected async showMore(): Promise<void> {
    this.busy.set(true);
    try {
      const page = await this.service.list(this.subject(), NEXT_PAGE, this.last);
      this.reviews.update((reviews) => [...reviews, ...page.reviews]);
      this.last = page.last;
      this.more.set(page.more);
    } catch (error) {
      this.logger.error('Reviews', 'Could not load more reviews.', error);
      this.loadFailed.set(true);
    } finally {
      this.busy.set(false);
    }
  }

  private async loadOwn(key: string, uid: string | null): Promise<void> {
    if (!uid) {
      this.own.set(null);
      this.ownLoaded.set(false);
      return;
    }
    try {
      const own = await this.service.own(this.subject(), uid);
      if (key !== this.key() || uid !== this.uid()) return;
      this.own.set(own);
      this.decision.set(null);
      if (own && (own.status === 'hidden' || own.status === 'rejected')) {
        this.decision.set((await this.service.mine(this.subject(), uid)).decision);
      }
    } catch (error) {
      this.logger.error('Reviews', 'Could not load your review.', error);
    } finally {
      this.ownLoaded.set(true);
    }
  }

  // ------------------------------------------------------------------
  // The form
  // ------------------------------------------------------------------

  /** Courses: the progress is known. Sellers and services: the server looks for a purchase or an answer first. */
  protected async start(): Promise<void> {
    if (!this.isCourse() && !this.own()) {
      this.busy.set(true);
      this.refused.set(null);
      this.message.set(null);
      try {
        await this.service.may(this.subject());
      } catch (error) {
        this.refused.set(reviewErrorMessage(error, 'Your review could not be sent. Check your connection and try again (ZPLT-REV-002).'));
        return;
      } finally {
        this.busy.set(false);
      }
    }
    await this.openForm();
  }

  private async openForm(): Promise<void> {
    const own = this.own();
    const uid = this.uid();
    this.rating.set(own?.rating ?? 0);
    this.tags.set(own?.tags ?? []);
    this.text.set(own?.text ?? '');
    this.note.set('');
    this.hadNote.set(false);
    this.formError.set(null);
    this.message.set(null);
    this.formOpen.set(true);
    afterNextRender(() => this.formTitle()?.nativeElement.focus(), { injector: this.injector });
    // The note they sent before (saving without it would erase it), or a text Zebron has still to read.
    if (!uid || (!this.isCourse() && !own?.textPending)) return;
    this.busy.set(true);
    try {
      const { note, text } = await this.service.mine(this.subject(), uid);
      this.hadNote.set(!!note);
      if (!this.note()) this.note.set(note);
      if (text && !this.text()) this.text.set(text);
    } catch (error) {
      this.logger.error('Reviews', 'Could not load your private note.', error);
      this.formOpen.set(false);
      this.loadFailed.set(true);
    } finally {
      this.busy.set(false);
    }
  }

  protected toggleTag(tag: string): void {
    this.tags.update((tags) => (tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag].slice(0, REVIEW_LIMITS.tags)));
  }

  protected async save(): Promise<void> {
    const uid = this.uid();
    if (!uid || this.busy()) return;
    const isReview = this.mayReview() || !!this.own();
    const text = this.text().trim();
    if (isReview && !this.rating()) return this.formError.set('Choose a rating from 1 to 5 stars.');
    if (isReview && text && text.length < REVIEW_LIMITS.textMin) return this.formError.set('Write at least 20 characters, or leave the text empty.');
    if (!isReview && !this.note().trim()) return this.formError.set('Write your feedback first.');

    this.busy.set(true);
    this.formError.set(null);
    try {
      const { status, held } = await this.service.save(this.subject(), {
        rating: isReview ? this.rating() : 0,
        tags: isReview ? this.tags() : [],
        text: isReview ? text : '',
        note: this.note().trim(),
        language: this.i18n.language(),
      });
      this.formOpen.set(false);
      this.message.set(
        !isReview
          ? 'Thank you. Your feedback was sent to the course team.'
          : held === 'young-seller'
            ? 'Thank you! Your stars are shown. Zebron reads your text before others can see it.'
          : status === 'published'
            ? 'Thank you! Your review is published.'
            : 'Thank you! Zebron reads your review before it is published.',
      );
      if (isReview) await this.refresh(uid);
    } catch (error) {
      this.logger.error('Reviews', 'Could not save the review.', error);
      this.formError.set(reviewErrorMessage(error, 'Your review could not be sent. Check your connection and try again (ZPLT-REV-002).'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async deleteOwn(): Promise<void> {
    const uid = this.uid();
    if (!uid) return;
    const confirmed = await this.confirmation.confirm({
      title: this.own() ? 'Delete your review?' : 'Delete your feedback?',
      message: this.isCourse()
        ? 'Your stars, your text and your private note are deleted for good. You can write a new review at any time.'
        : 'Your stars and your text are deleted for good.',
      icon: 'delete',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;
    this.busy.set(true);
    try {
      await this.service.deleteOwn(this.subject(), uid);
      this.formOpen.set(false);
      this.message.set(this.own() ? 'Your review was deleted.' : 'Your feedback was deleted.');
      await this.refresh(uid);
    } catch (error) {
      this.logger.error('Reviews', 'Could not delete the review.', error);
      this.formError.set(reviewErrorMessage(error, 'Your review could not be deleted. Try again (ZPLT-REV-002).'));
    } finally {
      this.busy.set(false);
    }
  }

  /** After a change the totals are read again (the course on screen still has the old count). */
  private async refresh(uid: string): Promise<void> {
    await Promise.all([this.loadOwn(this.key(), uid), this.formOnly() ? null : this.loadPublic(this.key())]);
  }

  // ------------------------------------------------------------------
  // The seller's answers, and reports
  // ------------------------------------------------------------------

  protected async sendReply(review: Review, value: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.replyError.set(null);
    try {
      const text = value.trim();
      const name = await this.service.reply(review.id, text);
      this.reviews.update((reviews) => reviews.map((item) => (item.id === review.id ? { ...item, reply: text ? { text, name, beforeEdit: false } : null } : item)));
      this.replying.set(null);
    } catch (error) {
      this.logger.error('Reviews', 'Could not save the reply.', error);
      this.replyError.set(reviewErrorMessage(error, 'The review could not be updated. Try again (ZPLT-REV-004).'));
    } finally {
      this.busy.set(false);
    }
  }

  protected startReport(review: Review): void {
    this.reportReason.set(null);
    this.reportError.set(null);
    this.reporting.set(review.id);
  }

  protected async sendReport(review: Review): Promise<void> {
    const reason = this.reportReason();
    if (!reason || this.busy()) return;
    this.busy.set(true);
    this.reportError.set(null);
    try {
      const { hidden } = await this.service.report(review.id, reason, this.details()?.nativeElement.value ?? '');
      this.reporting.set(null);
      this.reported.update((ids) => new Set(ids).add(review.id));
      if (hidden) {
        this.message.set('Thank you. The review is hidden until Zebron has checked it.');
        await this.loadPublic(this.key());
      }
    } catch (error) {
      this.logger.error('Reviews', 'Could not send the report.', error);
      this.reportError.set(reviewErrorMessage(error, 'Your report could not be sent. Try again (ZPLT-REV-003).'));
    } finally {
      this.busy.set(false);
    }
  }

  // ------------------------------------------------------------------
  // Labels
  // ------------------------------------------------------------------

  protected share(star: number): number {
    const totals = this.totals();
    return totals?.count ? ((totals.stars[star] ?? 0) / totals.count) * 100 : 0;
  }

  protected tagsText(review: Review): string {
    return review.tags.map((tag) => this.i18n.t(this.kind().tags[tag] ?? tag)).join(' · ');
  }

  protected reasonLabel(reason: ReviewReason): string {
    return this.i18n.t(reasonText(this.subject().type, reason));
  }

  protected dateOf(review: Review): string {
    return review.updatedAt?.toLocaleDateString(this.i18n.language(), { year: 'numeric', month: 'short', day: 'numeric' }) ?? '';
  }
}
