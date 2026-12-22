import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';

import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CommunityCommentComponent } from '../../components/community-comment/community-comment.component';

import { CommunityComment } from '../../models/community-comment.model';
import { CommunityPost } from '../../models/community-post.model';
import { CommunityReactionType } from '../../models/community-reaction.model';

import { CommunityCommentStore } from '../../store/community-comment.store';
import { CommunityPostStore } from '../../store/community-post.store';
import { CommunityStore } from '../../store/community.store';

import { AuthService } from '../../../../core/services/auth.service';
import { LoggerService } from '../../../../core/services/logger.service';
import { ShareService } from '../../../../core/services/share.service';
import { PageTitleService } from '../../../../core/services/page-title.service';
import { CommunityPostViewService } from '../../services/community-post-view.service';
import { CommunityPostActionsService } from '../../services/community-post-actions.service';
import { CommunityPostService } from '../../services/community-post.service';
import { CommunityPostDialogMode } from '../../components/community-post-dialog/community-post-dialog.component';
import { PollCardComponent } from '../../../../shared/polls/poll-card.component';
import { PostImagesComponent } from '../../components/post-attachments/post-images.component';
import { PostResourceCardComponent } from '../../components/post-attachments/post-resource-card.component';

import { FormattedTextComponent } from '../../../../shared/text-format/formatted-text.component';
import { postExcerpt } from '../../post-text';
import { PostBigTextComponent } from '../../components/post-attachments/post-big-text.component';
import { bigTextStyle } from '../../components/post-attachments/big-text-styles';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
@Component({
  selector: 'app-community-post-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,

  imports: [
    FormsModule,
    RouterLink,

    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatTooltipModule,

    CommunityCommentComponent,
    PostBigTextComponent,
    FormattedTextComponent,
    PollCardComponent,
    PostImagesComponent,
    PostResourceCardComponent, TranslatePipe,
  ],

  template: `
    <!-- ============================================================
         PAGE
         ============================================================ -->

    <main
      class="
        min-h-screen
        bg-slate-50
        px-4
        py-4
        pt-17
        sm:px-6
        lg:px-8
      "
    >
      <div
        class="
          mx-auto
          w-full
          max-w-4xl
        "
      >
        <!-- ========================================================
             LOADING STATE
             ======================================================== -->

        @if (store.loading()) {
          <mat-card appearance="outlined" class="overflow-hidden rounded-2xl">
            <div
              class="
                flex
                min-h-[320px]
                flex-col
                items-center
                justify-center
                gap-3
              "
            >
              <mat-spinner diameter="42" />

              <p class="text-sm text-slate-500">{{ 'Loading community post…' | t }}</p>
            </div>
          </mat-card>
        }

        <!-- ========================================================
             ERROR STATE
             ======================================================== -->

        @else if (store.error()) {
          <mat-card appearance="outlined" class="overflow-hidden rounded-2xl">
            <div
              class="
                flex
                min-h-[320px]
                flex-col
                items-center
                justify-center
                px-6
                py-14
                text-center
              "
            >
              <div
                class="
                  mb-4
                  flex
                  h-14
                  w-14
                  items-center
                  justify-center
                  rounded-full
                  bg-red-50
                  text-red-600
                "
              >
                <mat-icon>error_outline</mat-icon>
              </div>

              <h1
                class="
                  text-xl
                  font-semibold
                  text-slate-900
                "
              >
                {{ 'Unable to load post' | t }}
              </h1>

              <p
                class="
                  mt-2
                  max-w-md
                  text-sm
                  leading-6
                  text-slate-600
                "
              >
                {{ store.error() }}
              </p>

              <button mat-flat-button type="button" class="mt-6" (click)="reloadPost()">
                <mat-icon>refresh</mat-icon>
                {{ 'Try Again' | t }}
              </button>
            </div>
          </mat-card>
        }

        <!-- ========================================================
             POST
             ======================================================== -->

        @else if (store.post(); as post) {
          @if (post.status === 'hidden') {
            <p class="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
              {{ 'This post is hidden from the Community. Only moderators and the author can see it.' | t }}
            </p>
          }
          <mat-card
            appearance="outlined"
            class="
              overflow-hidden
              rounded-2xl
            "
          >
            <!-- ====================================================
                 POST HEADER
                 ==================================================== -->

            <div
              class="
                bg-brand-end
                px-4
                py-2
                sm:px-6
                sm:py-2
              "
            >
              <!-- Back / Actions -->

              <div
                class="
                  mb-2
                  flex
                  items-center
                  justify-between
                  gap-3
                  text-white
                "
              >

                <!-- Author -->

              <div
                class="
                  flex
                  items-center
                  gap-2.5
                "
              >
                <!-- Avatar -->

                @if (post.author.photoUrl) {
                  <img
                    [src]="post.author.photoUrl"
                    [alt]="post.author.displayName"
                    class="
                      h-9
                      w-9
                      shrink-0
                      rounded-full
                      object-cover
                      ring-2
                      ring-white/40
                    "
                  />
                } @else {
                  <div
                    class="
                      flex
                      h-9
                      w-9
                      shrink-0
                      items-center
                      justify-center
                      rounded-full
                      bg-black/20
                      text-sm
                      font-semibold
                      text-white
                      ring-2
                      ring-white/30
                    "
                  >
                    {{ getInitials(post.author.displayName) }}
                  </div>
                }

                <!-- Author Information -->

                <div class="min-w-0">
                  <div
                    class="
                      truncate
                      text-md
                      font-semibold
                      text-white
                    "
                  >
                    {{ post.author.displayName }}
                  </div>

                  <div
                    class="
                      mt-0.5
                      text-xs
                      text-white
                    "
                  >
                    {{ formatDate(post.createdAt) }}
                  </div>
                </div>
              </div>

                <!-- Back -->

                <a
                  mat-button
                  [routerLink]="communityHomeRoute"
                  class="zb-back-nav 
                    !min-w-0
                    !px-2
                    !text-white
                    hover:!bg-always-white/10
                  "
                >
                  <mat-icon class="!text-white"> arrow_back </mat-icon>

                  <span class="text-sm font-medium"> {{ 'Back to Community' | t }} </span>
                </a>

                <!-- Post Menu -->

                <button
                  mat-icon-button
                  type="button"
                  [attr.aria-label]="'Post options' | t"
                  [matTooltip]="'Post options' | t"
                  [matMenuTriggerFor]="postMenu"
                  class="!text-white"
                >
                  <mat-icon class="!text-white"> more_vert </mat-icon>
                </button>

                <mat-menu #postMenu="matMenu">
                  <!-- Save -->

                  <button mat-menu-item type="button" (click)="toggleBookmark(post)">
                    <mat-icon>
                      {{ post.bookmarkedByCurrentUser ? 'bookmark' : 'bookmark_border' }}
                    </mat-icon>

                    <span>
                      {{ (post.bookmarkedByCurrentUser ? 'Remove saved post' : 'Save post') | t }}
                    </span>
                  </button>

                  <!-- Share -->

                  <button mat-menu-item type="button" (click)="sharePost(post)">
                    <mat-icon>share</mat-icon>

                    <span> {{ 'Share post' | t }} </span>
                  </button>

                  @if (isAuthor(post)) {
                    <button mat-menu-item type="button" (click)="runPostAction('edit', post)">
                      <mat-icon>edit</mat-icon>
                      <span> {{ 'Edit post' | t }} </span>
                    </button>

                    <button mat-menu-item type="button" (click)="runPostAction('delete', post)">
                      <mat-icon>delete</mat-icon>
                      <span> {{ 'Delete post' | t }} </span>
                    </button>
                  } @else {
                    <!-- Report -->
                    <button mat-menu-item type="button" (click)="runPostAction('report', post)">
                      <mat-icon>flag</mat-icon>
                      <span> {{ 'Report post' | t }} </span>
                    </button>
                  }

                  @if (canModerate()) {
                    @if (post.status === 'hidden') {
                      <button mat-menu-item type="button" (click)="restorePost(post)">
                        <mat-icon>visibility</mat-icon>
                        <span> {{ 'Restore post' | t }} </span>
                      </button>
                    } @else {
                      <button mat-menu-item type="button" (click)="runPostAction('hide', post)">
                        <mat-icon>visibility_off</mat-icon>
                        <span> {{ 'Hide post' | t }} </span>
                      </button>
                    }

                    <button mat-menu-item type="button" (click)="runPostAction('remove', post)">
                      <mat-icon>block</mat-icon>
                      <span> {{ 'Remove post' | t }} </span>
                    </button>
                  }
                </mat-menu>
              </div>

            
            </div>

            <!-- ====================================================
                 POST CONTENT
                 ==================================================== -->

            <div
              class="
                px-5
                pb-5
                pt-5
                sm:px-7
                sm:pb-4
              "
            >
              <!-- Topic -->

              @if (post.topicName) {
                <button
                  type="button"
                  class="
                    mb-4
                    inline-flex
                    items-center
                    rounded-full
                    bg-brand/10
                    px-3
                    py-1
                    text-xs
                    font-medium
                    text-brand-dark
                    transition
                    hover:bg-brand/20
                  "
                  (click)="selectTopic(post.topicId)"
                >
                  <mat-icon
                    class="
                      mr-1
                      !h-4
                      !w-4
                      !text-base
                    "
                  >
                    forum
                  </mat-icon>

                  {{ post.topicName }}
                </button>
              }

              <!-- Title -->

              <h1
                class="
                  text-2xl
                  font-bold
                  leading-tight
                  tracking-tight
                  text-slate-900
                "
              >
                {{ post.title }}
              </h1>

              <!-- Body -->

              @if (isBigText(post)) {
                <app-post-big-text
                  class="mt-4 block"
                  [text]="post.content"
                  [styleKey]="post.textStyle"
                  [formatted]="post.formatted"
                />
              } @else if (post.formatted) {
                <app-formatted-text
                  class="mt-4 text-base leading-7 text-slate-700"
                  [text]="post.content"
                  [underline]="true"
                />
              } @else {
                <div
                  class="
                    mt-4
                    whitespace-pre-wrap
                    text-base
                    leading-7
                    text-slate-700
                  "
                >
                  {{ post.content }}
                </div>
              }

              <!-- Photos and shared resource -->

              @if (post.images?.length) {
                <div class="mt-5">
                  <app-post-images [images]="post.images!" />
                </div>
              }

              @if (post.resource; as resource) {
                <div class="mt-4">
                  <app-post-resource-card [resource]="resource" />
                </div>
              }

              <!-- Poll -->

              @if (post.pollId) {
                <div class="mt-5">
                  <app-poll-card
                    [pollId]="post.pollId"
                    [canManage]="isAuthor(post) || canModerate()"
                  />
                </div>
              }

              <!-- Tags -->

              @if (post.tags?.length) {
                <div
                  class="
                    mt-5
                    flex
                    flex-wrap
                    gap-2
                  "
                >
                  @for (tag of post.tags; track tag) {
                    <span
                      class="
                        rounded-full
                        bg-slate-100
                        px-3
                        py-1
                        text-xs
                        font-medium
                        text-slate-600
                      "
                    >
                      #{{ normalizeTag(tag) }}
                    </span>
                  }
                </div>
              }
            </div>

            <!-- ====================================================
                 ENGAGEMENT BAR
                 ==================================================== -->

            <div
              class="
                flex
                flex-wrap
                items-center
                gap-2
                border-t
                border-slate-200
                px-5
                py-1
                sm:px-7
              "
            >
              <!-- Reaction -->

              <button
                mat-button
                type="button"
                [class.!text-brand]="!!post.currentUserReaction"
                (click)="reactToPost(post.id)"
              >
                <mat-icon>
                  {{ post.currentUserReaction ? 'thumb_up' : 'thumb_up_off_alt' }}
                </mat-icon>

                <span>
                  {{ totalReactionCount(post) }}
                </span>
              </button>

              <!-- Comments -->

              <button mat-button type="button" (click)="scrollToComments()">
                <mat-icon> comment </mat-icon>

                <span>
                  {{ post.commentCount || 0 }}
                </span>
              </button>

              <!-- Share -->

              <button mat-button type="button" (click)="sharePost(post)">
                <mat-icon> share </mat-icon>

                <span> {{ 'Share' | t }} </span>
              </button>

              <!-- Views -->

              <div
                class="
                  ml-auto
                  flex
                  items-center
                  gap-1
                  px-2
                  text-sm
                  text-slate-500
                "
                [matTooltip]="'Views' | t"
              >
                <mat-icon
                  class="
                    !h-5
                    !w-5
                    !text-[20px]
                  "
                >
                  visibility
                </mat-icon>

                <span>
                  {{ post.viewCount || 0 }}
                </span>
              </div>
            </div>
          </mat-card>

          <!-- ======================================================
               COMMENTS
               ====================================================== -->

          <section id="community-comments" class="mt-6">
            <mat-card
              appearance="outlined"
              class="
                overflow-hidden
                rounded-2xl
              "
            >
              <!-- Comments Header -->

              <div
                class="
                  flex
                  items-center
                  justify-between
                  gap-4
                  border-b
                  border-slate-200
                  px-3
                  py-2.5
                  sm:px-7
                  sm:py-4
                "
              >
                <div>
                  <h2
                    class="
                      text-base
                      font-semibold
                      text-slate-900
                      sm:text-lg
                    "
                  >
                    {{ 'Comments' | t }}
                  </h2>

                  <p
                    class="
                      mt-0.5
                      hidden
                      text-sm
                      text-slate-500
                      sm:block
                    "
                  >
                    {{ 'Join the conversation.' | t }}
                  </p>
                </div>

                @if (commentStore.commentCount() > 0) {
                  <span
                    class="
                      rounded-full
                      bg-slate-100
                      px-3
                      py-1
                      text-xs
                      font-medium
                      text-slate-600
                    "
                  >
                    {{ commentStore.commentCount() }}
                  </span>
                }
              </div>

              <!-- ==================================================
                   COMMENT COMPOSER
                   ================================================== -->

              <div
                class="
                  border-b
                  border-slate-200
                  bg-slate-50
                  px-3
                  py-3
                  sm:px-7
                  sm:py-5
                "
              >
                <!-- Compact: two lines on phones, taller from sm up. -->
                <mat-form-field appearance="outline" class="w-full" floatLabel="always" subscriptSizing="dynamic">
                  <mat-label> {{ 'Add a comment' | t }} </mat-label>

                  <textarea
                    matInput
                    rows="2"
                    maxlength="2000"
                    class="sm:!min-h-20"
                    [(ngModel)]="commentText"
                    [placeholder]="'Share your thoughts...' | t"
                  ></textarea>

                  <mat-hint align="end"> {{ commentText.length }}/2000 </mat-hint>
                </mat-form-field>

                <!-- Comment Error -->

                @if (commentStore.error()) {
                  <div
                    class="
                      mt-2
                      flex
                      items-start
                      gap-2
                      rounded-lg
                      bg-red-50
                      px-3
                      py-2
                      text-sm
                      text-red-700
                    "
                  >
                    <mat-icon
                      class="
                        !h-5
                        !w-5
                        !text-[20px]
                      "
                    >
                      error_outline
                    </mat-icon>

                    <span>
                      {{ commentStore.error() }}
                    </span>
                  </div>
                }

                <!-- Submit -->

                <div class="mt-2 flex justify-end">
                  @if (commentStore.saving()) {
                    <button mat-flat-button type="button" class="max-sm:!h-9 max-sm:!text-sm" disabled>
                      <mat-spinner diameter="18" class="mr-2" />

                      {{ 'Posting…' | t }}
                    </button>
                  } @else {
                    <button
                      mat-flat-button
                      type="button"
                      class="max-sm:!h-9 max-sm:!text-sm"
                      [disabled]="!canSubmitComment()"
                      (click)="addComment()"
                    >
                      <mat-icon> send </mat-icon>

                      {{ 'Post Comment' | t }}
                    </button>
                  }
                </div>
              </div>

              <!-- ==================================================
                   COMMENT LOADING
                   ================================================== -->

              @if (commentStore.loading()) {
                <div
                  class="
                    flex
                    items-center
                    justify-center
                    px-6
                    py-12
                  "
                >
                  <mat-spinner diameter="36" />
                </div>
              }

              <!-- ==================================================
                   COMMENT ERROR
                   ================================================== -->

              @else if (commentStore.error() && commentStore.isEmpty()) {
                <div
                  class="
                    px-6
                    py-10
                    text-center
                  "
                >
                  <mat-icon
                    class="
                      !h-10
                      !w-10
                      !text-[40px]
                      text-red-500
                    "
                  >
                    error_outline
                  </mat-icon>

                  <p
                    class="
                      mt-3
                      text-sm
                      text-slate-600
                    "
                  >
                    {{ 'Unable to load comments.' | t }}
                  </p>

                  <button mat-stroked-button type="button" class="mt-4" (click)="reloadComments()">
                    <mat-icon> refresh </mat-icon>

                    {{ 'Try Again' | t }}
                  </button>
                </div>
              }

              <!-- ==================================================
                   EMPTY COMMENTS
                   ================================================== -->

              @else if (commentStore.isEmpty()) {
                <div
                  class="
                    px-6
                    py-12
                    text-center
                  "
                >
                  <div
                    class="
                      mx-auto
                      flex
                      h-12
                      w-12
                      items-center
                      justify-center
                      rounded-full
                      bg-slate-100
                      text-slate-500
                    "
                  >
                    <mat-icon> forum </mat-icon>
                  </div>

                  <h3
                    class="
                      mt-4
                      text-base
                      font-semibold
                      text-slate-900
                    "
                  >
                    {{ 'No comments yet' | t }}
                  </h3>

                  <p
                    class="
                      mx-auto
                      mt-1
                      max-w-sm
                      text-sm
                      leading-6
                      text-slate-500
                    "
                  >
                    {{ 'Be the first person to join the conversation.' | t }}
                  </p>
                </div>
              }

              <!-- ==================================================
                   COMMENTS LIST
                   ================================================== -->

              @else {
                <div
                  class="
                    divide-y
                    divide-slate-100
                  "
                >
                  @for (comment of commentStore.topLevelComments(); track comment.id) {
                    <div
                      class="
                        px-2
                        py-2.5
                        sm:px-7
                        sm:py-4
                      "
                    >
                      <app-community-comment
                        [comment]="comment"
                        [depth]="0"
                        (commentDeleted)="onCommentDeleted($event)"
                        (replyCreated)="onReplyCreated($event)"
                      />
                    </div>
                  }
                </div>
              }
            </mat-card>
          </section>
        }
      </div>
    </main>
  `,

  styles: [
    `
      :host {
        display: block;
      }

      /*
       * Keep Material progress spinners aligned with
       * text when they appear inside buttons.
       */
      mat-spinner {
        display: inline-block;
        vertical-align: middle;
      }
    `,
  ],
})
export class CommunityPostDetailComponent implements OnInit, OnDestroy {
  /** Short posts with a big text style (and no photos) show as large text. */
  protected isBigText(post: CommunityPost): boolean {
    return !!bigTextStyle(post.textStyle, post.content, !!post.images?.length);
  }

