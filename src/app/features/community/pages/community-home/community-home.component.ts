import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';

import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HotToastService } from '@ngxpert/hot-toast';

import {
  CommunityGroupHeaderComponent,
  CommunityGroupTab,
} from '../../components/community-group-header/community-group-header.component';
import { CommunityGroupService } from '../../services/community-group.service';
import { groupRoute, isPrivateGroup } from '../../models/community-group.model';
import { I18nService } from '../../../../core/i18n/i18n.service';

import {
  MatButtonModule,
} from '@angular/material/button';

import {
  MatCardModule,
} from '@angular/material/card';

import {
  MatDividerModule,
} from '@angular/material/divider';

import {
  MatIconModule,
} from '@angular/material/icon';

import {
  MatSidenavModule,
} from '@angular/material/sidenav';

import {
  MatToolbarModule,
} from '@angular/material/toolbar';

import {
  MatDialog,
  MatDialogModule,
} from '@angular/material/dialog';

import {
  MatMenuModule,
} from '@angular/material/menu';

import {
  MatTooltipModule,
} from '@angular/material/tooltip';

import {
  CommunityPostComposerComponent,
  CommunityPostComposerData,
} from '../../components/community-post-composer/community-post-composer.component';

import {
  CommunityStore,
} from '../../store/community.store';

import {
  CommunityFeedComponent,
} from '../../components/community-feed/community-feed.component';
import { CommunityFeedCountryComponent } from '../../components/community-feed-country/community-feed-country.component';

import {
  CommunitySidebarComponent,
} from '../../components/community-sidebar/community-sidebar.component';

import {
  CommunityTrendingComponent,
} from '../../components/community-trending/community-trending.component';

import {
  AuthService,
} from '../../../../core/services/auth.service';

import {
  PageTitleService,
} from '../../../../core/services/page-title.service';

import {
  ChatStore,
} from '../../chat/store/chat.store';

import {
  ChatConversation,
} from '../../chat/models/chat-conversation.model';

import {
  ChatParticipant,
} from '../../chat/models/chat-participant.model';


import { CommunityModerationService } from '../../services/community-moderation.service';
import { CommunityScopeService } from '../../services/community-scope.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { NetworkNavItem, networkMeItem, networkMessagesItem, networkNavItems } from '../../../../shared/components/app-nav-bar/network-nav';

