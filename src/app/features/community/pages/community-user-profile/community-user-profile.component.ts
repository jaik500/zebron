import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';

import {
  ActivatedRoute,
  RouterLink,
} from '@angular/router';

import { MatIconModule } from '@angular/material/icon';

import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../../core/services/firebase-config';

import { HotToastService } from '@ngxpert/hot-toast';

import { PageTitleService } from '../../../../core/services/page-title.service';

import { CommunityFollowStore } from '../../store/community-follow.store';

import { CommunityUser } from '../../models/community-user.model';

import { MemberActivityComponent } from '../../components/member-activity/member-activity.component';
import { MarketForSaleComponent } from '../../../market/market-for-sale.component';
import { ProfessionalSectionsComponent } from '../../components/professional-sections/professional-sections.component';
import { ConnectButtonComponent } from '../../components/connect-button/connect-button.component';
import { ProfileRecommendationsComponent } from '../../components/profile-recommendations/profile-recommendations.component';
import { ConnectionState, connectionState } from '../../models/connections';
import { CommunityUserService } from '../../services/community-user.service';
import { hiddenFromViewer } from '../../models/people-directory';
import { AuthService } from '../../../../core/services/auth.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';



/** getFollowCounts (functions/src/follow-counts.ts): counts and the viewer's connection. */
interface FollowCounts {
  followers: number;
  following: number;
  connections: number;
  connection: { status: string; requesterId: string } | null;
}