  // ==============================================================
  // DEPENDENCIES
  // ==============================================================

  readonly store = inject(CommunityPostStore);

  readonly commentStore = inject(CommunityCommentStore);

  readonly communityStore = inject(CommunityStore);

  private readonly route = inject(ActivatedRoute);

  private readonly router = inject(Router);

  private readonly authService = inject(AuthService);

  private readonly logger = inject(LoggerService);

  private readonly shareService = inject(ShareService);

  readonly pageTitleService = inject(PageTitleService);

  private readonly postViewService = inject(CommunityPostViewService);

  private readonly postActions = inject(CommunityPostActionsService);

  private readonly postService = inject(CommunityPostService);

  // ==============================================================
  // STATE
  // ==============================================================

  postId = '';

  commentText = '';

  // ==============================================================
  // LIFECYCLE
  // ==============================================================

  ngOnInit(): void {
    this.postId = this.route.snapshot.paramMap.get('postId')?.trim() ?? '';

    if (!this.postId) {
      this.logger.warn(
        'CommunityPostDetailComponent',
        'Community post detail opened without a post ID.',
      );

      return;
    }

    /*
     * Load the post first so that the detail page is
     * available before processing the comments fragment.
     */
    void this.loadPostAndHandleFragment();

    /*
     * Comments load independently from the post.
     */
    void this.commentStore.loadComments(this.postId);
  }

