
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { cleanHidden } from '../../feed-hidden';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ActivatedRoute, Router } from '@angular/router';

import { CommunityPost } from '../../models/community-post.model';

import { CommunityStore } from '../../store/community.store';

import { CommunityPostCardComponent } from '../community-post-card/community-post-card.component';


import { ShareService } from '../../../../core/services/share.service';
import { LoggerService } from '../../../../core/services/logger.service';
import { CommunityOutboxComponent } from '../community-outbox/community-outbox.component';
import { CommunityPostService } from '../../services/community-post.service';
import { countryName } from '../../../../core/country/world';
import { CommunityScopeService } from '../../services/community-scope.service';
import { AuthService } from '../../../../core/services/auth.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-community-feed',
  standalone: true,

  imports: [
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    CommunityPostCardComponent,
    CommunityOutboxComponent,
    TranslatePipe,
  ],

  template: `
    <section class="relative space-y-4">

      <!-- Posts with photos made offline, waiting to be sent. -->
      <app-community-outbox />

      <!-- Network plan 1b: the public feed shows one country (the visitor's
           by default) or every country. The "Posts from" menu is in the
           teal Community header (CommunityFeedCountryComponent). -->

      <!-- Home on RondConnect, signed in: For you (ranked for the member,
           for-you-ranking.ts) or Latest (newest first). -->
      @if (showHomeTabs()) {
        <div role="tablist" [attr.aria-label]="'Home feed' | t" class="flex gap-1 rounded-full bg-[#E5F4F4] p-1 text-sm font-semibold">
          @for (tab of homeTabs; track tab.value) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="store.homeView() === tab.value"
              (click)="store.setHomeView(tab.value)"
              class="flex-1 rounded-full px-3 py-1.5 transition"
              [class]="store.homeView() === tab.value ? 'bg-white text-[#032D42] shadow-sm' : 'text-slate-600 hover:text-[#032D42]'"
            >
              {{ tab.label | t }}
            </button>
          }
        </div>
      }

      <!-- What the member hid from Home (feed-hidden.ts): tap one to show it again. -->
      @if (hiddenCount() > 0) {
        <div class="-mt-2 flex justify-end px-2">
          <button type="button" data-testid="feed-hidden" [matMenuTriggerFor]="hiddenMenu" class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#032D42]">
            <mat-icon class="!h-4 !w-4 !text-base">visibility_off</mat-icon>
            {{ 'Hidden ({count})' | t: { count: hiddenCount() } }}
          </button>
        </div>
      }
      <mat-menu #hiddenMenu="matMenu">
        <div class="px-4 pb-1 pt-2 text-xs text-slate-500">{{ 'Tap to show again' | t }}</div>
        @for (person of hiddenPeople(); track person.id) {
          <button mat-menu-item type="button" (click)="store.showInFeedAgain('person', person.id)">
            <mat-icon>person_off</mat-icon>
            <span>{{ person.name || ('Someone' | t) }}</span>
          </button>
        }
        @for (topic of hiddenTopics(); track topic.id) {
          <button mat-menu-item type="button" (click)="store.showInFeedAgain('topic', topic.id)">
            <mat-icon>do_not_disturb_on</mat-icon>
            <span>{{ topic.name || ('A topic' | t) }}</span>
          </button>
        }
      </mat-menu>

      <!-- ============================================================
           REFRESHING: a small floating pill over the top of the feed,
           so the posts already shown stay where they are.
           ============================================================ -->

      @if (store.refreshing()) {
        <div
          class="pointer-events-none absolute left-1/2 top-1 z-10 flex -translate-x-1/2 items-center gap-1.5
                 rounded-full border border-[#D6E6E7] bg-white/95 px-3 py-1 shadow-sm"
          role="status"
        >
          <mat-spinner diameter="14" />

          <span class="text-xs text-slate-600">
            Updating…
          </span>
        </div>
      }

      <!-- ============================================================
           INITIAL LOADING
           ============================================================ -->

      @if (store.loading()) {
        <mat-card
          class="!rounded-2xl
                 !border !border-slate-200
                 !bg-white
                 !shadow-none"
        >
          <div
            class="flex min-h-[260px]
                   flex-col items-center
                   justify-center gap-3"
          >
            <mat-spinner diameter="36" />

            <p class="text-sm text-slate-500">
              Loading community posts…
            </p>
          </div>
        </mat-card>
      }

      <!-- ============================================================
           ERROR
           ============================================================ -->

      @else if (store.error()) {
        <mat-card
          class="!rounded-2xl
                 !border !border-red-200
                 !bg-red-50
                 !shadow-none"
        >
          <div
            class="flex items-start gap-3 p-5"
          >
            <mat-icon class="!text-red-600">
              error_outline
            </mat-icon>

            <div class="min-w-0 flex-1">

              <h3
                class="font-semibold text-red-900"
              >
                Unable to load community posts
              </h3>

              <p
                class="mt-1 text-sm
                       leading-6 text-red-700"
              >
                {{ store.error() }}
              </p>

              <button
                mat-stroked-button
                type="button"
                class="mt-4"
                (click)="refresh()"
              >
                <mat-icon>
                  refresh
                </mat-icon>

                Try again
              </button>

            </div>
          </div>
        </mat-card>
      }

      <!-- ============================================================
           EMPTY STATE
           ============================================================ -->

      @else if (store.isEmpty()) {
        <mat-card
          class="!rounded-2xl
                 !border !border-slate-200
                 !bg-white
                 !shadow-sm"
        >
          <div
            class="flex min-h-[280px]
                   flex-col items-center
                   justify-center
                   px-6 py-10
                   text-center"
          >

            <div
              class="mb-4 flex h-16 w-16
                     items-center justify-center
                     rounded-full
                     bg-[#087F80]/10"
            >
              <mat-icon
                class="!h-8 !w-8
                       !text-[32px]
                       !text-[#087F80]"
              >
                forum
              </mat-icon>
            </div>

            <h2
              class="text-lg
                     font-semibold
                     text-slate-900"
            >
              No posts found
            </h2>

            <p
              class="mt-2 max-w-md
                     text-sm leading-6
                     text-slate-500"
            >
              @if (store.hasActiveFilters()) {
                There are no posts matching your
                current filters. Try selecting
                another topic or clearing your
                filters.
              } @else {
                Be the first person to start a
                conversation with the Zebron
                community.
              }
            </p>

            @if (store.hasActiveFilters()) {
              <button
                mat-stroked-button
                type="button"
                class="mt-5"
                (click)="clearFilters()"
              >
                <mat-icon>
                  filter_alt_off
                </mat-icon>

                Clear filters
              </button>
            }

            @if (countryName()) {
              <p class="mt-4 text-sm text-slate-600">{{ 'No posts from {country} here yet.' | t: { country: countryName() } }}</p>
              <button mat-flat-button type="button" class="mt-3 !rounded-xl" (click)="chooseCountry('')">
                <mat-icon>public</mat-icon>{{ 'See posts from every country' | t }}
              </button>
            }

          </div>
        </mat-card>
      }

      <!-- ============================================================
           POSTS
           ============================================================ -->

      @else {
        <div class="space-y-3">

          @for (
            post of store.filteredPosts();
            track post.id
          ) {
            <app-community-post-card
              [post]="post"

              (postSelected)="
                openPost($event)
              "

              (topicSelected)="
                selectTopic($event)
              "

              (react)="
                reactToPost($event)
              "

              (comments)="
                openComments($event)
              "

              (bookmark)="
                bookmarkPost($event)
              "

              (share)="
                sharePost($event)
              "

              (report)="
                reportPost($event)
              "
            />
          }

        </div>

        <!-- ==========================================================
             LOAD MORE
             ========================================================== -->

        @if (store.hasMore()) {
          <div
            class="flex justify-center py-5"
          >

            @if (store.loadingMore()) {
              <button
                mat-stroked-button
                type="button"
                disabled
              >
                <mat-spinner
                  diameter="20"
                  class="mr-2"
                />

                Loading…
              </button>
            }

            @else {
              <button
                mat-stroked-button
                type="button"
                (click)="loadMore()"
              >
                <mat-icon>
                  expand_more
                </mat-icon>

                Load more posts
              </button>
            }

          </div>
        } @else if (countryName()) {
          <div class="flex flex-col items-center gap-2 py-5 text-center">
            <p class="text-sm text-slate-600">{{ 'That’s all the posts from {country}.' | t: { country: countryName() } }}</p>
            <button mat-stroked-button type="button" class="!rounded-xl" (click)="chooseCountry('')">
              <mat-icon>public</mat-icon>{{ 'See posts from every country' | t }}
            </button>
          </div>
        }
      }

    </section>
  `,

  changeDetection:
    ChangeDetectionStrategy.OnPush,
})
export class CommunityFeedComponent {
  readonly store =
    inject(CommunityStore);