@Component({
  selector: 'app-community-home',

  standalone: true,

  imports: [
    RouterLink,
    CommunityGroupHeaderComponent,

    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatIconModule,
    MatSidenavModule,
    MatToolbarModule,
    MatDialogModule,
    MatMenuModule,
    MatTooltipModule,

    CommunitySidebarComponent,
    CommunityFeedComponent,
    CommunityFeedCountryComponent,
    CommunityTrendingComponent,
    TranslatePipe,
  ],

  template: `
    <!-- zb-community-shell: the sidenav container and content don't clip or
         scroll (Material sets overflow on them), so position: sticky works
         against the page scroll: the Community bar on phones and tablets, the
         side columns from lg up. -->
    <mat-sidenav-container
      class="zb-community-shell
             min-h-[calc(100vh-56px)]
             bg-canvas
             mt-14"
    >

      <!-- ==========================================================
           MOBILE NAVIGATION
           ========================================================== -->

      <!-- Fixed to the screen below the top bar (fixedTopGap 56, its height), so opening
           it after scrolling doesn't jump back to the top of the page. -->
      <mat-sidenav
        #mobileNav
        mode="over"
        [fixedInViewport]="true"
        [fixedTopGap]="56"
        class="w-72 bg-white p-5"
      >

        <div
          class="mb-6
                 flex
                 items-center
                 justify-between"
        >

          <h2
            class="text-lg
                   font-semibold
                   text-navy"
          >
            {{ communityName() | t }}
          </h2>


          <button
            mat-icon-button
            type="button"
            [attr.aria-label]="'Close navigation' | t"
            class="!text-navy"
            (click)="mobileNav.close()"
          >
            <mat-icon>
              close
            </mat-icon>
          </button>

        </div>


        <app-community-sidebar />

      </mat-sidenav>


      <!-- ==========================================================
           CONTENT
           ========================================================== -->

      <mat-sidenav-content class="zb-community-shell">

        <!-- ========================================================
             COMMUNITY HEADER
             ======================================================== -->

        <!-- Sticky on every screen, just below Zebron's fixed top bar
             (top-14, 56 px; the page starts at mt-14), so the Create a post
             and Messages buttons stay visible while scrolling. The bar is
             h-10 (40 px); the side columns stick below it. -->
        <div
          class="zb-community-bar
                 sticky
                 top-14
                 z-20
                 border-b
                 border-black/10
                 bg-linear-to-r
                 from-brand-dark
                 via-brand
                 to-brand
                 shadow-[0_2px_8px_rgba(3,45,66,0.18)]"
        >

          <div
            class="mx-auto
                   flex
                   h-10
                   max-w-7xl
                   items-center
                   gap-1
                   px-2
                   sm:gap-3
                   sm:px-6
                   lg:px-8"
          >

            <!-- ====================================================
                 MOBILE MENU
                 ==================================================== -->

            <button
              mat-icon-button
              type="button"
              class="lg:!hidden
                     !text-white"
              [attr.aria-label]="'Open community navigation' | t"
              (click)="mobileNav.open()"
            >
              <mat-icon>
                menu
              </mat-icon>
            </button>


            <!-- ====================================================
                 COMMUNITY TITLE
                 ==================================================== -->

            <div
              class="min-w-0
                     flex-1"
            >

              <!-- Phones: which feed this is (the side menu is behind ☰). -->
              <p class="truncate text-[15px] font-semibold tracking-tight text-white sm:hidden">
                {{ sectionTitle() | t }}
              </p>

              <p class="hidden items-center gap-1.5 text-[13px] font-medium text-white sm:flex">
                <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-[16px] text-white/70">diversity_3</mat-icon>
                <span class="truncate">{{ 'Connect, share and grow together.' | t }}</span>
              </p>

            </div>


            <!-- "Posts from": the public feed's country (Home and Trending). -->
            <app-community-feed-country #countryPicker class="max-sm:hidden" />
            <span aria-hidden="true" class="mx-1 hidden h-5 w-px bg-always-white/25 sm:block"></span>


            <!-- CREATE A POST: in reach after scrolling past the "Share something" card. -->
            @if (canCompose()) {
              <button
                mat-icon-button
                type="button"
                data-testid="header-create-post"
                [attr.aria-label]="'Create a post' | t"
                [matTooltip]="'Create a post' | t"
                class="!text-white hover:!bg-always-white/10"
                (click)="openPostComposer()"
              >
                <mat-icon>add_circle</mat-icon>
              </button>
            }


            <!-- ====================================================
                 MESSAGES
                 ==================================================== -->

            <button
              mat-icon-button
              type="button"
              [matMenuTriggerFor]="messagesMenu"
              aria-label="Messages"
              matTooltip="Messages"
              class="relative
                     !text-white
                     hover:!bg-always-white/10"
            >

              <mat-icon>
                forum
              </mat-icon>


              <!-- ==================================================
                   TOTAL UNREAD MESSAGE BADGE
                   ================================================== -->

          @if (unreadChatCount() > 0) {
 <span
  class="pointer-events-none
         absolute
         bottom-0
         right-0
         z-20
         flex
         h-4
         min-w-4
         translate-x-1/4
         translate-y-1/4
         items-center
         justify-center
         rounded-full
         bg-red-600
         px-1
         text-[10px]
         font-bold
         leading-none
         text-white
         ring-2
         ring-brand"
>
    {{
      unreadChatCount() > 99
        ? '99+'
        : unreadChatCount()
    }}
  </span>
}

            </button>


            <!-- ====================================================
                 MESSAGES MATERIAL MENU
                 ==================================================== -->

            <mat-menu
              #messagesMenu="matMenu"
              xPosition="before"
              yPosition="below"
              panelClass="community-messages-menu"
            >

              <!-- ==================================================
                   MENU HEADER
                   ================================================== -->

              <div
                class="flex
                       w-full
                       items-center
                       justify-between
                       border-b
                       border-slate-200
                       px-4
                       py-3"
              >

                <div
                  class="flex
                         items-center
                         gap-2"
                >

                  <mat-icon
                    class="!text-brand-end"
                  >
                    chat
                  </mat-icon>


                  <span
                    class="text-base
                           font-semibold
                           text-slate-800"
                  >
                    Messages
                  </span>

                </div>


                @if (unreadChatCount() > 0) {

                  <span
                    class="text-xs
                           font-medium
                           text-brand-end"
                  >
                    {{ '{0} unread' | t: [unreadChatCount()] }}
                  </span>

                }

              </div>


              <!-- ==================================================
                   EMPTY STATE
                   ================================================== -->

              @if (
                messageConversations().length === 0
              ) {

                <div
                  class="flex
                         w-full
                         flex-col
                         items-center
                         px-6
                         py-10
                         text-center"
                >

                  <mat-icon
                    class="!mb-2
                           !h-10
                           !w-10
                           !text-4xl
                           !text-slate-300"
                  >
                    chat_bubble_outline
                  </mat-icon>


                  <span
                    class="text-sm
                           font-medium
                           text-slate-600"
                  >
                    {{ 'No unread messages' | t }}
                  </span>


                  <span
                    class="mt-1
                           text-xs
                           text-slate-600"
                  >
                    {{ 'Your unread conversations will appear here.' | t }}
                  </span>

                </div>

              } @else {

                <!-- ================================================
                     UNREAD CONVERSATIONS
                     ================================================ -->

                @for (
                  conversation of messageConversations();
                  track conversation.id
                ) {

                  <button
                    mat-menu-item
                    type="button"
                    class="!h-auto
                           !min-h-0
                           !w-full
                           !px-4
                           !py-3"
                    (click)="
                      openChatConversation(
                        conversation.id
                      )
                    "
                  >

                    <div
                      class="flex
                             w-full
                             min-w-0
                             items-center
                             gap-3"
                    >

                      <!-- ==========================================
                           PROFILE IMAGE
                           ========================================== -->

                      <div
                        class="flex
                               h-10
                               w-10
                               shrink-0
                               items-center
                               justify-center
                               overflow-hidden
                               rounded-full
                               bg-brand-soft"
                      >

                        @if (
                          getOtherParticipant(
                            conversation
                          )?.photoUrl
                        ) {

                          <img loading="lazy" decoding="async"
                            [src]="
                              getOtherParticipant(
                                conversation
                              )?.photoUrl
                            "
                            [alt]="
                              (getOtherParticipant(
                                conversation
                              )?.displayName ??
                              'Community member') | t"
                            class="h-full
                                   w-full
                                   object-cover"
                          />

                        } @else {

                          <span
                            class="text-xs
                                   font-bold
                                   text-brand-end"
                          >
                            {{
                              getInitials(
                                getOtherParticipant(
                                  conversation
                                )?.displayName
                              )
                            }}
                          </span>

                        }

                      </div>


                      <!-- ==========================================
                           MESSAGE INFORMATION
                           ========================================== -->

                      <div
                        class="min-w-0
                               flex-1"
                      >

                        <!-- ========================================
                             NAME + UNREAD COUNT
                             ======================================== -->

                        <div
                          class="flex
                                 min-w-0
                                 w-full
                                 items-center
                                 gap-3"
                        >

                          <!-- NAME -->

                          <span
                            class="min-w-0
                                   flex-1
                                   truncate
                                   text-sm
                                   leading-5
                                   font-bold
                                   text-slate-900"
                          >
                            {{ (getOtherParticipant(
                                conversation
                              )?.displayName ??
                              'Community member') | t }}
                          </span>


                          <!-- UNREAD COUNT -->

                          @if (
                            getUnreadCount(
                              conversation
                            ) > 0
                          ) {

                            <span
                              class="flex
                                     h-5
                                     min-w-5
                                     shrink-0
                                     items-center
                                     justify-center
                                     rounded-full
                                     bg-red-600
                                     px-1.5
                                     text-[10px]
                                     font-bold
                                     leading-none
                                     text-white"
                            >
                              {{
                                getUnreadCount(
                                  conversation
                                ) > 99
                                  ? '99+'
                                  : getUnreadCount(
                                      conversation
                                    )
                              }}
                            </span>

                          }

                        </div>


                        <!-- ========================================
                             MESSAGE + TIME
                             ======================================== -->

                        <div
                          class="flex
                                 min-w-0
                                 w-full
                                 items-center
                                 gap-3"
                        >

                          <!-- MESSAGE -->

                          <span
                            class="min-w-0
                                   flex-1
                                   truncate
                                   text-xs
                                   leading-5
                                   font-medium
                                   text-slate-700"
                          >
                            {{
                              getLatestMessage(
                                conversation
                              )
                            }}
                          </span>


                          <!-- TIME -->

                          <span
                            class="shrink-0
                                   whitespace-nowrap
                                   text-[10px]
                                   leading-5
                                   text-slate-600"
                          >
                            {{
                              formatChatDate(
                                conversation.lastMessageAt
                              )
                            }}
                          </span>

                        </div>

                      </div>

                    </div>

                  </button>

                }

              }


              <!-- ==================================================
                   VIEW ALL MESSAGES
                   ================================================== -->

              <div
                class="border-t
                       border-slate-200"
              >

                <button
                  mat-menu-item
                  type="button"
                  class="!justify-center
                         !text-sm
                         !font-medium
                         !text-brand-end"
                  (click)="openAllMessages()"
                >

                  <mat-icon>
                    forum
                  </mat-icon>

                  <span>
                    {{ 'View all messages' | t }}
                  </span>

                </button>

              </div>

            </mat-menu>


            <!-- PEOPLE DIRECTORY (/community/people) -->

            <a
              mat-icon-button
              routerLink="/community/people"
              [attr.aria-label]="'Find people' | t"
              [matTooltip]="'Find people' | t"
              class="!text-white hover:!bg-always-white/10 max-sm:!hidden"
            >
              <mat-icon>person_search</mat-icon>
            </a>

            <!-- ====================================================
                 MORE (⋮), every screen size: Communities, Groups
                 and Settings (notifications: the bell in the top bar); on phones also Posts from and Find people,
                 which are in the bar from 640 px.
                 ==================================================== -->

            <button
              mat-icon-button
              type="button"
              data-testid="community-more"
              [matMenuTriggerFor]="moreMenu"
              [attr.aria-label]="'More' | t"
              [matTooltip]="'More' | t"
              class="relative !text-white hover:!bg-always-white/10"
            >
              <mat-icon>more_vert</mat-icon>
            </button>

            <mat-menu #moreMenu="matMenu" xPosition="before">
              <!-- The phone network bar's destinations (Network, Jobs, Messages, Me), for the public feed. -->
              @if (networkMenuItems(); as items) {
                @for (item of items; track item.url) {
                  <a mat-menu-item [routerLink]="item.url" [attr.data-testid]="'feed-menu-' + item.label.toLowerCase()">
                    <mat-icon>{{ item.icon }}</mat-icon>
                    <span>{{ item.label | t }}</span>
                  </a>
                }
                <mat-divider></mat-divider>
              }
              @if (countryPicker.visible()) {
                <button mat-menu-item type="button" class="sm:!hidden" [matMenuTriggerFor]="countrySubmenu">
                  <mat-icon>public</mat-icon>
                  <span class="flex flex-col leading-tight">
                    <span>{{ 'Posts from' | t }}</span>
                    <span class="text-xs text-slate-500">{{ countryPicker.currentLabel() }}</span>
                  </span>
                </button>
              }
              @if (!isOrganizationCommunity()) {
                <a mat-menu-item routerLink="/community/communities">
                  <mat-icon>groups</mat-icon>
                  <span>{{ 'Communities' | t }}</span>
                </a>
                <a mat-menu-item routerLink="/community/groups">
                  <mat-icon>diversity_3</mat-icon>
                  <span>{{ 'Groups' | t }}</span>
                </a>
              }
              <a mat-menu-item class="sm:!hidden" routerLink="/community/people">
                <mat-icon>person_search</mat-icon>
                <span>{{ 'Find people' | t }}</span>
              </a>
              @if (canModerateCommunity()) {
                <a mat-menu-item [routerLink]="communityTopicsRoute()">
                  <mat-icon>settings</mat-icon>
                  <span>{{ 'Settings' | t }}</span>
                </a>
              }
            </mat-menu>

            <!-- Posts from, inside the ⋮ menu: the same options as the pill. -->
            <mat-menu #countrySubmenu="matMenu">
              @for (option of countryPicker.options(); track option.code) {
                <button
                  mat-menu-item
                  type="button"
                  (click)="countryPicker.choose(option.code)"
                  [attr.aria-current]="option.code === countryPicker.feedCountry() ? 'true' : null"
                >
                  <mat-icon [style.color]="option.code === countryPicker.feedCountry() ? 'var(--text-color-brand)' : null">{{ option.code === countryPicker.feedCountry() ? 'check' : (option.code ? 'flag' : 'public') }}</mat-icon>
                  <span [class.font-semibold]="option.code === countryPicker.feedCountry()">{{ option.label | t }}</span>
                </button>
              }
            </mat-menu>

          </div>

        </div>


        <!-- ========================================================
             MAIN LAYOUT
             ======================================================== -->

        <!-- Phones: 4 px at the sides, so post cards use the whole width. -->
        <main
          class="mx-auto
                 max-w-7xl
                 px-1
                 py-4
                 sm:py-6
                 sm:px-6
                 lg:px-8"
        >

          <div
            class="grid
                   grid-cols-1
                   gap-6
                   lg:grid-cols-[220px_minmax(0,1fr)_280px]"
          >

            <!-- ====================================================
                 LEFT NAVIGATION
                 ==================================================== -->

            <aside
              class="hidden
                     lg:block"
            >

              <!-- Stays below Zebron's top bar while the feed scrolls;
                   scrolls on its own when taller than the screen. -->
              <div
                class="zb-side-column
                       sticky
                       top-[7rem]
                       max-h-[calc(100vh-8rem)]
                       overflow-y-auto
                       overscroll-contain
                       pb-1"
              >

                <app-community-sidebar />

              </div>

            </aside>


            <!-- ====================================================
                 CENTER FEED
                 ==================================================== -->

            <section
              class="min-w-0"
            >

              <!-- A joinable community's page (network plan 1d): its header and
                   tabs; members post, the feed shows its posts only. -->
              @if (groupPage) {
                <app-community-group-header [(tab)]="groupTab" />
              }

              <!-- COMPOSER -->
              @if (canCompose()) {

              <mat-card
                class="mb-5
                       !rounded-2xl
                       !border
                       !border-brand-line-soft
                       !bg-white
                       !shadow-none"
              >

                <button
                  mat-button
                  type="button"
                  class="!h-auto
                         !w-full
                         !justify-start
                         !rounded-t-2xl
                         !rounded-b-none
                         !px-4
                         !py-4
                         !text-left
                         !text-ink-faint
                         hover:!bg-brand-soft"
                  (click)="openPostComposer()"
                >

                  <mat-icon
                    class="!text-brand"
                  >
                    edit
                  </mat-icon>

                  <span
                    class="ml-2"
                  >
                    {{ 'Share something with the community...' | t }}
                  </span>

                </button>


                <mat-divider
                  class="!border-brand-line-soft"
                />


                <div
                  class="flex
                         items-center
                         gap-1
                         px-2
                         py-2"
                  [class]="showQuiz ? fourOnPhones : ''"
                >

                  <button
                    mat-button
                    type="button"
                    class="!text-brand
                           hover:!bg-brand-soft"
                    (click)="openPostComposer({ startWith: 'photo' })"
                  >

                    <mat-icon>
                      image
                    </mat-icon>

                    Photo

                  </button>


                  <button
                    mat-button
                    type="button"
                    class="!text-brand
                           hover:!bg-brand-soft"
                    (click)="openPostComposer({ startWith: 'resource' })"
                  >

                    <mat-icon>
                      link
                    </mat-icon>

                    {{ 'Resource' | t }}

                  </button>


                  <button
                    mat-button
                    type="button"
                    class="!text-brand
                           hover:!bg-brand-soft"
                    (click)="openPostComposer({ withPoll: true })"
                  >

                    <mat-icon>
                      poll
                    </mat-icon>

                    {{ 'Poll' | t }}

                  </button>


                  <!-- A page, not a post: the Quiz of the Week. -->
                  @if (showQuiz) {
                    <a
                      mat-button
                      routerLink="/community/quiz"
                      class="!text-brand
                             hover:!bg-brand-soft"
                      [attr.aria-label]="'Quiz of the Week' | t"
                      data-testid="home-quiz"
                    >

                      <mat-icon>
                        quiz
                      </mat-icon>

                      {{ 'Quiz' | t }}

                    </a>
                  }

                </div>

              </mat-card>
              }


              <!-- ==================================================
                   ACTIVE TOPIC
                   ================================================== -->

              @if (store.selectedTopic()) {

                <div
                  class="mb-4
                         flex
                         items-center
                         justify-between"
                >

                  <div>

                    <div
                      class="text-sm
                             text-ink-faint"
                    >
                      {{ 'Topic' | t }}
                    </div>


                    <h2
                      class="text-xl
                             font-semibold
                             text-navy"
                    >
                      {{
                        store.selectedTopic()?.name
                      }}
                    </h2>

                  </div>


                  <button
                    mat-button
                    type="button"
                    class="!text-brand
                           hover:!bg-brand-soft"
                    (click)="clearTopic()"
                  >
                    {{ 'Clear' | t }}
                  </button>

                </div>

              }


              <!-- COMMUNITY FEED -->

              @if (!groupPage || (groupTab() === 'posts' && !groupClosedToViewer())) {
                <app-community-feed />
              }

            </section>


            <!-- ====================================================
                 RIGHT RAIL
                 ==================================================== -->

            <aside
              class="hidden
                     xl:block"
            >

              <!-- Stays below Zebron's top bar while the feed scrolls;
                   scrolls on its own when taller than the screen. -->
              <div
                class="zb-side-column
                       sticky
                       top-[7rem]
                       max-h-[calc(100vh-8rem)]
                       overflow-y-auto
                       overscroll-contain
                       pb-1"
              >

                <app-community-trending />

              </div>

            </aside>

          </div>

        </main>

      </mat-sidenav-content>

    </mat-sidenav-container>
  `,

  styles: [
    `
      /* Let the page scroll (not Material's sidenav elements), so the
         Community bar (phones, tablets) and the side columns (lg up) can
         stick. Sideways, clip: anything wider than a phone (a long word, a
         wide bar) can't make the page slide left and right. clip, unlike
         hidden, doesn't create a scroll box, so sticky still works. */
      .zb-community-shell {
        overflow-y: visible !important;
        overflow-x: clip !important;
      }

      /* RondConnect's teal bar: compact round buttons (36 px in a 40 px
         bar) with a soft hover and press. */
      .zb-community-bar {
        --mat-icon-button-state-layer-size: 36px;
      }
      /* A strip in the global header's colour, tucked behind it (z-50 over
         this bar's z-20): while a phone's browser bar slides during scrolling,
         the fixed header and this sticky bar can part by a pixel for a frame;
         the gap then shows dark blue, not a flickering white line. */
      .zb-community-bar::before {
        content: "";
        position: absolute;
        inset-inline: 0;
        bottom: 100%;
        height: 8px;
        background: var(--color-navy);
        pointer-events: none;
      }
      .zb-community-bar .mat-mdc-icon-button {
        /* Icons centred in their circle (Material's padding left them 3 px low here). */
        display: inline-flex !important;
        align-items: center;
        justify-content: center;
        padding: 0 !important;
        line-height: 1;
        border-radius: 9999px;
        transition: background-color 150ms ease, transform 100ms ease;
      }
      .zb-community-bar .mat-mdc-icon-button:hover {
        background-color: rgb(255 255 255 / 0.14);
      }
      .zb-community-bar .mat-mdc-icon-button:active {
        transform: scale(0.94);
      }
      .zb-community-bar .mat-mdc-icon-button:focus-visible {
        outline: 2px solid rgb(255 255 255 / 0.85);
        outline-offset: 1px;
      }

      /* Side columns: a thin scrollbar when they scroll on their own. */
      .zb-side-column {
        scrollbar-width: thin;
        scrollbar-color: color-mix(in srgb, var(--text-color-navy) 18%, transparent) transparent;
      }

      /*
       * The Messages menu is rendered inside Angular Material's
       * CDK overlay container. These selectors intentionally target
       * only our named menu class.
       *
       * The panel is wider than Material's default menu width so the
       * avatar, name, unread count, message preview and timestamp
       * can all fit without horizontal scrolling.
       */

      .community-messages-menu.mat-mdc-menu-panel {
        width: 560px !important;
        min-width: 560px !important;
        max-width: calc(100vw - 16px) !important;
        box-sizing: border-box !important;
      }


      .community-messages-menu
      .mat-mdc-menu-content {
        width: 100% !important;
        min-width: 0 !important;
        max-width: none !important;
        max-height: none !important;
        padding: 0 !important;
        overflow-x: hidden !important;
        overflow-y: visible !important;
        box-sizing: border-box !important;
      }


      .community-messages-menu
      .mat-mdc-menu-item {
        width: 100% !important;
        min-width: 0 !important;
        max-width: none !important;
        min-height: 0 !important;
        height: auto !important;
        box-sizing: border-box !important;
      }


      .community-messages-menu
      .mat-mdc-menu-item-text {
        width: 100% !important;
        min-width: 0 !important;
        max-width: none !important;
        box-sizing: border-box !important;
      }


      /*
       * Make sure the menu itself never creates a horizontal
       * scrollbar.
       */

      .community-messages-menu,
      .community-messages-menu * {
        max-width: 100% !important;
      }


      /*
       * On smaller screens, use almost the entire viewport width.
       */

      @media (max-width: 600px) {

        .community-messages-menu.mat-mdc-menu-panel {
          width: calc(100vw - 16px) !important;
          min-width: calc(100vw - 16px) !important;
          max-width: calc(100vw - 16px) !important;
        }

      }
    `,
  ],

  /*
   * The Angular Material menu is rendered in the CDK overlay container,
   * outside this component's host element. None encapsulation makes the
   * menu-specific CSS below apply to that overlay panel.
   */

  encapsulation: ViewEncapsulation.None,

  changeDetection:
    ChangeDetectionStrategy.OnPush,
})
export class CommunityHomeComponent
  implements OnInit {

  // =============================================================
  // STORES
  // =============================================================

  readonly store =
    inject(CommunityStore);

  /** The feed's name, shown in the teal bar on phones. */
  protected readonly sectionTitle = computed(() => {
    const titles = { home: 'Home', trending: 'Trending', following: 'Following', saved: 'Saved' } as const;
    return titles[this.store.feedMode()] ?? 'Home';
  });


  readonly chatStore =
    inject(ChatStore);


  // =============================================================
  // SERVICES
  // =============================================================

  readonly authService =
    inject(AuthService);

  private readonly communityModeration =
    inject(CommunityModerationService);

  private readonly communityScope =
    inject(CommunityScopeService);

  /** Joinable communities (network plan 1d). */
  protected readonly groups =
    inject(CommunityGroupService);

  private readonly route =
    inject(ActivatedRoute);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly toastService =
    inject(HotToastService);

  private readonly i18nService =
    inject(I18nService);

  /** This page is a community's page (/community/communities/:communityId). */
  protected readonly groupPage =
    !!this.communityScope.communityId();

  /** Quiz beside Photo, Resource and Poll: on RondConnect's own home page only. */
  protected readonly showQuiz =
    !this.groupPage && !this.communityScope.isOrganizationCommunity();

  /** Phones: smaller text and spaces, so that four fit on one line at 320 px, also in French. */
  protected readonly fourOnPhones =
    'max-sm:!gap-0 max-sm:justify-between max-sm:!px-1 max-sm:[&>.mat-mdc-button]:!min-w-0 max-sm:[&>.mat-mdc-button]:!px-1 max-sm:[&>.mat-mdc-button]:!text-[13px] max-sm:[&_.mat-icon]:!mr-1';

  protected readonly groupTab =
    signal<CommunityGroupTab>('posts');

  /** Posting from here: the feed, or a community's Posts tab for its members. */
  protected readonly canCompose = computed(
    () => !this.groupPage || (this.groups.current()?.status === 'member' && this.groupTab() === 'posts'),
  );

  /**
   * A private group the viewer is not a member of: its posts are for
   * members only (firestore.rules), so the feed is not shown or read.
   */
  protected readonly groupClosedToViewer = computed(() => {
    const current = this.groups.current();
    return !current || (isPrivateGroup(current.group) && current.status !== 'member' && !current.moderator);
  });

  /** Settings gear: platform admins, or organization managers+ in their community. */
  canModerateCommunity(): boolean {
    return this.communityModeration.canModerate();
  }

  /** The public Community is called RondConnect; an organization's stays "Community". */
  communityName(): string {
    return this.communityScope.isOrganizationCommunity() ? 'Community' : 'RondConnect';
  }

  isOrganizationCommunity(): boolean {
    return this.communityScope.isOrganizationCommunity();
  }

  communityTopicsRoute(): string[] {
    return this.communityScope.isOrganizationCommunity()
      ? [...this.communityScope.homeRoute(), 'topics']
      : ['/admin/community/topics'];
  }


  readonly pageTitleService =
    inject(PageTitleService);


  private readonly dialog =
    inject(MatDialog);


  private readonly router =
    inject(Router);


  // =============================================================
  // CHAT CONVERSATIONS
  // =============================================================

  /**
   * Only conversations that currently contain unread messages
   * are displayed in the Messages header menu.
   *
   * This is important because the Messages menu is a notification
   * surface, not the complete conversation history.
   *
   * Once the user clicks a conversation, ChatStore clears that
   * conversation's unread count. This computed signal therefore
   * immediately removes the conversation from the menu.
   */
  readonly messageConversations =
    computed(() =>
      this.chatStore
        .conversations()
        .filter(
          (conversation) =>
            this.getUnreadCount(
              conversation,
            ) > 0,
        ),
    );


  // =============================================================
  // TOTAL UNREAD CHAT MESSAGES
  // =============================================================

  /**
   * Total unread messages across all conversations
   * for the currently authenticated user.
   */
  readonly unreadChatCount =
    computed(() => {

      const userId =
        this.currentUserId();

      if (!userId) {
        return 0;
      }


      return this.chatStore
        .conversations()
        .reduce(
          (
            total,
            conversation,
          ) =>
            total +
            (
              conversation
                .unreadCounts?.[
                userId
              ] ?? 0
            ),
          0,
        );
    });


  // =============================================================
  // INITIALIZATION
  // =============================================================

  ngOnInit(): void {

    if (this.groupPage) {
      // One page for every community: open the one in the address, again
      // when it changes, then load its feed.
      this.route.paramMap
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((params) => void this.openGroup(params.get('communityId') ?? ''));
      this.destroyRef.onDestroy(() => this.groups.current.set(null));
    } else {
      void this.store.loadInitialData();
    }


    this.openSharedContent();


    this.loadChatConversations();
  }


  constructor() {

    this.pageTitleService.setTitle(
      this.communityName(),
    );
  }


  private async openGroup(communityId: string): Promise<void> {
    this.groupTab.set('posts');
    const groupsRoute = this.router.url.startsWith('/community/groups');
    const current = await this.groups.open(communityId).catch(() => null);
    if (!current) {
      this.toastService.error(this.i18nService.t(groupsRoute ? 'This group does not exist.' : 'This community does not exist.'));
      void this.router.navigate([groupsRoute ? '/community/groups' : '/community/communities']);
      return;
    }
    // Groups live at /community/groups/:id, communities at
    // /community/communities/:id (post cards link to the latter).
    if (groupsRoute !== (current.group.kind === 'group')) {
      void this.router.navigate(groupRoute(current.group), { replaceUrl: true, queryParamsHandling: 'preserve' });
      return;
    }
    this.pageTitleService.setTitle(current.group.name);
    if (this.groupClosedToViewer()) return;
    await this.store.loadInitialData();
  }


  // =============================================================
  // LOAD CHAT CONVERSATIONS
  // =============================================================

  private loadChatConversations(): void {

    const currentUserId =
      this.currentUserId();


    if (!currentUserId) {
      return;
    }


    void this.chatStore
      .loadConversations();
  }


  // =============================================================
  // CURRENT USER
  // =============================================================

  /**
   * The phone network bar's destinations, in the header's ⋮ menu: Network,
   * Jobs, Companies, Services, Market, Messages and Me (Home is this page). Public feed,
   * signed in only.
   */
  networkMenuItems(): NetworkNavItem[] | null {
    const userId = this.currentUserId();
    if (!userId || this.isOrganizationCommunity()) return null;
    const [, network, jobs] = networkNavItems();
    const messages = networkMessagesItem();
    const companies: NetworkNavItem = { key: 'jobs', label: 'Companies', icon: 'business', url: '/companies' };
    const services: NetworkNavItem = { key: 'jobs', label: 'Services', icon: 'storefront', url: '/services' };
    const market: NetworkNavItem = { key: 'jobs', label: 'Market', icon: 'sell', url: '/market' };
    return [network, jobs, companies, services, market, messages, networkMeItem(userId)];
  }

  currentUserId(): string | null {

    return (
      this.authService
        .user()
        ?.id ??
      this.authService
        .firebaseUser()
        ?.uid ??
      null
    );
  }


  // =============================================================
  // CHAT STATE
  // =============================================================

  hasUnreadChats(): boolean {

    return (
      this.unreadChatCount() > 0
    );
  }


  // =============================================================
  // OTHER PARTICIPANT
  // =============================================================

  getOtherParticipant(
    conversation: ChatConversation,
  ): ChatParticipant | null {

    const currentUserId =
      this.currentUserId();


    if (
      !conversation.participantInfo ||
      conversation.participantInfo.length === 0
    ) {
      return null;
    }


    return (
      conversation
        .participantInfo
        .find(
          (participant) =>
            participant.userId !==
            currentUserId,
        ) ??
      conversation
        .participantInfo[0] ??
      null
    );
  }


  // =============================================================
  // CONVERSATION UNREAD COUNT
  // =============================================================

  getUnreadCount(
    conversation: ChatConversation,
  ): number {

    const currentUserId =
      this.currentUserId();


    if (!currentUserId) {
      return 0;
    }


    return (
      conversation
        .unreadCounts?.[
          currentUserId
        ] ?? 0
    );
  }


  // =============================================================
  // LATEST MESSAGE
  // =============================================================

  getLatestMessage(
    conversation: ChatConversation,
  ): string {

    const message =
      conversation.lastMessage?.trim();


    if (!message) {
      return 'New message';
    }


    const currentUserId =
      this.currentUserId();


    if (
      conversation.lastMessageSenderId ===
      currentUserId
    ) {

      return `You: ${message}`;
    }


    return message;
  }


  // =============================================================
  // INITIALS
  // =============================================================

  getInitials(
    displayName:
      string | null | undefined,
  ): string {

    if (!displayName) {
      return '?';
    }


    const parts =
      displayName
        .trim()
        .split(/\s+/)
        .filter(Boolean);


    if (parts.length === 0) {
      return '?';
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


  // =============================================================
  // FORMAT CHAT DATE
  // =============================================================

  formatChatDate(
    value: unknown,
  ): string {

    if (!value) {
      return '';
    }


    let date: Date | null = null;


    // ===========================================================
    // FIRESTORE TIMESTAMP
    // ===========================================================

    if (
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
    }


    // ===========================================================
    // DATE
    // ===========================================================

    else if (
      value instanceof Date
    ) {

      date = value;
    }


    if (!date) {
      return '';
    }


    const now =
      new Date();


    const difference =
      now.getTime() -
      date.getTime();


    const minute =
      60 * 1000;


    const hour =
      60 * minute;


    const day =
      24 * hour;


    // ===========================================================
    // LESS THAN ONE MINUTE
    // ===========================================================

    if (
      difference < minute
    ) {

      return 'now';
    }


    // ===========================================================
    // LESS THAN ONE HOUR
    // ===========================================================

    if (
      difference < hour
    ) {

      return `${Math.floor(
        difference / minute,
      )}m`;
    }


    // ===========================================================
    // LESS THAN ONE DAY
    // ===========================================================

    if (
      difference < day
    ) {

      return `${Math.floor(
        difference / hour,
      )}h`;
    }


    // ===========================================================
    // TODAY
    // ===========================================================

    if (
      date.toDateString() ===
      now.toDateString()
    ) {

      return date.toLocaleTimeString(
        [],
        {
          hour: 'numeric',
          minute: '2-digit',
        },
      );
    }


    // ===========================================================
    // OLDER
    // ===========================================================

    return date.toLocaleDateString(
      [],
      {
        month: 'short',
        day: 'numeric',
      },
    );
  }


  // =============================================================
  // OPEN CHAT CONVERSATION
  // =============================================================

  async openChatConversation(
    conversationId: string,
  ): Promise<void> {

    const id =
      conversationId.trim();


    if (!id) {
      return;
    }


    /*
     * Open the conversation through the shared root ChatStore.
     *
     * The updated ChatStore automatically clears the selected
     * conversation's notification/unread state.
     *
     * Because messageConversations() only returns conversations
     * with unreadCount > 0, the selected chat name disappears
     * from this menu immediately.
     */

    await this.chatStore
      .openConversation(id);


    /*
     * Explicitly mark the notification as read as well.
     *
     * This is safe even though openConversation() also performs
     * the operation because the store operation is idempotent.
     */

    this.chatStore
      .markConversationAsRead(id);


    /*
     * Navigate only after the conversation has been opened.
     */

    // This Community's Messages (public, or the organization's own).
    await this.router.navigate([
      ...this.communityScope.homeRoute(),
      'chat',
    ]);
  }


  // =============================================================
  // OPEN ALL MESSAGES
  // =============================================================

  openAllMessages(): void {

    void this.router.navigate(
      [
        ...this.communityScope.homeRoute(),
        'chat',
      ],
    );
  }


  // =============================================================
  // POST COMPOSER
  // =============================================================

  /**
   * Opened from "Share in Community" elsewhere in Zebron (for example a
   * Knowledge Center article): ?shareTitle=…&shareText=… prefills a new
   * post, which the person reviews, picks a topic for, and publishes.
   */
  private openSharedContent(): void {

    const params =
      this.router.parseUrl(this.router.url).queryParams;

    const title =
      typeof params['shareTitle'] === 'string' ? params['shareTitle'] : '';

    const content =
      typeof params['shareText'] === 'string' ? params['shareText'] : '';

    // The company page's Manage page → Post as the company.
    const postAs =
      typeof params['postAs'] === 'string' ? params['postAs'] : '';

    if (postAs) {
      void this.router.navigate([], { queryParams: { postAs: null }, queryParamsHandling: 'merge', replaceUrl: true });
      this.openPostComposer({ postAs });
      return;
    }

    if (!title && !content) {
      return;
    }

    // Remove the parameters so a refresh doesn't open it again.
    void this.router.navigate([], {
      queryParams: { shareTitle: null, shareText: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });

    this.openPostComposer({ title, content, tags: ['knowledge'] });
  }


  openPostComposer(data?: CommunityPostComposerData): void {

    this.dialog.open(
      CommunityPostComposerComponent,
      {
        data: data ?? null,

        width: '100%',

        maxWidth: '680px',

        maxHeight: '90vh',

        autoFocus: false,

        panelClass:
          'community-post-dialog',
      },
    );
  }


  // =============================================================
  // CLEAR TOPIC
  // =============================================================

  async clearTopic(): Promise<void> {

    await this.store.selectTopic(
      null,
    );
  }
}