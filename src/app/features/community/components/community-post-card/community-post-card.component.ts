
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CommunityPost } from '../../models/community-post.model';
import { CommunityFollowStore } from '../../store/community-follow.store';
import { CommunityStore } from '../../store/community.store';
import { CommunityPostDialogMode } from '../community-post-dialog/community-post-dialog.component';
import { CommunityPostActionsService } from '../../services/community-post-actions.service';
import { CommunityGroupService } from '../../services/community-group.service';

import { AuthService } from '../../../../core/services/auth.service';
import { CommunityScopeService } from '../../services/community-scope.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { PollCardComponent } from '../../../../shared/polls/poll-card.component';
import { PostImagesComponent } from '../post-attachments/post-images.component';
import { PostResourceCardComponent } from '../post-attachments/post-resource-card.component';
import { LoggerService } from '../../../../core/services/logger.service';
import { PendingWritesService } from '../../../../core/services/pending-writes.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

import { FormattedTextComponent } from '../../../../shared/text-format/formatted-text.component';
import { plainPostText } from '../../post-text';
import { PostBigTextComponent } from '../post-attachments/post-big-text.component';
import { bigTextStyle } from '../post-attachments/big-text-styles';
@Component({
  selector: 'app-community-post-card',
  standalone: true,

  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    TranslatePipe,
    MatMenuModule,
    MatTooltipModule,
    PollCardComponent,
    PostImagesComponent,
    PostResourceCardComponent,
    PostBigTextComponent,
    FormattedTextComponent,
  ],

  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `
    <!-- compact: a small card for grids (member profiles): smaller padding,
         title and text clamped, no Follow button, icon-only Save and Share,
         and the footer kept at the bottom so cards in a row line up. -->
    <article
      class="group overflow-hidden rounded-2xl border border-slate-200
             bg-white shadow-sm transition-all duration-200
             hover:-translate-y-0.5 hover:shadow-md"
      [class.mb-2]="!compact()"
      [class.flex]="compact()"
      [class.h-full]="compact()"
      [class.flex-col]="compact()"
    >
      <!-- ============================================================
           POST HEADER
           ============================================================ -->

      <div
        class="flex items-start bg-brand-soft"
        [class]="compact() ? 'gap-2 px-3 py-1.5' : 'gap-3 px-3 py-2 sm:px-5'"
      >

        <!-- ==========================================================
             AUTHOR AVATAR
             ========================================================== -->

        @if (post().company; as company) {
          <!-- Posted as a company (network plan 2b) -->
          <a
            [routerLink]="['/companies', company.slug]"
            class="flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white font-semibold text-brand hover:ring-2 hover:ring-brand/30"
            [class]="compact() ? 'h-8 w-8 text-xs' : 'h-11 w-11 text-sm'"
            (click)="$event.stopPropagation()"
            data-testid="post-company-avatar"
          >
            @if (company.logoUrl) {
              <img loading="lazy" decoding="async" [src]="company.logoUrl" [alt]="company.name" class="h-full w-full bg-white object-contain" />
            } @else {
              {{ getInitials(company.name) }}
            }
          </a>
        } @else {
        <a
          [routerLink]="['/community/users', post().author.id]"
          class="flex shrink-0 items-center justify-center
                 overflow-hidden rounded-full bg-white
                 font-semibold text-brand
                 transition-all duration-200
                 hover:ring-2 hover:ring-brand/30"
        
          [class]="compact() ? 'h-8 w-8 text-xs' : 'h-11 w-11 text-sm'"
          (click)="$event.stopPropagation()"
        >
          @if (post().author.photoUrl) {
            <img loading="lazy" decoding="async"
              [src]="post().author.photoUrl"
              [alt]="post().author.displayName"
              class="h-full w-full object-cover"
            />
          } @else {
            {{ getInitials(post().author.displayName) }}
          }
        </a>
        }

        <!-- ==========================================================
             AUTHOR INFORMATION
             ========================================================== -->

        <div class="min-w-0 flex-1">

          <!-- Author Name -->

          @if (post().company; as company) {
            <a
              [routerLink]="['/companies', company.slug]"
              class="block truncate text-md font-semibold text-slate-900 transition-colors hover:text-brand hover:underline"
              (click)="$event.stopPropagation()"
              data-testid="post-company-name"
            >
              {{ company.name }}
            </a>
          } @else {
          <a
            [routerLink]="['/community/users', post().author.id]"
            class="block truncate text-md font-semibold text-slate-900
                   transition-colors hover:text-brand hover:underline"
            (click)="$event.stopPropagation()"
          >
            {{ post().author.displayName }}
          </a>
          }

          <!-- Topic / Date -->

          <div
            class="mt-0.5 flex flex-wrap items-center gap-1.5
                   text-xs text-slate-600"
          >
            <!-- Posted in a joinable community (network plan 1d) -->
            @if (post().communityId && post().communityName && !onGroupPage(post().communityId)) {
              <a
                class="inline-flex items-center gap-0.5 font-semibold text-navy hover:underline"
                [routerLink]="['/community/communities', post().communityId]"
                (click)="$event.stopPropagation()"
              >
                <mat-icon aria-hidden="true" class="!h-3.5 !w-3.5 !text-[14px]">groups</mat-icon>
                {{ post().communityName }}
              </a>

              <span aria-hidden="true"> • </span>
            }

            @if (post().topicName) {
              <button
                type="button"
                class="font-medium text-brand hover:underline"
                (click)="onTopicClick($event)"
              >
                {{ post().topicName }}
              </button>

              <span aria-hidden="true"> • </span>
            }

            @if (pendingWrites.isPending(post().id)) {
              <span
                class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900"
                [title]="'Saved on this device. It will be sent when you are back online.' | t"
              >
                <mat-icon class="!h-3.5 !w-3.5 !text-[14px]" aria-hidden="true">schedule</mat-icon>
                {{ 'Waiting to send' | t }}
              </span>
            } @else {
              <span>
                {{ formatDate(post().createdAt) }}
              </span>
            }
          </div>
        </div>
            <!-- ========================================================
               FOLLOW BUTTON
               ======================================================== -->

          @if (canFollowAuthor() && !compact() && !post().company) {
            <div class="">
              <button
                type="button"
                class="inline-flex h-7 items-center rounded-full border border-transparent
                       px-2.5 text-xs font-medium text-brand transition-colors
                       hover:border-brand hover:bg-white focus-visible:border-brand
                       focus-visible:outline-none focus-visible:ring-2
                       focus-visible:ring-brand/30 disabled:opacity-60"
                [disabled]="
                  followStore.togglingFollow() ||
                  followStore.checkingFollow()
                "
                (click)="onFollowClick($event)"
                [attr.aria-label]="
                  isFollowingAuthor()
                    ? 'Unfollow ' + post().author.displayName
                    : 'Follow ' + post().author.displayName
                "
              >
                @if (
                  followStore.togglingFollow() ||
                  followStore.checkingFollow()
                ) {
                  <mat-icon
                    class="mr-1 !h-[16px] !w-[16px] !text-[16px]"
                  >
                    sync
                  </mat-icon>
                } @else {
                  <mat-icon
                    class="mr-1 !h-[16px] !w-[16px] !text-[16px]"
                  >
                    {{
                      isFollowingAuthor()
                        ? 'person_remove'
                        : 'person_add'
                    }}
                  </mat-icon>
                }

                {{ (isFollowingAuthor() ? 'Following' : 'Follow') | t }}
              </button>
            </div>
          }

        <!-- ==========================================================
             POST ACTIONS
             ========================================================== -->

        <button
          mat-icon-button
          type="button"
          [attr.aria-label]="'Post actions' | t"
          [matTooltip]="'Post actions' | t"
          [matMenuTriggerFor]="postMenu"
          (click)="$event.stopPropagation()"
        >
          <mat-icon>more_horiz</mat-icon>
        </button>

        <mat-menu #postMenu="matMenu">

          <!-- Bookmark -->

          <button
            mat-menu-item
            type="button"
            (click)="onBookmarkClick($event)"
          >
            <mat-icon>
              {{
                post().bookmarkedByCurrentUser
                  ? 'bookmark'
                  : 'bookmark_border'
              }}
            </mat-icon>

            <span>
              {{ (post().bookmarkedByCurrentUser
                  ? 'Remove saved post'
                  : 'Save post') | t }}
            </span>
          </button>

          @if (isAuthor()) {
            <!-- Author -->
            <button mat-menu-item type="button" (click)="runAction('edit', $event)">
              <mat-icon>edit</mat-icon>
              <span>{{ 'Edit post' | t }}</span>
            </button>

            <button mat-menu-item type="button" (click)="runAction('delete', $event)">
              <mat-icon>delete</mat-icon>
              <span>{{ 'Delete post' | t }}</span>
            </button>
          } @else {
            <!-- Report -->
            <button mat-menu-item type="button" (click)="runAction('report', $event)">
              <mat-icon>flag</mat-icon>
              <span>{{ 'Report post' | t }}</span>
            </button>
          }

          @if (canHideForMe()) {
            <!-- For you phase 2 (feed-hidden.ts): only for this member. -->
            <button mat-menu-item type="button" data-testid="hide-person" (click)="hideForMe('person', $event)">
              <mat-icon>person_off</mat-icon>
              <span>{{ 'Hide posts from {name}' | t: { name: post().author.displayName || ('this person' | t) } }}</span>
            </button>
            @if (post().topicId && post().topicName && communityStore.forYouActive()) {
              <button mat-menu-item type="button" data-testid="hide-topic" (click)="hideForMe('topic', $event)">
                <mat-icon>do_not_disturb_on</mat-icon>
                <span>{{ 'Not interested in {topic}' | t: { topic: post().topicName } }}</span>
              </button>
            }
          }

          @if (!canModerate() && moderatesGroupOf()) {
            <!-- The moderators of the post's joinable community (network plan 1d) -->
            <button mat-menu-item type="button" (click)="hideFromGroup($event)">
              <mat-icon>visibility_off</mat-icon>
              <span>{{ 'Hide from the community' | t }}</span>
            </button>
          }

          @if (canModerate()) {
            <!-- Moderators: platform admins, organization managers+ -->
            <button mat-menu-item type="button" (click)="runAction('hide', $event)">
              <mat-icon>visibility_off</mat-icon>
              <span>{{ 'Hide post' | t }}</span>
            </button>

            <button mat-menu-item type="button" (click)="runAction('remove', $event)">
              <mat-icon>block</mat-icon>
              <span>{{ 'Remove post' | t }}</span>
            </button>
          }

        </mat-menu>
      </div>

      <!-- ============================================================
           POST CONTENT
           ============================================================ -->

      <!-- Not a button: the text can hold links. The title is the button for keyboards. -->
      <div class="cursor-pointer text-left" (click)="onContentClick($event)">
        <div [class]="compact() ? 'px-3 pb-3 pt-2.5' : 'px-3 pb-4 pt-4 sm:px-5'">

          <!-- Title -->

          <h2
            class="font-bold leading-snug text-slate-900
                   transition-colors group-hover:text-brand"
            [class]="compact() ? 'line-clamp-2 text-base' : 'text-lg'"
          >
            <button
              type="button"
              class="max-w-full break-words text-left font-[inherit] leading-[inherit]
                     focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >{{ post().title }}</button>
          </h2>

          <!-- Content: big text on a coloured card, or the text preview -->

          @if (isBigText(post())) {
            <app-post-big-text
              class="mt-3 block"
              [text]="post().content"
              [styleKey]="post().textStyle"
              [formatted]="post().formatted"
            />
          } @else if (post().formatted && !compact()) {
            <app-formatted-text
              class="mt-2 text-sm leading-6 text-slate-600"
              [text]="post().content.trim()"
              [underline]="true"
              [maxLength]="280"
            />
          } @else {
            <p
              class="mt-2 whitespace-pre-line text-sm leading-6
                     text-slate-600"
              [class.line-clamp-3]="compact()"
            >
              {{ getContentPreview(plainPostText(post())) }}
            </p>
          }

          <!-- Tags -->

          @if (post().tags?.length) {
            <div class="flex flex-wrap gap-2" [class]="compact() ? 'mt-2' : 'mt-4'">
              @for (tag of post().tags; track tag) {
                <span
                  class="rounded-full bg-slate-100 px-2.5 py-1
                         text-xs font-medium text-slate-600"
                >
                  #{{ tag }}
                </span>
              }
            </div>
          }

        </div>
      </div>

      <!-- Photos and shared resource (outside the text: they open on their own) -->
      @if (post().images?.length || post().resource) {
        <div class="flex flex-col gap-3 pb-4" [class]="compact() ? 'px-3' : 'px-3 sm:px-5'">
          @if (post().images?.length) {
            <app-post-images [images]="post().images!" />
          }
          @if (post().resource; as resource) {
            <app-post-resource-card [resource]="resource" />
          }
        </div>
      }

      <!-- Poll (outside the text so voting doesn't open the post) -->
      @if (post().pollId) {
        <div class="pb-4" [class]="compact() ? 'px-3' : 'px-3 sm:px-5'">
          <app-poll-card
            [pollId]="post().pollId"
            [canManage]="isAuthor() || canModerate()"
          />
        </div>
      }

      <!-- ============================================================
           POST FOOTER
           ============================================================ -->

      <div
        class="border-t border-slate-100"
        [class]="compact() ? 'mt-auto px-1.5 py-1' : 'px-2 py-2 sm:px-4'"
      >

        <div class="flex items-center justify-between">

          <!-- ======================================================
               ENGAGEMENT
               ====================================================== -->

          <div class="flex items-center gap-1">

            <!-- Reaction -->

            <button
              mat-button
              type="button"
              class="!min-w-0 !px-2"
              [class.text-teal-700]="!!post().currentUserReaction"
              (click)="onReactionClick($event)"
            >
              <mat-icon class="mr-1 !text-[19px]">
                {{
                  post().currentUserReaction
                    ? 'thumb_up'
                    : 'thumb_up_off_alt'
                }}
              </mat-icon>

              <span class="text-xs">
                {{ totalReactionCount() }}
              </span>
            </button>

            <!-- Comments -->

            <button
              mat-button
              type="button"
              class="!min-w-0 !px-2"
              (click)="onCommentsClick($event)"
            >
              <mat-icon class="mr-1 !text-[19px]">
                chat_bubble_outline
              </mat-icon>

              <span class="text-xs">
                {{ post().commentCount }}
              </span>
            </button>

            <!-- Views -->

            <span
              class="flex items-center px-2 text-xs text-slate-500"
              [matTooltip]="'Views' | t"
            >
              <mat-icon class="mr-1 !text-[18px]">
                visibility
              </mat-icon>

              {{ post().viewCount }}
            </span>

          </div>

          <!-- ========================================================
               SHARE
               ======================================================== -->

        <div class="flex items-center gap-1">

  <!-- Bookmark -->

  <button
    mat-button
    type="button"
    class="!min-w-0 !px-2"
    [class.text-teal-700]="post().bookmarkedByCurrentUser"
    [matTooltip]="
      (post().bookmarkedByCurrentUser
        ? 'Remove saved post'
        : 'Save post') | t"
    [attr.aria-label]="
      (post().bookmarkedByCurrentUser
        ? 'Remove saved post'
        : 'Save post') | t"
    (click)="onBookmarkClick($event)"
  >
    <mat-icon class="mr-1 !text-[19px]">
      {{
        post().bookmarkedByCurrentUser
          ? 'bookmark'
          : 'bookmark_border'
      }}
    </mat-icon>

    @if (!compact()) {
      <span class="text-xs">
        {{ (post().bookmarkedByCurrentUser
            ? 'Saved'
            : 'Save') | t }}
      </span>
    }
  </button>

  <!-- Share -->

  <button
    mat-button
    type="button"
    class="!min-w-0 !px-2"
    [attr.aria-label]="'Share post' | t"
    (click)="onShareClick($event)"
  >
    <mat-icon class="mr-1 !text-[19px]">
      share
    </mat-icon>

    @if (!compact()) {
      <span class="text-xs">share</span>
    }
  </button>

</div>

        </div>
      </div>
    </article>
  `,
})
export class CommunityPostCardComponent {
  protected readonly plainPostText = plainPostText;

