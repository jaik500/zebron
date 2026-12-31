import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LoggerService } from '../../core/services/logger.service';

import { ListedNote, ListedReview, REVIEW_LIMITS, REVIEW_REASON_KEYS, ReviewReason, ReviewStatus, evidenceLabel, kindOf, reasonText } from './review.model';
import { ReviewStarsComponent } from './rating.component';
import { SharedReviewsService, reviewErrorMessage } from './shared-reviews.service';

const HELD: Readonly<Record<string, string>> = {
  contact: 'Phone number, email address or link in the text',
  language: 'Possible insult or threat',
  many: 'This person wrote many reviews today',
  burst: 'Many reviews on this item within an hour',
  'new-account': 'The account is less than a week old',
  'hidden-before': 'Changed after it was held or hidden',
  reported: 'Hidden by a report until someone reads it',
  'young-seller': 'About a seller under 18: the stars show, the text waits',
};

const STATUS: Readonly<Record<ReviewStatus, { label: string; classes: string }>> = {
  published: { label: 'Published', classes: 'bg-emerald-50 text-emerald-800' },
  held: { label: 'Waiting for Zebron', classes: 'bg-amber-50 text-amber-800' },
  hidden: { label: 'Hidden', classes: 'bg-slate-100 text-slate-700' },
  rejected: { label: 'Not published', classes: 'bg-rose-50 text-rose-800' },
};

const isCourse = (review: ListedReview) => (review.type ?? 'course') === 'course';

/**
 * Reviews with what the course's team may do: answer, and hide for a reason.
 * Used by an organization's Reviews and feedback page and, with admin, by
 * Admin → Reviews (publish, remove contact details, reject, count again).
 * Nobody can change a review's words or stars.
 */