@Component({
  selector: 'app-community-user-profile',

  standalone: true,

  imports: [MarketForSaleComponent, MemberActivityComponent, ProfessionalSectionsComponent, ConnectButtonComponent, ProfileRecommendationsComponent,
    RouterLink,
    MatIconModule,
    TranslatePipe,
  ],

  template: `
    <!-- mt-16: below Zebron's fixed top bar (64 px), which covered the header.
         Phones: the profile card runs edge to edge (no side margin,
         border or rounding); from sm up it is a rounded card. -->
    <main
      class="mx-auto mt-15 max-w-5xl pb-2 sm:px-6 sm:py-3"
    >

      <!-- =========================================================
           Back navigation
           ========================================================= -->
      <div class="mb-2 px-3 sm:mb-3 sm:px-0">
        <a
          routerLink="/community"
          class="zb-back-nav inline-flex items-center gap-1.5
                 text-sm font-medium
                 text-brand
                 transition
                 hover:text-navy
                 focus:outline-none
                 focus:ring-2
                 focus:ring-brand/20"
        >
          <mat-icon
            class="!m-0 !h-5 !w-5 !text-[20px]"
            aria-hidden="true"
          >
            arrow_back
          </mat-icon>

          {{ 'Back to Community' | t }}
        </a>
      </div>


      <!-- =========================================================
           Loading state
           ========================================================= -->
      @if (loading()) {

        <section
          class="rounded-2xl
                 border border-gray-200
                 bg-white
                 p-8
                 shadow-sm"
        >
          <div
            class="flex flex-col items-center
                   justify-center
                   py-12
                   text-center"
          >

            <div
              class="h-10 w-10
                     animate-spin
                     rounded-full
                     border-4
                     border-gray-200
                     border-t-brand"
              aria-hidden="true"
            ></div>

            <p
              class="mt-4
                     text-sm
                     font-medium
                     text-gray-600"
            >
              {{ 'Loading community profile...' | t }}
            </p>

          </div>
        </section>
      }


      <!-- =========================================================
           Error / user not found
           ========================================================= -->
      @else if (error()) {

        <section
          class="rounded-2xl
                 border border-red-200
                 bg-white
                 p-8
                 shadow-sm"
        >
          <div
            class="mx-auto max-w-md
                   text-center"
          >

            <div
              class="mx-auto flex h-14 w-14
                     items-center justify-center
                     rounded-full
                     bg-red-50
                     text-red-600"
            >
              <mat-icon
                class="!m-0 !h-7 !w-7 !text-[28px]"
                aria-hidden="true"
              >
                person_off
              </mat-icon>
            </div>

            <h1
              class="mt-4
                     text-xl
                     font-semibold
                     text-navy"
            >
              {{ 'Profile unavailable' | t }}
            </h1>

            <p
              class="mt-2
                     text-sm
                     leading-6
                     text-gray-500"
            >
              {{ error() }}
            </p>

            <a
              routerLink="/community"
              class="mt-6
                     inline-flex
                     items-center
                     gap-2
                     rounded-lg
                     bg-navy
                     px-5
                     py-2.5
                     text-sm
                     font-semibold
                     text-white
                     transition
                     hover:bg-navy/90
                     focus:outline-none
                     focus:ring-2
                     focus:ring-navy/20"
            >
              <mat-icon
                class="!m-0 !h-5 !w-5 !text-[20px]"
                aria-hidden="true"
              >
                groups
              </mat-icon>

              {{ 'Go to Community' | t }}
            </a>

          </div>
        </section>
      }


      <!-- =========================================================
           Community user profile
           ========================================================= -->
      @else if (user(); as communityUser) {

        <section
          class="overflow-hidden
                 border-y border-gray-200
                 bg-white
                 sm:rounded-2xl
                 sm:border-x
                 sm:shadow-sm"
        >

          <!-- =======================================================
               Profile header
               ======================================================= -->
          <div
            class="bg-gradient-to-r from-brand via-brand-via to-brand-end px-3 py-2 text-white sm:px-5 sm:py-3"
          >

            <!-- One row at every width: on phones the buttons show only
                 their icons (labels stay for screen readers). -->
            <div
              class="flex items-center justify-between gap-2 sm:gap-3"
            >

              <!-- User identity -->
              <div
                class="flex min-w-0 items-center gap-3"
              >

                <!-- Avatar -->
                @if (communityUser.photoUrl) {

                  <img loading="lazy" decoding="async"
                    [src]="communityUser.photoUrl"
                    [alt]="communityUserName(communityUser)"
                    class="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white/30 sm:h-16 sm:w-16"
                  />

                } @else {

                  <div
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/20 text-base font-bold text-white ring-2 ring-white/30 sm:h-16 sm:w-16 sm:text-xl"
                  >
                    {{ initials(communityUserName(communityUser)) }}
                  </div>

                }


                <!-- Name and location -->
                <div
                  class="min-w-0"
                >

                  <h1
                    class="truncate text-lg font-bold tracking-tight sm:text-2xl"
                  >
                    {{ communityUserName(communityUser) }}
                  </h1>

                  @if (communityUser.professional?.headline) {
                    <p class="truncate text-xs font-medium text-white sm:text-sm">{{ communityUser.professional?.headline }}</p>
                  }

                  @if ((!communityUser.professional?.hideLocation || isCurrentUser(communityUser.id)) && communityUserLocation(communityUser); as location) {

                    <p
                      class="mt-0.5 flex items-center gap-1 truncate text-xs text-white sm:text-sm"
                    >
                      <mat-icon
                        class="!m-0 !h-4 !w-4 !text-[16px]"
                        aria-hidden="true"
                      >
                        location_on
                      </mat-icon>

                      {{ location }}
                      <!-- The owner still sees a hidden place, marked, so they know others don't. -->
                      @if (communityUser.professional?.hideLocation) {
                        <span class="ml-1 inline-flex shrink-0 items-center gap-0.5 rounded-full bg-always-white/20 px-2 py-0.5 text-[11px] font-semibold text-white">
                          <mat-icon class="!m-0 !h-3.5 !w-3.5 !text-[14px]" aria-hidden="true">visibility_off</mat-icon>
                          {{ 'Hidden from others' | t }}
                        </span>
                      }
                    </p>

                  }

                </div>

              </div>


              <!-- =================================================
                   Follow action, with "Community member" under it
                   ================================================= -->
              <div class="flex shrink-0 flex-col items-end gap-1.5">
              @if (!isCurrentUser(communityUser.id)) {

                <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <!-- Message: opens (or starts) a chat with this member -->
                <a
                  routerLink="/community/chat"
                  [queryParams]="{ to: communityUser.id }"
                  aria-label="Message"
                  title="Message"
                  class="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/50 bg-always-white/5 text-sm font-semibold text-white shadow-sm transition hover:bg-always-white/20 focus:outline-none focus:ring-2 focus:ring-white/40 sm:h-auto sm:w-auto sm:px-3 sm:py-1.5"
                >
                  <mat-icon class="!m-0 !h-5 !w-5 !text-[20px]" aria-hidden="true">chat</mat-icon>
                  <span class="hidden sm:inline">Message</span>
                </a>

                <!-- Connect (two-way connections): Connect, Pending, Accept or Connected -->
                @if (followCounts()) {
                  <app-connect-button
                    look="header"
                    [userId]="communityUser.id"
                    [name]="communityUser.displayName"
                    [known]="connectionKnown()"
                    (changed)="connectionChanged($event)"
                  />
                }

                <button
                  type="button"
                  (click)="toggleFollow(communityUser.id)"
                  [disabled]="followLoading()"
                  [attr.aria-label]="(isFollowing() ? 'Following (unfollow)' : 'Follow') | t"
                  [title]="(isFollowing() ? 'Following' : 'Follow') | t"
                  class="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold shadow-sm transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 sm:h-auto sm:w-auto sm:px-4 sm:py-1.5"
                  [class.bg-[#7CC242]]="!isFollowing()"
                  [class.text-always-navy]="!isFollowing()"
                  [class.hover:bg-[#8ED957]]="!isFollowing()"
                  [class.bg-white]="isFollowing()"
                  [class.text-navy]="isFollowing()"
                  [class.hover:bg-gray-100]="isFollowing()"
                  [class.focus:ring-white/40]="true"
                >

                  @if (followLoading()) {

                    <span
                      class="h-4 w-4
                             animate-spin
                             rounded-full
                             border-2
                             border-current
                             border-t-transparent"
                      aria-hidden="true"
                    ></span>

                    <span class="hidden sm:inline">{{ 'Updating...' | t }}</span>

                  } @else {

                    <mat-icon
                      class="!m-0 !h-5 !w-5 !text-[20px]"
                      aria-hidden="true"
                    >
                      {{ isFollowing() ? 'person_remove' : 'person_add' }}
                    </mat-icon>

                    <span class="hidden sm:inline">{{ (isFollowing() ? 'Following' : 'Follow') | t }}</span>

                  }

                </button>
                </div>

              } @else {

                <span
                  class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/30 bg-always-white/5 px-2.5 py-1 text-sm font-semibold text-white sm:px-4 sm:py-1.5"
                >
                  <mat-icon
                    class="!m-0 !h-5 !w-5 !text-[20px]"
                    aria-hidden="true"
                  >
                    person
                  </mat-icon>

                  {{ 'You' | t }}
                </span>

              }

                <p class="hidden text-[11px] font-semibold uppercase tracking-wide text-white sm:block">
                  {{ 'Community member' | t }}
                </p>
              </div>

            </div>

          </div>


          <!-- =======================================================
               Profile statistics
               ======================================================= -->
          <div
            class="grid
                   grid-cols-3
                   divide-x
                   divide-gray-200
                   border-b
                   border-gray-200"
          >

            <!-- Connections: the owner opens My network; others see the number. -->
            @if (isCurrentUser(communityUser.id)) {
              <a routerLink="/community/network" [queryParams]="{ tab: 'connections' }"
                class="block px-3 py-2 text-center transition hover:bg-brand-faint focus:outline-none focus-visible:bg-brand-faint"
                [attr.aria-label]="'See your connections' | t" data-testid="profile-connections">
                <span class="block text-lg font-bold leading-6 text-brand">{{ followCounts()?.connections ?? '–' }}</span>
                <span class="block text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ 'Connections' | t }}</span>
              </a>
            } @else {
              <div class="px-3 py-2 text-center" data-testid="profile-connections">
                <p class="text-lg font-bold leading-6 text-navy">{{ followCounts()?.connections ?? '–' }}</p>
                <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ 'Connections' | t }}</p>
              </div>
            }

            <!-- The owner opens the lists on My Profile (/profile?tab=…);
                 other members see the numbers only. -->
            @for (count of followStats; track count.tab) {
              @if (isCurrentUser(communityUser.id)) {
                <a
                  routerLink="/profile"
                  [queryParams]="{ tab: count.tab }"
                  class="block px-3 py-2 text-center transition hover:bg-brand-faint focus:outline-none focus-visible:bg-brand-faint"
                  [attr.aria-label]="'See your {0}' | t: [(count.label | t).toLowerCase()]"
                >
                  <span class="block text-lg font-bold leading-6 text-brand">{{ followCount(count.tab) }}</span>
                  <span class="block text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ count.label | t }}</span>
                </a>
              } @else {
                <div class="px-3 py-2 text-center">
                  <p class="text-lg font-bold leading-6 text-navy">{{ followCount(count.tab) }}</p>
                  <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ count.label | t }}</p>
                </div>
              }
            }

          </div>


          <!-- Separated members: platform administrators only. -->
          @if (authService.isAdmin) {
            @let restricted = communityUser.directory?.restricted === true;
            <div class="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-amber-50 px-3 py-2 text-sm sm:px-5">
              <mat-icon class="!h-5 !w-5 !text-[20px] text-amber-700" aria-hidden="true">admin_panel_settings</mat-icon>
              @if (restricted) {
                <span class="rounded-full bg-amber-700 px-2 py-0.5 text-xs font-semibold text-white">{{ 'Separated member' | t }}</span>
                <span class="text-xs text-gray-600">{{ 'Separated members cannot find, contact, follow or connect with each other, or see posts by each other. Everyone else is unaffected.' | t }}</span>
              } @else {
                <span class="text-xs text-gray-600">{{ 'Not a separated member.' | t }} {{ 'Separated members cannot find, contact, follow or connect with each other, or see posts by each other. Everyone else is unaffected.' | t }}</span>
              }
              <button
                type="button"
                class="ml-auto rounded-lg border border-amber-700/40 bg-white px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                [disabled]="restrictionSaving()"
                (click)="setRestriction(communityUser, !restricted)"
              >
                {{ (restricted ? 'Remove from separated members' : 'Add to separated members') | t }}
              </button>
            </div>
          }

          <!-- =======================================================
               Profile information
               ======================================================= -->
          <div
            class="p-3 sm:p-5"
          >

            <!-- Bio -->
            @if (communityUser.bio) {

              <section>
                <p
                  class="text-xs
                         font-semibold
                         uppercase
                         tracking-wide
                         text-brand"
                >
                  {{ 'About' | t }}
                </p>

                <p
                  class="mt-1 max-w-3xl text-sm leading-6 text-gray-600"
                >
                  {{ communityUser.bio }}
                </p>
              </section>

            }


            <!-- Website (the place is shown under the name; countries are used for
                 search and country-first lists, not shown again here) -->
            @if (communityUser.website) {
            <div
              class="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3"
              [class.mt-3]="!!communityUser.bio"
            >

              @if (communityUser.website) {

                <div
                  class="min-w-0 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
                >
                  <p
                    class="text-xs
                           font-semibold
                           uppercase
                           tracking-wide
                           text-gray-500"
                  >
                    {{ 'Website' | t }}
                  </p>

                  <a
                    [href]="communityUser.website"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mt-1
                           inline-flex
                           items-center
                           gap-1
                           text-sm
                           font-semibold
                           text-brand
                           hover:text-navy"
                  >
                    {{ 'Visit website' | t }}

                    <mat-icon
                      class="!m-0 !h-4 !w-4 !text-[16px]"
                      aria-hidden="true"
                    >
                      open_in_new
                    </mat-icon>
                  </a>
                </div>

              }

            </div>
            }


            <!-- Professional profile: open to, experience, education,
                 certificates, skills, languages, portfolio, interests -->
            <app-professional-sections [user]="communityUser" [own]="isCurrentUser(communityUser.id)" />

            <!-- Written recommendations (accepted by the member before they show) -->
            <app-profile-recommendations
              [userId]="communityUser.id"
              [name]="communityUser.displayName"
              [own]="isCurrentUser(communityUser.id)"
              [connected]="connectionKnown() === 'connected'"
            />


            <!-- =====================================================
                 Community member activity: posts and comments in the
                 public Community (member-activity.component.ts)
                 ===================================================== -->
            <section
              class="border-gray-200"
              [class]="communityUser.bio || communityUser.website ? 'mt-4 border-t pt-3' : ''"
              aria-labelledby="member-activity-title"
            >
              <h2 id="member-activity-title" class="text-base font-semibold text-navy">{{ 'Community activity' | t }}</h2>
              <div class="mt-2">
                <app-member-activity [userId]="communityUser.id" [name]="communityUser.displayName" />
              </div>
            </section>

            <!-- Market: items this member sells (loads, and reads, only when scrolled to). -->
            @defer (on viewport) {
              <app-market-for-sale kind="member" [key]="communityUser.id" boxClass="mt-4 block border-t border-gray-200 pt-3" />
            } @placeholder {
              <div class="h-px"></div>
            }

          </div>

        </section>

      }

    </main>
  `,
})
export class CommunityUserProfileComponent implements OnInit {