  /** Short posts with a big text style (and no photos) show as large text. */
  protected isBigText(post: CommunityPost): boolean {
    return !!bigTextStyle(post.textStyle, post.content, !!post.images?.length);
  }


  // ============================================================
  // SERVICES
  // ============================================================

  readonly followStore = inject(CommunityFollowStore);

  private readonly authService = inject(AuthService);

  private readonly scope = inject(CommunityScopeService);

  private readonly snackBar = inject(MatSnackBar);

  private readonly i18n = inject(I18nService);

  private readonly logger = inject(LoggerService);

  /** Posts saved on this device and not yet sent show "Waiting to send". */
  protected readonly pendingWrites = inject(PendingWritesService);

  private readonly postActions = inject(CommunityPostActionsService);

  protected readonly communityStore = inject(CommunityStore);

  private readonly communityGroups = inject(CommunityGroupService);

  // ============================================================
  // INPUTS
  // ============================================================

  readonly post = input.required<CommunityPost>();

  /** A small card for grids (member profiles); see the template comment. */
  readonly compact = input(false);

  // ============================================================
  // OUTPUTS
  // ============================================================

  readonly postSelected = output<CommunityPost>();

  readonly topicSelected = output<string>();

  readonly react = output<CommunityPost>();

  readonly comments = output<CommunityPost>();

