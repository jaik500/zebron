import {
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
} from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';

import { AuthService } from '../../../../core/services/auth.service';

import { CommunityStore } from '../../store/community.store';
import { CommunityModerationService } from '../../services/community-moderation.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CommunityScopeService } from '../../services/community-scope.service';

@Component({
  selector: 'app-community-sidebar',
  standalone: true,

  imports: [
    RouterLink,
    RouterLinkActive,

    MatButtonModule,
    MatIconModule,
    MatListModule,
    TranslatePipe,
  ],

  template: `
    <div class="space-y-6">

      <!-- ============================================================
           MAIN NAVIGATION
           ============================================================ -->

      <section>

        <h2
          class="px-3 text-xs font-semibold
                 uppercase tracking-wider
                 text-[#6F8B92]"
        >
          Community
        </h2>


        <div class="mt-2 space-y-1">

          <!-- ========================================================
               HOME
               ======================================================== -->

          <button
            mat-button
            type="button"
            class="!w-full !justify-start
                   !rounded-xl
                   !text-[#032D42]
                   hover:!bg-[#E5F4F4]
                   hover:!text-[#007979]"
            [class.!bg-[#E5F4F4]]="
              store.feedMode() === 'home'
            "
            [class.!text-[#007979]]="
              store.feedMode() === 'home'
            "
            (click)="selectHome()"
          >

            <mat-icon
              [class.!text-[#007979]]="
                store.feedMode() === 'home'
              "
            >
              home
            </mat-icon>

            <span class="ml-2">
              Home
            </span>

          </button>


          <!-- ========================================================
               TRENDING
               ======================================================== -->

          <button
            mat-button
            type="button"
            class="!w-full !justify-start
                   !rounded-xl
                   !text-[#032D42]
                   hover:!bg-[#E5F4F4]
                   hover:!text-[#007979]"
            [class.!bg-[#E5F4F4]]="
              store.feedMode() === 'trending'
            "
            [class.!text-[#007979]]="
              store.feedMode() === 'trending'
            "
            (click)="selectTrending()"
          >

            <mat-icon
              [class.!text-[#007979]]="
                store.feedMode() === 'trending'
              "
            >
              local_fire_department
            </mat-icon>

            <span class="ml-2">
              Trending
            </span>

          </button>


          <!-- ========================================================
               FOLLOWING
               ======================================================== -->

          <button
            mat-button
            type="button"
            class="!w-full !justify-start
                   !rounded-xl
                   !text-[#032D42]
                   hover:!bg-[#E5F4F4]
                   hover:!text-[#007979]"
            [class.!bg-[#E5F4F4]]="
              store.feedMode() === 'following'
            "
            [class.!text-[#007979]]="
              store.feedMode() === 'following'
            "
            (click)="selectFollowing()"
          >

            <mat-icon
              [class.!text-[#007979]]="
                store.feedMode() === 'following'
              "
            >
              people
            </mat-icon>

            <span class="ml-2">
              Following
            </span>

          </button>


          <!-- ========================================================
               SAVED
               ======================================================== -->

          <button
            mat-button
            type="button"
            class="!w-full !justify-start
                   !rounded-xl
                   !text-[#032D42]
                   hover:!bg-[#E5F4F4]
                   hover:!text-[#007979]"
            [class.!bg-[#E5F4F4]]="
              store.feedMode() === 'saved'
            "
            [class.!text-[#007979]]="
              store.feedMode() === 'saved'
            "
            (click)="selectSaved()"
          >

            <mat-icon
              [class.!text-[#007979]]="
                store.feedMode() === 'saved'
              "
            >
              bookmark
            </mat-icon>

            <span class="ml-2">
              Saved
            </span>

          </button>

          <!-- MY PROFILE: the signed-in member's Community profile -->
          @if (myUserId(); as uid) {
            <a
              mat-button
              class="!w-full !justify-start
                     !rounded-xl
                     !text-[#032D42]
                     hover:!bg-[#E5F4F4]
                     hover:!text-[#007979]"
              [routerLink]="['/community/users', uid]"
              routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
            >
              <mat-icon>account_circle</mat-icon>
              <span class="ml-2">
                My profile
              </span>
            </a>
          }

          <!-- COMMUNITIES (official) and GROUPS (members make), public RondConnect only -->
          @if (!scope.isOrganizationCommunity()) {
            <a
              mat-button
              class="!w-full !justify-start
                     !rounded-xl
                     !text-[#032D42]
                     hover:!bg-[#E5F4F4]
                     hover:!text-[#007979]"
              routerLink="/community/communities"
              routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
              data-testid="sidebar-communities"
            >
              <mat-icon>groups</mat-icon>
              <span class="ml-2">
                {{ 'Communities' | t }}
              </span>
            </a>
            <a
              mat-button
              class="!w-full !justify-start
                     !rounded-xl
                     !text-[#032D42]
                     hover:!bg-[#E5F4F4]
                     hover:!text-[#007979]"
              routerLink="/community/groups"
              routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
              data-testid="sidebar-groups"
            >
              <mat-icon>diversity_3</mat-icon>
              <span class="ml-2">
                {{ 'Groups' | t }}
              </span>
            </a>
          }

          <!-- COMPANIES: the company directory (/companies), public RondConnect only -->
          @if (!scope.isOrganizationCommunity()) {
            <a
              mat-button
              class="!w-full !justify-start
                     !rounded-xl
                     !text-[#032D42]
                     hover:!bg-[#E5F4F4]
                     hover:!text-[#007979]"
              routerLink="/companies"
              routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
              data-testid="sidebar-companies"
            >
              <mat-icon>business</mat-icon>
              <span class="ml-2">
                {{ 'Companies' | t }}
              </span>
            </a>
            <!-- SERVICES: the services marketplace (/services, plan 3a) -->
            <a
              mat-button
              class="!w-full !justify-start
                     !rounded-xl
                     !text-[#032D42]
                     hover:!bg-[#E5F4F4]
                     hover:!text-[#007979]"
              routerLink="/services"
              routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
              data-testid="sidebar-services"
            >
              <mat-icon>storefront</mat-icon>
              <span class="ml-2">
                {{ 'Services' | t }}
              </span>
            </a>
            <!-- MARKET: goods for sale (/market, plan 6a) -->
            <a
              mat-button
              class="!w-full !justify-start
                     !rounded-xl
                     !text-[#032D42]
                     hover:!bg-[#E5F4F4]
                     hover:!text-[#007979]"
              routerLink="/market"
              routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
              data-testid="sidebar-market"
            >
              <mat-icon>sell</mat-icon>
              <span class="ml-2">
                {{ 'Market' | t }}
              </span>
            </a>
          }

        </div>

      </section>


      <!-- ============================================================
           ADMINISTRATION
           ADMIN ONLY
           ============================================================ -->

      @if (canModerate()) {

        <section>

          <div
            class="border-t border-[#D8E5E8] pt-4"
          >

            <h2
              class="px-3 text-xs font-semibold
                     uppercase tracking-wider
                     text-[#6F8B92]"
            >
              Administration
            </h2>


            <div class="mt-2">

              <a
                mat-button
                [routerLink]="topicsRoute()"
                routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
                [routerLinkActiveOptions]="{
                  exact: true
                }"
                class="!w-full !justify-start
                       !rounded-xl
                       !text-[#032D42]
                       hover:!bg-[#E5F4F4]
                       hover:!text-[#007979]"
              >
                <mat-icon
                  class="!text-[#032D42]"
                  routerLinkActive="!text-[#007979]"
                >
                  settings
                </mat-icon>
                <span class="ml-2">
                  Topics
                </span>
              </a>

              <a
                mat-button
                [routerLink]="moderationRoute()"
                routerLinkActive="!bg-[#E5F4F4] !text-[#007979]"
                [routerLinkActiveOptions]="{
                  exact: true
                }"
                class="!w-full !justify-start
                       !rounded-xl
                       !text-[#032D42]
                       hover:!bg-[#E5F4F4]
                       hover:!text-[#007979]"
              >
                <mat-icon
                  class="!text-[#032D42]"
                  routerLinkActive="!text-[#007979]"
                >
                  shield
                </mat-icon>
                <span class="ml-2">
                  Moderation
                </span>
              </a>

            </div>

          </div>

        </section>

      }


      <!-- ============================================================
           TOPICS
           ============================================================ -->

      <section>

        <h2
          class="px-3 text-xs font-semibold
                 uppercase tracking-wider
                 text-[#6F8B92]"
        >
          Topics
        </h2>


        <div class="mt-2 space-y-1">

          @for (
            topic of store.topics();
            track topic.id
          ) {

            <button
              mat-button
              type="button"
              class="!w-full !justify-start
                     !rounded-xl
                     !text-[#032D42]
                     hover:!bg-[#E5F4F4]
                     hover:!text-[#007979]"
              [class.!bg-[#E5F4F4]]="
                store.selectedTopicId() === topic.id
              "
              [class.!text-[#007979]]="
                store.selectedTopicId() === topic.id
              "
              (click)="selectTopic(topic.id)"
            >

              @if (topic.icon) {

                <span
                  class="mr-2 text-base"
                  aria-hidden="true"
                >
                  {{ topic.icon }}
                </span>

              } @else {

                <mat-icon
                  [class.!text-[#007979]]="
                    store.selectedTopicId() === topic.id
                  "
                >
                  forum
                </mat-icon>

              }


              <span class="truncate">
                {{ topic.name }}
              </span>

            </button>

          }

        </div>

      </section>

      <!-- The rules everyone on RondConnect follows. -->
      <a
        routerLink="/community/standards"
        class="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#475D66] hover:bg-[#E5F4F4] hover:text-[#007979]"
      >
        <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">gavel</mat-icon>
        {{ 'Community Standards' | t }}
      </a>

    </div>
  `,

  changeDetection:
    ChangeDetectionStrategy.OnPush,
})
export class CommunitySidebarComponent {

