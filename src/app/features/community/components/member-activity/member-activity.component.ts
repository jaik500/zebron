import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions, firestore } from '../../../../core/services/firebase-config';
import { ShareService } from '../../../../core/services/share.service';
import { CommunityPost } from '../../models/community-post.model';
import { postExcerpt } from '../../post-text';
import { CommunityPostService } from '../../services/community-post.service';
import { CommunityStore } from '../../store/community.store';
import { CommunityPostCardComponent } from '../community-post-card/community-post-card.component';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

type ActivityTab = 'posts' | 'comments';

interface MemberComment {
  commentId: string;
  postId: string;
  postTitle: string;
  content: string;
  createdAt: number | null;
  likes: number;
  isReply: boolean;
}

interface MemberCommentsPage {
  comments: MemberComment[];
  next: string | null;
  total: number;
  totalCapped: boolean;
}

/**
 * Community member activity on a profile: what this person contributes to
 * the public Zebron Community.
 *
 *   Posts     their published posts, newest first, as full post cards
 *             (photos, resources, polls, likes, comments)
 *   Comments  their comments and replies, each with the post it belongs to;
 *             opens the post at that comment
 *
 * Only public Community activity: posts are read with the public feed's
 * filters (organizationId null, published, approved), and comments come
 * from getMemberCommunityComments (functions/src/member-activity.ts), which
 * leaves out comments on organization posts and hidden or deleted ones.
 *
 *   <app-member-activity [userId]="communityUser.id" [name]="communityUser.displayName" />
 */
@Component({
  selector: 'app-member-activity',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, MatIconModule, CommunityPostCardComponent, TranslatePipe],
  template: `
    <div class="flex max-w-full overflow-x-auto rounded-lg bg-slate-100 p-1" role="tablist" [attr.aria-label]="'Community activity' | t">
      @for (item of tabs; track item.key) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="tab() === item.key"
          (click)="selectTab(item.key)"
          [class]="tab() === item.key
            ? 'inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 shadow-sm sm:flex-none'
            : 'inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 sm:flex-none'"
        >
          <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">{{ item.icon }}</mat-icon>
          {{ item.label | t }}
          @if (countLabel(item.key); as count) {
            <span class="rounded-full bg-slate-200/80 px-1.5 text-xs tabular-nums text-slate-600">{{ count }}</span>
          }
        </button>
      }
    </div>

    <div class="mt-3" role="tabpanel">
      @if (tab() === 'posts') {
        @if (postsLoading() && !posts().length) {
          <p class="py-8 text-center text-sm text-slate-500" role="status">{{ 'Loading posts…' | t }}</p>
        } @else if (postsError()) {
          <p class="rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ postsError() }}</p>
        } @else if (!posts().length) {
          <div class="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
            <mat-icon class="!h-8 !w-8 !text-[32px] text-gray-400" aria-hidden="true">article</mat-icon>
            <p class="mt-2 text-sm text-gray-500">{{ '{0} hasn\\'t posted in the Community yet.' | t: [((name() || 'This member') | t)] }}</p>
          </div>
        } @else {
          <!-- Small cards: one per row on phones, two on tablets, three from lg. -->
          <div class="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
          @for (post of posts(); track post.id) {
            <app-community-post-card
              [post]="post"
              [compact]="true"
              (postSelected)="openPost($event)"
              (topicSelected)="openCommunity()"
              (react)="react($event)"
              (comments)="openPost($event, 'community-comments')"
              (bookmark)="bookmark($event)"
              (share)="share($event)"
              (report)="openPost($event)"
            />
          }
          </div>
          @if (postsHasMore()) {
            <div class="mt-3 text-center">
              <button type="button" (click)="loadPosts(false)" [disabled]="postsLoading()" class="text-sm font-semibold text-brand hover:underline disabled:opacity-50">
                {{ (postsLoading() ? 'Loading…' : 'Show more posts') | t }}
              </button>
            </div>
          }
        }
      } @else {
        @if (commentsLoading() && !comments().length) {
          <p class="py-8 text-center text-sm text-slate-500" role="status">{{ 'Loading comments…' | t }}</p>
        } @else if (commentsError()) {
          <p class="rounded-lg bg-rose-50 p-3 text-sm text-rose-800" role="alert">{{ commentsError() }}</p>
        } @else if (!comments().length) {
          <div class="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
            <mat-icon class="!h-8 !w-8 !text-[32px] text-gray-400" aria-hidden="true">chat_bubble_outline</mat-icon>
            <p class="mt-2 text-sm text-gray-500">{{ '{0} hasn\\'t commented in the Community yet.' | t: [((name() || 'This member') | t)] }}</p>
          </div>
        } @else {
          <!-- Cards like the posts: one per row on phones, two on tablets, three from lg. -->
          <ul class="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
            @for (comment of comments(); track comment.commentId) {
              <li class="min-w-0">
                <a
                  [routerLink]="['/community/post', comment.postId]"
                  [fragment]="'comment-' + comment.commentId"
                  class="flex h-full flex-col rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-brand-line hover:bg-brand-faint hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span class="flex items-center gap-1.5 text-xs text-slate-500">
                    <mat-icon class="!h-4 !w-4 !text-[16px] text-brand" aria-hidden="true">{{ comment.isReply ? 'reply' : 'chat_bubble_outline' }}</mat-icon>
                    {{ (comment.isReply ? 'Replied on' : 'Commented on') | t }}
                    <span class="min-w-0 truncate font-semibold text-navy">{{ comment.postTitle }}</span>
                  </span>
                  <span class="mt-1 line-clamp-3 block whitespace-pre-line text-sm leading-6 text-slate-700">{{ comment.content }}</span>
                  <span class="mt-auto flex items-center gap-3 pt-2 text-xs text-slate-500">
                    @if (comment.createdAt) {
                      <span>{{ comment.createdAt | date: 'mediumDate' }}</span>
                    }
                    @if (comment.likes) {
                      <span class="inline-flex items-center gap-0.5">
                        <mat-icon class="!h-3.5 !w-3.5 !text-[14px]" aria-hidden="true">thumb_up</mat-icon>
                        {{ comment.likes }}
                      </span>
                    }
                  </span>
                </a>
              </li>
            }
          </ul>
          @if (commentsNext()) {
            <div class="mt-3 text-center">
              <button type="button" (click)="loadComments(false)" [disabled]="commentsLoading()" class="text-sm font-semibold text-brand hover:underline disabled:opacity-50">
                {{ (commentsLoading() ? 'Loading…' : 'Show more comments') | t }}
              </button>
            </div>
          }
        }
      }
    </div>
  `,
})
export class MemberActivityComponent {
  readonly userId = input.required<string>();
  readonly name = input('');