  readonly bookmark = output<CommunityPost>();

  readonly share = output<CommunityPost>();

  readonly report = output<CommunityPost>();

  // ============================================================
  // LOCAL STATE
  // ============================================================

  private readonly followInitialized = signal(false);

  // ============================================================
  // CONSTRUCTOR
  // ============================================================

  constructor() {
    /**
     * Whenever the post changes, check the relationship
     * between the authenticated user and the post author.
     */
    effect(() => {
      const post = this.post();

      const currentUserId = this.currentUserId();

      const authorId = this.authorId();

      if (
        !currentUserId ||
        !authorId ||
        currentUserId === authorId
      ) {
        this.followInitialized.set(false);
        return;
      }

      const cachedStatus =
        this.followStore.getFollowStatus(
          currentUserId,
          authorId,
        );

      if (cachedStatus === null) {
        void this.loadFollowStatus(
          currentUserId,
          authorId,
        );
      } else {
        this.followInitialized.set(true);
      }
    });
  }

  // ============================================================
  // AUTHENTICATION
  // ============================================================

  private currentUserId(): string | null {
    return (
      this.authService.user()?.id ??
      this.authService.firebaseUser()?.uid ??
      null
    );
  }

  // ============================================================
  // AUTHOR
  // ============================================================

  private authorId(): string | null {
    return this.post().author.id || null;
  }

