import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
 
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
 
import {
  filter,
} from 'rxjs/operators';
 
import {
  takeUntilDestroyed,
} from '@angular/core/rxjs-interop';
 
import {
  MatIconModule,
} from '@angular/material/icon';
 
import {
  MatMenuModule,
} from '@angular/material/menu';
 
import {
  MatDividerModule,
} from '@angular/material/divider';
 
import {
  MatButtonModule,
} from '@angular/material/button';
 
import {
  MatTooltipModule,
} from '@angular/material/tooltip';
 
import {
  NavigationContext,
  NavigationService,
} from '../../../core/services/navigation.service';
 
import {
  AuthService,
} from '../../../core/services/auth.service';

import { NotificationCenterService } from '../../../features/notifications/notification-center.service';
 
import {
  LoggerService,
} from '../../../core/services/logger.service';
 
import {
  PageTitleService,
} from '../../../core/services/page-title.service';
 
import {
  LanguageSwitcherComponent,
} from '../language-switcher/language-switcher.component';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { firestore } from '../../../core/services/firebase-config';
import { PartnerOrganizationContextService } from '../../../core/services/partner-organization-context.service';
import { PwaService } from '../../../core/services/pwa.service';
import { BackNavigationService } from '../../../core/services/back-navigation.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  blockOfPage,
  MENU_BLOCKS_KEY,
  MenuBlock,
  MenuBlockChoices,
  openMenuBlocks,
  parseMenuBlocks,
} from './header-menu-blocks';
 