  // =============================================================
  // Services
  // =============================================================

  private readonly route =
    inject(ActivatedRoute);

  private readonly userService =
    inject(CommunityUserService);

    protected readonly authService =
  inject(AuthService);

  protected readonly communityFollowStore =
    inject(CommunityFollowStore);

  protected readonly toast =
    inject(HotToastService);

  readonly pageTitleService =
    inject(PageTitleService);


  // =============================================================
  // UI state
  // =============================================================

  protected readonly user =
    signal<CommunityUser | null>(null);

  protected readonly loading =
    signal(true);

  protected readonly error =
    signal<string | null>(null);

  protected readonly followLoading =
    signal(false);

  protected readonly restrictionSaving =
    signal(false);

  /** Platform administrators: add this member to the separated members or take them out. */
  protected async setRestriction(member: CommunityUser, restricted: boolean): Promise<void> {
    this.restrictionSaving.set(true);
    try {
      await this.userService.setNetworkRestriction(member.id, restricted);
      // Read it back: the server wrote the directory entry.
      this.user.set((await this.userService.getUserById(member.id)) ?? member);
      this.toast.success(restricted ? 'Added to separated members.' : 'Removed from separated members.');
    } catch (error) {
      console.error('[CommunityUserProfile] Restriction failed:', error);
      this.toast.error('This did not save. Try again.');
    } finally {
      this.restrictionSaving.set(false);
    }
  }


