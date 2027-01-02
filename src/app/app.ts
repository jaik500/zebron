import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';

import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';

import { filter, first } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FooterComponent } from './core/components/footer/footer.components';
import { ZebronHeaderComponent } from './shared/components/zebron-header/zebron-header.component';
import { LocalizationService } from './core/services/localization.service';
import { ClaimsSyncService } from './core/services/claims-sync.service';
import { AuthService } from './core/services/auth.service';
import { SupportAssistantComponent } from './features/support/assistant/support-assistant.component';
import { AppStatusComponent } from './shared/components/app-status/app-status.component';
import { AppNavBarComponent } from './shared/components/app-nav-bar/app-nav-bar.component';
import { BackToTopComponent } from './shared/components/back-to-top/back-to-top.component';
import { PullToRefreshComponent } from './shared/components/pull-to-refresh/pull-to-refresh.component';
import { OrganizationBrandingService } from './features/partner/branding/organization-branding';
import { AppInstallService } from './shared/app-install/app-install.service';
import { WebVitalsService } from './core/performance/web-vitals.service';
import { InsightsService } from './core/insights/insights.service';
import { PushNotificationService } from './features/notifications/push-notification.service';
import { RewardsService } from './features/rewards/rewards.service';
import { ZEBRON_ENVIRONMENT } from './core/environment/environments';
import { SeoService } from './core/services/seo.service';
import { AppearanceService } from './core/appearance/appearance.service';
import { resetZoomWhenIdle } from './core/services/idle-zoom-reset';
import { ChatCallPanelComponent } from './features/community/chat/components/chat-call-panel/chat-call-panel.component';