@Component({
  selector: 'app-review-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe, ReviewStarsComponent],
  template: `
    <ul class="m-0 grid list-none grid-cols-1 gap-3 p-0 lg:grid-cols-2">
      @for (review of reviews(); track review.id) {
        <li class="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4">
          <div class="flex flex-wrap items-center gap-2">
            <app-review-stars [value]="review.rating" />
            <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="status[review.status].classes">{{ status[review.status].label | t }}</span>
            @if (review.reports) {
              <span class="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-800">
                {{ (review.reports === 1 ? '1 report' : '{0} reports') | t: [review.reports] }}
              </span>
            }
            <span class="ml-auto text-xs text-slate-500">{{ dateOf(review.updatedAt) }}</span>
          </div>
          <a [routerLink]="itemLink(review)" fragment="reviews-place" class="mt-2 break-words text-sm font-semibold text-brand hover:underline">{{ review.itemTitle }}</a>
          @if (review.tags.length) {
            <p class="mt-1 text-xs text-slate-500">{{ tagsText(review) }}</p>
          }
          @if (review.text) {
            <p class="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-800 [overflow-wrap:anywhere]" [attr.lang]="review.language">{{ review.text }}</p>
          }
          <p class="mt-2 text-xs text-slate-600">
            <span class="font-semibold">{{ review.authorName }}</span> ·
            {{ evidence(review.type, review.evidence) | t }}@if (review.about) {<span>{{ ': {about}' | t: { about: review.about } }}</span>}
            @if (review.edited) { · {{ 'edited' | t }} }
          </p>

          @if (admin()) {
            @if (review.held) {
              <p class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{{ 'Held: {0}' | t: [heldText(review.held)] }}</p>
            }
            @if (review.reportReasons?.length) {
              <p class="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-900">{{ 'Reported: {0}' | t: [reasonsText(review, review.reportReasons!)] }}</p>
            }
          }
          @if (review.decision; as decision) {
            @if (decision.reason && review.status !== 'published') {
              <p class="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">{{ 'Reason: {0}' | t: [reasonsText(review, [decision.reason])] }} {{ decision.note }}</p>
            }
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

          @if (open()?.id === review.id && open()?.kind === 'reply') {
            <label class="mt-3 block text-sm font-semibold text-slate-800" [for]="'reply-' + review.id">{{ 'Your public reply' | t }}</label>
            <textarea
              #replyBox
              rows="3"
              class="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:text-sm"
              [id]="'reply-' + review.id"
              [maxLength]="limits.reply"
              [value]="review.reply?.text ?? ''"
            ></textarea>
            <p class="mt-1 text-xs text-slate-500">{{ 'Everyone who sees the review can read it. Leave it empty to remove your reply.' | t }}</p>
            <div class="mt-2 flex gap-2">
              <button type="button" class="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50" [disabled]="busy()" (click)="reply(review, replyBox.value)">{{ 'Publish reply' | t }}</button>
              <button type="button" class="h-10 rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-100" (click)="open.set(null)">{{ 'Cancel' | t }}</button>
            </div>
          } @else if (open()?.id === review.id) {
            <fieldset class="mt-3">
              <legend class="text-sm font-semibold text-slate-800">{{ 'Why? The author sees the reason.' | t }}</legend>
              @for (item of reasons; track item) {
                <label class="flex min-h-9 items-center gap-2 text-sm text-slate-700">
                  <input type="radio" class="h-4 w-4 accent-brand" [name]="'reason-' + review.id" [checked]="reason() === item" (change)="reason.set(item)" />
                  {{ reasonText(review.type, item) | t }}
                </label>
              }
            </fieldset>
            <p class="text-xs text-slate-500">{{ 'A low rating is not a reason to remove a review.' | t }}</p>
            <label class="mt-2 block text-sm text-slate-700" [for]="'decision-' + review.id">{{ 'Note to the author (optional)' | t }}</label>
            <input #noteBox type="text" class="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-base sm:text-sm" [id]="'decision-' + review.id" [maxLength]="limits.decisionNote" />
            <div class="mt-2 flex gap-2">
              <button
                type="button"
                class="h-10 rounded-lg bg-amber-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
                [disabled]="busy() || !reason()"
                (click)="decide(review, open()!.kind === 'reject' ? 'reject' : 'hide', noteBox.value)"
              >
                {{ (open()?.kind === 'reject' ? 'Do not publish' : 'Hide review') | t }}
              </button>
              <button type="button" class="h-10 rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-100" (click)="open.set(null)">{{ 'Cancel' | t }}</button>
            </div>
          } @else {
            <div class="mt-auto flex flex-wrap gap-2 pt-3">
              @if (review.status === 'published' && canReply(review)) {
                <button type="button" [class]="button" (click)="open.set({ id: review.id, kind: 'reply' })">
                  <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">reply</mat-icon>{{ (review.reply ? 'Edit reply' : 'Reply') | t }}
                </button>
              }
              @if (admin() ? review.status !== 'published' || !!review.reports || !!review.held : canHide(review) && review.status === 'hidden') {
                <button type="button" [class]="button" [disabled]="busy()" (click)="decide(review, 'publish', '')">
                  <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">check</mat-icon>{{ (review.held === 'young-seller' ? 'Publish the text' : review.status === 'published' ? 'Keep published' : 'Publish') | t }}
                </button>
              }
              @if (admin() && review.held === 'contact') {
                <button type="button" [class]="button" [disabled]="busy()" (click)="decide(review, 'clean', '')">{{ 'Publish without contact details' | t }}</button>
              }
              @if (admin() && review.status === 'held') {
                <button type="button" [class]="button" (click)="startDecision(review, 'reject')">{{ 'Do not publish' | t }}</button>
              }
              @if (review.status === 'published' && canHide(review)) {
                <button type="button" [class]="button" (click)="startDecision(review, 'hide')">
                  <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">visibility_off</mat-icon>{{ 'Hide' | t }}
                </button>
              }
              @if (admin()) {
                <button type="button" [class]="button" [disabled]="busy()" (click)="recount(review)" [title]="'Counts the published reviews again, if the stars look wrong' | t">{{ 'Count again' | t }}</button>
              }
            </div>
          }
          @if (errorFor() === review.id) {
            <p class="mt-2 text-sm text-rose-700" role="alert">{{ error()! | t }}</p>
          }
          @if (doneFor() === review.id) {
            <p class="mt-2 text-sm text-emerald-800" role="status">{{ done()! | t }}</p>
          }
        </li>
      }
    </ul>
  `,
})
export class ReviewCardsComponent {
  private readonly service = inject(SharedReviewsService);
  private readonly i18n = inject(I18nService);
  private readonly logger = inject(LoggerService);

  readonly reviews = input.required<ListedReview[]>();
  readonly admin = input(false);
  readonly changed = output<ListedReview>();

  protected readonly button =
    'inline-flex h-10 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';
  protected readonly status = STATUS;
  protected readonly limits = REVIEW_LIMITS;
  protected readonly reasons = REVIEW_REASON_KEYS;
  protected readonly open = signal<{ id: string; kind: 'reply' | 'hide' | 'reject' } | null>(null);
  protected readonly reason = signal<ReviewReason | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errorFor = signal<string | null>(null);
  protected readonly done = signal<string | null>(null);
  protected readonly doneFor = signal<string | null>(null);

  /** Zebron answers for its own courses; an organization's managers for theirs. Members answer on their own page. */
  protected canReply(review: ListedReview): boolean {
    return this.admin() ? isCourse(review) && !review.organizationId : true;
  }

  /** An organization may hide reviews among its members, never what buyers say in public. */
  protected canHide(review: ListedReview): boolean {
    return this.admin() || isCourse(review);
  }

  protected startDecision(review: ListedReview, kind: 'hide' | 'reject'): void {
    this.reason.set(null);
    this.open.set({ id: review.id, kind });
  }

  protected reply(review: ListedReview, text: string): Promise<void> {
    return this.run(review, async () => {
      const name = await this.service.reply(review.id, text.trim());
      this.changed.emit({ ...review, reply: text.trim() ? { text: text.trim(), name, beforeEdit: false } : null });
      return text.trim() ? 'Your reply is published.' : 'Your reply was removed.';
    });
  }