  private readonly postService = inject(CommunityPostService);
  private readonly i18n = inject(I18nService);

  /** The country the public feed shows ('' = every country). */
  protected readonly feedCountry = this.postService.feedCountry;

  /** The shown country's name (any country, Canada too), or '' for every country (and in organization communities). */
  protected readonly countryName = computed(() => {
    const mode = this.store.feedMode();
    if (mode !== 'home' && mode !== 'trending') return '';
    const code = this.feedCountry();
    return code ? countryName(code, this.i18n.language()) : '';
  });

  private readonly scope = inject(CommunityScopeService);
  private readonly auth = inject(AuthService);

  protected readonly homeTabs = [
    { value: 'for-you', label: 'For you' },
    { value: 'latest', label: 'Latest' },
  ] as const;

  /** For you / Latest: RondConnect's Home feed, signed in (not organization or community pages). */
  protected readonly showHomeTabs = computed(
    () => this.store.feedMode() === 'home' && !this.scope.organizationId() && !this.scope.communityId() && !!this.auth.user()?.id,
  );

  /** Hidden people and topics, on RondConnect's Home and Trending (signed in). */
  private readonly hiddenShown = computed(() => {
    const mode = this.store.feedMode();
    return (mode === 'home' || mode === 'trending') && !this.scope.organizationId() && !this.scope.communityId() && !!this.auth.user()?.id;
  });
  protected readonly hiddenPeople = computed(() => (this.hiddenShown() ? cleanHidden(this.auth.user()?.feedHiddenPeople) : []));
  protected readonly hiddenTopics = computed(() => (this.hiddenShown() ? cleanHidden(this.auth.user()?.feedHiddenTopics) : []));
  protected readonly hiddenCount = computed(() => this.hiddenPeople().length + this.hiddenTopics().length);