  private readonly postService = inject(CommunityPostService);
  private readonly store = inject(CommunityStore);
  private readonly router = inject(Router);
  private readonly shareService = inject(ShareService);

  protected readonly tabs: { key: ActivityTab; label: string; icon: string }[] = [
    { key: 'posts', label: 'Posts', icon: 'article' },
    { key: 'comments', label: 'Comments', icon: 'forum' },
  ];
  protected readonly tab = signal<ActivityTab>('posts');

  // Posts
  protected readonly posts = signal<CommunityPost[]>([]);
  protected readonly postsLoading = signal(false);
  protected readonly postsError = signal<string | null>(null);
  protected readonly postsHasMore = signal(false);
  private readonly postsCount = signal<number | null>(null);
  private followingCursors: Record<string, unknown> | undefined;

  // Comments
  protected readonly comments = signal<MemberComment[]>([]);
  protected readonly commentsLoading = signal(false);
  protected readonly commentsError = signal<string | null>(null);
  protected readonly commentsNext = signal<string | null>(null);
  private readonly commentsCount = signal<{ total: number; capped: boolean } | null>(null);
  private commentsLoaded = false;

  constructor() {
    // A new profile (or the first one): start again.
    effect(() => {
      const userId = this.userId();
      untracked(() => this.reset(userId));
    });
  }

  private reset(userId: string): void {
    this.tab.set('posts');
    this.posts.set([]);
    this.comments.set([]);
    this.postsCount.set(null);
    this.commentsCount.set(null);
    this.commentsNext.set(null);
    this.commentsLoaded = false;
    this.followingCursors = undefined;
    if (!userId) return;
    void this.loadPosts(true);
    void this.countPosts(userId);
    // Comment count for the tab label (one small call).
    void this.loadComments(true);
  }

