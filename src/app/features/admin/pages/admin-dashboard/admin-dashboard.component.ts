import { Component, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../../../core/services/auth.service';
import { firestore } from '../../../../core/services/firebase-config';
import { LocationStore } from '../../../locations/stores/location.store';
import { Location } from '../../../../core/models/location.model';
import { HotToastService } from '@ngxpert/hot-toast';
import { PageTitleService } from '../../../../core/services/page-title.service';

// ============================================================
// TYPES
// ============================================================

interface AdminDashboardCard {
  title: string;
  description: string;
  route: string;
  actionLabel: string;
  icon: string;
}

// ============================================================
// COMPONENT
// ============================================================

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, FormsModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-gray-50 mt-16">
      <!-- =========================================================
           ADMIN DASHBOARD HEADER
           ========================================================= -->
      <header
        class="hidden sm:block
               border-b border-gray-200
               bg-[#2a835f]
               text-white"
      >
        <div
          class="mx-auto flex max-w-7xl
                 items-center justify-between
                 gap-4 px-5
                 sm:px-6 lg:px-8"
        >
          <!-- =====================================================
               DASHBOARD TITLE
               ===================================================== -->
          <div class="min-w-0">
            <p class="text-sm text-white/80">Manage Zebron resources and database content.</p>
          </div>

          <!-- =====================================================
               DASHBOARD HEADER ACTIONS
               ===================================================== -->
          <div class="flex items-center">
            <!-- ===================================================
                 DESKTOP ACTIONS
                 =================================================== -->
            <div
              class="hidden
                     items-center
                     gap-3
                     sm:flex"
            >
              <!-- Mailbox -->
              <a
                routerLink="/admin/contact"
                class="shrink-0
                       rounded-lg
                       border border-white/30
                       bg-white/10
                       px-3 py-1
                       text-sm font-semibold
                       text-white
                       transition
                       hover:bg-white/20"
              >
                Mailbox
              </a>

              <!-- Public site -->
              <a
                routerLink="/resources"
                class="shrink-0
                       rounded-md
                       border border-white/30
                       bg-white/10
                       px-3 py-1
                       text-sm font-semibold
                       text-white
                       transition
                       hover:bg-white/20"
              >
                View site
              </a>

              <!-- Sign out -->
              <button
                type="button"
                (click)="signOut()"
                [disabled]="signingOut()"
                class="shrink-0
                       rounded-lg
                       border border-white/30
                       bg-white/10
                       px-3 py-1
                       text-sm font-semibold
                       text-white
                       transition
                       hover:bg-white/20
                       disabled:cursor-not-allowed
                       disabled:opacity-50"
              >
                @if (signingOut()) {
                  Signing out...
                } @else {
                  Sign out
                }
              </button>
            </div>

            <!-- ===================================================
                 MOBILE THREE-DOT MENU
                 =================================================== -->
            <div class="relative sm:hidden">
              <!-- Three vertical dots -->
              <button
                type="button"
                (click)="toggleMoreMenu()"
                class="flex h-10 w-10
                       items-center justify-center
                       rounded-lg
                       border border-white/30
                       bg-white/10
                       text-2xl font-bold
                       leading-none text-white
                       transition
                       hover:bg-white/20
                       focus:outline-none
                       focus:ring-2
                       focus:ring-white/40"
                aria-label="Open dashboard menu"
                aria-haspopup="menu"
                [attr.aria-expanded]="moreMenuOpen()"
              >
                ⋮
              </button>

              <!-- =================================================
                   MOBILE MENU
                   ================================================= -->
              @if (moreMenuOpen()) {
                <div
                  class="absolute right-0 top-12 z-50
                         w-52 overflow-hidden
                         rounded-xl border
                         border-gray-200
                         bg-white shadow-xl"
                  role="menu"
                >
                  <!-- Mailbox -->
                  <a
                    routerLink="/admin/contact"
                    (click)="closeMoreMenu()"
                    class="flex items-center gap-3
                           px-4 py-3
                           text-sm font-medium
                           text-gray-700
                           transition
                           hover:bg-gray-50"
                    role="menuitem"
                  >
                    <span aria-hidden="true" class="text-base"> 📥 </span>

                    <span> Mailbox </span>
                  </a>

                  <!-- Resources -->
                  <a
                    routerLink="/resources"
                    (click)="closeMoreMenu()"
                    class="flex items-center gap-3
                           px-4 py-3
                           text-sm font-medium
                           text-gray-700
                           transition
                           hover:bg-gray-50"
                    role="menuitem"
                  >
                    <span aria-hidden="true" class="text-base"> 🌐 </span>

                    <span> Resources </span>
                  </a>

                  <!-- Home -->
                  <a
                    routerLink="/"
                    (click)="closeMoreMenu()"
                    class="flex items-center gap-3
                           px-4 py-3
                           text-sm font-medium
                           text-gray-700
                           transition
                           hover:bg-gray-50"
                    role="menuitem"
                  >
                    <span aria-hidden="true" class="text-base"> 🏠 </span>

                    <span> Home </span>
                  </a>

                  <!-- Sign out -->
                  <button
                    type="button"
                    (click)="signOut(); closeMoreMenu()"
                    [disabled]="signingOut()"
                    class="flex w-full
                           items-center gap-3
                           px-4 py-3
                           text-left text-sm
                           font-medium
                           text-gray-700
                           transition
                           hover:bg-gray-50
                           disabled:cursor-not-allowed
                           disabled:opacity-50"
                    role="menuitem"
                  >
                    <span aria-hidden="true" class="text-base"> ↪ </span>

                    @if (signingOut()) {
                      <span> Signing out... </span>
                    } @else {
                      <span> Sign out </span>
                    }
                  </button>
                </div>
              }
            </div>
          </div>
        </div>
      </header>

      <!-- =========================================================
           ADMINISTRATOR INFORMATION
           ========================================================= -->
      @if (authService.user(); as user) {
        <section
          class="hidden sm:block
                 bg-[#032D42]/5
                 px-4 py-1
                 sm:px-6"
        >
          <div
            class="flex w-full
                   items-center
                   justify-between
                   gap-3
                   whitespace-nowrap"
          >
            <!-- Administrator information -->
            <div
              class="min-w-0 truncate
                     text-sm font-semibold
                     uppercase
                     tracking-wide
                     text-[#007979]"
            >
              {{ user.displayName || user.email }}
            </div>

            <!-- Administrator label -->
            <p
              class="shrink-0
                     text-sm
                     text-gray-600"
            >
              Administrator
            </p>
          </div>
        </section>
      }

      <!-- =========================================================
           MAIN CONTENT
           ========================================================= -->
      <main
        class="mx-auto
               max-w-6xl
               px-3
               sm:p-2"
      >
        <!-- =======================================================
             EMAIL USAGE (Resend free plan: 100 a day, 3,000 a month)
             ======================================================= -->
        @if (emailUsage(); as usage) {
          <section class="mt-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm" aria-labelledby="email-usage-title">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
              <mat-icon class="!h-5 !w-5 !text-[20px] text-[#007979]" aria-hidden="true">forward_to_inbox</mat-icon>
              <h2 id="email-usage-title" class="text-sm font-semibold text-[#032D42]">Email usage</h2>
              <!-- Phones: a one-line summary while the details are hidden -->
              @if (!emailUsageOpen()) {
                <span class="text-xs text-slate-600 md:hidden">Today {{ usage.today.total.toLocaleString() }}/{{ dailyEmailLimit }} · Month {{ usage.month.total.toLocaleString() }}/{{ monthlyEmailLimit.toLocaleString() }}</span>
              }
              <span [class]="emailUsageOpen() ? 'text-xs text-slate-500' : 'text-xs text-slate-500 max-md:hidden'">Free plan: {{ dailyEmailLimit }} a day, {{ monthlyEmailLimit.toLocaleString() }} a month. Sent and received both count. Times are UTC.</span>
              <!-- Phones: show or hide the details (hidden by default); always shown on wider screens -->
              <button
                type="button"
                class="ml-auto inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-semibold text-[#007979] hover:bg-teal-50 md:hidden"
                [attr.aria-expanded]="emailUsageOpen()"
                aria-controls="email-usage-details"
                (click)="emailUsageOpen.set(!emailUsageOpen())"
              >
                {{ emailUsageOpen() ? 'Hide' : 'Show' }}
                <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">{{ emailUsageOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
              </button>
            </div>

            <div id="email-usage-details" [class]="emailUsageOpen() ? 'mt-2 grid gap-3 sm:grid-cols-2' : 'mt-2 grid gap-3 sm:grid-cols-2 max-md:hidden'">
              @for (meter of emailMeters(); track meter.label) {
                <div>
                  <div class="flex items-baseline justify-between gap-2 text-sm">
                    <span class="font-medium text-slate-700">{{ meter.label }}</span>
                    <span [class]="meter.used >= meter.limit ? 'font-semibold text-red-700' : meter.used >= meter.limit * 0.8 ? 'font-semibold text-amber-700' : 'text-slate-700'">
                      {{ meter.used.toLocaleString() }} / {{ meter.limit.toLocaleString() }}
                    </span>
                  </div>
                  <div class="mt-1 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" [attr.aria-valuenow]="meter.used" aria-valuemin="0" [attr.aria-valuemax]="meter.limit" [attr.aria-label]="meter.label + ' email usage'">
                    <div
                      class="h-full rounded-full"
                      [class]="meter.used >= meter.limit ? 'h-full rounded-full bg-red-600' : meter.used >= meter.limit * 0.8 ? 'h-full rounded-full bg-amber-500' : 'h-full rounded-full bg-[#007979]'"
                      [style.width.%]="meter.limit ? Math.min(100, (meter.used / meter.limit) * 100) : 0"
                    ></div>
                  </div>
                  <p class="mt-0.5 text-xs text-slate-500">{{ meter.sent.toLocaleString() }} sent · {{ meter.received.toLocaleString() }} received</p>
                </div>
              }
            </div>

            @if (usage.today.total >= dailyEmailLimit * 0.8 || usage.month.total >= monthlyEmailLimit * 0.8) {
              <p class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Close to the free plan limit. Email over the limit is refused by the provider until the next day or month.
              </p>
            }
          </section>
        }

        <!-- =======================================================
             MANAGE CONTENT
             ======================================================= -->
        <section class="mt-1">
          <div class="w-full">
            <p
              class="text-xs
                     font-semibold
                     uppercase
                     tracking-wider
                     text-[#7ED6D1]"
            >
              Zebron Administration
            </p>

            <div class="flex w-full flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2
                class="shrink-0 whitespace-nowrap
                       text-xl
                       font-semibold
                       text-[#032D42]
                       sm:text-xl"
              >
                Manage content
              </h2>

              <!-- Search the admin tools -->
              <div class="relative w-full sm:w-[36rem] sm:max-w-[65%] sm:shrink-0">
                <mat-icon
                  class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 !text-gray-400"
                  aria-hidden="true"
                >
                  search
                </mat-icon>
                <input
                  #cardSearchInput
                  type="search"
                  class="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-16 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-[#007979] focus:ring-4 focus:ring-[#007979]/15"
                  placeholder="Search admin tools, e.g. jobs, tickets, knowledge"
                  aria-label="Search admin tools"
                  [value]="cardSearch()"
                  (input)="cardSearch.set(cardSearchInput.value)"
                  (keydown.escape)="cardSearch.set('')"
                />
                <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {{ filteredCards().length }} / {{ managementCards.length }}
                </span>
              </div>
            </div>

            <!-- Favorites hint, below the search box -->
            @if (favoriteRoutes().length) {
              <p class="mt-2 text-xs text-gray-500 sm:text-right">
                ★ {{ favoriteRoutes().length }} favorite{{ favoriteRoutes().length === 1 ? '' : 's' }} pinned to the top. Click a star to pin or unpin.
              </p>
            }
          </div>

          <!-- =====================================================
               MANAGEMENT CARDS

               Cards are generated from managementCards rather than
               hard-coded individually.

               MOBILE:
               - 2 columns
               - compact gap
               - compact cards

               TABLET:
               - 2 columns

               DESKTOP:
               - 4 columns
               ===================================================== -->
          <div
            class="mt-2 grid
                   grid-cols-2
                   gap-1
                   sm:grid-cols-2
                   sm:gap-6
                   lg:grid-cols-4"
          >
            @for (card of filteredCards(); track card.route) {
              <div class="relative min-w-0">
              <!-- Favorite: pins the tool to the top of the page -->
              <button
                type="button"
                class="absolute right-1.5 top-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/50 sm:right-3 sm:top-3"
                [class]="isFavorite(card) ? 'text-amber-300' : 'text-white/60 hover:text-amber-300'"
                [attr.aria-pressed]="isFavorite(card)"
                [attr.aria-label]="(isFavorite(card) ? 'Remove from favorites: ' : 'Add to favorites: ') + card.title"
                [title]="isFavorite(card) ? 'Remove from favorites' : 'Add to favorites (shows at the top)'"
                (click)="toggleFavorite(card)"
              >
                <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">{{ isFavorite(card) ? 'star' : 'star_outline' }}</mat-icon>
              </button>

              <div
                [style.border-color]="isFavorite(card) ? '#fcd34d' : null"
                class="group
                       relative
                       flex h-full flex-col
                       pr-9 sm:pr-10
                       rounded-lg
                       border border-[#007979]
                       bg-[#007979]
                       p-2
                       text-white
                       shadow-sm
                       transition
                       hover:-translate-y-0.5
                       hover:bg-[#006666]
                       hover:shadow-md
                       sm:rounded-2xl
                       sm:p-4"
              >
                <!-- =================================================
                     ICON
                     ================================================= -->
                <div
                  class="hidden
                         sm:flex
                         h-10 w-10
                         items-center
                         justify-center
                         rounded-xl
                         bg-white/15
                         text-white"
                  aria-hidden="true"
                >
                  @switch (card.icon) {
                    @case ('category') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <rect x="4" y="4" width="6" height="6" rx="1" />

                        <rect x="14" y="4" width="6" height="6" rx="1" />

                        <rect x="4" y="14" width="6" height="6" rx="1" />

                        <rect x="14" y="14" width="6" height="6" rx="1" />
                      </svg>
                    }

                    @case ('resources') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v13H6.5A2.5 2.5 0 0 0 4 19.5v-13Z"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
                        />
                      </svg>
                    }

                    @case ('organization') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 21h18" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M5 21V5l7-3 7 3v16"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M8 8h1M8 11h1M8 14h1M15 8h1M15 11h1M15 14h1"
                        />
                      </svg>
                    }

                    @case ('submission') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path stroke-linecap="round" stroke-linejoin="round" d="M5 4h14v16H5z" />

                        <path stroke-linecap="round" d="M8 9h8M8 13h8M8 17h5" />
                      </svg>
                    }

                    @case ('jobs') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <rect x="3" y="7" width="18" height="13" rx="2" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                        />

                        <path stroke-linecap="round" d="M3 12h18" />
                      </svg>
                    }

                    @case ('community') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M16 11a4 4 0 1 0-8 0"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M3 21a7 7 0 0 1 14 0"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M17 7a3 3 0 1 1 0 6"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M19 21a5 5 0 0 0-3-4.58"
                        />
                      </svg>
                    }

                    @case ('content-operations') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M6 3.75h8.25L19 8.5v11.75H6a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2Z"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M14 3.75V8.5h4.75"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="m10 12 4 2.5-4 2.5v-5Z"
                        />

                        <path stroke-linecap="round" stroke-linejoin="round" d="M8 20.25h8" />
                      </svg>
                    }

                    @case ('users') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
                        />

                        <circle cx="9" cy="7" r="4" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M22 21v-2a4 4 0 0 0-3-3.87"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M16 3.13a4 4 0 0 1 0 7.75"
                        />
                      </svg>
                    }

                    @case ('resource-types') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <rect x="4" y="4" width="16" height="16" rx="2" />

                        <path stroke-linecap="round" d="M8 9h8M8 13h8M8 17h5" />
                      </svg>
                    }

                    @case ('locations') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"
                        />

                        <circle cx="12" cy="9" r="2.25" />
                      </svg>
                    }

                    @case ('test-center') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5h6" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"
                        />

                        <rect x="5" y="4" width="14" height="17" rx="2" />

                        <path stroke-linecap="round" d="M9 10h6M9 14h6M9 18h4" />
                      </svg>
                    }

                    @case ('partner-test-center') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <!-- Certificate / assessment -->
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M6 3.5h8.5L19 8v7.5"
                        />

                        <path stroke-linecap="round" stroke-linejoin="round" d="M14 3.5V8h4.5" />

                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 11h6M9 14h4" />

                        <!-- Completion check -->
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="m8 17 1.5 1.5L12 16"
                        />

                        <!-- Partner -->
                        <circle cx="17.5" cy="17" r="2.5" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M14.5 21c.5-1.5 1.5-2.5 3-2.5s2.5 1 3 2.5"
                        />
                      </svg>
                    }
                    @case ('contact') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />

                        <path stroke-linecap="round" stroke-linejoin="round" d="m3 7 9 6 9-6" />
                      </svg>
                    }

                    @case ('business') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 21h18" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M5 21V5l7-3 7 3v16"
                        />

                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 21v-4h6v4" />

                        <path
                          stroke-linecap="round"
                          d="M8 8h1M8 11h1M8 14h1M15 8h1M15 11h1M15 14h1"
                        />
                      </svg>
                    }

                    @case ('configuration') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <circle cx="12" cy="12" r="3.5" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.8 1.8-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V20h-2.55v-.1a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.8-1.8.06-.06A1.7 1.7 0 0 0 8.1 15a1.7 1.7 0 0 0-1.56-1.03H6.4v-2.55h.14A1.7 1.7 0 0 0 8.1 10.4a1.7 1.7 0 0 0-.34-1.88L7.7 8.46l1.8-1.8.06.06a1.7 1.7 0 0 0 1.88.34 1.7 1.7 0 0 0 1.03-1.56V5.4h2.55v.1a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.8 1.8-.06.06a1.7 1.7 0 0 0-.34 1.88 1.7 1.7 0 0 0 1.56 1.03h.14v2.55h-.14A1.7 1.7 0 0 0 19.4 15Z"
                        />
                      </svg>
                    }

                    @case ('account_balance') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                      >
                        <circle cx="12" cy="12" r="3.5" />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.8 1.8-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V20h-2.55v-.1a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.8-1.8.06-.06A1.7 1.7 0 0 0 8.1 15a1.7 1.7 0 0 0-1.56-1.03H6.4v-2.55h.14A1.7 1.7 0 0 0 8.1 10.4a1.7 1.7 0 0 0-.34-1.88L7.7 8.46l1.8-1.8.06.06a1.7 1.7 0 0 0 1.88.34 1.7 1.7 0 0 0 1.03-1.56V5.4h2.55v.1a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.8 1.8-.06.06a1.7 1.7 0 0 0-.34 1.88 1.7 1.7 0 0 0 1.56 1.03h.14v2.55h-.14A1.7 1.7 0 0 0 19.4 15Z"
                        />
                      </svg>
                    }

                    @case ('menu_book') {
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        class="h-6 w-6"
                        aria-hidden="true"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M4.5 5.25A2.25 2.25 0 0 1 6.75 3H11a2 2 0 0 1 2 2v15a2 2 0 0 0-2-2H6.75A2.25 2.25 0 0 0 4.5 20.25v-15Z"
                        />

                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M19.5 5.25A2.25 2.25 0 0 0 17.25 3H13a2 2 0 0 0-2 2v15a2 2 0 0 1 2-2h4.25a2.25 2.25 0 0 1 2.25 2.25v-15Z"
                        />
                      </svg>
                    }
                    @default {
                      <mat-icon aria-hidden="true">{{ card.icon }}</mat-icon>
                    }
                  }
                </div>

                <!-- =================================================
                     CARD CONTENT
                     The title's link covers the whole card (after:inset-0);
                     More sits above it so it doesn't open the page.
                     ================================================= -->
                <div class="mt-0 sm:mt-3">
                  <h2 class="text-md font-semibold leading-tight text-white sm:text-lg sm:leading-snug">
                    <a
                      [routerLink]="card.route"
                      class="after:absolute after:inset-0 after:rounded-lg after:content-[''] focus:outline-none focus-visible:after:ring-4 focus-visible:after:ring-teal-200/60 sm:after:rounded-2xl"
                    >{{ card.title }}</a>
                  </h2>

                  <!-- Description hidden on mobile; two lines until Read more.
                       The wrapper shows/hides it, so sm:block doesn't undo line-clamp's display. -->
                  <div class="hidden sm:mt-1.5 sm:block">
                    <p
                      class="text-sm leading-5 text-white/80"
                      [class.line-clamp-2]="!isExpanded(card)"
                      [attr.id]="'admin-card-description-' + $index"
                    >
                      {{ card.description }}
                    </p>
                    @if (hasLongDescription(card)) {
                      <button
                        type="button"
                        class="relative z-10 mt-0.5 rounded text-xs font-semibold text-teal-100 underline-offset-2 hover:text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-200"
                        [attr.aria-expanded]="isExpanded(card)"
                        [attr.aria-controls]="'admin-card-description-' + $index"
                        (click)="toggleExpanded(card)"
                      >
                        {{ isExpanded(card) ? 'Show less' : 'Read more' }}
                      </button>
                    }
                  </div>
                </div>

                <!-- =================================================
                     ACTION
                     ================================================= -->
                <div
                  class="mt-1.5
                         text-md
                         font-semibold
                         leading-tight
                         text-teal-100
                         group-hover:text-white
                         sm:mt-auto
                         sm:pt-3
                         sm:text-sm"
                  aria-hidden="true"
                >
                  {{ card.actionLabel }} →
                </div>
              </div>
              </div>
            }
          </div>

          @if (filteredCards().length === 0) {
            <div class="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center">
              <mat-icon class="!text-gray-400" aria-hidden="true">search_off</mat-icon>
              <p class="mt-2 font-semibold text-[#032D42]">No admin tools match "{{ cardSearch() }}"</p>
              <p class="mt-1 text-sm text-gray-500">Looking for a public app? Try the All Zebron apps page.</p>
              <div class="mt-4 flex gap-2">
                <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:border-gray-400" (click)="cardSearch.set('')">Clear search</button>
                <a routerLink="/apps" class="rounded-lg bg-[#007979] px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-700">All Zebron apps</a>
              </div>
            </div>
          }
        </section>
      </main>
    </div>
  `,
})
export class AdminDashboardComponent {
  // ============================================================
  // SERVICES
  // ============================================================

  /**
   * Firebase authentication service.
   */
  protected readonly authService = inject(AuthService);

  /**
   * Location store.
   *
   * Kept here because the dashboard currently owns
   * location creation functionality.
   */
  private readonly locationStore = inject(LocationStore);

  /**
   * Angular router.
   */
  private readonly router = inject(Router);

  /**
   * Toast notification service.
   */
  private readonly toast = inject(HotToastService);

  /**
   * Page title service.
   */
  private readonly pageTitleService = inject(PageTitleService);

  // ============================================================
  // ADMIN MANAGEMENT CARDS
  // ============================================================

  /**
   * Central configuration for the Admin Dashboard
   * management cards.
   *
   * The template renders these cards dynamically with
   * Angular's @for control flow.
   *
   * Adding a new administration feature should generally
   * require adding a new object here rather than duplicating
   * card markup in the template.
   */
  /** Text typed in the admin tools search box. */
  protected readonly cardSearch = signal('');

  // ============================================================
  // FAVORITES (pinned to the top; saved on the admin's profile)
  // ============================================================

  private static readonly FAVORITES_KEY = 'zebron:admin:favorites';

  /** Routes of the favorite cards, in the order they were pinned. */
  protected readonly favoriteRoutes = signal<string[]>(this.readLocalFavorites());

  /** Cards whose full description is shown (More); the rest show two lines. */
  protected readonly expandedCards = signal<ReadonlySet<string>>(new Set());

  protected isExpanded(card: { route: string }): boolean {
    return this.expandedCards().has(card.route);
  }

  protected toggleExpanded(card: { route: string }): void {
    this.expandedCards.update((routes) => {
      const next = new Set(routes);
      if (next.has(card.route)) next.delete(card.route);
      else next.add(card.route);
      return next;
    });
  }

  /** Longer than about two lines of a card (~60 characters at the narrowest card width). */
  protected hasLongDescription(card: { description: string }): boolean {
    return card.description.length > 60;
  }

  private favoritesLoadedFor: string | null = null;

  private readonly loadFavorites = effect(() => {
    const uid = this.authService.firebaseUser()?.uid;
    if (!uid || this.favoritesLoadedFor === uid) {
      return;
    }
    this.favoritesLoadedFor = uid;

    void getDoc(doc(firestore, 'users', uid))
      .then((snapshot) => {
        const saved = snapshot.data()?.['adminFavorites'];
        if (Array.isArray(saved)) {
          const routes = saved.filter((route): route is string => typeof route === 'string');
          this.favoriteRoutes.set(routes);
          this.writeLocalFavorites(routes);
        }
      })
      .catch(() => {
        // Keep the favorites remembered in this browser.
      });
  });

  protected isFavorite(card: AdminDashboardCard): boolean {
    return this.favoriteRoutes().includes(card.route);
  }

  protected async toggleFavorite(card: AdminDashboardCard): Promise<void> {
    const routes = this.isFavorite(card)
      ? this.favoriteRoutes().filter((route) => route !== card.route)
      : [...this.favoriteRoutes(), card.route];

    this.favoriteRoutes.set(routes);
    this.writeLocalFavorites(routes);

    const uid = this.authService.firebaseUser()?.uid;
    if (!uid) {
      return;
    }

    try {
      // Saved on the admin's profile so favorites follow them to other devices.
      await updateDoc(doc(firestore, 'users', uid), { adminFavorites: routes });
    } catch {
      this.toast.error('Favorites are saved in this browser only; they could not be saved to your profile.');
    }
  }

  private readLocalFavorites(): string[] {
    try {
      const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(AdminDashboardComponent.FAVORITES_KEY);
      const value = raw ? JSON.parse(raw) : [];
      return Array.isArray(value) ? value.filter((route): route is string => typeof route === 'string') : [];
    } catch {
      return [];
    }
  }

  private writeLocalFavorites(routes: string[]): void {
    try {
      localStorage.setItem(AdminDashboardComponent.FAVORITES_KEY, JSON.stringify(routes));
    } catch {
      // Storage unavailable (private window); the profile copy still applies.
    }
  }

  /** Favorites first (in pinned order), then the rest in their usual order. */
  private readonly orderedCards = computed(() => {
    const favorites = this.favoriteRoutes();
    const pinned = favorites
      .map((route) => this.managementCards.find((card) => card.route === route))
      .filter((card): card is AdminDashboardCard => !!card);
    return [...pinned, ...this.managementCards.filter((card) => !favorites.includes(card.route))];
  });

  /** Management cards matching every word of the search (title, description, action). */
  protected readonly filteredCards = computed(() => {
    const words = this.cardSearch().trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) {
      return this.orderedCards();
    }
    return this.orderedCards().filter((card) => {
      const text = `${card.title} ${card.description} ${card.actionLabel} ${card.route}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  });

  protected readonly managementCards: AdminDashboardCard[] = [
    {
      title: 'Categories',
      description: 'Create and manage resource categories.',
      route: '/admin/categories',
      actionLabel: 'Manage',
      icon: 'category',
    },

    {
      title: 'Home page look',
      description: 'Dress up the "e" in the Zebron name for the season: Santa hat, party hat, graduation cap or the standard look.',
      route: '/admin/appearance',
      actionLabel: 'Choose a look',
      icon: 'category',
    },

    {
      title: 'AI and content checks',
      description: 'AI usage and limits, plus weekly checks for broken links, out-of-date listings and duplicates.',
      route: '/admin/ai-content',
      actionLabel: 'Open',
      icon: 'category',
    },

    {
      title: 'Topics',
      description: 'The "Search by Category" topics on Resources, with an introduction, tips and helpful links for each.',
      route: '/admin/topics',
      actionLabel: 'Manage topics',
      icon: 'category',
    },

    {
      title: 'Resources',
      description: 'Create, edit, publish, and manage resources.',
      route: '/admin/resources',
      actionLabel: 'Manage',
      icon: 'resources',
    },

    {
      title: 'Organizations',
      description: 'Manage organizations associated with resources.',
      route: '/admin/organizations',
      actionLabel: 'Manage',
      icon: 'organization',
    },

    {
      title: 'Submissions',
      description: 'Review and manage submitted resources.',
      route: '/admin/submissions',
      actionLabel: 'Manage',
      icon: 'submission',
    },

    {
      title: 'Jobs',
      description: 'Manage job opportunities available through the Zebron Job Finder.',
      route: '/admin/jobs',
      actionLabel: 'Manage jobs',
      icon: 'jobs',
    },

    {
      title: 'Community',
      description: 'Manage community posts, topics, comments, and moderation.',
      route: '/community',
      actionLabel: 'Manage community',
      icon: 'community',
    },

    {
      title: 'Content & Operations',
      description: 'Manage content, development captures, tools, and operational resources.',
      route: '/admin/content-operations',
      actionLabel: 'Manage',
      icon: 'content-operations',
    },

    {
      title: 'Users',
      description: 'Manage user accounts, profiles, roles, and permissions.',
      route: '/admin/users',
      actionLabel: 'Manage users',
      icon: 'users',
    },

    {
      title: 'Resource Types',
      description: 'Manage the types used to classify resources across Zebron.',
      route: '/admin/resource-types',
      actionLabel: 'Manage resource types',
      icon: 'resource-types',
    },

    {
      title: 'Locations',
      description: 'Manage locations used by resources and location-based personalization.',
      route: '/admin/locations',
      actionLabel: 'Manage locations',
      icon: 'locations',
    },

    {
      title: 'Test Center',
      description: 'Zebron\'s public quizzes, their topics and questions.',
      route: '/admin/test-center',
      actionLabel: 'Open Test Center',
      icon: 'test-center',
    },

    {
      title: 'Partner Test Center',
      description: 'Organizations manage their own programs, quizzes and questions.',
      route: '/partner/dashboard',
      actionLabel: 'Open Test Center',
      icon: 'test-center',
    },
    {
      title: 'Contact Mailbox',
      description: 'Review and manage messages submitted through the contact form.',
      route: '/admin/contact',
      actionLabel: 'Open mailbox',
      icon: 'contact',
    },

    {
      title: 'Business Operations',
      description:
        'Manage business finances, revenue, expenses, compliance, activities, documents, and reports.',
      route: '/admin/business',
      actionLabel: 'Open Business Operations',
      icon: 'business',
    },

    {
      title: 'Configuration',
      description: 'Manage system settings, platform configuration, and administrative options.',
      route: '/admin/configuration',
      actionLabel: 'Manage configuration',
      icon: 'configuration',
    },

    {
      title: 'Tax & Pay Admin',
      description: 'Manage tax and payroll data used by the Zebron Tax & Pay Calculator.',
      route: '/admin/tax-pay',
      actionLabel: 'Manage Tax & Pay',
      icon: 'account_balance',
    },

    {
      title: 'Knowledge',
      description: 'Create, manage, publish, and maintain Zebron knowledge articles.',
      route: '/admin/knowledge',
      actionLabel: 'Manage Knowledge',
      icon: 'menu_book',
    },
    {
      title: 'Usage and costs',
      description: 'Email, AI and file storage used by each organization and by Zebron: today, this month and the last 30 days. Set a daily email share per organization.',
      route: '/admin/usage',
      actionLabel: 'View usage',
      icon: 'data_usage',
    },
    {
      title: 'Online booking',
      description: 'Organizations taking appointments (Zebron included): booking pages, bookings, daily email use. Review new businesses and suspend spam.',
      route: '/admin/appointments',
      actionLabel: 'View online booking',
      icon: 'event_available',
    },
    {
      title: 'Learning activity',
      description: 'Live: who is learning across Zebron and every organization. Course progress, tests and exams, certificates.',
      route: '/admin/learning-activity',
      actionLabel: 'View activity',
      icon: 'insights',
    },
    {
      title: 'Courses',
      description: 'Create and edit Zebron courses: modules, lessons, videos, audio, slides and quick checks. Publish when ready.',
      route: '/courses/manage',
      actionLabel: 'Manage Courses',
      icon: 'school',
    },
    {
      title: 'Blog',
      description: 'Write, review, schedule and pin posts on the public Zebron blog.',
      route: '/blog/manage',
      actionLabel: 'Manage Blog',
      icon: 'article',
    },
    {
      title: 'Internal Blog',
      description: 'Release notes, runbooks and updates for Zebron staff and platform administrators only.',
      route: '/admin/blog',
      actionLabel: 'Open Internal Blog',
      icon: 'shield_person',
    },
    {
      title: 'Backups',
      description: 'Back up every record, sign-in account and file list, download the files, and set up Google Cloud backups.',
      route: '/admin/backups',
      actionLabel: 'Open Backups',
      icon: 'backup',
    },
    {
      title: 'Help Assistant',
      description: 'Switch the Ask for help chat on or off, choose the AI model and limits, edit its welcome text and sources, and try it.',
      route: '/admin/configuration/help-assistant',
      actionLabel: 'Configure Assistant',
      icon: 'forum',
    },
    {
      title: 'All Zebron Apps',
      description: 'The public directory of every Zebron app (resources, jobs, training, Test Center, Community, tools), as visitors see it.',
      route: '/apps',
      actionLabel: 'View Public Apps',
      icon: 'apps',
    },
    {
      title: 'Support',
      description: 'Answer support tickets from users and partner organizations, assign them and track their status.',
      route: '/admin/support',
      actionLabel: 'Open Support',
      icon: 'support_agent',
    },
    {
      title: 'Reviews',
      description: 'Approve or reject reviews of Zebron before they appear on the home page.',
      route: '/admin/reviews',
      actionLabel: 'Moderate Reviews',
      icon: 'reviews',
    },
    {
      title: 'Partner Requests',
      description: 'Review partner requests for apps, suspensions, terminations and ownership transfers, and edit the partner agreement.',
      route: '/admin/organizations/requests',
      actionLabel: 'Review Requests',
      icon: 'assignment',
    },
     {
      title: 'Platform Apps Requests',
      description: 'Manage Requests for access to the platform resources and tools',
      route: '/admin/organizations/applications',
      actionLabel: 'Manage Requests',
      icon: 'business',
    },
  ];

  // ============================================================
  // LOCATION STATE
  // ============================================================

  /**
   * Prevent duplicate location submissions.
   */
  protected readonly savingLocation = signal(false);

  /**
   * Location creation form.
   *
   * Kept for compatibility with the existing
   * dashboard location functionality.
   */
  protected locationForm: Partial<Location> = {
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'United States',
    latitude: undefined,
    longitude: undefined,
  };

  // ============================================================
  // UI STATE
  // ============================================================

  /**
   * Prevent duplicate sign-out requests.
   */
  protected readonly signingOut = signal(false);

  /**
   * Controls the mobile dashboard
   * three-dot menu.
   */
  protected readonly moreMenuOpen = signal(false);

  // ============================================================
  // EMAIL USAGE
  // ============================================================

  protected readonly dailyEmailLimit = 100;
  protected readonly monthlyEmailLimit = 3000;
  protected readonly Math = Math;

  /** Phones: the email usage details are shown (hidden by default; always shown from md up). */
  protected readonly emailUsageOpen = signal(false);

  /** Counted by the Cloud Functions in platformEmailUsage (UTC days and months). */
  protected readonly emailUsage = signal<{
    today: { sent: number; received: number; total: number };
    month: { sent: number; received: number; total: number };
  } | null>(null);

  protected readonly emailMeters = computed(() => {
    const usage = this.emailUsage();
    return usage
      ? [
          { label: 'Today', used: usage.today.total, limit: this.dailyEmailLimit, sent: usage.today.sent, received: usage.today.received },
          { label: 'This month', used: usage.month.total, limit: this.monthlyEmailLimit, sent: usage.month.sent, received: usage.month.received },
        ]
      : [];
  });

  private async loadEmailUsage(): Promise<void> {
    const now = new Date().toISOString();
    const read = async (id: string) => {
      const data = (await getDoc(doc(firestore, 'platformEmailUsage', id))).data() ?? {};
      const sent = Number(data['sent'] ?? 0);
      const received = Number(data['received'] ?? 0);
      return { sent, received, total: sent + received };
    };

    try {
      const [today, month] = await Promise.all([read(`day-${now.slice(0, 10)}`), read(`month-${now.slice(0, 7)}`)]);
      this.emailUsage.set({ today, month });
    } catch (error) {
      // Rules not deployed yet: the card stays hidden.
      console.warn('[Admin] Email usage unavailable.', error);
    }
  }

  // ============================================================
  // CONSTRUCTOR
  // ============================================================

  constructor() {
    this.pageTitleService.setTitle('Admin Dashboard');
    afterNextRender(() => void this.loadEmailUsage());
  }

  // ============================================================
  // MOBILE MENU
  // ============================================================

  /**
   * Toggle the mobile dashboard menu.
   */
  protected toggleMoreMenu(): void {
    this.moreMenuOpen.update((open) => !open);
  }

  /**
   * Close the mobile dashboard menu.
   */
  protected closeMoreMenu(): void {
    this.moreMenuOpen.set(false);
  }

  // ============================================================
  // LOCATION MANAGEMENT
  // ============================================================

  /**
   * Create a new location in Firestore.
   */
  protected async createLocation(): Promise<void> {
    if (
      !this.locationForm.city?.trim() ||
      !this.locationForm.state?.trim() ||
      !this.locationForm.zipCode?.trim() ||
      !this.locationForm.country?.trim()
    ) {
      this.toast.error('Please complete the city, state, ZIP code, and country.');

      return;
    }

    if (this.savingLocation()) {
      return;
    }

    this.savingLocation.set(true);

    try {
      const location: Location = {
        address: this.locationForm.address?.trim() || '',

        city: this.locationForm.city!.trim(),

        state: this.locationForm.state!.trim(),

        zipCode: this.locationForm.zipCode!.trim(),

        country: this.locationForm.country!.trim(),

        ...(this.locationForm.latitude !== undefined && this.locationForm.latitude !== null
          ? {
              latitude: Number(this.locationForm.latitude),
            }
          : {}),

        ...(this.locationForm.longitude !== undefined && this.locationForm.longitude !== null
          ? {
              longitude: Number(this.locationForm.longitude),
            }
          : {}),
      };

      await this.locationStore.createLocation(location);

      this.toast.success('Location created successfully.');

      this.clearLocationForm();
    } catch (error) {
      console.error('Failed to create location:', error);

      this.toast.error('Unable to create location. Please try again.');
    } finally {
      this.savingLocation.set(false);
    }
  }

  /**
   * Reset the location form.
   */
  protected clearLocationForm(): void {
    this.locationForm = {
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'United States',
      latitude: undefined,
      longitude: undefined,
    };
  }

  // ============================================================
  // AUTHENTICATION
  // ============================================================

  /**
   * Sign the administrator out of Firebase,
   * show feedback, and return to the login page.
   */
  protected async signOut(): Promise<void> {
    /**
     * Prevent multiple sign-out requests
     * from repeated button clicks.
     */
    if (this.signingOut()) {
      return;
    }

    this.signingOut.set(true);

    try {
      /**
       * Sign out through the existing
       * authentication service.
       */
      await this.authService.logout();

      /**
       * Show confirmation to the administrator.
       */
      this.toast.success('You have been signed out.');

      /**
       * Return to the login page.
       */
      await this.router.navigateByUrl('/login');
    } catch (error) {
      console.error('Failed to sign out:', error);

      this.toast.error('Unable to sign out. Please try again.');
    } finally {
      this.signingOut.set(false);
    }
  }
}
