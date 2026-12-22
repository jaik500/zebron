import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  MatButtonModule,
} from '@angular/material/button';

import {
  MatIconModule,
} from '@angular/material/icon';

import {
  MatMenuModule,
} from '@angular/material/menu';

import {
  MatTooltipModule,
} from '@angular/material/tooltip';

import {
  CommunityComment,
} from '../../models/community-comment.model';

import {
  CommunityCommentStore,
} from '../../store/community-comment.store';

import {
  LoggerService,
} from '../../../../core/services/logger.service';


import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CommunityModerationService } from '../../services/community-moderation.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
// ================================================================
// COMPONENT
// ================================================================

@Component({
  selector: 'app-community-comment',

  // id="comment-{id}": profile Activity links open the post at this comment.
  host: {
    '[attr.id]': "'comment-' + comment().id",
    class: 'block scroll-mt-24',
  },

  standalone: true,

  imports: [
    TranslatePipe,
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTooltipModule, MatFormFieldModule, MatInputModule],

  changeDetection:
    ChangeDetectionStrategy.OnPush,

  template: `

    <!-- ==========================================================
         COMMENT CONTAINER
         ========================================================== -->

    <!-- Compact on every screen, tightest on phones. Replies sit below their
         comment's card (not inside it) behind a thin teal thread line, so on
         phones they use almost the full width. -->
    <div class="group relative">

      <!-- ========================================================
           DELETED COMMENT
           ======================================================== -->

      @if (isDeleted()) {

        <div
          class="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 sm:px-3 sm:py-2"
          role="status"
          [attr.aria-label]="(comment().status === 'hidden' ? 'Comment not available' : 'Deleted comment') | t"
        >

          <div
            class="flex items-center gap-1.5 text-xs italic text-gray-500"
          >

            <mat-icon
              class="!h-4 !w-4 !text-[16px]"
              aria-hidden="true"
            >
              delete_outline
            </mat-icon>

            <span>
              {{ (comment().status === 'hidden' ? 'This comment is not available.' : 'This comment was deleted.') | t }}
            </span>

          </div>

        </div>

      } @else {

        <!-- ======================================================
             ACTIVE COMMENT
             ====================================================== -->

        <!-- Replies: a light grey box without border or shadow. -->
        <div
          class="rounded-lg px-2.5 py-2 sm:px-3 sm:py-2.5"
          [class.border]="depth() === 0"
          [class.border-gray-200]="depth() === 0"
          [class.bg-white]="depth() === 0"
          [class.bg-gray-50]="depth() > 0"
        >

          <!-- ====================================================
               COMMENT HEADER
               ==================================================== -->

          <div
            class="flex items-center justify-between gap-2"
          >

            <div
              class="flex min-w-0 items-center gap-2"
            >

              <!-- Avatar -->

              <div
                class="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 sm:h-8 sm:w-8"
              >

                @if (comment().author.photoUrl) {

                  <img loading="lazy" decoding="async"
                    [src]="comment().author.photoUrl"
                    [alt]="comment().author.displayName"
                    class="h-full w-full object-cover"
                  />

                } @else {

                  <span
                    class="text-xs font-semibold text-slate-600"
                  >
                    {{ authorInitials() }}
                  </span>

                }

              </div>


              <!-- Author and date on one line -->

              <div
                class="flex min-w-0 items-baseline gap-1.5"
              >

                <span
                  class="truncate text-[13px] font-semibold text-gray-900 sm:text-sm"
                >
                  {{ comment().author.displayName }}
                </span>

                <span
                  class="shrink-0 whitespace-nowrap text-[11px] text-gray-500 sm:text-xs"
                >
                  {{ formattedDate() }}
                </span>

              </div>

            </div>


            <!-- ==================================================
                 COMMENT MENU
                 ================================================== -->

            @if (canDelete()) {

              <button
                mat-icon-button
                type="button"
                class="!-my-1 !-mr-1.5 !h-8 !w-8 !p-1"
                [matMenuTriggerFor]="commentMenu"
                [attr.aria-label]="'Comment actions' | t"
                [matTooltip]="'Comment actions' | t"
              >
                <mat-icon>
                  more_vert
                </mat-icon>
              </button>

              <mat-menu #commentMenu="matMenu">

                <button
                  mat-menu-item
                  type="button"
                  [disabled]="commentStore.deleting()"
                  (click)="deleteComment()"
                >

                  <mat-icon>
                    delete_outline
                  </mat-icon>

                  <span>
                    {{ 'Delete' | t }}
                  </span>

                </button>

              </mat-menu>

            }

          </div>


          <!-- ====================================================
               COMMENT CONTENT
               ==================================================== -->

          <div
            class="mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-gray-700 sm:mt-1.5 sm:leading-6"
          >
            {{ comment().content }}
          </div>


          <!-- ====================================================
               COMMENT ACTIONS
               ==================================================== -->

          <div
            class="-mb-1 -ml-2 mt-0.5 flex items-center"
          >

            <!-- Reaction -->

            <button
              mat-button
              type="button"
              class="zb-comment-action !min-w-0"
              [class.!text-brand]="hasCurrentUserReaction()"
              [disabled]="commentStore.deleting()"
              (click)="onReactionClick()"
              [attr.aria-pressed]="hasCurrentUserReaction()"
              [attr.aria-label]="
                (hasCurrentUserReaction()
                  ? 'Remove like'
                  : 'Like comment') | t"
              [matTooltip]="'Like' | t"
            >

              <mat-icon
                class="!mr-1"
              >
                {{
                  hasCurrentUserReaction()
                    ? 'thumb_up'
                    : 'thumb_up_off_alt'
                }}
              </mat-icon>

              <span>
                {{ 'Like' | t }}
              </span>

              @if (reactionCount() > 0) {

                <span
                  class="ml-1 text-xs"
                >
                  {{ reactionCount() }}
                </span>

              }

            </button>


            <!-- Reply -->

            @if (canReply()) {

              <button
                mat-button
                type="button"
                class="zb-comment-action !min-w-0"
                (click)="startReply()"
                [attr.aria-label]="'Reply to comment' | t"
                [matTooltip]="'Reply' | t"
              >

                <mat-icon
                  class="!mr-1"
                >
                  reply
                </mat-icon>

                <span>
                  {{ 'Reply' | t }}
                </span>

              </button>

            }

          </div>


          <!-- ====================================================
               REPLY COMPOSER
               ==================================================== -->

          @if (replying()) {

            <!-- ==================================================
                 REPLY COMPOSER
                 ================================================== -->

            <div
              class="reply-composer mt-1.5 rounded-lg border border-gray-200 bg-white p-2 sm:p-3"
            >

              <div
                class="flex items-start gap-2"
              >

                <!-- ==================================================
                     REPLY AVATAR (hidden on phones to leave the width to the text)
                     ================================================== -->

                <div
                  class="hidden h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 sm:flex"
                >

                  @if (comment().author.photoUrl) {

                    <img loading="lazy" decoding="async"
                      [src]="comment().author.photoUrl"
                      [alt]="comment().author.displayName"
                      class="h-full w-full object-cover"
                    />

                  } @else {

                    <span
                      class="text-sm font-semibold text-slate-600"
                    >
                      {{ authorInitials() }}
                    </span>

                  }

                </div>


                <!-- ==================================================
                     REPLY CONTENT
                     ================================================== -->

                <div
                  class="min-w-0 flex-1"
                >

                  <!-- Reply heading -->

                  <div
                    class="mb-1.5 truncate text-xs font-semibold text-gray-900"
                  >
                    {{ 'Reply to {0}' | t: [comment().author.displayName] }}
                  </div>


                  <!-- Reply textarea -->

                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="zb-field zb-field--flush">
                    <textarea
                      matInput
                      rows="2"
                      maxlength="2000"
                      [placeholder]="'Write a reply...' | t"
                      [value]="replyContent()"
                      [disabled]="commentStore.saving()"
                      [attr.aria-label]="'Write a reply' | t"
                      (input)="onReplyInput($event)"
                      (keydown)="onReplyKeydown($event)"
                    ></textarea>
                  </mat-form-field>


                  <!-- Actions -->

                  <div
                    class="mt-1.5 flex items-center justify-end gap-1.5"
                  >

                    <button
                      mat-button
                      type="button"
                      class="zb-comment-action !rounded-full !px-3"
                      [disabled]="commentStore.saving()"
                      (click)="cancelReply()"
                    >
                      {{ 'Cancel' | t }}
                    </button>


                    <button
                      mat-flat-button
                      type="button"
                      class="zb-comment-action !rounded-full !px-4"
                      [disabled]="
                        !canSubmitReply() ||
                        commentStore.saving()
                      "
                      (click)="submitReply()"
                    >

                      @if (commentStore.saving()) {

                        <mat-icon>
                          hourglass_empty
                        </mat-icon>

                      } @else {

                        <mat-icon>
                          send
                        </mat-icon>

                      }

                      {{ 'Reply' | t }}

                    </button>

                  </div>

                </div>

              </div>

            </div>

          }

        </div>

      }

      <!-- ========================================================
           REPLIES (of active and deleted comments): below the card,
           a 2px teal thread line with a small indent.
           ======================================================== -->

      @if (replies().length > 0) {

        <div
          class="mt-1.5 space-y-1.5 border-l-2 border-brand/20 pl-1.5 sm:mt-2 sm:space-y-2 sm:pl-3"
        >

          @for (
            reply of replies();
            track reply.id
          ) {

            <app-community-comment
              [comment]="reply"
              [depth]="depth() + 1"
              (replyCreated)="replyCreated.emit($event)"
              (react)="react.emit($event)"
              (commentDeleted)="commentDeleted.emit($event)"
            />

          }

        </div>

      }

    </div>
  `,

  styles: [`

    :host {
      display: block;
    }

    /* Like, Reply, Cancel and the reply's send button: short and small. */
    .zb-comment-action {
      height: 30px;
      padding-inline: 8px;
      font-size: 12px;
      --mat-button-text-container-height: 30px;
      --mat-button-filled-container-height: 30px;
    }
    .zb-comment-action .mat-icon {
      height: 16px;
      width: 16px;
      font-size: 16px;
    }

    .reply-composer textarea {
      box-sizing: border-box;
      display: block;
      width: 100%;
      min-height: 56px;
      font: inherit;
      appearance: none;
      -webkit-appearance: none;
    }

    .reply-composer textarea:focus {
      outline: none;
    }

  `],
})
export class CommunityCommentComponent {