  protected selectTab(tab: ActivityTab): void {
    this.tab.set(tab);
    if (tab === 'comments' && !this.commentsLoaded) {
      void this.loadComments(true);
    }
  }

  protected countLabel(tab: ActivityTab): string {
    if (tab === 'posts') {
      const count = this.postsCount();
      return count === null ? '' : String(count);
    }
    const count = this.commentsCount();
    return count === null || count.total < 0 ? '' : `${count.total}${count.capped ? '+' : ''}`;
  }

  // ---------- Posts: the public feed's own query, for this author ----------
  async loadPosts(first: boolean): Promise<void> {
    if (this.postsLoading()) return;
    this.postsLoading.set(true);
    this.postsError.set(null);
    try {
      const page = await this.postService.getPosts({
        authorIds: [this.userId()],
        sortMode: 'latest',
        ...(first || !this.followingCursors ? {} : { followingCursors: this.followingCursors as never }),
      });
      this.posts.update((list) => (first ? page.posts : [...list, ...page.posts.filter((post) => !list.some((item) => item.id === post.id))]));
      this.postsHasMore.set(page.hasMore);
      this.followingCursors = page.followingCursors as Record<string, unknown> | undefined;
    } catch (error) {
      console.error('[Member activity] posts', error);
      this.postsError.set('Posts could not be loaded.');
    } finally {
      this.postsLoading.set(false);
    }
  }

  private async countPosts(userId: string): Promise<void> {
    try {
      const snapshot = await getCountFromServer(
        query(
          collection(firestore, 'communityPosts'),
          where('organizationId', '==', null),
          where('status', '==', 'published'),
          where('moderationStatus', '==', 'approved'),
          where('authorId', '==', userId),
        ),
      );
      if (userId === this.userId()) this.postsCount.set(snapshot.data().count);
    } catch {
      this.postsCount.set(null);
    }
  }

  // ---------- Comments: getMemberCommunityComments (public posts only) ----------
  async loadComments(first: boolean): Promise<void> {
    if (this.commentsLoading()) return;
    this.commentsLoading.set(true);
    this.commentsError.set(null);
    const userId = this.userId();
    try {
      const call = httpsCallable<{ userId: string; after?: string }, MemberCommentsPage>(firebaseFunctions, 'getMemberCommunityComments');
      const after = first ? undefined : this.commentsNext() ?? undefined;
      const page = (await call({ userId, ...(after ? { after } : {}) })).data;
      if (userId !== this.userId()) return;
      this.comments.update((list) => (first ? page.comments : [...list, ...page.comments]));
      this.commentsNext.set(page.next);
      if (first && page.total >= 0) this.commentsCount.set({ total: page.total, capped: page.totalCapped });
      this.commentsLoaded = true;
    } catch (error) {
      console.error('[Member activity] comments', error);
      this.commentsError.set('Comments could not be loaded.');
    } finally {
      this.commentsLoading.set(false);
    }
  }

  // ---------- Post card actions ----------
  protected openPost(post: CommunityPost, fragment?: string): void {
    void this.router.navigate(['/community/post', post.id], fragment ? { fragment } : {});
  }

  protected openCommunity(): void {
    void this.router.navigate(['/community']);
  }

  protected async react(post: CommunityPost): Promise<void> {
    const user = this.store.currentUser();
    if (!user) return;
    await this.store.reactToPost(post.id, user.id, 'like');
    await this.refresh(post.id);
  }

  protected async bookmark(post: CommunityPost): Promise<void> {
    await this.store.toggleBookmark(post.id);
    await this.refresh(post.id);
  }

  protected async share(post: CommunityPost): Promise<void> {
    const url = this.shareService.getCommunityPostUrl(post.id);
    if (!url) return;
    await this.shareService.share({
      title: post.title,
      text: postExcerpt(post),
      url,
    });
  }

  /** The post again after a like or save, so its counts are current. */
  private async refresh(postId: string): Promise<void> {
    const fresh = await this.postService.getPostById(postId).catch(() => null);
    if (fresh) {
      this.posts.update((list) => list.map((item) => (item.id === postId ? { ...item, ...fresh } : item)));
    }
  }
}