@Component({
  selector: 'app-zebron-header',
  standalone: true,
 
  imports: [
    RouterLink,
    RouterLinkActive,
 
    MatIconModule,
    MatMenuModule,
    MatDividerModule,
    MatButtonModule,
    MatTooltipModule,
 
    LanguageSwitcherComponent,
    TranslatePipe,
  ],
 
  changeDetection: ChangeDetectionStrategy.OnPush,
 
  template: `
    <!-- =====================================================
         ZEBRON GLOBAL HEADER
         ===================================================== -->
 
    <header
      class="
        fixed
        inset-x-0
        top-0
        z-50
        h-14
        w-full
        border-b
        border-[#0A4058]
        bg-navy
        text-white
        shadow-sm
      "
    >
      <div
        class="zb-page"
      >
        <div
          class="
            flex
            h-14
            items-center
            gap-2
          "
        >
 
          <!-- =================================================
               BACK (BackNavigationService). Computers only: on phones and
               tablets the browser's buttons, or in the installed app the
               navigation bar at the bottom (app-nav-bar), go back.
               ================================================= -->

          @if (back.visible()) {
            <button
              type="button"
              class="zb-global-back -ml-1 hidden h-8 w-8 shrink-0 lg:flex items-center justify-center rounded-full text-white transition hover:bg-always-white/10 focus:outline-none focus-visible:bg-always-white/10 focus-visible:ring-2 focus-visible:ring-white/60"
              [attr.aria-label]="'Back' | t"
              [title]="'Back' | t"
              (click)="back.back()"
            >
              <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">arrow_back</mat-icon>
            </button>
          }

          <!-- =================================================
               ZEBRON BRAND
               ================================================= -->
 
          <a
            routerLink="/"
            [attr.aria-label]="'Zebron home' | t"
            class="
              flex
              shrink-0
              items-center
              gap-2
              text-white
            "
          >
            <img
              src="/zebron-favicon.svg"
              alt="Zebron"
              class="h-9 w-9"
            />
          </a>
 
 
          <!-- =================================================
               DESKTOP CURRENT PAGE TITLE
               ================================================= -->
 
          <!-- Tablets (md to lg) have no section links, so the title takes
               the free space and keeps the buttons at the right. -->
          <div
            class="
              hidden
              min-w-0
              max-w-[720px]
              shrink
              items-center
              border-l
              border-white/20
              md:flex
              md:flex-1
              lg:flex-initial
            "
          >
            <span
              class="
                block
                truncate
                font-semibold
                tracking-tight
                text-white
                text-2xl
                pl-3
              "
              [attr.title]="currentTitle()"
            >
              {{ currentTitle() }}
            </span>
          </div>
 
 
          <!-- =================================================
               MOBILE PAGE TITLE
               ================================================= -->
 
          <div
            class="
              min-w-0
              flex-1
              md:hidden
            "
          >
            <div
              [class]="organizationPage() ? 'truncate' : 'max-w-[calc(100vw-210px)] whitespace-normal break-words'"
              [attr.title]="organizationPage() ? currentTitle() : null"
              class="
                font-semibold
                leading-tight
                text-white
                text-xl
                tracking-tight
              "
            >
              {{ currentTitle() }}
            </div>
          </div>
 
 
          <!-- =================================================
               DESKTOP CONTEXT NAVIGATION
               ================================================= -->
 
          <nav
            class="
              hidden
              min-w-0
              flex-1
              items-center
              justify-end
              gap-1
              lg:flex
            "
            [attr.aria-label]="'Section navigation' | t"
          >
            @for (
              item of contextItems();
              track item.key
            ) {
              <a
                [routerLink]="item.route"
                [routerLinkActive]="[
                  '!bg-always-white/15',
                  '!text-white'
                ]"
                [routerLinkActiveOptions]="{
                  exact: item.route === '/'
                }"
                class="
                  inline-flex
                  items-center
                  gap-1.5
                  rounded-lg
                  px-3
                  py-2
                  text-sm
                  font-medium
                  text-slate-200
                  transition
                  hover:bg-always-white/10
                  hover:text-white
                "
              >
                <mat-icon
                  class="
                    !h-[18px]
                    !w-[18px]
                    !text-[18px]
                  "
                  aria-hidden="true"
                >
                  {{ item.icon }}
                </mat-icon>
 
                <span>
                  {{ item.label | t }}
                </span>
              </a>
            }
          </nav>
 
 
          <!-- =================================================
               GLOBAL HEADER ACTIONS
               ================================================= -->
 
          <div
            class="
              flex
              shrink-0
              items-center
              gap-1
            "
          >
 
            <!-- =================================================
                 ORGANIZATION DASHBOARD (on every organization page
                 except the dashboard itself)
                 ================================================= -->

            @if (organizationDashboardLink(); as dashboardLink) {
              <a
                mat-icon-button
                [routerLink]="dashboardLink"
                [matTooltip]="'Organization dashboard' | t"
                [attr.aria-label]="'Organization dashboard' | t"
                class="
                  !h-10
                  !w-10
                  !shrink-0
                  !text-white
                  hover:!bg-always-white/10
                "
              >
                <mat-icon>space_dashboard</mat-icon>
              </a>
            }

            <!-- =================================================
                 REFRESH (installed app only: it has no browser reload button)
                 ================================================= -->

            <!-- Installed app: refresh. Computers only; on phones and tablets the bottom bar has Refresh. -->
            @if (pwa.standalone()) {
              <button
                mat-icon-button
                type="button"
                [matTooltip]="'Refresh' | t"
                [attr.aria-label]="'Refresh' | t"
                class="
                  max-lg:!hidden
                  !h-10
                  !w-10
                  !shrink-0
                  !text-white
                  hover:!bg-always-white/10
                "
                (click)="refresh()"
              >
                <mat-icon>refresh</mat-icon>
              </button>
            }

            <!-- =================================================
                 ALL APPS (public directory, every screen size)
                 ================================================= -->

            <a
              mat-icon-button
              routerLink="/apps"
              [matTooltip]="'All Zebron apps' | t"
              [attr.aria-label]="'All Zebron apps' | t"
              class="
                !h-10
                !w-10
                !shrink-0
                !text-white
                hover:!bg-always-white/10
              "
            >
              <mat-icon>apps</mat-icon>
            </a>


            <!-- =================================================
                 LANGUAGE SWITCHER
                 ================================================= -->
 
            <!-- Phones: signed-in people choose the language in the bottom
                 navigation bar's ⋯ menu (app-nav-bar); tablets and computers
                 have room for it here. -->
            <div [class]="isSignedIn() ? 'hidden md:block' : 'block'">
              <app-language-switcher />
            </div>
 
 
            <!-- =================================================
                 NOTIFICATIONS (signed in, every screen size): the only bell
                 ================================================= -->

            @if (isSignedIn()) {
              @let unread = notifications.unreadCount();
              <a
                routerLink="/notifications"
                routerLinkActive="!bg-always-white/15 !text-white"
                data-testid="header-bell"
                [attr.aria-label]="unread ? ('Notifications: {n} new' | t: { n: unread }) : ('Notifications' | t)"
                [matTooltip]="'Notifications' | t"
                class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-always-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <mat-icon aria-hidden="true">{{ unread ? 'notifications_active' : 'notifications' }}</mat-icon>
                @if (unread) {
                  <span class="absolute right-0 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-navy" aria-hidden="true">
                    {{ unread > 9 ? '9+' : unread }}
                  </span>
                }
              </a>
            }

            <!-- =================================================
                 DESKTOP PROFILE / SIGN IN
                 ================================================= -->
 
            <div
              class="
                hidden
                shrink-0
                items-center
                lg:flex
              "
            >
              @if (isSignedIn()) {
                <a
                  routerLink="/profile"
                  [routerLinkActive]="[
                    '!bg-always-white/15',
                    '!text-white'
                  ]"
                  [attr.aria-label]="'Profile' | t"
                  [matTooltip]="'Profile' | t"
                  class="
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-full
                    text-slate-200
                    transition
                    hover:bg-always-white/10
                    hover:text-white
                  "
                >
                  @if (photoUrl(); as photo) {
                    <img [src]="photo" alt="" class="h-8 w-8 rounded-full object-cover ring-2 ring-white/30" referrerpolicy="no-referrer" />
                  } @else {
                    <mat-icon>
                      account_circle
                    </mat-icon>
                  }
                </a>
              } @else if (showSignIn()) {
                <a
                  routerLink="/login"
                  class="
                    inline-flex
                    items-center
                    gap-1.5
                    rounded-lg
                    px-3
                    py-2
                    text-sm
                    font-medium
                    text-slate-200
                    transition
                    hover:bg-always-white/10
                    hover:text-white
                  "
                >
                  <mat-icon
                    class="
                      !h-[18px]
                      !w-[18px]
                      !text-[18px]
                    "
                    aria-hidden="true"
                  >
                    login
                  </mat-icon>
 
                  <span>
                    {{ 'Sign in' | t }}
                  </span>
                </a>
              }
            </div>
 
 
            <!-- =================================================
                 MOBILE MENU BUTTON
 
                 shrink-0 guarantees that the hamburger remains
                 visible at the far right of the header.
                 ================================================= -->
 
            <!-- Hamburger menu: signed-in users only. Visitors get Sign in. -->
            @if (isSignedIn()) {
            <button
              mat-icon-button
              type="button"
              [matMenuTriggerFor]="mobileNavigationMenu"
              (menuOpened)="prepareMenu()"
              [attr.aria-label]="'Open Zebron navigation' | t"
              class="
                !relative
                !h-10
                !w-10
                !shrink-0
                !text-white
                hover:!bg-always-white/10
                lg:hidden
              "
            >
              <mat-icon>
                menu
              </mat-icon>
            </button>
            } @else if (showSignIn()) {
              <a
                routerLink="/login"
                [attr.aria-label]="'Sign in' | t"
                class="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-semibold text-white transition hover:bg-always-white/10 lg:hidden"
              >
                <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">login</mat-icon>
                <span class="hidden sm:inline">{{ 'Sign in' | t }}</span>
              </a>
            }
 
          </div>
 
        </div>
      </div>
    </header>
 
 
    <!-- =====================================================
         MOBILE / UNIVERSAL NAVIGATION MENU
         ===================================================== -->
 
    <mat-menu
      #mobileNavigationMenu="matMenu"
      class="!min-w-[230px] [&_.zb-menu-block_.mat-mdc-menu-item-text]:flex-1"
    >
 
      <!-- Your organization's apps. The blocks open and close (header-menu-blocks.ts). -->
      @if (currentOrganization(); as org) {
        <button
          mat-menu-item
          type="button"
          class="zb-menu-block !h-9 !min-h-9"
          data-testid="menu-block-organization"
          [attr.aria-expanded]="openBlocks().organization"
          [title]="org.name"
          (click)="toggleBlock('organization', $event)"
        >
          <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">domain</mat-icon>
          <span class="flex items-center gap-2">
            <span class="min-w-0 max-w-44 flex-1 truncate text-sm font-semibold">{{ org.name }}</span>
            <mat-icon class="!m-0 !h-[18px] !w-[18px] shrink-0 !text-[18px]" aria-hidden="true">{{ openBlocks().organization ? 'expand_less' : 'expand_more' }}</mat-icon>
          </span>
        </button>
        @if (openBlocks().organization) {
          @for (app of organizationApps(); track app.key) {
            <button mat-menu-item type="button" class="!h-9 !min-h-9 !pl-7" (click)="navigateTo(app.route)">
              <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">{{ app.icon }}</mat-icon>
              <span class="text-sm">{{ app.label | t }}</span>
            </button>
          }
          @if (organizationChoices().length > 1) {
            <button mat-menu-item type="button" class="!h-9 !min-h-9 !pl-7" [matMenuTriggerFor]="switchOrganizationMenu">
              <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">swap_horiz</mat-icon>
              <span class="text-sm">{{ 'Switch organization' | t }}</span>
            </button>
          }
        }
        <mat-divider></mat-divider>
      }

      <!-- Zebron (platform) apps -->
      <button
        mat-menu-item
        type="button"
        class="zb-menu-block !h-9 !min-h-9"
        data-testid="menu-block-zebron"
        [attr.aria-expanded]="openBlocks().zebron"
        (click)="toggleBlock('zebron', $event)"
      >
        <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">public</mat-icon>
        <span class="flex items-center gap-2">
          <span class="min-w-0 flex-1 text-sm font-semibold">{{ 'Zebron pages' | t }}</span>
          <mat-icon class="!m-0 !h-[18px] !w-[18px] shrink-0 !text-[18px]" aria-hidden="true">{{ openBlocks().zebron ? 'expand_less' : 'expand_more' }}</mat-icon>
        </span>
      </button>
      @if (openBlocks().zebron) {
        @for (item of platformMenuItems(); track item.key) {
          <button mat-menu-item type="button" class="!h-9 !min-h-9 !pl-7" (click)="navigateTo(item.route)">
            <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">{{ item.icon }}</mat-icon>
            <span class="text-sm">{{ item.label | t }}</span>
          </button>
        }
      }

      <mat-divider></mat-divider>

      <!-- Installable app (PwaService): shown when this browser can install Zebron. -->
      @if (pwa.canInstall()) {
        <button mat-menu-item type="button" class="!h-9 !min-h-9" (click)="pwa.install()">
          <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">install_mobile</mat-icon>
          <span class="text-sm">{{ 'Install the Zebron app' | t }}</span>
        </button>
      }

      <!-- No Refresh here: phones and tablets have it in the bottom navigation bar,
           computers in the installed app have the top-bar button, browsers their own. -->

      @if (isSignedIn()) {
        <!-- Account: the person's name opens Profile and Rewards. -->
        <button
          mat-menu-item
          type="button"
          class="zb-menu-block !h-9 !min-h-9"
          data-testid="menu-block-account"
          [attr.aria-expanded]="openBlocks().account"
          (click)="toggleBlock('account', $event)"
        >
          <!-- Picture, name and arrow on one line (a picture isn't a mat-icon, so it shares the text slot). -->
          <span class="flex min-w-0 items-center gap-2">
            @if (photoUrl(); as photo) {
              <img [src]="photo" alt="" class="h-6 w-6 shrink-0 rounded-full object-cover" referrerpolicy="no-referrer" />
            } @else {
              <mat-icon class="!m-0 !h-[18px] !w-[18px] shrink-0 !text-[18px]" aria-hidden="true">account_circle</mat-icon>
            }
            <span class="min-w-0 max-w-44 flex-1 truncate text-sm font-semibold">{{ accountName() }}</span>
            <mat-icon class="!m-0 !h-[18px] !w-[18px] shrink-0 !text-[18px]" aria-hidden="true">{{ openBlocks().account ? 'expand_less' : 'expand_more' }}</mat-icon>
          </span>
        </button>
        @if (openBlocks().account) {
          <button mat-menu-item type="button" class="!h-9 !min-h-9 !pl-7" (click)="navigateTo('/profile')">
            <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">person</mat-icon>
            <span class="text-sm">{{ 'Profile' | t }}</span>
          </button>
          <button mat-menu-item type="button" class="!h-9 !min-h-9 !pl-7" (click)="navigateTo('/rewards')">
            <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">redeem</mat-icon>
            <span class="text-sm">{{ 'Rewards' | t }}</span>
          </button>
        }
        <button mat-menu-item type="button" class="!h-9 !min-h-9" (click)="signOut()">
          <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">logout</mat-icon>
          <span class="text-sm">{{ 'Sign out' | t }}</span>
        </button>
      } @else if (showSignIn()) {
        <button mat-menu-item type="button" class="!h-9 !min-h-9" (click)="navigateTo('/login')">
          <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">login</mat-icon>
          <span class="text-sm">{{ 'Sign in' | t }}</span>
        </button>
      }
    </mat-menu>

    <!-- Switch organization -->
    <mat-menu #switchOrganizationMenu="matMenu">
      @for (choice of organizationChoices(); track choice.id) {
        <button mat-menu-item type="button" class="!h-9 !min-h-9" (click)="switchOrganization(choice.id)">
          <mat-icon class="!mr-2 !h-[18px] !w-[18px] !text-[18px]">{{ choice.id === currentOrganization()?.id ? 'check' : 'domain' }}</mat-icon>
          <span class="text-sm">{{ choice.name }}</span>
        </button>
      }
    </mat-menu>
  `,
})
export class ZebronHeaderComponent {
 