  // ==============================================================
  // DEPENDENCIES
  // ==============================================================

  readonly commentStore =
    inject(CommunityCommentStore);

  private readonly logger =
    inject(LoggerService);


  /** Moderators (platform admins; organization managers+) remove comments. */
  private readonly moderation =
    inject(CommunityModerationService);


  // ==============================================================
  // INPUTS
  // ==============================================================

  readonly comment =
    input.required<CommunityComment>();

  readonly depth =
    input<number>(0);


  // ==============================================================
  // OUTPUTS
  // ==============================================================

 readonly replyCreated = output<string>();
readonly react = output<CommunityComment>();
readonly commentDeleted = output<string>();


  // ==============================================================
  // LOCAL STATE
  // ==============================================================

  readonly replying =
    signal(false);

  readonly replyContent =
    signal('');


  // ==============================================================
  // COMPUTED STATE
  // ==============================================================

  readonly replies =
    computed(() =>
      this.commentStore.getReplies(
        this.comment().id,
      ),
    );


  readonly isDeleted =
    computed(() =>
      ['deleted', 'hidden'].includes(this.comment().status),
    );


  readonly canReply =
    computed(() =>
      !this.isDeleted(),
    );


  readonly canDelete =
    computed(() => {

      const comment =
        this.comment();

      const user =
        this.commentStore.currentUser();

      if (
        this.isDeleted() ||
        !user
      ) {
        return false;
      }

      return (
        comment.authorId ===
        user.id ||
        this.moderation.canModerate()
      );
    });


