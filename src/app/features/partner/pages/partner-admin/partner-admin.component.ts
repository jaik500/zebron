import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { OrganizationContextStore } from '../../../organizations/stores/organization-context.store';
import { PartnerAccessService } from '../../../../core/services/partner-access.service';
import { PageTitleService } from '../../../../core/services/page-title.service';
import { AuthService } from '../../../../core/services/auth.service';
import { AnnouncementBannerComponent } from '../../announcements/announcement-banner.component';
import { OrganizationAnnouncement } from '../../announcements/organization-announcement.model';
import { OrganizationAnnouncementService } from '../../announcements/organization-announcement.service';
import { ApplicationRegistryService } from '../../../../core/services/application-registry.service';
import { CourseService } from '../../../courses/course.service';
import { LiveSessionService, canJoinNow, sessionEnd } from '../../../live/live-session.service';

import {
  PartnerAdminSearchResult,
  PartnerAdminSearchService,
} from '../../services/partner-admin-search.service';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
/** An application or an administration page, as the rows and icons of the home page designs show it. */
interface HomeItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  route: string | (string | null)[];
  /** Where the gear goes; null: an arrow (or nothing) instead. */
  manageRoute: string | (string | null)[] | null;
}

interface DashboardCard {
  id: string;
  title: string;
  description: string;
  icon: string;
  route: string;
  enabled: boolean;
  adminOnly?: boolean;
}

import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { Dashboard } from '../../../../shared/dashboards/dashboard.model';
import { DashboardGridComponent } from '../../../../shared/dashboards/dashboard-grid.component';
import { DashboardService } from '../../../../shared/dashboards/dashboard.service';
import { injectDashboardContext } from '../../../dashboards/dashboard-context';
import { setUpDashboards } from '../../../dashboards/dashboard-setup';
import { MyTrainingGroupsPanelComponent } from '../../../training-groups/my-training-groups-panel.component';
import { OrganizationBrandingService, accentPreset, accentStyle } from '../../branding/organization-branding';
import { HomeDesignKey, homeDesign, isHomeDesign } from '../../branding/home-designs';
import { AppInstallService } from '../../../../shared/app-install/app-install.service';
import { appManifestUrl } from '../../../../shared/app-install/installable-apps';