  ngOnDestroy(): void {
    /*
     * Clear both stores when leaving the page so
     * stale post/comment state cannot appear when
     * another post is opened.
     */
    this.commentStore.clear();
    this.store.clear();
  }

  constructor() {
    this.pageTitleService.setTitle('RondConnect');
  }

  // ==============================================================
  // POST
  // ==============================================================

  private async loadPostAndHandleFragment(): Promise<void> {
    if (!this.postId) {
      return;
    }

    try {
      // Opened from the feed: its copy shows at once while the post is read.
      const fromFeed = this.communityStore.posts().find((post) => post.id === this.postId);
      await this.store.loadPost(this.postId, fromFeed);
      // A Cloud Function call (can take seconds when cold): never waited for.
      void this.recordPostView();

      /*
       * The feed navigates to:
       *
       * /community/post/{postId}#community-comments
       *
       * Wait until Angular has rendered the
       * comments section before scrolling.
       */
      if (this.route.snapshot.fragment === 'community-comments') {
        setTimeout(() => {
          this.scrollToComments();
        });
      }

      // /community/post/{postId}#comment-{commentId}: a profile's Activity.
      const fragment = this.route.snapshot.fragment ?? '';
      if (/^comment-[A-Za-z0-9_-]+$/.test(fragment)) {
        this.scrollToComment(fragment);
      }
    } catch (error) {
      this.logger.error('CommunityPostDetailComponent', 'Failed to load community post.', {
        postId: this.postId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Comments load after the post: look for the comment for a few seconds,
   * then scroll to it and highlight it briefly. If it isn't there (hidden,
   * deleted, or a reply not shown), go to the comments section instead.
   */
  private scrollToComment(elementId: string, tries = 0): void {
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('ring-2', 'ring-brand/40', 'rounded-xl', 'bg-brand-faint');
      setTimeout(() => element.classList.remove('ring-2', 'ring-brand/40', 'bg-brand-faint'), 2500);
      return;
    }
    if (tries < 25) {
      setTimeout(() => this.scrollToComment(elementId, tries + 1), 200);
    } else {
      this.scrollToComments();
    }
  }

  // ==============================================================
  // AUTHOR AND MODERATOR ACTIONS
  // ==============================================================

  isAuthor(post: CommunityPost): boolean {
    return this.postActions.isAuthor(post);
  }

  canModerate(): boolean {
    return this.postActions.canModerate();
  }

  async runPostAction(mode: CommunityPostDialogMode, post: CommunityPost): Promise<void> {
    const outcome = await this.postActions.run(mode, post);

    if (outcome.kind === 'removed') {
      this.communityStore.removePost(post.id);
      await this.router.navigate(this.communityHomeRoute);
    } else if (outcome.kind === 'updated') {
      this.communityStore.replacePost(outcome.post);
      this.reloadPost();
    }
  }

  async restorePost(post: CommunityPost): Promise<void> {
    const userId = this.postActions.currentUserId();
    if (!userId) return;

    try {
      await this.postService.moderatePost(post.id, 'restore', userId);
      this.reloadPost();
    } catch (error) {
      this.logger.error('CommunityPostDetailComponent', 'Post could not be restored.', error);
    }
  }

  reloadPost(): void {
    if (!this.postId) {
      return;
    }

    void this.loadPostAndHandleFragment();
  }

  // ==============================================================
  // TOPIC
  // ==============================================================

  async selectTopic(topicId: string): Promise<void> {
    const id = topicId.trim();

    if (!id) {
      return;
    }

    try {
      /*
       * Update the Community store so the feed has
       * the selected topic ready when the user returns.
       */
      await this.communityStore.selectTopic(id);

      /*
       * Return to the Community page using Angular
       * navigation instead of forcing a full browser reload.
       */
      await this.router.navigate(['/community']);
    } catch (error) {
      this.logger.error('CommunityPostDetailComponent', 'Failed to select community topic.', {
        topicId: id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // ==============================================================
  // POST REACTIONS
  // ==============================================================

  async reactToPost(postId: string, type: CommunityReactionType = 'like'): Promise<void> {
    const id = postId.trim();

    if (!id) {
      return;
    }

    const currentUser = this.authService.user();

    if (!currentUser) {
      this.logger.warn(
        'CommunityPostDetailComponent',
        'Cannot react to post because no authenticated user is available.',
        {
          postId: id,
        },
      );

      return;
    }

    try {
      await this.store.reactToPost(id, currentUser.id, type);

      /*
       * Keep the Community feed synchronized if the
       * same post already exists in the feed store.
       *
       * The post store remains the source of truth
       * for the detail page.
       */
      this.logger.info('CommunityPostDetailComponent', 'Community post reaction updated.', {
        postId: id,
        userId: currentUser.id,
        reactionType: type,
      });
    } catch (error) {
      this.logger.error('CommunityPostDetailComponent', 'Failed to react to community post.', {
        postId: id,
        userId: currentUser.id,
        reactionType: type,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // ==============================================================
  // BOOKMARK
  // ==============================================================

  async toggleBookmark(post: CommunityPost): Promise<void> {
    const postId = post.id?.trim();

    if (!postId) {
      this.logger.warn(
        'CommunityPostDetailComponent',
        'Unable to bookmark community post because the post ID is missing.',
      );

      return;
    }

    try {
      await this.communityStore.toggleBookmark(postId);

      /*
       * Refresh the detail post so the bookmark state
       * displayed in the detail page matches persistence.
       */
      await this.store.loadPost(postId);

      this.logger.info('CommunityPostDetailComponent', 'Community post bookmark updated.', {
        postId,
        bookmarked: this.store.post()?.bookmarkedByCurrentUser ?? false,
      });
    } catch (error) {
      this.logger.error(
        'CommunityPostDetailComponent',
        'Failed to update community post bookmark.',
        {
          postId,
          error: error instanceof Error ? error.message : String(error),
        },
      );
    }
  }

  // ==============================================================
  // SHARE
  // ==============================================================

  async sharePost(post: CommunityPost): Promise<void> {
    const postId = post.id?.trim();

    if (!postId) {
      this.logger.warn(
        'CommunityPostDetailComponent',
        'Unable to share community post because the post ID is missing.',
      );

      return;
    }

    const url = this.shareService.getCommunityPostUrl(postId);

    if (!url) {
      this.logger.warn(
        'CommunityPostDetailComponent',
        'Unable to generate a share URL for the community post.',
        {
          postId,
        },
      );

      return;
    }

    try {
      await this.shareService.share({
        title: post.title,

        text:
          postExcerpt(post),

        url,
      });
    } catch (error) {
      this.logger.error('CommunityPostDetailComponent', 'Failed to share community post.', {
        postId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // ==============================================================
  // REPORT
  // ==============================================================

  reportPost(post: CommunityPost): void {
    const postId = post.id?.trim();

    if (!postId) {
      return;
    }

    /*
     * Reporting will eventually use the shared
     * confirmation/dialog pattern together with
     * CommunityReportService.
     *
     * Until that feature exists, record the
     * requested action through centralized logging.
     */
    this.logger.info('CommunityPostDetailComponent', 'Report post action requested.', {
      postId,
    });
  }

  // ==============================================================
  // COMMENTS
  // ==============================================================

  canSubmitComment(): boolean {
    const text = this.commentText.trim();

    return text.length > 0 && text.length <= 2000 && !this.commentStore.saving();
  }

  async addComment(): Promise<void> {
    const text = this.commentText.trim();

    if (!text || text.length > 2000 || !this.postId) {
      return;
    }

    const currentUser = this.authService.user();

    if (!currentUser) {
      this.logger.warn(
        'CommunityPostDetailComponent',
        'Cannot add comment because no authenticated user is available.',
        {
          postId: this.postId,
        },
      );

      return;
    }

    try {
      const commentId = await this.commentStore.addComment(this.postId, text);

      if (!commentId) {
        return;
      }

      this.commentText = '';

      /*
       * Refresh the detail post so its denormalized
       * commentCount stays accurate.
       */
      await this.store.loadPost(this.postId);

      /*
       * Synchronize the already-loaded Community
       * feed without another feed query.
       */
      this.communityStore.updatePostCommentCount(this.postId, 1);

      this.logger.info('CommunityPostDetailComponent', 'Community comment created.', {
        postId: this.postId,
        commentId,
      });
    } catch (error) {
      this.logger.error('CommunityPostDetailComponent', 'Failed to add community comment.', {
        postId: this.postId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  reloadComments(): void {
    if (!this.postId) {
      return;
    }

    void this.commentStore.loadComments(this.postId);
  }

  // ==============================================================
  // COMMENT EVENTS
  // ==============================================================

  async onCommentDeleted(commentId: string): Promise<void> {
    const id = commentId.trim();

    if (!id || !this.postId) {
      return;
    }

    try {
      await this.store.loadPost(this.postId);

      /*
       * The comment service has already decremented
       * Firestore's denormalized commentCount.
       *
       * Mirror that change in the existing feed.
       */
      this.communityStore.updatePostCommentCount(this.postId, -1);

      this.logger.info('CommunityPostDetailComponent', 'Community comment deleted.', {
        postId: this.postId,
        commentId: id,
      });
    } catch (error) {
      this.logger.error(
        'CommunityPostDetailComponent',
        'Failed to refresh post after comment deletion.',
        {
          postId: this.postId,
          commentId: id,
          error: error instanceof Error ? error.message : String(error),
        },
      );
    }
  }

  async onReplyCreated(commentId: string): Promise<void> {
    const id = commentId.trim();

    if (!id || !this.postId) {
      return;
    }

    try {
      await this.store.loadPost(this.postId);

      /*
       * Replies also increment the post's
       * denormalized commentCount.
       */
      this.communityStore.updatePostCommentCount(this.postId, 1);

      this.logger.info('CommunityPostDetailComponent', 'Community comment reply created.', {
        postId: this.postId,
        commentId: id,
      });
    } catch (error) {
      this.logger.error(
        'CommunityPostDetailComponent',
        'Failed to refresh post after reply creation.',
        {
          postId: this.postId,
          commentId: id,
          error: error instanceof Error ? error.message : String(error),
        },
      );
    }
  }



  // ==============================================================
  // ENGAGEMENT
  // ==============================================================

  totalReactionCount(post: { reactionCounts?: Record<string, number> }): number {
    const counts = post.reactionCounts ?? {};

    return Object.values(counts).reduce((total, count) => total + Number(count || 0), 0);
  }

  scrollToComments(): void {
    document.getElementById('community-comments')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  /**
   * Records a view after the post has successfully loaded.
   *
   * View tracking is intentionally isolated from post loading.
   * If view tracking fails, the user should still be able to
   * view and interact with the post normally.
   */
  private async recordPostView(): Promise<void> {
    if (!this.postId) {
      return;
    }

    const userId = this.authService.user()?.id ?? this.authService.firebaseUser()?.uid ?? null;

    /*
     * Anonymous visitors can read community posts, but the
     * current view-tracking strategy uses an authenticated
     * user identifier to prevent repeated view inflation.
     */
    if (!userId) {
      return;
    }

    try {
      await this.postViewService.recordView(this.postId, userId);
    } catch (error) {
      /*
       * A view-tracking failure must not prevent the post
       * detail page from functioning.
       */
      this.logger.error(
        'CommunityPostDetailComponent',
        'Failed to record community post view.',
        error,
        {
          postId: this.postId,
        },
      );
    }
  }

  // ==============================================================
  // DISPLAY HELPERS
  // ==============================================================

  getInitials(name: string | null | undefined): string {
    const value = name?.trim();

    if (!value) {
      return 'Z';
    }

    const parts = value.split(/\s+/).filter(Boolean);

    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  normalizeTag(tag: string | null | undefined): string {
    if (!tag) {
      return '';
    }

    return tag.trim().replace(/^#+/, '');
  }

  formatDate(timestamp: unknown): string {
    if (!timestamp) {
      return '';
    }

    try {
      let date: Date;

      /*
       * Firestore Timestamp.
       */
      if (
        typeof timestamp === 'object' &&
        timestamp !== null &&
        'toDate' in timestamp &&
        typeof (
          timestamp as {
            toDate?: unknown;
          }
        ).toDate === 'function'
      ) {
        date = (
          timestamp as {
            toDate: () => Date;
          }
        ).toDate();
      } else if (timestamp instanceof Date) {

      /*
       * JavaScript Date.
       */
        date = timestamp;
      } else if (typeof timestamp === 'string' || typeof timestamp === 'number') {

      /*
       * String / number.
       */
        date = new Date(timestamp);
      } else {
        return '';
      }

      if (Number.isNaN(date.getTime())) {
        return '';
      }

      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(date);
    } catch {
      return '';
    }
  }

  /**
 * Return to the Community page within the current organization.
 *
 * Legacy, non-organization Community routes continue to work.
 */
get communityHomeRoute(): string[] {
  const organizationId =
    this.route.snapshot.paramMap
      .get('organizationId')
      ?.trim();

  if (organizationId) {
    return [
      '/partner',
      'org',
      organizationId,
      'community',
    ];
  }

  return ['/community'];
}
}