import { AppointmentReminderComponent } from './features/appointments/reminder/appointment-reminder.component';
import { isDemoOrganization } from './core/demo/demo-page';
import { DemoBandComponent } from './features/partner/demo/demo-band.component';
import { ClosedPageComponent } from './core/site-status/closed-page.component';
import { blockedPage } from './core/site-status/site-status';
import { SiteStatusService } from './core/site-status/site-status.service';
import { isKidsRoute } from './features/kids/kids-route';
import { isStoriesRoute } from './features/stories/stories';
import { TranslatePipe } from './core/i18n/translate.pipe';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    FooterComponent,
    ZebronHeaderComponent,
    SupportAssistantComponent,
    AppStatusComponent,
    AppNavBarComponent,
    BackToTopComponent,
    PullToRefreshComponent,
    ChatCallPanelComponent, TranslatePipe,
    ClosedPageComponent,
    AppointmentReminderComponent,
    DemoBandComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen flex-col">
      <!-- A page still loading its data after a click: a thin bar at the top,
           shown only when it takes longer than 150 ms. -->
      @if (navigating()) {
        <div class="zb-nav-progress" role="progressbar" [attr.aria-label]="'Loading page' | t"></div>
      }

      @if (environmentLabel) {
        <!-- Not production: a badge on every page (core/environment). -->
        <div class="pointer-events-none fixed bottom-2 left-2 z-[1000] rounded-md bg-amber-500 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-black shadow-lg" role="status">{{ environmentLabel }}</div>
      }

      <!-- ========================================================
           GLOBAL HEADER
           
           The Home page intentionally does NOT display the
           global application header.
           ======================================================== -->

      @if (showHeader() && (!bookingPage() || signedIn())) {
        <app-zebron-header />
      }

      <!-- ========================================================
           PAGE CONTENT
           ======================================================== -->

      <!-- The header is 56px (h-14); pages still leave 64px (mt-16 / pt-16),
           so pull them up by the 8px difference. -->
      <!-- min-h-dvh: the footer starts below the first screen, so it does not jump down while a page loads (layout shift). -->
      <main class="min-h-dvh flex-1" [style.--zb-demo-band]="demoOrganizationId() ? '2.25rem' : null" [class.-mt-2]="showHeader() && !bookingPage()" [class.pt-14]="showHeader() && bookingPage() && signedIn()">
        @if (siteStatus.status().maintenance && !closed()) {
          <!-- Platform administrators (and the pages that stay open) in maintenance mode. -->
          <p class="fixed inset-x-0 bottom-0 z-[900] bg-red-700 px-3 py-1.5 text-center text-xs font-semibold text-white" role="status">{{ 'Maintenance mode is on: only platform administrators can use Zebron.' | t }}</p>
        }
        @if (closed(); as blocked) {
          <app-closed-page [blocked]="blocked" [message]="siteStatus.status().message" />
        }
        <!-- Hidden, not removed: taking the outlet away leaves pages rendered by the server on screen. -->
        @if (demoOrganizationId(); as demoId) {
          @defer (on immediate) {
            <app-demo-band [organizationId]="demoId" />
          } @placeholder {
            <div class="sticky top-14 z-40 mt-16 h-9 bg-amber-300"></div>
          }
        }
        <!-- In a demo the page starts right under the band, which already leaves the room for the header. -->
        <div [class.contents]="!demoOrganizationId()" [class.-mt-16]="!!demoOrganizationId()">
          <div [class.contents]="!closed()" [class.hidden]="!!closed()">
            <router-outlet />
          </div>
        </div>
      </main>

      <!-- ========================================================
           GLOBAL FOOTER
           ======================================================== -->

      @if (!bookingPage()) {
        <app-footer />
      }

      <!-- ========================================================
           HELP ASSISTANT ("Ask for help"), on every page for everyone.
           Answers are scoped to the organization in the address.
           Admins can switch it off in Admin → Help Assistant.
           ======================================================== -->

      <!-- Not on Messages pages: its button would cover the message box and Send. -->
      <!-- Loaded once the page is ready (on idle), so it isn't part of the startup code. -->
      @if (showAssistant() && !bookingPage()) {
        @defer (on idle) {
          <app-support-assistant
            [organizationId]="assistantOrganizationId()"
            [firstName]="firstName()"
          />
        }
      }

      <!-- Voice and video calls from Messages: rings on every page while signed in.
           Loaded after the page is ready, so it doesn't slow the first load. -->
      @if (signedIn()) {
        @defer (on idle) {
          <app-chat-call-panel />
          <!-- Staff: a small notice shortly before their appointment. -->
          <app-appointment-reminder [url]="page().url" />
        }
      }

      <!-- Back to top: on every page once it has scrolled well down (long lists). -->
      @if (!bookingPage()) {
        <app-back-to-top />
      }

      <!-- New version ready / offline notices (installable app). -->
      <app-status />

      <!-- Installed app on phones and tablets: Back, Forward, Home, Refresh and ⋯ at the bottom while scrolling. -->
      <app-nav-bar />

      <!-- Installed app: pull the page down at the top to refresh (browsers do this themselves). -->
      <app-pull-to-refresh />

    </div>
  `,
  styles: [`
    .zb-nav-progress {
      position: fixed; top: 0; left: 0; z-index: 1100; height: 3px; width: 0;
      background: var(--border-color-brand); pointer-events: none;
      animation: zb-nav-progress 8s cubic-bezier(0.1, 0.7, 0.3, 1) 150ms both;
    }
    @keyframes zb-nav-progress { from { width: 0; } 10% { width: 30%; } to { width: 90%; } }
    @media (prefers-reduced-motion: reduce) {
      .zb-nav-progress { width: 100%; animation: zb-nav-show 1ms linear 150ms both; }
    }
    @keyframes zb-nav-show { from { opacity: 0; } to { opacity: 0.6; } }
  `],
})
export class App {
  /** Staging badge text; empty in production. */
  protected readonly environmentLabel = ZEBRON_ENVIRONMENT.label;
  private readonly router = inject(Router);
  /**
   * The address the visit opened. Before the first navigation ends, router.url
   * is '/', so the browser would start as on the home page (no header) and
   * remove the server-rendered header, then add it back: a layout shift.
   */
  private readonly startUrl =
    typeof window !== 'undefined' && window.location ? window.location.pathname + window.location.search : this.router.url;
  /** A navigation is under way (lazy page code or a route resolver still loading). */
  protected readonly navigating = computed(() => !!this.router.currentNavigation());
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly localization = inject(LocalizationService);
  private readonly claimsSync = inject(ClaimsSyncService);
  /** Started here so the installed-app / browser mark (back arrows) stays current on every page. */
  private readonly appInstall = inject(AppInstallService);
  /** Keeps this device's phone-notification token current while signed in. */
  private readonly push = inject(PushNotificationService);
  /** Rewards: keeps an invitation link (?ref=) until sign-up and marks members' active days. */
  private readonly rewards = inject(RewardsService);
  private readonly branding = inject(OrganizationBrandingService);
  private readonly appearance = inject(AppearanceService);

  /**
   * Controls whether the global header is displayed.
   *
   * Home (/):
   *   Header hidden
   *
   * Everything else:
   *   Header displayed
   */
  protected readonly showHeader = signal(
    !this.isHomeRoute(this.startUrl),
  );

  private readonly auth = inject(AuthService);
  /** Maintenance mode and the application switches (Admin → Control Center). */
  protected readonly siteStatus = inject(SiteStatusService);
  protected readonly page = signal<{ url: string; featureKey: string | null }>({ url: this.startUrl, featureKey: null });
  /** Why the current page is closed to this person; waits until it is known who they are. */
  protected readonly closed = computed(
    () =>
      this.auth.isLoading()
        ? null
        : blockedPage(this.siteStatus.status(), this.page().url, this.page().featureKey, !!this.auth.user() && this.auth.isAdmin),
    { equal: (a, b) => a?.reason === b?.reason && a?.application === b?.application },
  );
  /** Canonical links and structured data follow each navigation. */
  private readonly seo = inject(SeoService);

  /** Signed in: calls can ring (app-chat-call-panel). */
  protected readonly signedIn = computed(() => !!this.auth.firebaseUser());

  /** Organization in the current address (/partner/org/<id>/...), if any. */
  protected readonly assistantOrganizationId = signal<string | null>(
    this.organizationIdFrom(this.startUrl),
  );

  /** The help assistant's button: everywhere except Messages (/community/chat, an organization's …/community/chat). */
  protected readonly showAssistant = signal(!this.isChatRoute(this.startUrl));

  /** A business's booking pages (/book/…): their own look, without Zebron's footer or assistant. Zebron's header only for people signed in: customers see the business alone. */
  protected readonly bookingPage = signal(this.isBookingRoute(this.startUrl));

  /** First name for the assistant's greeting. */
  protected readonly firstName = computed(() => {
    const name = this.auth.user()?.displayName?.trim() || this.auth.firebaseUser()?.displayName?.trim() || '';
    return name.split(/\s+/)[0] || null;
  });

  constructor() {
    // Restore the saved language (or the browser's, if supported).
    this.localization.initialize();

    // Keep roles on the sign-in token current (browser only).
    this.claimsSync.start();

    // Speed from real visits, on a sample of page loads (ZEB-RCN-STR-001).
    inject(WebVitalsService).start();

    // Maintenance mode and application switches, for every visitor.
    this.siteStatus.start();

    // Anonymous visit counts for Admin → Management dashboard (no identifier, no cookie).
    inject(InsightsService).start();

    // Phones: a zoomed-in screen left still for 10 seconds goes back to normal size.
    resetZoomWhenIdle();

    // Organization pages use the organization's color and background
    // (Settings > Appearance); every other page keeps Zebron's look.
    // Also re-applied when the person signs in, since reading an
    // organization's branding needs a signed-in member.
    effect(() => {
      const organizationId = this.assistantOrganizationId();
      this.auth.firebaseUser();
      untracked(() => void this.branding.applyTheme(organizationId));
    });

    // The first page is on screen: show it if index.html was hiding the home page (zb-home-wait).
    this.router.events
      .pipe(
        first((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() =>
        afterNextRender(() => this.document.documentElement.classList.remove('zb-home-wait'), { injector: this.injector }),
      );

    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.page.set({ url: event.urlAfterRedirects, featureKey: this.routeFeature() });
        void this.siteStatus.refresh();

        // Dark mode and the person's color, on the pages that follow them.
        this.appearance.setPage(event.urlAfterRedirects);

        this.showHeader.set(
          !this.isHomeRoute(event.urlAfterRedirects),
        );

        this.assistantOrganizationId.set(
          this.organizationIdFrom(event.urlAfterRedirects),
        );

        this.showAssistant.set(!this.isChatRoute(event.urlAfterRedirects));

        this.bookingPage.set(this.isBookingRoute(event.urlAfterRedirects));
      });
  }

  /** The application of the open page (route data `featureKey`), if its route names one. */
  private routeFeature(): string | null {
    let key: string | null = null;
    for (let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root; route; route = route.firstChild) {
      if (typeof route.data['featureKey'] === 'string') key = route.data['featureKey'];
    }
    return key;
  }

  private isBookingRoute(url: string): boolean {
    return /^\/book\//.test(url);
  }

  /** Messages pages, the kids games and the stories (no chat for children: docs/KIDS-GAMES-PLAN.md). */
  private isChatRoute(url: string): boolean {
    return /\/community\/chat(?:[/?#]|$)/.test(url) || isKidsRoute(url) || isStoriesRoute(url);
  }

  /** The demo organization of the open page (ZEB-PLT-ARC-011). */
  protected readonly demoOrganizationId = computed(() => {
    const id = this.assistantOrganizationId();
    return isDemoOrganization(id) ? id : null;
  });

  private organizationIdFrom(url: string): string | null {
    const match = /^\/partner\/org\/([^/?#]+)/.exec(url);
    return match ? decodeURIComponent(match[1]) : null;
  }

  private isHomeRoute(url: string): boolean {
    const normalizedUrl = url
      .split('?')[0]
      .split('#')[0]
      .replace(/\/+$/, '') || '/';

    return normalizedUrl === '/';
  }
}