  // =========================================================
  // SERVICES
  // =========================================================
 
  /**
   * Platform links in the menu. The Tax & Pay Calculator and Business stay
   * reachable from All apps (Business also from the Admin dashboard), not
   * from this menu. The learning app (/courses) shows as "Learning".
   */
  private static readonly HIDDEN_MENU_KEYS = new Set(['tax-calculator', 'business-operations']);
  private static readonly MENU_LABELS: Record<string, string> = { 'learning-lab': 'Learning' };

  protected readonly platformMenuItems = computed(() =>
    this.navigationService
      .visibleItems()
      .filter((item) => !ZebronHeaderComponent.HIDDEN_MENU_KEYS.has(item.key))
      .map((item) => {
        const label = ZebronHeaderComponent.MENU_LABELS[item.key];
        return label ? { ...item, label } : item;
      }),
  );

  protected readonly navigationService =
    inject(NavigationService);
 
  private readonly authService =
    inject(AuthService);

  /** The bell: RondConnect and learning together, live (features/notifications). */
  protected readonly notifications =
    inject(NotificationCenterService);
 
  private readonly router =
    inject(Router);
 
  private readonly logger =
    inject(LoggerService);
 
  private readonly pageTitleService =
    inject(PageTitleService);

  /** Install the Zebron app (menu item). */
  protected readonly pwa = inject(PwaService);