  // =============================================================
  // Current follow state
  // =============================================================

  protected readonly followStats = [
    { tab: 'followers' as const, label: 'Followers' },
    { tab: 'following' as const, label: 'Following' },
  ];

  protected followCount(tab: 'followers' | 'following'): number | string {
    return this.followCounts()?.[tab] ?? '–';
  }

  protected readonly isFollowing =
    signal(false);

  /**
   * This member's Followers and Following counts, from the getFollowCounts
   * function (functions/src/follow-counts.ts). The rules keep who follows
   * whom private, so another member's lists can't be read here; null (shown
   * as a dash) until loaded or if it fails.
   */
  protected readonly followCounts =
    signal<FollowCounts | null>(null);

  /** The viewer's connection with this member (from getFollowCounts). */
  protected readonly connectionKnown = computed<ConnectionState | null>(() => {
    const counts = this.followCounts();
    return counts ? connectionState(this.authService.firebaseUser()?.uid ?? '', counts.connection) : null;
  });

  /** Connect pressed: keep the count in step. */
  protected connectionChanged(state: ConnectionState): void {
    this.followCounts.update((counts) => counts && {
      ...counts,
      connections: counts.connections + (state === 'connected' ? 1 : 0),
      connection: state === 'connected' ? { status: 'accepted', requesterId: '' } :
        state === 'sent' ? { status: 'pending', requesterId: this.authService.firebaseUser()?.uid ?? '' } : null,
    });
  }