  /** "See posts from every country" (''), as in the header's Posts from menu. */
  protected chooseCountry(code: string): void {
    void this.store.setFeedCountry(code);
  }

  private readonly shareService =
    inject(ShareService);

  private readonly logger =
    inject(LoggerService);

 private readonly route = inject(ActivatedRoute);
 private readonly router = inject(Router);

  // ============================================================
  // POST NAVIGATION
  // ============================================================

 openPost(post: CommunityPost): void {
  const postId = post.id?.trim();

  if (!postId) {
    this.logger.warn(
      'CommunityFeedComponent',
      'Unable to open community post because the post ID is missing.',
    );

    return;
  }

  // For you shows opened posts lower next time (kept on this device only).
  this.store.markPostSeen(postId);

  void this.router.navigate(
    this.getPostDetailRoute(postId),
  );
}

  selectTopic(topicId: string): void {
    void this.store.selectTopic(
      topicId,
    );
  }

  openComments(post: CommunityPost): void {
  const postId = post.id?.trim();

  if (!postId) {
    this.logger.warn(
      'CommunityFeedComponent',
      'Unable to open comments because the post ID is missing.',
    );

    return;
  }

  void this.router.navigate(
    this.getPostDetailRoute(postId),
    {
      fragment: 'community-comments',
    },
  );
}

  // ============================================================
  // REACTIONS
  // ============================================================

  async reactToPost(
    post: CommunityPost,
  ): Promise<void> {
    const currentUser =
      this.store.currentUser();

    if (!currentUser) {
      this.logger.warn(
        'CommunityFeedComponent',
        'Cannot react to community post because no authenticated user is available.',
        {
          postId: post.id,
        },
      );

      return;
    }

    await this.store.reactToPost(
      post.id,
      currentUser.id,
      'like',
    );
  }

  // ============================================================
  // BOOKMARK
  // ============================================================

  async bookmarkPost(
    post: CommunityPost,
  ): Promise<void> {
    const postId =
      post.id?.trim();

    if (!postId) {
      this.logger.warn(
        'CommunityFeedComponent',
        'Unable to bookmark community post because the post ID is missing.',
      );

      return;
    }

    await this.store.toggleBookmark(
      postId,
    );
  }

  // ============================================================
  // SHARE
  // ============================================================

  async sharePost(
    post: CommunityPost,
  ): Promise<void> {
    const postId =
      post.id?.trim();

    if (!postId) {
      this.logger.warn(
        'CommunityFeedComponent',
        'Unable to share community post because the post ID is missing.',
      );

      return;
    }

    const url =
      this.shareService.getCommunityPostUrl(
        postId,
      );

    if (!url) {
      this.logger.warn(
        'CommunityFeedComponent',
        'Unable to generate a share URL for the community post.',
        {
          postId,
        },
      );

      return;
    }

    await this.shareService.share({
      title: post.title,

      text:
        post.content.length > 180
          ? `${post.content
              .substring(0, 180)
              .trim()}…`
          : post.content,

      url,
    });
  }

  // ============================================================
  // REPORT
  // ============================================================

  reportPost(
    post: CommunityPost,
  ): void {
    /*
     * Reporting will eventually use the shared
     * confirmation/dialog pattern together with
     * CommunityReportService.
     *
     * For now, record the requested action
     * through centralized logging.
     */

    this.logger.info(
      'CommunityFeedComponent',
      'Report post action requested.',
      {
        postId: post.id,
      },
    );
  }

  // ============================================================
  // PAGINATION
  // ============================================================

  loadMore(): void {
    void this.store.loadMore();
  }

  refresh(): void {
    void this.store.refresh();
  }

  // ============================================================
  // FILTERS
  // ============================================================

  clearFilters(): void {
    void this.store.clearFilters();
  }

  /**
 * Resolves the organization ID from the current route
 * or one of its parent routes.
 */
private getOrganizationId(): string | null {
  let currentRoute: ActivatedRoute | null = this.route;

  while (currentRoute) {
    const organizationId =
      currentRoute.snapshot.paramMap
        .get('organizationId')
        ?.trim();

    if (organizationId) {
      return organizationId;
    }

    currentRoute = currentRoute.parent;
  }

  return null;
}

/**
 * Builds a post-detail URL that preserves organization scope.
 */
private getPostDetailRoute(postId: string): string[] {
  const organizationId = this.getOrganizationId();

  if (organizationId) {
    return [
      '/partner',
      'org',
      organizationId,
      'community',
      'post',
      postId,
    ];
  }

  return [
    '/community',
    'post',
    postId,
  ];
}
}