  // ============================================================
  // FOLLOW VISIBILITY
  // ============================================================

  canFollowAuthor(): boolean {
    const currentUserId = this.currentUserId();

    const authorId = this.authorId();

    return !!(
      currentUserId &&
      authorId &&
      currentUserId !== authorId
    );
  }

  // ============================================================
  // FOLLOW STATUS
  // ============================================================

  isFollowingAuthor(): boolean {
    const currentUserId = this.currentUserId();

    const authorId = this.authorId();

    if (
      !currentUserId ||
      !authorId ||
      currentUserId === authorId
    ) {
      return false;
    }

    return (
      this.followStore.getFollowStatus(
        currentUserId,
        authorId,
      ) === true
    );
  }

  // ============================================================
  // LOAD FOLLOW STATUS
  // ============================================================

  private async loadFollowStatus(
    followerId: string,
    followingId: string,
  ): Promise<void> {
    try {
      await this.followStore.checkFollowing(
        followerId,
        followingId,
      );

      this.followInitialized.set(true);
    } catch (error) {
      this.logger.error(
        'CommunityPostCard',
        'Failed to load author follow status.',
        error,
        {
          followerId,
          followingId,
          postId: this.post().id,
        },
      );
    }
  }

  // ============================================================
  // FOLLOW / UNFOLLOW
  // ============================================================