  protected decide(review: ListedReview, action: 'publish' | 'clean' | 'hide' | 'reject', note: string): Promise<void> {
    return this.run(review, async () => {
      const reason = action === 'hide' || action === 'reject' ? this.reason() : null;
      const { status, text } = await this.service.decide(review.id, action, reason, note);
      this.changed.emit({
        ...review,
        status,
        text,
        held: null,
        ...(this.admin() ? { reports: 0, reportReasons: [] } : {}),
        decision: { action, reason, note, side: this.admin() ? 'zebron' : 'organization' },
      });
      return status === 'published' ? 'The review is published.' : 'The review is not shown any more. Its author was told.';
    });
  }

  protected recount(review: ListedReview): Promise<void> {
    return this.run(review, async () => {
      await this.service.recount(review.id);
      return 'The reviews were counted again.';
    });
  }

  private async run(review: ListedReview, work: () => Promise<string>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.errorFor.set(null);
    this.doneFor.set(null);
    try {
      this.done.set(await work());
      this.doneFor.set(review.id);
      this.open.set(null);
    } catch (error) {
      this.logger.error('ReviewCards', 'Could not update the review.', error);
      this.error.set(reviewErrorMessage(error, 'The review could not be updated. Try again (ZPLT-REV-004).'));
      this.errorFor.set(review.id);
    } finally {
      this.busy.set(false);
    }
  }

  protected itemLink(review: ListedReview): string {
    if (review.type === 'service') return `/services/${review.itemId}`;
    if (review.type === 'market-seller') return review.slug ? `/market/company/${review.slug}` : `/market/seller/${review.itemId}`;
    return review.organizationId ? `/partner/org/${review.organizationId}/courses/${review.itemId}` : `/courses/${review.itemId}`;
  }

  protected heldText(held: string): string {
    return this.i18n.t(HELD[held] ?? held);
  }

  protected readonly reasonText = reasonText;
  protected readonly evidence = evidenceLabel;

  protected reasonsText(review: ListedReview, reasons: ReviewReason[]): string {
    return reasons.map((reason) => this.i18n.t(reasonText(review.type, reason))).join('; ');
  }

  protected tagsText(review: ListedReview): string {
    return review.tags.map((tag) => this.i18n.t(kindOf(review.type).tags[tag] ?? tag)).join(' · ');
  }

  protected dateOf(at: number | null): string {
    return at ? new Date(at).toLocaleDateString(this.i18n.language(), { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  }
}

/** Private feedback, without its author; "Handled" keeps the list short. */
@Component({
  selector: 'app-review-notes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <ul class="m-0 grid list-none grid-cols-1 gap-3 p-0 lg:grid-cols-2">
      @for (note of notes(); track note.id) {
        <li class="flex min-w-0 flex-col rounded-2xl border border-slate-200 p-4" [class]="note.done ? 'bg-slate-50' : 'bg-white'">
          <div class="flex items-start justify-between gap-2">
            <p class="min-w-0 break-words text-sm font-semibold text-slate-900">{{ note.itemTitle }}</p>
            <span class="shrink-0 text-xs text-slate-500">{{ dateOf(note.at) }}</span>
          </div>
          <p class="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-800 [overflow-wrap:anywhere]">{{ note.note }}</p>
          <div class="mt-auto flex items-center justify-between gap-2 pt-3">
            <span class="text-xs text-slate-500">
              @if (note.percent !== null) {
                {{ '{0}% of the lessons done' | t: [note.percent] }}
              }
            </span>
            <button
              type="button"
              class="h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              [attr.aria-pressed]="note.done"
              [disabled]="busy()"
              (click)="toggle(note)"
            >
              {{ (note.done ? 'Handled' : 'Mark as handled') | t }}
            </button>
          </div>
          @if (failed() === note.id) {
            <p class="mt-2 text-sm text-rose-700" role="alert">{{ 'The feedback could not be updated. Try again (ZPLT-REV-004).' | t }}</p>
          }
        </li>
      }
    </ul>
  `,
})
export class ReviewNotesComponent {
  private readonly service = inject(SharedReviewsService);
  private readonly i18n = inject(I18nService);
  private readonly logger = inject(LoggerService);

  readonly notes = input.required<ListedNote[]>();
  readonly changed = output<ListedNote>();
  protected readonly busy = signal(false);
  protected readonly failed = signal<string | null>(null);

  protected async toggle(note: ListedNote): Promise<void> {
    this.busy.set(true);
    this.failed.set(null);
    try {
      await this.service.noteDone(note, !note.done);
      this.changed.emit({ ...note, done: !note.done });
    } catch (error) {
      this.logger.error('ReviewNotes', 'Could not update the feedback.', error);
      this.failed.set(note.id);
    } finally {
      this.busy.set(false);
    }
  }

  protected dateOf(at: number | null): string {
    return at ? new Date(at).toLocaleDateString(this.i18n.language(), { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  }
}