  readonly hasCurrentUserReaction =
    computed(() =>
      !!this.comment()
        .currentUserReaction,
    );


  readonly reactionCount =
    computed(() => {

      const counts =
        this.comment()
          .reactionCounts ?? {};

      return Object.values(
        counts,
      ).reduce(
        (total, count) =>
          total + (
            typeof count === 'number'
              ? count
              : 0
          ),
        0,
      );
    });


  readonly authorInitials =
    computed(() => {

      const name =
        this.comment()
          .author
          ?.displayName
          ?.trim();

      if (!name) {
        return 'Z';
      }

      const parts =
        name
          .split(/\s+/)
          .filter(Boolean);

      if (parts.length === 1) {
        return parts[0]
          .substring(0, 2)
          .toUpperCase();
      }

      return (
        parts[0][0] +
        parts[parts.length - 1][0]
      ).toUpperCase();
    });


  readonly formattedDate =
    computed(() =>
      this.formatDate(
        this.comment().createdAt,
      ),
    );


  // ==============================================================
  // REPLY INPUT
  // ==============================================================

  onReplyInput(
    event: Event,
  ): void {

    const target =
      event.target as HTMLTextAreaElement;

    this.replyContent.set(
      target.value,
    );
  }


  // ==============================================================
  // REPLY KEYBOARD HANDLING
  // ==============================================================