  /** The back arrow before the logo. */
  protected readonly back = inject(BackNavigationService);


  /**
   * Reload the page. The installed app has no browser reload button; a new
   * version that has already downloaded is switched to at the same time.
   */
  protected refresh(): void {
    void this.pwa.reload();
  }

 
  private readonly destroyRef =
    inject(DestroyRef);
 
 
  // =========================================================
  // AUTHENTICATION STATE
  // =========================================================
 
  /**
   * True when a Zebron user profile is loaded.
   */
  protected readonly isSignedIn =
    computed(() => this.authService.user() !== null);

  /** The signed-in person's profile photo, if they have one. */
  protected readonly photoUrl = computed(() => this.authService.user()?.photoUrl || null);
 
  /**
   * Show "Sign in" only after authentication state has
   * finished loading, so signed-in users never see it
   * flash on page load.
   */
  protected readonly showSignIn =
    computed(
      () =>
        !this.authService.isLoading() &&
        this.authService.user() === null,
    );
 
 
  // =========================================================
  // CURRENT ROUTE
  // =========================================================
 
  /**
   * Current URL used by NavigationService to determine
   * the contextual navigation displayed in the header.
   */
  private readonly currentUrl =
    signal(this.router.url);
 
 
  // =========================================================
  // DYNAMIC PAGE TITLE
  // =========================================================
 