@Component({
  selector: 'app-partner-admin',
  standalone: true,
  imports: [NgTemplateOutlet,
    TranslatePipe,RouterLink, MatButtonModule, MatIconModule, MatMenuModule, MatFormFieldModule, MatInputModule, AnnouncementBannerComponent, DashboardGridComponent, MyTrainingGroupsPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './partner-admin.component.scss',
  host: { '(document:click)': 'closeMenuOutside($event)' },
  template: `
    <div class="min-h-screen bg-gray-50 pt-15" [style]="accentStyle()">
      <!-- =========================================================
           HEADER
           ========================================================= -->

      <header class="border-b border-white/10 bg-gradient-to-r from-[color:var(--zb-accent,#007979)] via-[color:var(--zb-accent-dark,#00706f)] to-[color:var(--zb-accent-end,#2a835f)]">
        <div class="mx-auto max-w-7xl px-4 py-0 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2 text-md text-white/70">
                <a routerLink="/profile" class="transition-colors hover:text-white">
                  {{ 'Partner Portal' | t }}
                </a>

                <span>/</span>

                <span class="text-white">{{ 'Dashboard' | t }}</span>
              </div>
            </div>

            <!-- Mobile / overflow menu -->
            <button
              type="button"
              mat-icon-button
              [matMenuTriggerFor]="dashboardMenu"
              [attr.aria-label]="'Partner dashboard menu' | t"
              class="!text-white shrink-0"
            >
              <mat-icon>more_vert</mat-icon>
            </button>

            <mat-menu #dashboardMenu="matMenu">
              <div
                      class="inline-flex items-center gap-2 rounded-lg bg-[color:var(--zb-accent,#007979)]/10 mx-1 px-4 py-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]"
                    >
                      {{ 'Role:' | t }}
                      <span class="font-medium text-gray-700">
                        {{ roleLabel() | t }}
                      </span>
                    </div>
              <a mat-menu-item routerLink="/profile">
                <mat-icon>person</mat-icon>
                <span>{{ 'Profile' | t }}</span>
              </a>

              @for (card of visibleDashboardCards(); track card.id) {
                @if (card.enabled) {
                  <a mat-menu-item [routerLink]="dashboardCardRoute(card)">
                    <mat-icon>{{ card.icon }}</mat-icon>
                    <span>{{ card.title | t }}</span>
                  </a>
                } @else {
                  <button mat-menu-item disabled>
                    <mat-icon>{{ card.icon }}</mat-icon>
                    <span>{{ '{0} — Coming soon' | t: [card.title] }}</span>
                  </button>
                }
              }

              @if (!isOrganizationOnboarding() && access.canAccessAdministration()) {
                <a mat-menu-item [routerLink]="administrationRoute()">
                  <mat-icon>admin_panel_settings</mat-icon>
                  <span>{{ 'Administration' | t }}</span>
                </a>
              }
              <!-- Install this organization's Partner Dashboard as its own app (shared/app-install) -->
              @if (!installer.runningInstalled() && organizationStore.selectedOrganizationId() && organizationStore.selectedOrganization()?.active) {
                <button mat-menu-item type="button" (click)="installer.install()">
                  <mat-icon>install_desktop</mat-icon>
                  <span>{{ 'Install app' | t }}</span>
                </button>
              }
              <a mat-menu-item routerLink="/support" [queryParams]="supportQuery()">
                <mat-icon>support_agent</mat-icon>
                <span>{{ 'Help & Support' | t }}</span>
              </a>
              <a mat-menu-item routerLink="/support" [queryParams]="{ tab: 'mine' }">
                <mat-icon>confirmation_number</mat-icon>
                <span>{{ 'My support requests' | t }}</span>
              </a>
              @if (!isOrganizationOnboarding() && access.canAccessAdministration() && organizationStore.selectedOrganizationId()) {
                <a mat-menu-item [routerLink]="['/partner/org', organizationStore.selectedOrganizationId(), 'support']">
                  <mat-icon>inbox</mat-icon>
                  <span>{{ 'Requests from members' | t }}</span>
                </a>
              }
            </mat-menu>
          </div>
        </div>
      </header>

      <!-- TOP MENU design: the categories in a bar, each with its own menu -->
      @if (design() === 'top' && contentShown()) {
        <nav class="hd-tabs" [attr.aria-label]="'Organization menu' | t" (keydown.escape)="openMenu.set(null)">
          <div class="mx-auto flex max-w-7xl px-4 sm:px-6 md:gap-2 lg:px-8">
            @for (menu of topMenus(); track menu.id) {
              <button
                type="button"
                class="hd-tab"
                [class.hd-tab--wide]="menu.id === 'account'"
                [attr.aria-expanded]="openMenu() === menu.id"
                aria-controls="home-top-menu"
                [attr.data-testid]="'home-menu-' + menu.id"
                (click)="openMenu.set(openMenu() === menu.id ? null : menu.id)"
              >
                <mat-icon aria-hidden="true">{{ menu.icon }}</mat-icon>
                <span class="hd-tab-text">{{ menu.label | t }}</span>
                @if (menu.id === 'workspace' && coursesInReview() > 0) {
                  <span class="hd-badge" [title]="'{0} courses waiting for review' | t: [coursesInReview()]">{{ coursesInReview() }}</span>
                }
                <mat-icon class="hd-tab-arrow" aria-hidden="true">{{ openMenu() === menu.id ? 'expand_less' : 'expand_more' }}</mat-icon>
              </button>
            }
          </div>
          @if (openMenu(); as open) {
            <div id="home-top-menu" class="hd-drop">
              <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                @switch (open) {
                  @case ('workspace') { <ng-container [ngTemplateOutlet]="workspace" /> }
                  @case ('management') { <ng-container [ngTemplateOutlet]="management" /> }
                  @case ('quick') { <ng-container [ngTemplateOutlet]="quickAccess" /> }
                  @case ('account') { <ng-container [ngTemplateOutlet]="accountCard" /> }
                }
              </div>
            </div>
          }
        </nav>
      }

      <!-- PREVIEW: an owner or administrator looks at another design before choosing it -->
      @if (previewDesign(); as preview) {
        <section class="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8" role="status" data-testid="home-design-preview">
          <div class="flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950 sm:flex-row sm:items-center sm:justify-between">
            <p><strong>{{ 'Preview: {0}' | t: [(homeDesign(preview).label | t)] }}</strong> {{ 'Only you see this. Press Use this design to show it to everyone in your organization.' | t }}</p>
            <div class="flex shrink-0 flex-wrap gap-2">
              <a mat-stroked-button [routerLink]="administrationRoute()" [queryParams]="{ section: 'appearance' }">{{ 'Back to Appearance' | t }}</a>
              <button mat-flat-button type="button" class="!bg-[color:var(--zb-accent,#007979)] !text-white" [disabled]="savingDesign()" (click)="usePreviewDesign(preview)">
                {{ (savingDesign() ? 'Saving...' : 'Use this design') | t }}
              </button>
            </div>
          </div>
          @if (designError()) {
            <p class="mt-2 text-sm text-rose-700" role="alert">{{ designError() | t }}</p>
          }
        </section>
      }

      <!-- =========================================================
           MAIN
           ========================================================= -->

      <main class="mx-auto max-w-7xl overflow-x-clip px-4 py-4 sm:px-6 lg:px-8">
        <!-- =======================================================
             PROFILE REMINDER: stays until first and last name are set
             ======================================================= -->

        @if (profileNameMissing()) {
          <section
            class="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between"
            role="status"
          >
            <div class="flex items-start gap-3">
              <mat-icon class="shrink-0 text-amber-700">badge</mat-icon>

              <div>
                <p class="text-sm font-semibold text-amber-900">{{ 'Complete your profile' | t }}</p>
                <p class="mt-0.5 text-sm text-amber-800">
                  {{ 'Add your first and last name so your organization knows who you are.' | t }}
                </p>
              </div>
            </div>

            <a mat-flat-button routerLink="/profile" class="shrink-0 !bg-amber-600 !text-white">
              <mat-icon>edit</mat-icon>
              {{ 'Complete profile' | t }}
            </a>
          </section>
        }

        <!-- =======================================================
             ANNOUNCEMENT BANNERS (closable per person)
             ======================================================= -->

        @for (announcement of visibleAnnouncements(); track announcement.id) {
          <div class="mb-4">
            <app-announcement-banner
              [announcement]="announcement"
              (dismissed)="dismissAnnouncement(announcement)"
            ></app-announcement-banner>
          </div>
        }

        <!-- =======================================================
             LOADING
             ======================================================= -->

        @if (organizationStore.contextLoading() || !designReady()) {
          <section class="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
            <mat-icon class="!h-9 !w-9 !text-4xl text-[color:var(--zb-accent,#007979)]"> sync </mat-icon>

            <p class="mt-4 text-sm font-medium text-gray-700">
              {{ 'Loading your partner organization...' | t }}
            </p>

            <p class="mt-1 text-sm text-gray-500">{{ 'Please wait while we load your dashboard.' | t }}</p>
          </section>
        }

        <!-- =======================================================
             ERROR
             ======================================================= -->

        @else if (organizationStore.contextError()) {
          <section class="rounded-xl border border-red-200 bg-red-50 p-6">
            <div class="flex gap-4">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100"
              >
                <mat-icon class="text-red-600"> error_outline </mat-icon>
              </div>

              <div class="min-w-0">
                <h2 class="font-semibold text-red-900">{{ 'Partner access unavailable' | t }}</h2>

                <p class="mt-1 text-sm text-red-700">
                  {{ organizationStore.contextError() | t }}
                </p>

                <button
                  type="button"
                  (click)="initialize()"
                  class="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#032D42] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#06445f]"
                >
                  <mat-icon>refresh</mat-icon>
                  {{ 'Try again' | t }}
                </button>
              </div>
            </div>
          </section>
        }

        <!-- =======================================================
             DASHBOARD
             ======================================================= -->

        @else {
          @switch (design()) {
            @case ('list') {
              <section class="hd-head"><ng-container [ngTemplateOutlet]="organizationCard" /><ng-container [ngTemplateOutlet]="accountCard" /></section>
              <div class="hd-two" [class.hd-two--dashboard]="workspaceDashboard()">
                <div><ng-container [ngTemplateOutlet]="workspace" /><ng-container [ngTemplateOutlet]="trainingGroups" /></div>
                <div><ng-container [ngTemplateOutlet]="management" /><ng-container [ngTemplateOutlet]="quickAccess" /></div>
              </div>
            }
            @case ('icons') {
              <section class="hd-head"><ng-container [ngTemplateOutlet]="organizationCard" /><ng-container [ngTemplateOutlet]="accountCard" /></section>
              <div class="hd-stack"><ng-container [ngTemplateOutlet]="workspace" /><ng-container [ngTemplateOutlet]="management" /><ng-container [ngTemplateOutlet]="trainingGroups" /><ng-container [ngTemplateOutlet]="quickAccess" /></div>
            }
            @case ('side') {
              <div class="hd-side">
                <div class="hd-sidebar"><ng-container [ngTemplateOutlet]="organizationCard" /><ng-container [ngTemplateOutlet]="quickAccess" /><ng-container [ngTemplateOutlet]="accountCard" /></div>
                <div class="hd-stack"><ng-container [ngTemplateOutlet]="workspace" /><ng-container [ngTemplateOutlet]="management" /><ng-container [ngTemplateOutlet]="trainingGroups" /></div>
              </div>
            }
            @case ('banner') {
              <section class="hd-hero"><ng-container [ngTemplateOutlet]="organizationCard" /><ng-container [ngTemplateOutlet]="accountCard" /></section>
              <div class="hd-two" [class.hd-two--dashboard]="workspaceDashboard()">
                <div><ng-container [ngTemplateOutlet]="workspace" /><ng-container [ngTemplateOutlet]="management" /></div>
                <div class="hd-first"><ng-container [ngTemplateOutlet]="liveSession" /><ng-container [ngTemplateOutlet]="trainingGroups" /><ng-container [ngTemplateOutlet]="quickAccess" /></div>
              </div>
            }
            @case ('top') {
              <div class="hd-calm">
                <ng-container [ngTemplateOutlet]="organizationCard" />
                <div><ng-container [ngTemplateOutlet]="liveSession" /><ng-container [ngTemplateOutlet]="trainingGroups" /></div>
              </div>
              @if (workspaceDashboard()) {
                <div class="mt-6"><ng-container [ngTemplateOutlet]="workspace" /></div>
              }
            }
            @default {
              <section class="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_auto]"><ng-container [ngTemplateOutlet]="organizationCard" /><ng-container [ngTemplateOutlet]="accountCard" /></section>
              <ng-container [ngTemplateOutlet]="trainingGroups" />
              <ng-container [ngTemplateOutlet]="workspace" />
              <div class="mt-10 empty:hidden"><ng-container [ngTemplateOutlet]="management" /></div>
              <div class="mt-10 empty:hidden"><ng-container [ngTemplateOutlet]="quickAccess" /></div>
            }
          }
        }
      </main>

          <!-- =====================================================
               THE PARTS OF THE PAGE

               Every home page design (branding/home-designs.ts) is made
               from these parts and nothing else, so all designs show the
               same information and buttons. Add new things here, then place
               them in every design above. tests/unit/home-designs.test.ts checks it.
               ===================================================== -->

          <ng-template #organizationCard>
            <div class="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div class="flex items-start gap-4">
                @if (branding.logoUrl(); as logo) {
                  <!-- The organization's logo (Settings > Appearance) -->
                  <div class="hd-logo flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white">
                    <img [src]="logo" [alt]="organizationName() + ' logo'" class="h-full w-full object-contain p-1" />
                  </div>
                } @else {
                  <div
                    class="hd-logo flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#5DB996]"
                  >
                    <mat-icon class="!text-2xl !leading-none text-white"> business </mat-icon>
                  </div>
                }

                <div class="min-w-0">
                  <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {{ 'Organization' | t }}
                  </p>

                  <h2 class="hd-name mt-1 text-xl font-bold text-gray-900">
                    {{ organizationName() }}
                  </h2>
                  @if (organizationStore.selectedOrganization()?.status === 'onboarding') {
                    <a
                      [routerLink]="[
                        '/partner/org',
                        organizationStore.selectedOrganizationId(),
                        'onboarding',
                      ]"
                      class="hd-onboarding mt-3 inline-flex items-center gap-2 rounded-lg bg-[color:var(--zb-accent,#007979)]/10 px-3 py-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)] transition-colors hover:bg-[color:var(--zb-accent,#007979)]/20"
                    >
                      <mat-icon class="!h-5 !w-5 !text-xl !leading-none">checklist</mat-icon>
                      <span>{{ 'Complete onboarding steps' | t }}</span>
                      <mat-icon class="!h-4 !w-4 !text-base !leading-none">arrow_forward</mat-icon>
                    </a>
                  }

                  <div
                    class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500"
                  >
                  </div>
                </div>
              </div>

              <!-- Operational search is available after onboarding only. -->
              @if (canShowOperationalWorkspace()) {

<div class="relative mt-3">
  <mat-form-field appearance="outline" class="zb-field zb-field--flush w-full sm:max-w-xl zb-search" subscriptSizing="dynamic">
    <mat-label>{{ 'Search partner resources' | t }}</mat-label>
    <mat-icon matPrefix aria-hidden="true">search</mat-icon>
    <input matInput
      id="partner-search"
      type="search"
      autocomplete="off"
      [value]="searchQuery()"
      (input)="onSearch($event)"
      [placeholder]="'Search your partner resources...' | t"
      [attr.aria-label]="'Search partner resources' | t"
    />
    @if (searching()) {
      <mat-icon matSuffix class="mr-3 animate-spin !text-[color:var(--zb-accent,#007979)]" [attr.aria-label]="'Searching' | t">sync</mat-icon>
    } @else if (searchQuery()) {
      <button mat-icon-button matSuffix type="button" [attr.aria-label]="'Clear search' | t" (click)="clearSearch()">
        <mat-icon>close</mat-icon>
      </button>
    }
  </mat-form-field>
</div>



                @if (searchQuery().trim()) {
                  <div class="hd-results mt-4">
                    @if (searching()) {
                      <div
                        class="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-5 py-4"
                      >
                        <mat-icon class="animate-spin text-[color:var(--zb-accent,#007979)]"> sync </mat-icon>

                        <span class="text-sm text-gray-600"> {{ 'Searching your organization...' | t }} </span>
                      </div>
                    } @else if (searchResults().length > 0) {
                      <div class="overflow-hidden rounded-xl border border-gray-200 bg-white">
                        <div class="border-b border-gray-100 bg-gray-50 px-4 py-3">
                          <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                            {{ 'Search Results' | t }}
                          </p>

                          <p class="mt-1 text-xs text-gray-400">
                            {{ '{0} result{1}' | t: [searchResults().length, (searchResults().length === 1 ? '' : 's')] }}
                          </p>
                        </div>

                        <div class="divide-y divide-gray-100">
                          @for (
                            result of searchResults();
                            track result.category + ':' + result.id
                          ) {
                            <a
                              [routerLink]="result.enabled ? result.route : null"
                              [class.pointer-events-none]="!result.enabled"
                              [class.opacity-60]="!result.enabled"
                              class="flex items-center gap-4 px-4 py-4 transition-colors"
                              [class.hover:bg-gray-50]="result.enabled"
                            >
                              <div
                                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#032D42]"
                              >
                                <mat-icon class="text-white">
                                  {{ result.icon }}
                                </mat-icon>
                              </div>

                              <div class="min-w-0 flex-1">
                                <div class="flex items-center gap-2">
                                  <h3 class="truncate font-semibold text-gray-900">
                                    {{ result.title }}
                                  </h3>

                                  <span
                                    class="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500"
                                  >
                                    {{ result.category | t }}
                                  </span>
                                </div>

                                <p class="mt-1 truncate text-xs text-gray-500">
                                  {{ result.description | t }}
                                </p>

                                @if (result.metadata) {
                                  <p class="mt-1 text-[11px] font-medium text-[color:var(--zb-accent,#007979)]">
                                    {{ result.metadata }}
                                  </p>
                                }
                              </div>

                              @if (result.enabled) {
                                <mat-icon class="shrink-0 text-gray-300"> arrow_forward </mat-icon>
                              } @else {
                                <span
                                  class="shrink-0 rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-400"
                                >
                                  {{ 'Coming soon' | t }}
                                </span>
                              }
                            </a>
                          }
                        </div>
                      </div>
                    } @else {
                      <div
                        class="rounded-xl border border-gray-200 bg-gray-50 px-5 py-6 text-center"
                      >
                        <mat-icon class="text-gray-400"> search_off </mat-icon>

                        <p class="mt-2 text-sm font-medium text-gray-700">{{ 'No results found' | t }}</p>

                        <p class="mt-1 text-xs text-gray-500">
                          {{ 'Try searching for a course, resource, or partner feature.' | t }}
                        </p>
                      </div>
                    }
                  </div>
                }
              }
            </div>
          </ng-template>

          <ng-template #accountCard>
            <!-- =========================================================
            PROFILE CARD
            ========================================================= -->

            <!-- The whole card opens Profile (stretched link); Help & Support sits above it. -->
            <div
              class="hidden md:block group relative block rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md lg:min-w-[250px]"
            >
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">
                    {{ 'My Account' | t }}
                  </p>

                  <div class="mt-3 flex items-center gap-3">
                    <div
                      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50"
                    >
                      <mat-icon class="text-[color:var(--zb-accent,#007979)]">person</mat-icon>
                    </div>

                    <div>
                      <a
                        routerLink="/profile"
                        [attr.aria-label]="'View and manage your profile' | t"
                        class="hd-profile font-semibold text-gray-900 after:absolute after:inset-0 after:rounded-xl after:content-[''] group-hover:text-[color:var(--zb-accent,#007979)] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[color:var(--zb-accent,#007979)]"
                      >{{ 'Profile' | t }}</a>
                      <p class="text-sm text-gray-500">{{ 'View and manage your personal profile' | t }}</p>
                    </div>
                  </div>
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    <div
                      class="hd-role inline-flex items-center gap-2 rounded-lg bg-[color:var(--zb-accent,#007979)]/10 px-3 py-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]"
                    >
                      {{ 'Role:' | t }}
                      <span class="font-medium text-gray-700">
                        {{ roleLabel() | t }}
                      </span>
                    </div>

                    <a
                      routerLink="/support"
                      [queryParams]="supportQuery()"
                      class="relative z-10 inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--zb-accent,#007979)]/30 bg-white px-3 py-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)] transition-colors hover:bg-[color:var(--zb-accent,#007979)]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--zb-accent,#007979)]"
                    >
                      <mat-icon class="!h-4 !w-4 !text-base !leading-none">support_agent</mat-icon>
                      {{ 'Help & Support' | t }}
                    </a>
                  </div>
                </div>

                <mat-icon class="mt-1 text-gray-300 transition-colors group-hover:text-[color:var(--zb-accent,#007979)]">
                  arrow_forward
                </mat-icon>
              </div>
            </div>
          </ng-template>

          <ng-template #trainingGroups>
          @if (canShowOperationalWorkspace() && organizationStore.hasActiveApplication('training-groups') && organizationStore.selectedOrganizationId(); as organizationId) {
            <app-my-training-groups-panel [organizationId]="organizationId" [spaced]="design() === 'cards'" />
          }
          </ng-template>

          <ng-template #workspace>
          @if (canShowOperationalWorkspace() && visibleDashboardCards().length > 0) {
            <section>
              <div class="mb-5 flex min-w-0 flex-wrap items-end justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">
                    {{ 'Partner Portal' | t }}
                  </p>

                  <h2 class="mt-1 text-2xl font-bold text-gray-900">{{ 'Your Workspace' | t }}</h2>

                  <p class="mt-1 text-sm text-gray-500">
                    {{ 'Access the resources and services available to you.' | t }}
                  </p>
                </div>

                <!-- Shared Dashboard Engine -->
                <a
                  [routerLink]="['/partner/org', organizationStore.selectedOrganizationId(), 'dashboards']"
                  class="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[color:var(--zb-accent,#007979)]/30 bg-white px-4 text-sm font-semibold text-[color:var(--zb-accent,#007979)] hover:bg-teal-50"
                >
                  <mat-icon class="!h-[18px] !w-[18px] !text-[18px] !leading-none" aria-hidden="true">space_dashboard</mat-icon>
                  {{ 'Dashboards' | t }}
                </a>
              </div>

              <!-- The organization's default overview dashboard, when an admin has set one;
                   otherwise the app cards below. -->
              @if (workspaceDashboard(); as dashboard) {
                <app-dashboard-grid [widgets]="dashboard.widgets" [context]="dashboardContext()" />
              } @else {
              @switch (design()) {
                @case ('list') { <ng-container [ngTemplateOutlet]="rows" [ngTemplateOutletContext]="{ items: appItems(), live: true }" /> }
                @case ('top') { <ng-container [ngTemplateOutlet]="rows" [ngTemplateOutletContext]="{ items: appItems(), live: false }" /> }
                @case ('icons') {
                  <ng-container [ngTemplateOutlet]="tiles" [ngTemplateOutletContext]="{ items: appItems() }" />
                  <div class="mt-3 empty:hidden"><ng-container [ngTemplateOutlet]="liveSession" /></div>
                }
                @default {
              <div class="hd-cards grid grid-cols-1 items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
                @for (card of visibleDashboardCards(); track card.id) {
                  <div
                    class="group rounded-xl border border-gray-200 bg-white p-5 shadow-sm
         transition-all hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40
         hover:shadow-md
         focus-within:ring-2 focus-within:ring-[color:var(--zb-accent,#007979)]
         focus-within:ring-offset-2"
                    [class.opacity-60]="!card.enabled"
                  >
                    <div class="flex items-start justify-between gap-3">
                      <a
                        [routerLink]="card.enabled ? dashboardCardRoute(card) : null"
                        [attr.aria-disabled]="!card.enabled"
                        class="flex min-w-0 flex-1 items-start gap-3 rounded-lg
         focus:outline-none"
                        [class.pointer-events-none]="!card.enabled"
                      >
                        <div
                          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--zb-accent,#007979)]/10 text-[color:var(--zb-accent,#007979)] transition-colors group-hover:bg-[color:var(--zb-accent,#007979)] group-hover:text-white"
                        >
                          <mat-icon>{{ card.icon }}</mat-icon>
                        </div>

                        <h3 class="min-w-0 flex-1 self-center text-lg font-bold text-gray-900">
                          {{ card.title | t }}
                        </h3>
                      </a>

                      @if (card.enabled && settingsRoute(card); as manageRoute) {
                        <button
                          type="button"
                          [routerLink]="manageRoute"
                          [attr.aria-label]="'Manage {0}' | t: [(card.title | t)]"
                          [title]="'Manage {0}' | t: [(card.title | t)]"
                          class="relative shrink-0 rounded-lg p-2 text-gray-600 transition-colors hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus:ring-2 focus:ring-[color:var(--zb-accent,#007979)]"
                        >
                          <mat-icon>settings</mat-icon>
                          @if (card.id === 'learning' && coursesInReview() > 0) {
                            <span
                              class="absolute -right-1 -top-1 min-w-5 rounded-full bg-amber-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white"
                              [title]="'{0} courses waiting for review' | t: [coursesInReview()]"
                            >{{ coursesInReview() }}</span>
                          }
                        </button>
                      } @else if (card.enabled) {
                        <!-- Same destination as the card itself. Shown instead of the
                             settings gear when the person cannot manage the app. -->
                        <a
                          [routerLink]="dashboardCardRoute(card)"
                          tabindex="-1"
                          aria-hidden="true"
                          class="shrink-0 rounded-lg p-2 text-gray-300 transition-colors group-hover:text-[color:var(--zb-accent,#007979)] hover:bg-teal-50"
                        >
                          <mat-icon>arrow_forward</mat-icon>
                        </a>
                      } @else if (!card.enabled) {
                        <span
                          class="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-500"
                        >
                          {{ 'Coming soon' | t }}
                        </span>
                      }
                    </div>

                    <ng-container [ngTemplateOutlet]="learnMore" [ngTemplateOutletContext]="{ id: card.id, title: card.title, description: card.description }" />

                    @if (card.id === 'learning' && design() === 'cards') {
                      <div class="mt-3 empty:hidden"><ng-container [ngTemplateOutlet]="liveSession" /></div>
                    }
                  </div>
                }
              </div>
                  @if (design() === 'side') {
                    <div class="mt-3 empty:hidden"><ng-container [ngTemplateOutlet]="liveSession" /></div>
                  }
                }
              }
              }
            </section>
          }
          </ng-template>

          <ng-template #management>
          @if (managementShown()) {
            <section>
              <div class="mb-5">
                <div class="flex items-center gap-2">
                  <mat-icon class="text-[color:var(--zb-accent,#007979)]"> admin_panel_settings </mat-icon>

                  <p class="text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">
                    {{ 'Administration' | t }}
                  </p>
                </div>

                <h2 class="mt-1 text-2xl font-bold text-gray-900">{{ 'Organization Management' | t }}</h2>

                <p class="mt-1 text-sm text-gray-500">
                  {{ 'Manage your organization\\u0027s configuration, members, and resources.' | t }}
                </p>
              </div>

              @switch (design()) {
                @case ('list') { <ng-container [ngTemplateOutlet]="rows" [ngTemplateOutletContext]="{ items: managementItems(), live: false }" /> }
                @case ('top') { <ng-container [ngTemplateOutlet]="rows" [ngTemplateOutletContext]="{ items: managementItems(), live: false }" /> }
                @case ('icons') { <ng-container [ngTemplateOutlet]="tiles" [ngTemplateOutletContext]="{ items: managementItems() }" /> }
                @default {
              <div class="hd-cards grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                @if (access.canAccessAdministration()) {
                <div class="group relative rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md">
                  <!-- The link covers the whole card -->
                  <a [routerLink]="administrationRoute()" class="flex items-center gap-3 rounded-lg after:absolute after:inset-0 after:rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--zb-accent,#007979)]">
                    <div
                      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--zb-accent,#007979)]/10 text-[color:var(--zb-accent,#007979)] transition-colors group-hover:bg-[color:var(--zb-accent,#007979)] group-hover:text-white"
                    >
                      <mat-icon>admin_panel_settings</mat-icon>
                    </div>

                    <h3 class="min-w-0 flex-1 text-lg font-bold text-gray-900">{{ 'Administration' | t }}</h3>

                    <mat-icon class="shrink-0 text-gray-300 transition-colors group-hover:text-[color:var(--zb-accent,#007979)]">arrow_forward</mat-icon>
                  </a>
                  <ng-container [ngTemplateOutlet]="learnMore" [ngTemplateOutletContext]="{ id: 'manage-administration', title: 'Administration', description: 'Manage organization courses, members, programs, settings, notifications, and administrative operations.' }" />
                </div>
                }

                <!-- Employees: managers and above (the page checks again) -->
                @if (access.isManagerOrAbove() && organizationStore.selectedOrganizationId(); as organizationId) {
                  <div class="group relative rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md">
                    <!-- The link covers the whole card -->
                    <a [routerLink]="['/companies', organizationId, 'employees']" data-testid="partner-employees" class="flex items-center gap-3 rounded-lg after:absolute after:inset-0 after:rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--zb-accent,#007979)]">
                      <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--zb-accent,#007979)]/10 text-[color:var(--zb-accent,#007979)] transition-colors group-hover:bg-[color:var(--zb-accent,#007979)] group-hover:text-white"
                      >
                        <mat-icon>badge</mat-icon>
                      </div>

                      <h3 class="min-w-0 flex-1 text-lg font-bold text-gray-900">{{ 'Employees' | t }}</h3>

                      <mat-icon class="shrink-0 text-gray-300 transition-colors group-hover:text-[color:var(--zb-accent,#007979)]">arrow_forward</mat-icon>
                    </a>
                    <ng-container [ngTemplateOutlet]="learnMore" [ngTemplateOutletContext]="{ id: 'manage-employees', title: 'Employees', description: 'Employee records, documents and onboarding.' }" />
                  </div>
                }

                <!-- Mailbox: shown here once provisioned, never in Your Workspace -->
                @if (mailboxCard(); as mailbox) {
                  <div class="group relative rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md">
                    <!-- The link covers the whole card -->
                    <a [routerLink]="mailbox.route" class="flex items-center gap-3 rounded-lg after:absolute after:inset-0 after:rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--zb-accent,#007979)]">
                      <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--zb-accent,#007979)]/10 text-[color:var(--zb-accent,#007979)] transition-colors group-hover:bg-[color:var(--zb-accent,#007979)] group-hover:text-white"
                      >
                        <mat-icon>{{ mailbox.icon }}</mat-icon>
                      </div>

                      <h3 class="min-w-0 flex-1 text-lg font-bold text-gray-900">{{ mailbox.title | t }}</h3>

                      <mat-icon class="shrink-0 text-gray-300 transition-colors group-hover:text-[color:var(--zb-accent,#007979)]">arrow_forward</mat-icon>
                    </a>
                    <ng-container [ngTemplateOutlet]="learnMore" [ngTemplateOutletContext]="{ id: 'manage-mailbox', title: mailbox.title, description: mailbox.description }" />
                  </div>
                }
              </div>
                }
              }
            </section>
          }
          </ng-template>

          <ng-template #quickAccess>
          @if (canShowOperationalWorkspace()) {
            <section class="hd-quick rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">
                    {{ 'Quick Access' | t }}
                  </p>

                  <h2 class="mt-1 text-lg font-bold text-gray-900">{{ 'Partner Portal' | t }}</h2>

                  <p class="mt-1 text-sm text-gray-500">
                    {{ 'Return to the areas you use most frequently.' | t }}
                  </p>
                </div>

                <div class="hd-chips flex flex-wrap gap-3">
                  @for (card of visibleDashboardCards(); track card.id) {
                    <a mat-stroked-button [routerLink]="dashboardCardRoute(card)">
                      <mat-icon>{{ card.icon }}</mat-icon>
                      {{ card.title | t }}
                    </a>
                  }

                  <a mat-stroked-button routerLink="/profile">
                    <mat-icon>person</mat-icon>
                    {{ 'Profile' | t }}
                  </a>

                  @if (!isOrganizationOnboarding() && access.canAccessAdministration()) {
                    <a mat-stroked-button [routerLink]="administrationRoute()">
                      <mat-icon>admin_panel_settings</mat-icon>
                      {{ 'Administration' | t }}
                    </a>
                  }
                </div>
              </div>
            </section>
          }
          </ng-template>

          <ng-template #liveSession>
                    @if (liveSessionShown(); as next) {
                      <a
                        [routerLink]="['/partner/org', organizationStore.selectedOrganizationId(), 'live']"
                        class="flex min-w-0 items-start gap-2 rounded-lg px-3 py-2 text-sm leading-5"
                        [class]="next.live ? 'bg-red-50 text-red-800 hover:bg-red-100' : 'bg-teal-50 text-teal-900 hover:bg-teal-100'"
                      >
                        <mat-icon class="mt-px !h-[18px] !w-[18px] shrink-0 !text-[18px]" aria-hidden="true">{{ next.live ? 'sensors' : 'live_tv' }}</mat-icon>
                        <span class="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                          <span class="font-semibold">{{ (next.live ? 'Live now' : 'Next live session') | t }}:</span>
                          {{ next.title }} · {{ next.when }}
                        </span>
                      </a>
                    }
          </ng-template>

          <!-- One line per application (List, Top menu) -->
          <ng-template #rows let-items="items" let-live="live">
            <div class="hd-rows">
              @for (item of asItems(items); track item.id) {
                <div class="hd-row" [attr.data-testid]="'home-item-' + item.id">
                  <div class="hd-line">
                    <a [routerLink]="item.route" class="hd-link">
                      <span class="hd-icon"><mat-icon aria-hidden="true">{{ item.icon }}</mat-icon></span>
                      <h3>{{ item.title | t }}</h3>
                    </a>
                    <ng-container [ngTemplateOutlet]="moreButton" [ngTemplateOutletContext]="{ id: item.id, title: item.title }" />
                    @if (item.manageRoute) {
                      <ng-container [ngTemplateOutlet]="gear" [ngTemplateOutletContext]="{ item }" />
                    } @else {
                      <mat-icon class="hd-go" aria-hidden="true">arrow_forward</mat-icon>
                    }
                  </div>
                  <ng-container [ngTemplateOutlet]="moreText" [ngTemplateOutletContext]="{ id: item.id, description: item.description }" />
                  @if (live && item.id === 'learning') {
                    <div class="hd-row-live empty:hidden"><ng-container [ngTemplateOutlet]="liveSession" /></div>
                  }
                </div>
              }
            </div>
          </ng-template>

          <!-- Large icons (App icons) -->
          <ng-template #tiles let-items="items">
            <div class="hd-tiles">
              @for (item of asItems(items); track item.id) {
                <div class="hd-tile" [attr.data-testid]="'home-item-' + item.id">
                  <a [routerLink]="item.route">
                    <span class="hd-icon"><mat-icon aria-hidden="true">{{ item.icon }}</mat-icon></span>
                    <h3>{{ item.title | t }}</h3>
                  </a>
                  <div class="hd-tile-buttons">
                    <ng-container [ngTemplateOutlet]="moreButton" [ngTemplateOutletContext]="{ id: item.id, title: item.title }" />
                    @if (item.manageRoute) {
                      <ng-container [ngTemplateOutlet]="gear" [ngTemplateOutletContext]="{ item }" />
                    }
                  </div>
                </div>
                <ng-container [ngTemplateOutlet]="moreText" [ngTemplateOutletContext]="{ id: item.id, description: item.description }" />
              }
            </div>
          </ng-template>

          <ng-template #gear let-item="item">
            <a
              [routerLink]="item.manageRoute"
              [attr.aria-label]="'Manage {0}' | t: [(item.title | t)]"
              [title]="'Manage {0}' | t: [(item.title | t)]"
              class="hd-gear"
            >
              <mat-icon aria-hidden="true">settings</mat-icon>
              @if (item.id === 'learning' && coursesInReview() > 0) {
                <span class="hd-badge" [title]="'{0} courses waiting for review' | t: [coursesInReview()]">{{ coursesInReview() }}</span>
              }
            </a>
          </ng-template>


          <!-- The description of a card is hidden until asked for, so the cards stay short.
               Above the link that covers a management card, so pressing it does not open the card. -->
          <ng-template #learnMore let-id="id" let-title="title" let-description="description">
            @if (description) {
              <ng-container [ngTemplateOutlet]="moreButton" [ngTemplateOutletContext]="{ id, title }" />
              <ng-container [ngTemplateOutlet]="moreText" [ngTemplateOutletContext]="{ id, description }" />
            }
          </ng-template>

          <ng-template #moreButton let-id="id" let-title="title">
              <button
                  type="button"
                  (click)="toggleDescription(id)"
                  [attr.aria-expanded]="openDescriptions().has(id)"
                  [attr.aria-controls]="'card-description-' + id"
                  [attr.aria-label]="((openDescriptions().has(id) ? 'Show less' : 'Learn more') | t) + ': ' + (title | t)"
                  [attr.data-testid]="'card-learn-more-' + id"
                  class="hd-more relative z-10 -ml-2 mt-2 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)] hover:bg-teal-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--zb-accent,#007979)]"
                >
                  <span class="hd-more-text">{{ (openDescriptions().has(id) ? 'Show less' : 'Learn more') | t }}</span>
                  <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">{{ design() === 'icons' ? 'info' : openDescriptions().has(id) ? 'expand_less' : 'expand_more' }}</mat-icon>
                </button>
          </ng-template>

          <ng-template #moreText let-id="id" let-description="description">

                <p [id]="'card-description-' + id" [hidden]="!openDescriptions().has(id)" class="hd-description mt-1 text-sm leading-6 text-gray-500">
                  {{ description | t }}
                </p>
          </ng-template>

    </div>
  `,
})
export class PartnerAdminComponent implements OnInit {
  protected readonly organizationStore = inject(OrganizationContextStore);

  // Organization accent color (Settings > Appearance); Zebron teal by default.
  protected readonly branding = inject(OrganizationBrandingService);
  protected readonly accentStyle = computed(() => accentStyle(this.branding.accent(), this.branding.background()));
  private readonly loadAccent = effect(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (organizationId) {
      untracked(() => void this.branding.load(organizationId));
    }
  });

  // ---------- Home page design (Settings > Appearance, branding/home-designs.ts) ----------
  private readonly router = inject(Router);
  private readonly queryParams = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly homeDesign = homeDesign;

  /** ?design=icons: an owner or administrator tries a design; nobody else's page changes. */
  protected readonly previewDesign = computed<HomeDesignKey | null>(() => {
    const key = this.queryParams()?.get('design');
    return isHomeDesign(key) && this.access.can('organization.configure') ? key : null;
  });

  protected readonly design = computed<HomeDesignKey>(() => this.previewDesign() ?? this.branding.homeDesign());

  /** The page waits for the saved design, so it never jumps from one design to another. */
  protected readonly designReady = computed(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    return !organizationId || this.branding.loadedFor() === organizationId;
  });

  protected readonly contentShown = computed(
    () => !this.organizationStore.contextLoading() && !this.organizationStore.contextError() && this.designReady(),
  );

  protected readonly savingDesign = signal(false);
  protected readonly designError = signal('');

  protected async usePreviewDesign(key: HomeDesignKey): Promise<void> {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!organizationId) return;
    this.savingDesign.set(true);
    this.designError.set('');
    try {
      await this.branding.saveHomeDesign(organizationId, key);
      await this.router.navigate([], { queryParams: { design: null }, queryParamsHandling: 'merge', replaceUrl: true });
    } catch {
      this.designError.set('The home page design could not be saved. Try again.');
    } finally {
      this.savingDesign.set(false);
    }
  }

  /** Top menu: the category whose menu is open. */
  protected readonly openMenu = signal<string | null>(null);

  protected closeMenuOutside(event: Event): void {
    if (this.openMenu() && event.target instanceof Element && event.target.isConnected && !event.target.closest('.hd-tabs')) {
      this.openMenu.set(null);
    }
  }

  protected readonly topMenus = computed(() => {
    const open = this.canShowOperationalWorkspace();
    return [
      // With a default dashboard the widgets stand on the page itself.
      ...(open && this.visibleDashboardCards().length && !this.workspaceDashboard() ? [{ id: 'workspace', icon: 'apps', label: 'Workspace' }] : []),
      ...(this.managementShown() ? [{ id: 'management', icon: 'admin_panel_settings', label: 'Administration' }] : []),
      ...(open ? [{ id: 'quick', icon: 'bolt', label: 'Quick Access' }] : []),
      { id: 'account', icon: 'person', label: 'My Account' },
    ];
  });

  protected readonly managementShown = computed(
    () => !this.isOrganizationOnboarding() && (this.access.canAccessAdministration() || this.access.isManagerOrAbove() || !!this.mailboxCard()),
  );

  /** The live session line, where the application cards are shown and Learning is one of them. */
  protected readonly liveSessionShown = computed(() =>
    this.canShowOperationalWorkspace() && !this.workspaceDashboard() && this.visibleDashboardCards().some((card) => card.id === 'learning')
      ? this.nextLiveSession()
      : null,
  );

  protected readonly appItems = computed<HomeItem[]>(() =>
    this.visibleDashboardCards().map((card) => ({
      id: card.id,
      title: card.title,
      description: card.description,
      icon: card.icon,
      route: this.dashboardCardRoute(card),
      manageRoute: this.settingsRoute(card),
    })),
  );

  /** The same pages and texts as the cards of Organization Management. */
  protected readonly managementItems = computed<HomeItem[]>(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    const mailbox = this.mailboxCard();
    const items: HomeItem[] = [];
    if (this.access.canAccessAdministration()) {
      items.push({ id: 'manage-administration', title: 'Administration', description: 'Manage organization courses, members, programs, settings, notifications, and administrative operations.', icon: 'admin_panel_settings', route: this.administrationRoute(), manageRoute: null });
    }
    if (this.access.isManagerOrAbove() && organizationId) {
      items.push({ id: 'manage-employees', title: 'Employees', description: 'Employee records, documents and onboarding.', icon: 'badge', route: ['/companies', organizationId, 'employees'], manageRoute: null });
    }
    if (mailbox) {
      items.push({ id: 'manage-mailbox', title: mailbox.title, description: mailbox.description, icon: mailbox.icon, route: mailbox.route, manageRoute: null });
    }
    return items;
  });

  /** Gives the items of a template their type back. */
  protected asItems(items: unknown): HomeItem[] {
    return items as HomeItem[];
  }

  // ---------- Installable app: "Acme Partner Dashboard" (shared/app-install) ----------
  protected readonly installer = inject(AppInstallService);
  private restoreManifest: (() => void) | null = null;
  private readonly offerApp = effect(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    const name = this.organizationStore.selectedOrganizationName();
    const themeColor = accentPreset(this.branding.accent()).base;
    const iconUrl = this.branding.appIconUrl();
    untracked(() => {
      this.restoreManifest?.();
      this.restoreManifest = organizationId
        ? this.installer.use({
            manifestUrl: appManifestUrl(organizationId, 'partner'),
            name: name ? `${name} Partner Dashboard` : 'Partner Dashboard',
            themeColor,
            iconUrl,
          })
        : null;
    });
  });
  private readonly putZebronAppBack = inject(DestroyRef).onDestroy(() => this.restoreManifest?.());

  // ---------- Shared Dashboard Engine ----------
  private readonly dashboards = inject(DashboardService);
  /** The default 'organization' dashboard; replaces the workspace cards when set. */
  protected readonly workspaceDashboard = signal<Dashboard | null>(null);
  protected readonly dashboardContext = injectDashboardContext(
    () => this.organizationStore.selectedOrganizationId() ?? '',
    () => 'organization',
  );

  private readonly applicationRegistry = inject(ApplicationRegistryService);

  protected readonly access = inject(PartnerAccessService);

  private readonly searchService = inject(PartnerAdminSearchService);

  private readonly pageTitleService = inject(PageTitleService);

  private readonly route = inject(ActivatedRoute);

  private readonly authService = inject(AuthService);

  private readonly announcementService = inject(OrganizationAnnouncementService);

  private readonly courseService = inject(CourseService);

  /** Courses waiting for a manager's review (badge on the Learning card's gear). */
  protected readonly coursesInReview = signal(0);

  private readonly liveSessions = inject(LiveSessionService);

  /** The soonest live session on the Learning card (Virtual Classroom only). */
  protected readonly nextLiveSession = signal<{ title: string; when: string; live: boolean } | null>(null);

  private readonly announcements = signal<OrganizationAnnouncement[]>([]);

  /** Banners this person closed, remembered in this browser. */
  private readonly dismissedAnnouncements = signal<Set<string>>(new Set());

  /** Live banners this person hasn't closed, newest first, at most three. */
  protected readonly visibleAnnouncements = computed(() => {
    const dismissed = this.dismissedAnnouncements();

    return this.announcements()
      .filter((announcement) => !dismissed.has(this.dismissKey(announcement)))
      .slice(0, 3);
  });

  /** Shown until the signed-in user's profile has a first and last name. */
  protected readonly profileNameMissing = computed(() => {
    const user = this.authService.user();

    if (!user) {
      return false;
    }

    return !user.firstName?.trim() || !user.lastName?.trim();
  });

  /** Cards whose description is open; all are closed at first. */
  protected readonly openDescriptions = signal<ReadonlySet<string>>(new Set());

  protected toggleDescription(cardId: string): void {
    this.openDescriptions.update((open) => {
      const next = new Set(open);
      if (!next.delete(cardId)) next.add(cardId);
      return next;
    });
  }

  protected readonly searchQuery = signal('');

  protected readonly searchResults = signal<PartnerAdminSearchResult[]>([]);

  protected readonly searching = signal(false);

  protected readonly organizationName = computed(
    () => this.organizationStore.selectedOrganization()?.name ?? 'Partner',
  );

  protected readonly roleLabel = computed(() => {
    // Platform admins have full access whatever their organization role.
    if (this.access.isPlatformAdmin()) {
      return 'Platform Admin';
    }

    switch (this.access.role()) {
      case 'org_owner':
        return 'Owner';

      case 'org_admin':
        return 'Administrator';

      case 'org_manager':
        return 'Manager';

      case 'org_staff':
        return 'Staff';

      case 'org_member':
        return 'Member';

      default:
        return 'Member';
    }
  });

  protected readonly accessIcon = computed(() => {
    // Platform admins have full access whatever their organization role.
    if (this.access.isPlatformAdmin()) {
      return 'shield_person';
    }

    switch (this.access.role()) {
      case 'org_owner':
      case 'org_admin':
        return 'admin_panel_settings';

      case 'org_manager':
        return 'manage_accounts';

      case 'org_staff':
        return 'badge';

      case 'org_member':
      default:
        return 'person';
    }
  });

  protected readonly accessDescription = computed(() => {
    // Platform admins have full access whatever their organization role.
    if (this.access.isPlatformAdmin()) {
      return 'Zebron platform administrator — full access to every organization';
    }

    switch (this.access.role()) {
      case 'org_owner':
        return 'Organization owner';

      case 'org_admin':
        return 'Organization administrator';

      case 'org_manager':
        return 'Organization manager';

      case 'org_staff':
        return 'Organization staff member';

      case 'org_member':
      default:
        return 'Organization member';
    }
  });

  protected readonly isOrganizationOnboarding = computed(() => {
    const organization = this.organizationStore.selectedOrganization();
    const onboarding = this.organizationStore.onboarding();

    // A completed onboarding record must take precedence over a stale
    // organization lifecycle status in the dashboard's cached context.
    if (onboarding?.status === 'completed') {
      return false;
    }

    // Otherwise, keep showing the onboarding action while either source says
    // that onboarding is still underway.
    return organization?.status === 'onboarding' || !!onboarding;
  });

  /** Operational application links must not appear until onboarding is complete. */
  protected readonly canShowOperationalWorkspace = computed(() => {
    const organization = this.organizationStore.selectedOrganization();
    const onboarding = this.organizationStore.onboarding();

    if (
      this.organizationStore.contextLoading() ||
      this.organizationStore.applicationsLoading() ||
      this.organizationStore.onboardingLoading() ||
      !organization ||
      this.isOrganizationOnboarding()
    ) {
      return false;
    }

    return onboarding?.status === 'completed';
  });