  // ============================================================
  // SERVICES
  // ============================================================

  /**
   * Authentication service.
   *
   * `isAdmin` is the existing application-level
   * administrator check used by adminGuard.
   */
  readonly authService =
    inject(AuthService);


  // ============================================================
  // STORE
  // ============================================================

  readonly store =
    inject(CommunityStore);

  private readonly moderation =
    inject(CommunityModerationService);

  protected readonly scope =
    inject(CommunityScopeService);

  /**
   * Administration links: platform admins (public Community) and
   * organization managers, admins and owners (their community).
   */
  canModerate(): boolean {
    return this.moderation.canModerate();
  }

  /** The signed-in member's id, for the My profile link. */
  myUserId(): string | null {
    return (
      this.authService.user()?.id ??
      this.authService.firebaseUser()?.uid ??
      null
    );
  }

  topicsRoute(): string[] {
    return this.scope.isOrganizationCommunity()
      ? [...this.scope.homeRoute(), 'topics']
      : ['/admin/community/topics'];
  }

  moderationRoute(): string[] {
    return this.scope.isOrganizationCommunity()
      ? [...this.scope.homeRoute(), 'moderation']
      : ['/admin/community/moderation'];
  }


  // ============================================================
  // HOME
  // ============================================================

  /**
   * Select the Home feed.
   *
   * Home is a top-level feed mode, so it must use
   * CommunityStore.selectFeedMode() rather than
   * CommunityStore.selectTopic(null).
   */
  async selectHome(): Promise<void> {

    await this.store.selectFeedMode(
      'home',
    );

  }


  // ============================================================
  // TRENDING
  // ============================================================

  /**
   * Select the Trending feed.
   *
   * Trending is a top-level feed mode owned by
   * CommunityStore.
   */
  async selectTrending(): Promise<void> {

    await this.store.selectFeedMode(
      'trending',
    );

  }


  // ============================================================
  // FOLLOWING
  // ============================================================

  /**
   * Select the Following feed.
   *
   * CommunityStore is responsible for loading the users
   * followed by the current user and retrieving their posts.
   */
  async selectFollowing(): Promise<void> {

    await this.store.selectFeedMode(
      'following',
    );

  }


  // ============================================================
  // SAVED
  // ============================================================

  /**
   * Select the Saved feed.
   */
  async selectSaved(): Promise<void> {

    await this.store.selectFeedMode(
      'saved',
    );

  }


  // ============================================================
  // TOPIC
  // ============================================================

  /**
   * Select a specific Community topic.
   *
   * Topics remain separate from the top-level feed modes.
   */
  async selectTopic(
    topicId: string,
  ): Promise<void> {

    await this.store.selectTopic(
      topicId,
    );

  }

}