  /**
   * Tracks whether a user was signed in, so sign-out is
   * detected only on a signed-in -> signed-out transition
   * (not during the initial loading state).
   */
  private hadUser = false;
 
  /**
   * The global page title is owned by PageTitleService.
   *
   * Individual page components publish their titles
   * through PageTitleService without knowing anything
   * about this global header. After sign-out the header
   * resets the service, which restores the default
   * "Zebron" title.
   */
  protected readonly currentTitle =
    this.pageTitleService.title;

  /** Organization names stay on one line on phones (cut with …). */
  protected readonly organizationPage =
    this.pageTitleService.organizationPage;

  // =========================================================
  // ORGANIZATION SECTION OF THE MENU
  // =========================================================

  private readonly partnerContext =
    inject(PartnerOrganizationContextService);

  private static readonly LAST_ORGANIZATION_KEY = 'zebron:last-organization';

  private static readonly ROLE_LABELS: Record<string, string> = {
    org_owner: 'Owner',
    org_admin: 'Administrator',
    org_manager: 'Manager',
    org_staff: 'Staff',
    org_member: 'Member',
  };

  /** Organization chosen in the menu (or seen in the URL). */
  private readonly chosenOrganizationId = signal<string | null>(this.readLastOrganization());

  /** Active application keys of the current organization. */
  private readonly activeApplications = signal<string[]>([]);