  async onFollowClick(event: MouseEvent): Promise<void> {
    event.stopPropagation();

    const followerId = this.currentUserId();

    const followingId = this.authorId();

    if (
      !followerId ||
      !followingId ||
      followerId === followingId
    ) {
      return;
    }

    if (this.followStore.togglingFollow()) {
      return;
    }

    const wasFollowing =
      this.isFollowingAuthor();

    try {
      const newStatus =
        await this.followStore.toggleFollow(
          followerId,
          followingId,
        );

      this.logger.info(
        'CommunityPostCard',
        wasFollowing
          ? 'Community user unfollowed a post author.'
          : 'Community user followed a post author.',
        {
          followerId,
          followingId,
          postId: this.post().id,
          following: newStatus,
        },
      );
    } catch (error) {
      this.logger.error(
        'CommunityPostCard',
        'Failed to update author follow relationship.',
        error,
        {
          followerId,
          followingId,
          postId: this.post().id,
        },
      );
    }
  }

  // ============================================================
  // POST CLICK
  // ============================================================

  onPostClick(): void {
    this.postSelected.emit(this.post());
  }

  /** The title or text was clicked: opens the post, unless a link was clicked or text selected. */
  onContentClick(event: MouseEvent): void {
    if ((event.target as Element).closest('a')) return;
    if (event.detail > 0 && window.getSelection()?.toString()) return;
    this.onPostClick();
  }