  // =============================================================
  // Current authenticated user
  // =============================================================

  private currentUserId = '';


  // =============================================================
  // Constructor
  // =============================================================

  constructor() {

    this.pageTitleService.setTitle(
      'RondConnect',
    );

  }


  // =============================================================
  // Initialize
  // =============================================================

  ngOnInit(): void {

    void this.loadProfile();

  }


  // =============================================================
  // Load community profile
  // =============================================================

  private async loadProfile(): Promise<void> {
    const userId =
      this.route.snapshot.paramMap.get('userId')?.trim();

    if (!userId) {
      this.error.set(
        'The requested community profile could not be found.',
      );
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.user.set(null);
    this.isFollowing.set(false);
    this.followCounts.set(null);
    this.currentUserId = '';

    let communityUser: CommunityUser | null;

    // Load the public profile independently from social-graph data.
    try {
      communityUser = await this.userService.getUserById(userId);
    } catch (error) {
      console.error(
        '[CommunityUserProfile] Failed to load public profile:',
        error,
      );

      this.error.set(
        'Unable to load this community profile. Check your connection and try again.',
      );
      this.loading.set(false);
      return;
    }

    if (!communityUser) {
      this.error.set(
        'This community member does not exist or is no longer available.',
      );
      this.loading.set(false);
      return;
    }

    // A successfully loaded profile should remain visible even if a
    // follower/following query is denied by Firestore rules.
    // Separated members: one does not see another (administrators always do).
    if (!this.authService.isAdmin) {
      const viewer = await this.userService.viewerRestriction();
      if (hiddenFromViewer(viewer.restricted, viewer.id, communityUser)) {
        this.error.set(
          'This community member does not exist or is no longer available.',
        );
        this.loading.set(false);
        return;
      }
    }

    this.user.set(communityUser);

    try {
      this.currentUserId = await this.getCurrentUserId();
    } catch (error) {
      console.error(
        '[CommunityUserProfile] Failed to resolve current user:',
        error,
      );
    }

    const followTasks: Array<{
      name: string;
      task: () => Promise<unknown>;
    }> = [
      {
        name: 'follow counts',
        task: () => this.loadFollowCounts(communityUser.id),
      },
    ];

    if (
      this.currentUserId &&
      this.currentUserId !== communityUser.id
    ) {
      followTasks.push({
        name: 'follow status',
        task: () =>
          this.loadFollowStatus(
            this.currentUserId,
            communityUser.id,
          ),
      });
    }

    const results = await Promise.allSettled(
      followTasks.map(({ task }) => task()),
    );

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(
          `[CommunityUserProfile] Failed to load ${followTasks[index].name}:`,
          result.reason,
        );
      }
    });

    this.loading.set(false);
  }

  // =============================================================
  // Follower and following counts
  // =============================================================

  private async loadFollowCounts(userId: string): Promise<void> {
    const call = httpsCallable<{ userId: string }, FollowCounts>(
      firebaseFunctions,
      'getFollowCounts',
    );
    const counts = (await call({ userId })).data;
    if (this.user()?.id === userId) {
      this.followCounts.set(counts);
    }
  }


  // =============================================================
  // Get authenticated user ID
  // =============================================================

  private getCurrentUserId(): string {
    return this.authService.user()?.id ?? '';
  }


  // =============================================================
  // Load follow status
  // =============================================================

  private async loadFollowStatus(
    followerId: string,
    followingId: string,
  ): Promise<void> {

    const following =
      await this.communityFollowStore.checkFollowing(
        followerId,
        followingId,
      );

    this.isFollowing.set(
      following,
    );

  }


  // =============================================================
  // Toggle follow
  // =============================================================

  protected async toggleFollow(
    followingId: string,
  ): Promise<void> {

    if (
      !this.currentUserId ||
      !followingId ||
      this.currentUserId === followingId ||
      this.followLoading()
    ) {

      return;

    }


    this.followLoading.set(true);


    try {

      const following =
        await this.communityFollowStore.toggleFollow(
          this.currentUserId,
          followingId,
        );


      this.isFollowing.set(
        following,
      );


      // Show the new Followers count at once, then the server's count.
      this.followCounts.update((counts) =>
        counts ? { ...counts, followers: Math.max(0, counts.followers + (following ? 1 : -1)) } : counts,
      );
      void this.loadFollowCounts(followingId).catch((error) =>
        console.error('[CommunityUserProfile] Follow succeeded, but refreshing the counts failed:', error),
      );


      if (following) {

        this.toast.success(
          'You are now following this member.',
        );

      } else {

        this.toast.success(
          'You are no longer following this member.',
        );

      }

    } catch (error) {

      console.error(
        '[CommunityUserProfile] Failed to update follow:',
        error,
      );

      this.toast.error(
        'Unable to update the follow status. Please try again.',
      );

    } finally {

      this.followLoading.set(false);

    }

  }


  // =============================================================
  // Determine whether this is the current user's profile
  // =============================================================

  protected isCurrentUser(
    userId: string,
  ): boolean {

    return (
      !!this.currentUserId &&
      this.currentUserId === userId
    );

  }


  // =============================================================
  // Display name
  // =============================================================

  protected communityUserName(
    user: CommunityUser,
  ): string {

    return (
      user.preferredName?.trim() ||
      user.displayName?.trim() ||
      'Zebron User'
    );

  }


  // =============================================================
  // Location
  // =============================================================

  protected communityUserLocation(
    user: CommunityUser,
  ): string {

    return [
      user.city,
      user.state,
      user.currentCountry,
    ]
      .map(
        (value) => value?.trim(),
      )
      .filter(Boolean)
      .join(', ');

  }


  // =============================================================
  // Initials
  // =============================================================

  protected initials(
    value: string,
  ): string {

    const parts =
      value
        .trim()
        .split(/\s+/)
        .filter(Boolean);


    if (parts.length === 0) {

      return 'ZU';

    }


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

}