  onReplyKeydown(
    event: KeyboardEvent,
  ): void {

    if (
      (event.ctrlKey ||
        event.metaKey) &&
      event.key === 'Enter'
    ) {

      event.preventDefault();

      void this.submitReply();
    }
  }


  // ==============================================================
  // START REPLY
  // ==============================================================

  startReply(): void {

    if (this.isDeleted()) {
      return;
    }

    this.replying.set(true);

    this.replyContent.set('');
  }


  // ==============================================================
  // CANCEL REPLY
  // ==============================================================

  cancelReply(): void {

    this.replying.set(false);

    this.replyContent.set('');
  }


  // ==============================================================
  // REPLY VALIDATION
  // ==============================================================

  canSubmitReply(): boolean {

    if (this.isDeleted()) {
      return false;
    }

    const content =
      this.replyContent().trim();

    return (
      content.length > 0 &&
      content.length <= 2000
    );
  }


  // ==============================================================
  // SUBMIT REPLY
  // ==============================================================

  async submitReply(): Promise<void> {

    if (
      !this.canSubmitReply() ||
      this.commentStore.saving()
    ) {
      return;
    }

    const comment =
      this.comment();

    const content =
      this.replyContent().trim();


    try {

      const replyId =
  await this.commentStore.addReply(
    comment.postId,
    comment.id,
    content,
  );

if (!replyId) {
  return;
}

this.logger.info(
  'CommunityCommentComponent',
  'Community comment reply created.',
  {
    postId: comment.postId,
    parentCommentId: comment.id,
    replyId,
  },
);

this.replying.set(false);
this.replyContent.set('');

/*
 * The store returns the newly-created reply ID.
 * Emit that ID directly so the parent component
 * can synchronize its state.
 */
this.replyCreated.emit(replyId);

    } catch (error) {

      this.logger.error(
        'CommunityCommentComponent',
        'Failed to create community comment reply.',
        {
          postId:
            comment.postId,

          parentCommentId:
            comment.id,

          error:
            error instanceof Error
              ? error.message
              : String(error),
        },
      );

    }
  }


  // ==============================================================
  // REACTION
  // ==============================================================

 async onReactionClick(): Promise<void> {
  const comment = this.comment();

  if (
    this.isDeleted() ||
    !comment.postId ||
    !comment.id
  ) {
    return;
  }

  try {
    await this.commentStore.reactToComment(
      comment.postId,
      comment.id,
      'like',
    );

    this.logger.info(
      'CommunityCommentComponent',
      'Community comment reaction updated.',
      {
        postId: comment.postId,
        commentId: comment.id,
      },
    );
  } catch (error) {
    this.logger.error(
      'CommunityCommentComponent',
      'Failed to update community comment reaction.',
      {
        postId: comment.postId,
        commentId: comment.id,
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
    );
  }
}


  // ==============================================================
  // DELETE COMMENT
  // ==============================================================

  async deleteComment(): Promise<void> {

    const comment =
      this.comment();


    if (
      this.isDeleted() ||
      !this.canDelete()
    ) {
      return;
    }


    try {

      const success =
        await this.commentStore
          .deleteComment(
            comment.postId,
            comment.id,
          );


      if (!success) {
        return;
      }


      this.logger.info(
        'CommunityCommentComponent',
        'Community comment soft-deleted.',
        {
          postId:
            comment.postId,

          commentId:
            comment.id,

          authorId:
            comment.authorId,
        },
      );


      /*
       * Emit the original comment identity so
       * the parent component can synchronize
       * any additional state.
       */
    this.commentDeleted.emit(comment.id);

    } catch (error) {

      this.logger.error(
        'CommunityCommentComponent',
        'Failed to delete community comment.',
        {
          postId:
            comment.postId,

          commentId:
            comment.id,

          error:
            error instanceof Error
              ? error.message
              : String(error),
        },
      );

    }
  }


  // ==============================================================
  // DATE FORMATTER
  // ==============================================================

  private formatDate(
    value:
      CommunityComment['createdAt'],
  ): string {

    if (!value) {
      return '';
    }


    try {

      const date =
        value.toDate();


      return new Intl.DateTimeFormat(
        undefined,
        {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        },
      ).format(date);

    } catch {

      return '';
    }
  }
}