  /** Departmental mailboxes the person is assigned to in the current organization. */
  private readonly assignedMailboxCount = signal(0);

  /** Organizations the person is an active member of. */
  protected readonly organizationChoices = computed(() => {
    const organizations = this.partnerContext.organizations();
    return this.partnerContext
      .memberships()
      .filter((membership) => membership.active !== false)
      .map((membership) => ({
        id: membership.organizationId,
        name: organizations.find((organization) => organization.id === membership.organizationId)?.name ?? 'Organization',
        role: membership.role as string,
      }));
  });

  protected readonly currentOrganization = computed(() => {
    const choices = this.organizationChoices();
    const fromUrl = /^\/partner\/org\/([^/?#]+)/.exec(this.currentUrl())?.[1] ?? null;
    const id = fromUrl ?? this.chosenOrganizationId();
    const match = choices.find((choice) => choice.id === id) ?? choices[0] ?? null;
    if (match) {
      return { ...match, roleLabel: ZebronHeaderComponent.ROLE_LABELS[match.role] ?? '' };
    }
    // Platform admins viewing an organization they don't belong to.
    const viewed = this.partnerContext.organization();
    return fromUrl && viewed?.id === fromUrl ? { id: viewed.id, name: viewed.name, role: '', roleLabel: '' } : null;
  });

  /**
   * The organization dashboard of the organization page being viewed
   * (/partner/org/:id/...), for the header button. Null elsewhere and on
   * the dashboard itself.
   */
  protected readonly organizationDashboardLink = computed(() => {
    const url = this.currentUrl().split(/[?#]/)[0];
    const match = /^\/partner\/org\/([^/]+)(\/.*)?$/.exec(url);
    if (!match) return null;
    const rest = match[2] ?? '';
    if (rest === '' || rest === '/' || rest === '/dashboard') return null;
    return `/partner/org/${match[1]}/dashboard`;
  });

  /** Links for the current organization: its dashboard plus the apps it has. */
  protected readonly organizationApps = computed(() => {
    const org = this.currentOrganization();
    if (!org) {
      return [];
    }
    const base = `/partner/org/${encodeURIComponent(org.id)}`;
    const active = this.activeApplications();
    const apps = [{ key: 'dashboard', label: 'Dashboard', icon: 'dashboard', route: `${base}/dashboard` }];
    // Learning: Courses when the organization has it, otherwise the Test Center on its own.
    if (active.includes('courses')) {
      apps.push({ key: 'learning', label: 'Learning', icon: 'school', route: `${base}/courses` });
    } else if (active.includes('test-center')) {
      apps.push({ key: 'learning', label: 'Learning', icon: 'school', route: `${base}/learn/test-center` });
    } else if (active.includes('virtual-classroom')) {
      apps.push({ key: 'learning', label: 'Learning', icon: 'school', route: `${base}/live` });
    } else if (active.includes('training-groups')) {
      apps.push({ key: 'learning', label: 'Learning', icon: 'school', route: `${base}/training-groups` });
    }
    if (active.includes('community')) {
      apps.push({ key: 'community', label: 'Community', icon: 'forum', route: `${base}/community` });
    }
    if (active.includes('knowledge')) {
      apps.push({ key: 'knowledge', label: 'Knowledge Center', icon: 'menu_book', route: `${base}/knowledge` });
    }
    // Mailbox (on demand): managers and above, or staff assigned to a departmental mailbox.
    if (active.includes('mailbox') && (['org_owner', 'org_admin', 'org_manager'].includes(org.role) || this.assignedMailboxCount() > 0)) {
      apps.push({ key: 'mailbox', label: 'Mailbox', icon: 'mail', route: `${base}/mailbox` });
    }
    // The blog only when requested and active.
    if (active.includes('blog')) {
      apps.push({ key: 'blog', label: 'Blog', icon: 'article', route: `${base}/blog` });
    }
    return apps;
  });

  /** Name shown once in the account section. */
  protected readonly accountName = computed(() => {
    const user = this.authService.user();
    return user?.displayName || this.authService.firebaseUser()?.email || 'Your account';
  });

  // =========================================================
  // BLOCKS OF THE MENU THAT OPEN AND CLOSE
  // =========================================================

  /** What the person opened or closed, kept in this browser. */
  private readonly menuChoices = signal<MenuBlockChoices>(this.readMenuBlocks());

  /** The block of the page the menu was opened on: it shows open. */
  private readonly menuPageBlock = signal<MenuBlock | null>(null);

  protected readonly openBlocks = computed(() =>
    openMenuBlocks(this.menuChoices(), this.currentOrganization() !== null, this.menuPageBlock()),
  );

  protected prepareMenu(): void {
    this.menuPageBlock.set(blockOfPage(this.currentUrl(), this.platformMenuItems().map((item) => item.route)));
  }

  /** Opens or closes a block without closing the menu. */
  protected toggleBlock(block: MenuBlock, event: Event): void {
    event.stopPropagation();
    const open = !this.openBlocks()[block];
    if (this.menuPageBlock() === block) this.menuPageBlock.set(null);
    this.menuChoices.update((choices) => ({ ...choices, [block]: open }));
    try {
      localStorage.setItem(MENU_BLOCKS_KEY, JSON.stringify(this.menuChoices()));
    } catch {
      // Storage unavailable: the choice lasts until the page is reloaded.
    }
  }

  private readMenuBlocks(): MenuBlockChoices {
    try {
      return typeof localStorage === 'undefined' ? {} : parseMenuBlocks(localStorage.getItem(MENU_BLOCKS_KEY));
    } catch {
      return {};
    }
  }

  protected switchOrganization(organizationId: string): void {
    this.rememberOrganization(organizationId);
    void this.router.navigate(['/partner/org', organizationId, 'dashboard']);
  }

  private rememberOrganization(organizationId: string): void {
    this.chosenOrganizationId.set(organizationId);
    try {
      localStorage.setItem(ZebronHeaderComponent.LAST_ORGANIZATION_KEY, organizationId);
    } catch {
      // Storage unavailable.
    }
  }

  private readLastOrganization(): string | null {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(ZebronHeaderComponent.LAST_ORGANIZATION_KEY);
    } catch {
      return null;
    }
  }

  private async loadActiveApplications(organizationId: string): Promise<void> {
    try {
      const snapshot = await getDocs(
        query(
          collection(firestore, 'organizations', organizationId, 'applications'),
          where('status', '==', 'active'),
        ),
      );
      this.activeApplications.set(snapshot.docs.map((document) => document.id));
    } catch {
      this.activeApplications.set([]);
    }

    await this.loadAssignedMailboxes(organizationId);
  }

  /** Staff see Mailbox in the menu once they are assigned to a departmental mailbox. */
  private async loadAssignedMailboxes(organizationId: string): Promise<void> {
    const uid = this.authService.firebaseUser()?.uid;

    if (!uid) {
      this.assignedMailboxCount.set(0);
      return;
    }

    try {
      const snapshot = await getDocs(
        query(
          collection(firestore, 'organizations', organizationId, 'mailboxes'),
          where('memberIds', 'array-contains', uid),
        ),
      );
      // Filtered here: an extra where() would need a composite index.
      this.assignedMailboxCount.set(snapshot.docs.filter((document) => document.data()['active'] !== false).length);
    } catch {
      // Members below staff cannot list mailboxes.
      this.assignedMailboxCount.set(0);
    }
  }
 
 
  // =========================================================
  // CONTEXT NAVIGATION
  // =========================================================
 
  /**
   * Dynamically resolves navigation based on the current
   * application context.
   *
   * NavigationService remains responsible for determining
   * which navigation items are available.
   */
  protected readonly contextItems =
    computed(() => {
      const url =
        this.currentUrl();
 
      const context =
        this.resolveContext(url);
 
      return this.navigationService
        .getContextItems(context);
    });
 
 
  // =========================================================
  // NAVIGATION
  // =========================================================
 
  protected navigateTo(
    route: string,
  ): void {
    void this.router
      .navigateByUrl(route);
  }
 
 
  // =========================================================
  // SIGN OUT
  // =========================================================
 
  /**
   * Sign out and return to the home page.
   *
   * The title reset happens automatically when the signed-in
   * user becomes null (see the constructor), so every sign-out
   * path is covered, including session expiry.
   */
  protected async signOut(): Promise<void> {
    try {
      await this.authService.logout();
 
      await this.router
        .navigateByUrl('/');
    } catch (error) {
      this.logger.error(
        'ZebronHeaderComponent',
        'Unable to sign out.',
        error,
      );
    }
  }
 
 
  // =========================================================
  // ROUTE CONTEXT
  // =========================================================
 
  private resolveContext(
    url: string,
  ): NavigationContext {
    const path =
      url
        .split('?')[0]
        .split('#')[0];
 
 
    // -------------------------------------------------------
    // COMMUNITY
    // -------------------------------------------------------
 
    if (
      path === '/community' ||
      path.startsWith('/community/')
    ) {
      return 'community';
    }
 
 
    // -------------------------------------------------------
    // LEARNING LAB
    // -------------------------------------------------------
 
    if (
      path === '/learning' ||
      path.startsWith('/learning/') ||
      path === '/courses' ||
      path.startsWith('/courses/') ||
      /^\/partner\/org\/[^/]+\/courses(?:\/|$)/.test(path)
    ) {
      return 'learning-lab';
    }
 
 
    // -------------------------------------------------------
    // TEST CENTER
    // -------------------------------------------------------
 
    if (
      path === '/test-center' ||
      path.startsWith('/test-center/')
    ) {
      return 'test-center';
    }
 
 
    // -------------------------------------------------------
    // BUSINESS
    // -------------------------------------------------------
 
    if (
      path === '/admin/business' ||
      path.startsWith('/admin/business/')
    ) {
      return 'business';
    }
 
 
    // -------------------------------------------------------
    // ADMIN
    // -------------------------------------------------------
 
    if (
      path === '/admin' ||
      path.startsWith('/admin/')
    ) {
      return 'admin';
    }
 
 
    // -------------------------------------------------------
    // RESOURCES
    // -------------------------------------------------------
 
    if (
      path === '/resources' ||
      path.startsWith('/resources/')
    ) {
      return 'resources';
    }
 
 
    // -------------------------------------------------------
    // DEFAULT
    // -------------------------------------------------------
 
    return 'global';
  }
 
 
  // =========================================================
  // INITIALIZATION
  // =========================================================
 
  constructor() {
    /**
     * Keep the URL state synchronized with Angular
     * navigation so contextual navigation updates whenever
     * the user moves between pages.
     */
    this.router.events
      .pipe(
        filter(
          (
            event,
          ): event is NavigationEnd =>
            event instanceof NavigationEnd,
        ),
        takeUntilDestroyed(
          this.destroyRef,
        ),
      )
      .subscribe(
        (event) => {
          this.currentUrl.set(
            event.urlAfterRedirects,
          );
        },
      );
 
    /**
     * Organization section of the menu: load the person's
     * organizations once they are signed in, then the apps of
     * the current organization whenever it changes.
     */
    let organizationsRequested = false;

    effect(() => {
      const signedIn = this.isSignedIn();
      untracked(() => {
        if (signedIn && !organizationsRequested) {
          organizationsRequested = true;
          void this.partnerContext.initialize().catch(() => undefined);
        }
        if (!signedIn) {
          organizationsRequested = false;
        }
      });
    });

    effect(() => {
      const organizationId = this.currentOrganization()?.id ?? null;
      untracked(() => {
        if (!organizationId) {
          this.activeApplications.set([]);
          return;
        }
        if (this.currentUrl().startsWith('/partner/org/')) {
          this.rememberOrganization(organizationId);
        }
        void this.loadActiveApplications(organizationId);
      });
    });

    /**
     * Reset the header title to the default whenever the
     * user goes from signed in to signed out. Watching the
     * auth state (instead of the Sign out button) also covers
     * session expiry and sign-out from other pages.
     */
    effect(() => {
      const user =
        this.authService.user();
 
      untracked(() => {
        if (!user && this.hadUser) {
          this.pageTitleService.reset();
        }
 
        this.hadUser = user !== null;
      });
    });
  }
}
 