  // ============================================================
  // TOPIC CLICK
  // ============================================================

  onTopicClick(event: MouseEvent): void {
    event.stopPropagation();

    const topicId = this.post().topicId;

    if (!topicId) {
      return;
    }

    this.topicSelected.emit(topicId);
  }

  // ============================================================
  // REACTION
  // ============================================================

  onReactionClick(event: MouseEvent): void {
    event.stopPropagation();

    this.react.emit(this.post());
  }

  // ============================================================
  // COMMENTS
  // ============================================================

  onCommentsClick(event: MouseEvent): void {
    event.stopPropagation();

    this.comments.emit(this.post());
  }

  // ============================================================
  // BOOKMARK
  // ============================================================

  onBookmarkClick(event: MouseEvent): void {
    event.stopPropagation();

    this.bookmark.emit(this.post());
  }

  // ============================================================
  // REPORT
  // ============================================================

  onReportClick(event: MouseEvent): void {
    event.stopPropagation();

    this.report.emit(this.post());
  }

  // ============================================================
  // AUTHOR AND MODERATOR ACTIONS
  // ============================================================

  isAuthor(): boolean {
    return this.postActions.isAuthor(this.post());
  }

  canModerate(): boolean {
    return this.postActions.canModerate();
  }

  /** On this community's own page the community link is left out. */
  onGroupPage(communityId: string | undefined): boolean {
    return !!communityId && this.communityGroups.current()?.group.id === communityId;
  }

  /** The viewer moderates the community the post is in (its page is open). */
  moderatesGroupOf(): boolean {
    const current = this.communityGroups.current();
    return !!current && current.moderator && current.group.id === this.post().communityId;
  }

  /** Hide posts from / Not interested in: someone else's post on RondConnect's Home or Trending. */
  canHideForMe(): boolean {
    const mode = this.communityStore.feedMode();
    return (
      !!this.authService.user()?.id &&
      !this.isAuthor() &&
      !!this.post().authorId &&
      !this.scope.organizationId() &&
      !this.scope.communityId() &&
      (mode === 'home' || mode === 'trending')
    );
  }

  async hideForMe(kind: 'person' | 'topic', event: MouseEvent): Promise<void> {
    event.stopPropagation();
    const post = this.post();
    const entry =
      kind === 'person'
        ? { id: post.authorId, name: post.author.displayName || '' }
        : { id: post.topicId ?? '', name: post.topicName ?? '' };
    if (!entry.id) return;
    const saved = await this.communityStore.hideFromFeed(kind, entry);
    const t = (text: string, params?: Record<string, string>) => this.i18n.t(text, params);
    if (!saved) {
      this.snackBar.open(t('Could not save. Try again.'), undefined, { duration: 3000 });
      return;
    }
    const message =
      kind === 'person'
        ? t('You won’t see posts from {name} on Home.', { name: entry.name || t('this person') })
        : t('You’ll see fewer posts about {topic} in For you.', { topic: entry.name });
    this.snackBar
      .open(message, t('Undo'), { duration: 6000 })
      .onAction()
      .subscribe(() => void this.communityStore.showInFeedAgain(kind, entry.id));
  }