/**
 * Resolve application cards from the canonical application registry.
 *
 * Every member, staff, manager, admin and owner sees every application
 * provisioned for the organization. What each role can do inside an
 * application is decided by PartnerAccessService and the route guards.
 *
 * Organization entitlements determine which applications are available
 * to the current organization.
 */
protected readonly dashboardCards = computed<DashboardCard[]>(() => {
  if (!this.canShowOperationalWorkspace()) {
    return [];
  }

  const organizationId =
    this.organizationStore.selectedOrganizationId();

  if (!organizationId) {
    return [];
  }

  return this.applicationRegistry
    .getEnabledApplications()
    .filter((application) => application.requiresOrganization)
    .filter((application) =>
      application.route.includes(':organizationId'),
    )
    // Capabilities (Courses, Test Center) appear through their parent's card.
    .filter((application) => !application.parent)
    // Mailbox is shown in the Administration section instead (see mailboxCard).
    .filter((application) => application.id !== 'mailbox')
    .filter((application) => this.isApplicationActive(application.id))
    // The organization's own choice of who sees the card.
    .filter((application) => this.access.seesApplication(application.id, this.organizationStore.organizationApplications().find((item) => item.applicationId === application.id)?.access))
    .map((application) => ({
      id: application.id,
      title: application.name,
      description: this.cardDescription(application.id, application.description),
      icon: application.icon ?? 'apps',
      route: application.route.replace(
        ':organizationId',
        organizationId,
      ),
      enabled: true,
      adminOnly:
        (application as typeof application & {
          adminOnly?: boolean;
        }).adminOnly === true,
    }));
    // The blog is an on-demand application: its card appears once requested and active.
});



  /**
   * Mailbox card for the Administration section: only once the mailbox is
   * provisioned (active) and only for staff and above (assigned staff,
   * managers, admins, owners).
   */
  protected readonly mailboxCard = computed<{ title: string; description: string; icon: string; route: string } | null>(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();

    if (!organizationId || !this.canShowOperationalWorkspace() || !this.access.isStaffOrAbove()) {
      return null;
    }

    const mailbox = this.applicationRegistry.getEnabledApplications().find((application) => application.id === 'mailbox');

    if (!mailbox || !this.organizationStore.hasActiveApplication('mailbox')) {
      return null;
    }

    return {
      title: mailbox.name,
      description: mailbox.description,
      icon: mailbox.icon ?? 'mail',
      route: mailbox.route.replace(':organizationId', organizationId),
    };
  });

  /**
   * A parent application (Learning) has no entitlement of its own: it is
   * active while any of its capabilities is.
   */
  private isApplicationActive(applicationId: string): boolean {
    const capabilities = this.applicationRegistry
      .getEnabledApplications()
      .filter((application) => application.parent === applicationId);

    return capabilities.length > 0
      ? capabilities.some((application) => this.organizationStore.hasActiveApplication(application.id))
      : this.organizationStore.hasActiveApplication(applicationId);
  }

  /** Learning describes only what the organization has. */
  private cardDescription(applicationId: string, description: string): string {
    if (applicationId === 'learning' && !this.organizationStore.hasActiveApplication('courses')) {
      if (this.organizationStore.hasActiveApplication('test-center')) {
        return 'Quizzes and exams for your students: practice tests, results and retakes.';
      }
      return this.organizationStore.hasActiveApplication('virtual-classroom')
        ? 'Live sessions with an instructor: schedule, register and join.'
        : 'Cohorts and other groups of learners going through training together.';
    }

    return description;
  }

  /**
   * Operational application links remain hidden until onboarding completes.
   */
  protected readonly visibleDashboardCards = computed(() => {
    if (!this.canShowOperationalWorkspace()) {
      return [];
    }

    return [...this.workCard(), ...this.dashboardCards(), ...this.aboutCard()];
  });

  /** My work: the first card of staff and above, in every organization. */
  private readonly workCard = computed<DashboardCard[]>(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!organizationId || !this.access.isStaffOrAbove()) return [];
    return [{
      id: 'work',
      title: 'My work',
      description: 'Your tasks, courses, approvals and requests in one list, and your job in this organization.',
      icon: 'task_alt',
      route: `/partner/org/${organizationId}/work`,
      enabled: true,
    }];
  });

  /** About our school / About us: not an application, every organization has it and can switch it off. */
  private readonly aboutCard = computed<DashboardCard[]>(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!organizationId || !this.access.seesAboutPage()) return [];
    return [{
      id: 'about',
      title: this.access.aboutPageName(),
      description: 'Your mission, vision, values, team and rules, for your staff to read.',
      icon: 'info',
      route: `/partner/org/${organizationId}/about`,
      enabled: true,
    }];
  });

  /**
   * The Test Center card opens the learner experience by default.
   * Its separate settings button continues to use the registry's management route.
   */
  protected dashboardCardRoute(card: DashboardCard): string | (string | null)[] {
    // Learning opens Courses when the organization has it, otherwise the
    // Test Center, otherwise the Virtual Classroom.
    if (card.id === 'learning' && !this.organizationStore.hasActiveApplication('courses')) {
      const organizationId = this.organizationStore.selectedOrganizationId();

      if (organizationId) {
        if (this.organizationStore.hasActiveApplication('test-center')) {
          return ['/partner/org', organizationId, 'learn', 'test-center'];
        }
        return this.organizationStore.hasActiveApplication('virtual-classroom')
          ? ['/partner/org', organizationId, 'live']
          : ['/partner/org', organizationId, 'training-groups'];
      }
    }

    if (card.id === 'test-center') {
      const organizationId = this.organizationStore.selectedOrganizationId();

      if (organizationId) {
        return ['/partner/org', organizationId, 'learn', 'test-center'];
      }
    }

    return card.route;
  }

  /** Staff, managers, admins and owners see the Test Center settings icon. */
  protected canManageTestCenter(): boolean {
    return this.access.can('testCenter.settings');
  }

  /**
   * Management route behind a card's settings gear, or null for the arrow.
   * - Test Center: staff and above (Test Center management).
   * - Knowledge Center: managers and above (write and publish articles).
   */
  protected settingsRoute(card: DashboardCard): string | (string | null)[] | null {
    if (card.id === 'test-center' && this.canManageTestCenter()) {
      return card.route;
    }

    // Learning's gear: with Courses, the Learning administration page (staff
    // and above write courses and Test Center content); with only the Test
    // Center, its settings.
    if (
      card.id === 'learning' &&
      this.access.isStaffOrAbove() &&
      (this.organizationStore.hasActiveApplication('courses') ||
        this.organizationStore.hasActiveApplication('virtual-classroom') ||
        this.organizationStore.hasActiveApplication('training-groups'))
    ) {
      return ['/partner/org', this.organizationStore.selectedOrganizationId(), 'learning', 'manage'];
    }

    if (card.id === 'learning' && this.canManageTestCenter() && this.organizationStore.hasActiveApplication('test-center')) {
      return this.applicationRegistry.getById('test-center')?.route
        .replace(':organizationId', this.organizationStore.selectedOrganizationId() ?? '') ?? null;
    }

    if (card.id === 'knowledge' && this.access.can('knowledge.manage')) {
      return ['/partner/org', this.organizationStore.selectedOrganizationId(), 'knowledge', 'manage'];
    }

    // Appointments: managers and above set up online booking.
    if (card.id === 'appointments' && this.access.isManagerOrAbove()) {
      return ['/partner/org', this.organizationStore.selectedOrganizationId(), 'appointments', 'settings'];
    }

    // Blog: managers and above review and publish posts.
    if (card.id === 'blog' && this.access.isManagerOrAbove()) {
      return ['/partner/org', this.organizationStore.selectedOrganizationId(), 'blog', 'manage'];
    }

    return null;
  }

  /**
   * Help & Support opens for this organization: members ask their
   * organization by default (or choose Zebron); managers and above raise it
   * with Zebron on the organization's behalf.
   */
  protected supportQuery(): Record<string, string> {
    const organizationId = this.organizationStore.selectedOrganizationId();

    return organizationId ? { organizationId } : {};
  }

  /** Organization Management (Administration) page for this organization. */
  protected administrationRoute(): (string | null)[] {
    return ['/partner/org', this.organizationStore.selectedOrganizationId(), 'settings'];
  }


  constructor() {
    setUpDashboards();
  }

  async ngOnInit(): Promise<void> {
    await this.initialize();
  }

  /**
   * The organization's default overview dashboard (Dashboards page →
   * Make this the default). A few reads; failures keep the app cards.
   */
  private async loadWorkspaceDashboard(organizationId: string): Promise<void> {
    try {
      const list = await this.dashboards.list(organizationId, this.access.role(), this.access.isPlatformAdmin());
      this.workspaceDashboard.set(list.find((dashboard) => dashboard.isDefault && dashboard.appId === 'organization') ?? null);
    } catch {
      this.workspaceDashboard.set(null);
    }
  }

  /** Managers see how many courses wait for their review. */
  private async loadCoursesInReview(organizationId: string): Promise<void> {
    if (!this.access.isManagerOrAbove() || !this.organizationStore.hasActiveApplication('courses')) {
      this.coursesInReview.set(0);
      return;
    }

    try {
      this.coursesInReview.set(await this.courseService.countInReview(organizationId));
    } catch {
      this.coursesInReview.set(0);
    }
  }

  /** The next live session that has not ended; a failure here is silent. */
  private async loadNextLiveSession(organizationId: string): Promise<void> {
    if (!this.organizationStore.hasActiveApplication('virtual-classroom')) {
      this.nextLiveSession.set(null);
      return;
    }

    try {
      const now = Date.now();
      const upcoming = (await this.liveSessions.list(organizationId))
        .filter((session) => session.status === 'scheduled' && sessionEnd(session).getTime() > now)
        .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
      const next = upcoming[0];

      this.nextLiveSession.set(
        next
          ? {
              title: next.title,
              when: next.startAt.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
              live: canJoinNow(next, now) && next.startAt.getTime() <= now,
            }
          : null,
      );
    } catch {
      this.nextLiveSession.set(null);
    }
  }

  /** Banners are optional; a failure here never blocks the dashboard. */
  private async loadAnnouncements(organizationId: string): Promise<void> {
    this.dismissedAnnouncements.set(this.readDismissed(organizationId));

    try {
      this.announcements.set(
        await this.announcementService.getLiveAnnouncements(organizationId),
      );
    } catch (error) {
      console.warn('[Dashboard] Announcements unavailable.', error);
      this.announcements.set([]);
    }
  }

  protected dismissAnnouncement(announcement: OrganizationAnnouncement): void {
    const next = new Set(this.dismissedAnnouncements());
    next.add(this.dismissKey(announcement));
    this.dismissedAnnouncements.set(next);

    try {
      localStorage.setItem(
        this.dismissStorageKey(announcement.organizationId),
        JSON.stringify([...next].slice(-50)),
      );
    } catch {
      // Private mode or storage blocked: it stays closed until reload.
    }
  }

  /** Editing a banner gives it a new key, so it shows to everyone again. */
  private dismissKey(announcement: OrganizationAnnouncement): string {
    const updated = announcement.updatedAt;
    const millis = updated && typeof updated.toMillis === 'function' ? updated.toMillis() : 0;

    return `${announcement.id}:${millis}`;
  }

  private dismissStorageKey(organizationId: string): string {
    return `zebron:dismissed-announcements:${organizationId}`;
  }

  private readDismissed(organizationId: string): Set<string> {
    try {
      const raw = localStorage.getItem(this.dismissStorageKey(organizationId));
      const parsed: unknown = raw ? JSON.parse(raw) : [];

      return new Set(Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []);
    } catch {
      return new Set();
    }
  }

  protected async initialize(): Promise<void> {
    try {
      const organizationId = this.route.snapshot.paramMap.get('organizationId');

      if (!organizationId) {
        throw new Error('Organization ID is missing from the URL.');
      }

      await this.organizationStore.loadOrganizationContext(organizationId);

      this.pageTitleService.setTitle(`${this.organizationName()} Dashboard`);

      void this.loadAnnouncements(organizationId);
      void this.loadCoursesInReview(organizationId);
      void this.loadNextLiveSession(organizationId);
      void this.loadWorkspaceDashboard(organizationId);
    } catch {
      /*
       * OrganizationStore exposes
       * the user-facing error state.
       */
    }
  }

  protected async onSearch(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;

    const value = input?.value ?? '';

    this.searchQuery.set(value);

    const query = value.trim();

    if (!query) {
      this.searchResults.set([]);
      return;
    }

    const organizationId = this.organizationStore.selectedOrganizationId();

    if (!organizationId) {
      this.searchResults.set([]);
      return;
    }

    try {
      this.searching.set(true);

      const results = await this.searchService.search(organizationId, query);

      /*
       * Ignore stale results if the user has already
       * changed the search text while Firestore was loading.
       */
      if (this.searchQuery().trim() !== query) {
        return;
      }

      this.searchResults.set(results);
    } catch {
      this.searchResults.set([]);
    } finally {
      this.searching.set(false);
    }
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
  }
}