  async hideFromGroup(event: MouseEvent): Promise<void> {
    event.stopPropagation();
    try {
      await this.communityGroups.moderatePost(this.post().id, true);
      this.communityStore.removePost(this.post().id);
    } catch (error) {
      this.logger.error('CommunityPostCard', 'Could not hide the post from the community.', error);
    }
  }

  async runAction(mode: CommunityPostDialogMode, event: MouseEvent): Promise<void> {
    event.stopPropagation();

    const outcome = await this.postActions.run(mode, this.post());

    if (outcome.kind === 'removed') {
      this.communityStore.removePost(this.post().id);
    } else if (outcome.kind === 'updated') {
      this.communityStore.replacePost(outcome.post);
    }
  }

  // ============================================================
  // SHARE
  // ============================================================

  onShareClick(event: MouseEvent): void {
    event.stopPropagation();

    this.share.emit(this.post());
  }

  // ============================================================
  // REACTION COUNT
  // ============================================================

  totalReactionCount(): number {
    const counts =
      this.post().reactionCounts ?? {};

    return Object.values(counts).reduce(
      (total, count) =>
        total +
        (typeof count === 'number'
          ? count
          : 0),
      0,
    );
  }

  // ============================================================
  // INITIALS
  // ============================================================

  getInitials(
    displayName: string | null | undefined,
  ): string {
    if (!displayName?.trim()) {
      return '?';
    }

    const parts =
      displayName
        .trim()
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
  }

  // ============================================================
  // CONTENT PREVIEW
  // ============================================================

  getContentPreview(
    content: string | null | undefined,
  ): string {
    if (!content) {
      return '';
    }

    const normalized =
      content.trim();

    const maxLength = 280;

    if (normalized.length <= maxLength) {
      return normalized;
    }

    return (
      normalized
        .substring(0, maxLength)
        .trimEnd() + '…'
    );
  }

  // ============================================================
  // DATE
  // ============================================================

  formatDate(value: unknown): string {
    if (!value) {
      return '';
    }

    let date: Date | null = null;

    if (value instanceof Date) {
      date = value;
    } else if (
      typeof value === 'object' &&
      value !== null &&
      'toDate' in value &&
      typeof (
        value as {
          toDate?: unknown;
        }
      ).toDate === 'function'
    ) {
      date = (
        value as {
          toDate: () => Date;
        }
      ).toDate();
    } else if (
      typeof value === 'string' ||
      typeof value === 'number'
    ) {
      const parsed =
        new Date(value);

      if (
        !Number.isNaN(
          parsed.getTime(),
        )
      ) {
        date = parsed;
      }
    }

    if (!date) {
      return '';
    }

    const now = new Date();

    const difference =
      now.getTime() -
      date.getTime();

    const minute =
      60 * 1000;

    const hour =
      60 * minute;

    const day =
      24 * hour;

    if (
      difference >= 0 &&
      difference < minute
    ) {
      return 'Just now';
    }

    if (
      difference >= 0 &&
      difference < hour
    ) {
      const minutes =
        Math.floor(
          difference / minute,
        );

      return `${minutes}m ago`;
    }

    if (
      difference >= 0 &&
      difference < day
    ) {
      const hours =
        Math.floor(
          difference / hour,
        );

      return `${hours}h ago`;
    }

    if (
      difference >= 0 &&
      difference < 7 * day
    ) {
      const days =
        Math.floor(
          difference / day,
        );

      return `${days}d ago`;
    }

    return new Intl.DateTimeFormat(
      'en-US',
      {
        month: 'short',
        day: 'numeric',
        year:
          date.getFullYear() !==
          now.getFullYear()
            ? 'numeric'
            : undefined,
      },
    ).format(date);
  }
}
