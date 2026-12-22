import { ChangeDetectionStrategy, Component, DestroyRef, Injector, PLATFORM_ID, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AssistantVisibilityService } from '../../../core/services/assistant-visibility.service';
import { APPEARANCE_MODES, AppearanceMode, followsAppearance } from '../../../core/appearance/appearance';
import { AppearanceService } from '../../../core/appearance/appearance.service';
import { CountryCode } from '../../../core/country/country';
import { CountryService } from '../../../core/country/country.service';
import { AuthService } from '../../../core/services/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { BackNavigationService } from '../../../core/services/back-navigation.service';
import { LocalizationService } from '../../../core/services/localization.service';
import { PwaService } from '../../../core/services/pwa.service';
import { PageViewOffer, PageViewOption, PageViewOptionsService } from '../../page-view/page-view-options.service';
import { NetworkBadgesService } from '../../../core/services/network-badges.service';
import { NetworkDestination, activeNetworkDestination, badgeText, isNetworkRoute, networkMeItem, networkMessagesItem, networkNavItems } from './network-nav';

/** The bar slides away this long after scrolling stops (or the last touch on it). */
export const NAV_BAR_HIDE_MS = 5000;

/**
 * Navigation bar for phones and tablets: Back, Forward, Home, Refresh and a ⋯
 * menu (share this page, light or dark mode, country, language, and installing the app where that is
 * possible). Share opens the phone's share sheet, or copies the link where
 * there is none.
 *
 * - Below `lg`, in the installed app and in phone and tablet browsers alike;
 *   on computers the top bar's back arrow is used instead.
 * - Slides up whenever anything scrolls, up or down (the page or a scrolling
 *   panel inside it: the scroll listener is on the document, in the capture
 *   phase), and slides away NAV_BAR_HIDE_MS after scrolling stops. Touching or focusing the bar, or an open menu, keeps it.
 * - Stays hidden while a text field has focus (the on-screen keyboard is up).
 * - Runs edge to edge along the bottom of the screen (like the top bar).
 * - Light frosted glass: mostly see-through (about 35% opaque) with a blur and
 *   two faint cloud patches, dark icons with labels, Home in a teal pill.
 *   Nearly solid where the blur isn't supported or the person asked for
 *   reduced transparency, so the icons stay readable.
 * - On RondConnect pages (/community, /jobs, /companies; network-nav.ts),
 *   signed-in members get the network bar instead: Back, Home (the feed),
 *   Network, Jobs, Market and ⋯ (whose menu starts with Me, their profile, and Messages), with unread badges the app already
 *   knows (NetworkBadgesService). It also shows on arriving at such a page.
 * - While it shows, --zb-app-nav-offset on <html> is its height, so
 *   floating buttons (the Help assistant) move up out of its way, and
 *   Messages (/community/chat) shortens the chat so its message box sits above it.
 */
@Component({
  selector: 'app-nav-bar',
  imports: [MatIconModule, MatMenuModule, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
      <nav
        class="zb-app-nav fixed inset-x-0 bottom-0 z-40 flex items-start justify-around transition-transform duration-300 ease-out motion-reduce:transition-none lg:hidden"
        [class.zb-app-nav--hidden]="!shown()"
        [class.zb-app-nav--network]="networkItems() !== null"
        [attr.aria-label]="'App navigation' | t"
        [attr.aria-hidden]="shown() ? null : 'true'"
        (pointerdown)="keepOpen()"
        (focusin)="keepOpen()"
      >
        <button type="button" class="zb-global-back zb-app-nav__button" [disabled]="!back.canGoBack()" [attr.tabindex]="shown() ? null : -1" (click)="goBack()" [attr.aria-label]="'Back' | t" [title]="'Back' | t">
          <mat-icon aria-hidden="true">chevron_left</mat-icon>
          <span class="zb-app-nav__label" aria-hidden="true">{{ 'Back' | t }}</span>
        </button>
        @if (networkItems(); as items) {
          <!-- RondConnect pages (network plan 1f): four network destinations
               between Back and ⋯; the page's own destination in the teal pill.
               Me is the first item of the ⋯ menu. -->
          @for (item of items; track item.key) {
            @let active = activeDestination() === item.key;
            @let badge = badgeFor(item.key);
            <a
              class="zb-app-nav__button zb-app-nav__button--network"
              [class.zb-app-nav__button--active]="active"
              [routerLink]="item.url"
              [attr.tabindex]="shown() ? null : -1"
              [attr.aria-current]="active ? 'page' : null"
              [attr.aria-label]="badge ? (item.label | t) + ', ' + badge : (item.label | t)"
              [title]="item.label | t"
              [attr.data-testid]="'network-nav-' + item.key"
              (click)="restartTimer()"
            >
              <span class="zb-app-nav__icon" [class.zb-app-nav__pill]="active">
                <mat-icon aria-hidden="true">{{ item.icon }}</mat-icon>
                @if (badge) {
                  <span class="zb-app-nav__badge" aria-hidden="true">{{ badge }}</span>
                }
              </span>
              <span class="zb-app-nav__label" aria-hidden="true">{{ item.label | t }}</span>
            </a>
          }
        } @else {
        <button type="button" class="zb-app-nav__button" [disabled]="!back.canGoForward()" [attr.tabindex]="shown() ? null : -1" (click)="goForward()" [attr.aria-label]="'Forward' | t" [title]="'Forward' | t">
          <mat-icon aria-hidden="true">chevron_right</mat-icon>
          <span class="zb-app-nav__label" aria-hidden="true">{{ 'Forward' | t }}</span>
        </button>
        <button type="button" class="zb-app-nav__button zb-app-nav__button--home" [attr.tabindex]="shown() ? null : -1" (click)="goHome()" [attr.aria-label]="'Home' | t" [title]="'Home' | t">
          <span class="zb-app-nav__pill"><mat-icon aria-hidden="true">home</mat-icon></span>
          <span class="zb-app-nav__label" aria-hidden="true">{{ 'Home' | t }}</span>
        </button>
        <button type="button" class="zb-app-nav__button" [attr.tabindex]="shown() ? null : -1" (click)="refresh()" [attr.aria-label]="'Refresh' | t" [title]="'Refresh' | t">
          <mat-icon aria-hidden="true">refresh</mat-icon>
          <span class="zb-app-nav__label" aria-hidden="true">{{ 'Refresh' | t }}</span>
        </button>
        }
        @let inMenu = networkItems() !== null && (activeDestination() === 'me' || activeDestination() === 'messages');
        <!-- Unread messages show on ⋯, since Messages is in its menu. -->
        @let moreBadge = networkItems() !== null ? badgeFor('messages') : '';
        <button
          type="button"
          class="zb-app-nav__button"
          [class.zb-app-nav__button--active]="inMenu"
          [attr.tabindex]="shown() ? null : -1"
          [matMenuTriggerFor]="moreMenu"
          (menuOpened)="menuOpen.set(true)"
          (menuClosed)="menuClosed()"
          [attr.aria-label]="moreBadge ? ('More' | t) + ', ' + moreBadge : ('More' | t)"
          [title]="'More' | t"
          data-testid="app-nav-more"
        >
          <span class="zb-app-nav__icon" [class.zb-app-nav__pill]="inMenu">
            <mat-icon aria-hidden="true">more_horiz</mat-icon>
            @if (moreBadge) {
              <span class="zb-app-nav__badge" aria-hidden="true">{{ moreBadge }}</span>
            }
          </span>
          <span class="zb-app-nav__label" aria-hidden="true">{{ 'More' | t }}</span>
        </button>
      </nav>

      <mat-menu #moreMenu="matMenu" xPosition="before" yPosition="above" class="!min-w-[230px] !rounded-xl">
        <!-- Other pages: RondConnect first, one tap to the network. -->
        @if (networkItems() === null) {
          <a mat-menu-item routerLink="/community" data-testid="app-nav-rondconnect">
            <mat-icon aria-hidden="true">diversity_3</mat-icon>
            <span>RondConnect</span>
          </a>
        }
        <!-- Network pages: Me (the member's profile) first. -->
        @if (meItem(); as me) {
          <a mat-menu-item [routerLink]="me.url" data-testid="network-nav-me" [attr.aria-current]="activeDestination() === 'me' ? 'page' : null">
            <mat-icon aria-hidden="true">{{ me.icon }}</mat-icon>
            <span>{{ me.label | t }}</span>
          </a>
          <!-- Messages (Market took its place in the bar), with the unread badge. -->
          @let messagesBadge = badgeFor('messages');
          <a mat-menu-item [routerLink]="messagesItem.url" data-testid="network-nav-messages" [attr.aria-current]="activeDestination() === 'messages' ? 'page' : null">
            <mat-icon aria-hidden="true">{{ messagesItem.icon }}</mat-icon>
            <span class="flex w-full items-center gap-2">
              <span>{{ messagesItem.label | t }}</span>
              @if (messagesBadge) {
                <span class="ml-auto rounded-full bg-red-600 px-1.5 text-xs font-semibold leading-5 text-white">{{ messagesBadge }}</span>
              }
            </span>
          </a>
        }
        <!-- View choices of the open page (PageViewOptionsService), e.g. Cards / List:
             a dropdown inside the menu, like Language. -->
        @if (pageView.current(); as view) {
          @let current = currentViewOption(view);
          <button
            mat-menu-item
            type="button"
            [attr.aria-expanded]="viewOpen()"
            (click)="$event.stopPropagation(); viewOpen.set(!viewOpen())"
          >
            <mat-icon aria-hidden="true">{{ current?.icon ?? 'view_agenda' }}</mat-icon>
            <span class="flex w-full items-center gap-2">
              <span>{{ (view.heading ?? 'View') | t }}</span>
              <span class="ml-auto font-semibold text-brand">{{ (current?.label ?? '') | t }}</span>
              <mat-icon aria-hidden="true" class="!m-0 text-gray-500">{{ viewOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
            </span>
          </button>
          @if (viewOpen()) {
            <div class="bg-gray-50" role="group" [attr.aria-label]="(view.heading ?? 'View') | t">
              @for (option of view.options; track option.value) {
                @let chosen = view.value() === option.value;
                <button mat-menu-item type="button" class="!pl-14" role="menuitemradio" [attr.aria-checked]="chosen" (click)="view.select(option.value)">
                  <span class="flex w-full items-center gap-2">
                    <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[20px]" [class]="chosen ? '!text-brand' : 'text-gray-500'">{{ option.icon }}</mat-icon>
                    <span class="min-w-0 flex-1" [class]="chosen ? 'font-semibold text-brand' : 'text-gray-900'">{{ option.label | t }}</span>
                    @if (chosen) {
                      <mat-icon aria-hidden="true" class="!m-0 !text-brand">check</mat-icon>
                    }
                  </span>
                </button>
              }
            </div>
          }
        }
        @if (pwa.canInstall()) {
          <button mat-menu-item type="button" (click)="pwa.install()">
            <mat-icon aria-hidden="true">install_mobile</mat-icon>
            <span>{{ 'Install the Zebron app' | t }}</span>
          </button>
        }
        @if (assistant.hidden()) {
          <button mat-menu-item type="button" (click)="assistant.show()">
            <mat-icon aria-hidden="true">support_agent</mat-icon>
            <span>{{ 'Show Ask for help' | t }}</span>
          </button>
        }
        <!-- Share this page: the phone's share sheet, or copy the link. -->
        <button mat-menu-item type="button" (click)="sharePage()">
          <mat-icon aria-hidden="true">share</mat-icon>
          <span>{{ 'Share this page' | t }}</span>
        </button>
        <!-- Light or dark mode: a dropdown inside the menu, on the pages that follow it. -->
        @if (modeApplies()) {
          <button
            mat-menu-item
            type="button"
            data-testid="app-nav-mode"
            [attr.aria-expanded]="modeOpen()"
            (click)="$event.stopPropagation(); modeOpen.set(!modeOpen()); countryOpen.set(false); languageOpen.set(false); policiesOpen.set(false)"
          >
            <mat-icon aria-hidden="true">{{ currentMode().icon }}</mat-icon>
            <span class="flex w-full items-center gap-2">
              <span>{{ 'Mode' | t }}</span>
              <span class="ml-auto whitespace-nowrap font-semibold text-brand">{{ currentMode().label | t }}</span>
              <mat-icon aria-hidden="true" class="!m-0 text-gray-500">{{ modeOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
            </span>
          </button>
          @if (modeOpen()) {
            <div class="bg-gray-50" role="group" [attr.aria-label]="'Mode' | t">
              @for (mode of modes; track mode.key) {
                @let chosen = mode.key === currentMode().key;
                <button mat-menu-item type="button" class="!pl-14" role="menuitemradio" [attr.aria-checked]="chosen" [attr.data-testid]="'app-nav-mode-' + mode.key" (click)="chooseMode(mode.key)">
                  <span class="flex w-full items-center gap-2">
                    <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[20px]" [class]="chosen ? '!text-brand' : 'text-gray-500'">{{ mode.icon }}</mat-icon>
                    <span class="min-w-0 flex-1" [class]="chosen ? 'font-semibold text-brand' : 'text-gray-900'">{{ mode.label | t }}</span>
                    @if (chosen) {
                      <mat-icon aria-hidden="true" class="!m-0 !text-brand">check</mat-icon>
                    }
                  </span>
                </button>
              }
            </div>
          }
        }
        <!-- Country: a dropdown inside the menu, like the header's country menu. -->
        <button
          mat-menu-item
          type="button"
          [attr.aria-expanded]="countryOpen()"
          (click)="$event.stopPropagation(); countryOpen.set(!countryOpen()); modeOpen.set(false); languageOpen.set(false); policiesOpen.set(false)"
        >
          <mat-icon aria-hidden="true">public</mat-icon>
          <span class="flex w-full items-center gap-2">
            <span>{{ 'Country' | t }}</span>
            <span class="ml-auto whitespace-nowrap font-semibold text-brand">{{ countryName(country.country()) }}</span>
            <mat-icon aria-hidden="true" class="!m-0 text-gray-500">{{ countryOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
          </span>
        </button>
        @if (countryOpen()) {
          <div class="bg-gray-50" role="group" [attr.aria-label]="'Country' | t">
            @for (item of country.countries; track item.code) {
              @let selected = item.code === country.country();
              <button mat-menu-item type="button" class="!pl-14" [attr.aria-current]="selected ? 'true' : null" (click)="chooseCountry(item.code)">
                <span class="flex w-full items-center gap-2">
                  <span class="min-w-0 flex-1" [class]="selected ? 'font-semibold text-brand' : 'text-gray-900'">{{ countryName(item.code) }}</span>
                  @if (selected) {
                    <mat-icon aria-hidden="true" class="!m-0 !text-brand">check</mat-icon>
                  }
                </span>
              </button>
            }
          </div>
        }
        <!-- Language: a dropdown inside the menu. -->
        <button
          mat-menu-item
          type="button"
          [attr.aria-expanded]="languageOpen()"
          (click)="$event.stopPropagation(); languageOpen.set(!languageOpen()); modeOpen.set(false); countryOpen.set(false); policiesOpen.set(false)"
        >
          <mat-icon aria-hidden="true">translate</mat-icon>
          <span class="flex w-full items-center gap-2">
            <span>{{ 'Language' | t }}</span>
            <span class="ml-auto font-semibold text-brand">{{ localization.currentLanguage().nativeName }}</span>
            <mat-icon aria-hidden="true" class="!m-0 text-gray-500">{{ languageOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
          </span>
        </button>
        @if (languageOpen()) {
          <div class="bg-gray-50" role="group" [attr.aria-label]="'Language' | t">
            @for (language of localization.languages(); track language.code) {
              @let selected = language.code === localization.language();
              <button mat-menu-item type="button" class="!pl-14" [disabled]="!language.enabled" [attr.aria-current]="selected ? 'true' : null" (click)="chooseLanguage(language.code)">
                <span class="flex w-full items-center gap-2">
                  <span class="min-w-0 flex-1" [class]="selected ? 'font-semibold text-brand' : 'text-gray-900'">{{ language.nativeName }}</span>
                  @if (!language.enabled) {
                    <span class="rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-500">{{ 'Soon' | t }}</span>
                  } @else if (selected) {
                    <mat-icon aria-hidden="true" class="!m-0 !text-brand">check</mat-icon>
                  }
                </span>
              </button>
            }
          </div>
        }
        <!-- Policies: always within reach, to read again what was accepted. -->
        <button
          mat-menu-item
          type="button"
          [attr.aria-expanded]="policiesOpen()"
          (click)="$event.stopPropagation(); policiesOpen.set(!policiesOpen()); modeOpen.set(false); countryOpen.set(false); languageOpen.set(false)"
        >
          <mat-icon aria-hidden="true">gavel</mat-icon>
          <span class="flex w-full items-center gap-2">
            <span>{{ 'Policies' | t }}</span>
            <mat-icon aria-hidden="true" class="!m-0 ml-auto text-gray-500">{{ policiesOpen() ? 'expand_less' : 'expand_more' }}</mat-icon>
          </span>
        </button>
        @if (policiesOpen()) {
          <div class="bg-gray-50" role="group" [attr.aria-label]="'Policies' | t">
            @for (policy of policyLinks; track policy.url) {
              <a mat-menu-item class="!pl-14" [routerLink]="policy.url">{{ policy.label | t }}</a>
            }
          </div>
        }
      </mat-menu>
  `,
  styles: `
    /* Edge to edge and down to the bottom of the screen, like the top bar; the
       buttons stay above the iPhone home bar (safe area). Light frosted glass:
       about 35% opaque so the page shows through, blurred so icons stay legible. */
    .zb-app-nav {
      height: calc(76px + env(safe-area-inset-bottom, 0px));
      padding: 6px 0 env(safe-area-inset-bottom, 0px);
      color: #0b3b48;
      background:
        radial-gradient(40% 70% at 22% 40%, rgb(255 255 255 / 0.3), transparent 70%),
        radial-gradient(45% 75% at 74% 60%, rgb(255 255 255 / 0.25), transparent 70%),
        rgb(232 244 244 / 0.35);
      -webkit-backdrop-filter: blur(18px) saturate(1.5);
      backdrop-filter: blur(18px) saturate(1.5);
      border-top: 1px solid rgb(255 255 255 / 0.55);
    }
    /* No blur, or the person asked for less transparency: nearly solid. */
    @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      .zb-app-nav { background: rgb(232 244 244 / 0.96); }
    }
    @media (prefers-reduced-transparency: reduce) {
      .zb-app-nav { background: rgb(232 244 244 / 0.96); }
    }
    /* Dark mode: dark glass, nearly solid so the labels stay readable over photos. */
    :host-context(html.zb-dark) .zb-app-nav {
      color: #d5e0e4;
      background: rgb(24 35 41 / 0.88);
      border-top-color: #2c3b44;
    }
    :host-context(html.zb-dark) .zb-app-nav__button { text-shadow: none; }
    .zb-app-nav--hidden {
      transform: translateY(100%);
      pointer-events: none;
    }
    .zb-app-nav__button {
      display: inline-flex; flex-direction: column; gap: 3px; height: 64px; min-width: 60px; padding: 0 4px;
      align-items: center; justify-content: center; border-radius: 14px;
      text-shadow: 0 0 6px rgb(255 255 255 / 0.8);
    }
    .zb-app-nav__button .mat-icon { height: 26px; width: 26px; font-size: 26px; }
    .zb-app-nav__label { font-size: 11px; font-weight: 600; line-height: 1; }
    .zb-app-nav__pill { display: inline-flex; align-items: center; justify-content: center; padding: 1px 14px; border-radius: 9999px; background: color-mix(in srgb, var(--border-color-brand) 16%, transparent); }
    .zb-app-nav__button--home { color: var(--text-color-brand); }
    .zb-app-nav__button:active:not(:disabled) { background: color-mix(in srgb, var(--border-color-brand) 12%, transparent); }
    .zb-app-nav__button:disabled { opacity: 0.35; }
    /* Network bar: six buttons share the width (360 px phones included). */
    .zb-app-nav--network .zb-app-nav__button { flex: 1 1 0; min-width: 0; padding: 0; }
    .zb-app-nav--network .zb-app-nav__label { font-size: 10px; letter-spacing: -0.2px; white-space: nowrap; }
    .zb-app-nav__icon { position: relative; display: inline-flex; align-items: center; justify-content: center; padding: 1px 10px; border-radius: 9999px; }
    .zb-app-nav__button--active { color: var(--text-color-brand); }
    .zb-app-nav__badge {
      position: absolute; top: -3px; right: 2px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9999px;
      background: #be123c; color: #fff; font-size: 10px; font-weight: 700; line-height: 17px; text-align: center; text-shadow: none;
    }
    .zb-app-nav__button:focus-visible { outline: 2px solid var(--border-color-brand); outline-offset: -2px; }
  `,
})
export class AppNavBarComponent {
  protected readonly pwa = inject(PwaService);
  protected readonly pageView = inject(PageViewOptionsService);
  protected readonly back = inject(BackNavigationService);
  protected readonly localization = inject(LocalizationService);
  protected readonly country = inject(CountryService);
  private readonly appearance = inject(AppearanceService);
  protected readonly assistant = inject(AssistantVisibilityService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly badges = inject(NetworkBadgesService);

  /** The page's address, kept current on every navigation. */
  private readonly url = signal('');
  private readonly userId = computed(() => this.auth.firebaseUser()?.uid ?? '');
  /** The network destinations on RondConnect pages for signed-in members; null elsewhere. */
  protected readonly networkItems = computed(() => {
    const userId = this.userId();
    return userId && isNetworkRoute(this.url()) ? networkNavItems() : null;
  });
  /** Me in the ⋯ menu, on the same pages as the network bar. */
  protected readonly messagesItem = networkMessagesItem();
  protected readonly meItem = computed(() => (this.networkItems() ? networkMeItem(this.userId()) : null));
  protected readonly activeDestination = computed(() => activeNetworkDestination(this.url(), this.userId()));

  protected badgeFor(key: NetworkDestination): string {
    if (key === 'messages') return badgeText(this.badges.unreadMessages());
    if (key === 'network') return badgeText(this.badges.pendingInvitations());
    return '';
  }

  protected readonly shown = signal(false);
  protected readonly menuOpen = signal(false);
  /** The language list inside the ⋯ menu is open. */
  protected readonly languageOpen = signal(false);
  /** The country list inside the ⋯ menu is open. */
  protected readonly countryOpen = signal(false);
  /** The Mode list (light or dark) inside the ⋯ menu is open. */
  protected readonly modeOpen = signal(false);
  protected readonly modes = APPEARANCE_MODES;
  protected readonly modeApplies = computed(() => followsAppearance(this.url()));
  protected readonly currentMode = computed(() => APPEARANCE_MODES.find((mode) => mode.key === this.appearance.choice().mode) ?? APPEARANCE_MODES[0]);
  /** The page's View dropdown inside the ⋯ menu. */
  protected readonly viewOpen = signal(false);
  /** The Policies list inside the ⋯ menu is open. */
  protected readonly policiesOpen = signal(false);
  protected readonly policyLinks = [
    { label: 'Terms of Use', url: '/terms' },
    { label: 'Privacy Policy', url: '/privacy' },
    { label: 'Community Standards', url: '/community/standards' },
  ] as const;

  protected currentViewOption(view: PageViewOffer): PageViewOption | undefined {
    return view.options.find((option) => option.value === view.value());
  }
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const destroyRef = inject(DestroyRef);

    // Lift floating buttons above the bar while it shows (phones and tablets only).
    effect(() => {
      const lift = this.shown() && window.matchMedia('(max-width: 1023.98px)').matches;
      document.documentElement.style.setProperty('--zb-app-nav-offset', lift ? 'calc(76px + env(safe-area-inset-bottom, 0px))' : '0px');
    });

    this.url.set(this.router.url);
    // First network page of the visit: load pending invitations for the
    // Network badge (one small query; the service is loaded only then).
    const injector = inject(Injector);
    let invitationsLoaded = false;
    effect(() => {
      if (!this.networkItems() || invitationsLoaded) return;
      invitationsLoaded = true;
      void import('../../../features/community/services/connection.service')
        .then(({ ConnectionService }) => injector.get(ConnectionService).loadPending())
        .catch((error) => console.warn('[NavBar] Could not load invitations', error));
    });
    const navigation = this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      const wasNetwork = isNetworkRoute(this.url());
      this.url.set(event.urlAfterRedirects);
      // Arriving on the network: show its destinations for a moment.
      if (this.userId() && !wasNetwork && isNetworkRoute(event.urlAfterRedirects) && !typingInField()) this.show();
    });

    afterNextRender(() => {
      // The first navigation can end before this bar exists (server-rendered pages).
      this.url.set(this.router.url);
      // Capture phase: scroll events don't bubble, so this also catches
      // scrolling inside panels, not only the page.
      document.addEventListener('scroll', this.onScroll, { passive: true, capture: true });
      document.addEventListener('focusin', this.onFocusChange);
    });
    destroyRef.onDestroy(() => {
      navigation.unsubscribe();
      document.removeEventListener('scroll', this.onScroll, { capture: true });
      document.removeEventListener('focusin', this.onFocusChange);
      this.clearTimer();
      document.documentElement.style.removeProperty('--zb-app-nav-offset');
    });
  }

  private readonly onScroll = (): void => {
    if (typingInField()) return;
    // Messages (/community/chat) shows it too: that page lifts its message box
    // above the bar with --zb-app-nav-offset, so they never overlap.
    this.show();
  };

  /** A text field got focus: the keyboard covers the bottom, so get out of the way. */
  private readonly onFocusChange = (): void => {
    if (typingInField()) this.hide();
  };

  private show(): void {
    this.shown.set(true);
    this.restartTimer();
  }

  private hide(): void {
    if (this.menuOpen()) return;
    this.clearTimer();
    this.shown.set(false);
  }

  /** Touching or focusing the bar keeps it for another NAV_BAR_HIDE_MS. */
  protected keepOpen(): void {
    if (this.shown()) this.restartTimer();
  }

  protected menuClosed(): void {
    this.menuOpen.set(false);
    this.modeOpen.set(false);
    this.languageOpen.set(false);
    this.countryOpen.set(false);
    this.viewOpen.set(false);
    this.policiesOpen.set(false);
    this.restartTimer();
  }

  protected restartTimer(): void {
    this.clearTimer();
    this.hideTimer = setTimeout(() => {
      this.hideTimer = null;
      if (this.menuOpen()) return;
      this.shown.set(false);
    }, NAV_BAR_HIDE_MS);
  }

  private clearTimer(): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = null;
  }

  protected goBack(): void {
    this.back.back();
    this.restartTimer();
  }

  protected goForward(): void {
    this.back.forward();
    this.restartTimer();
  }

  /** Home: the Zebron home page. */
  protected goHome(): void {
    void this.router.navigateByUrl('/');
    this.restartTimer();
  }

  protected refresh(): void {
    void this.pwa.reload();
  }

  /**
   * Share the page being viewed: the system share sheet where there is one
   * (phones), otherwise the link is copied. Nothing is sent to Zebron.
   */
  protected async sharePage(): Promise<void> {
    const url = window.location.href;
    const title = document.title;
    this.restartTimer();

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // Cancelled by the person: nothing to do.
        if ((error as { name?: string } | null)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      this.snackBar.open(this.i18n.t('Link copied'), undefined, { duration: 2500 });
    } catch {
      // Clipboard blocked: show the link so it can be copied by hand.
      window.prompt(this.i18n.t('Copy this link'), url);
    }
  }

  /** Light, dark or the device's: kept on this device and, when signed in, on the account. */
  protected chooseMode(mode: AppearanceMode): void {
    void this.auth.saveAppearance(this.appearance.choose({ mode }));
  }

  /** Chosen here: kept on this device and, when signed in, on the profile (as in the header menu). */
  protected chooseCountry(code: CountryCode): void {
    this.country.setCountry(code);
    void this.auth.saveCountry(code);
  }

  protected countryName(code: CountryCode): string {
    const item = this.country.countries.find((c) => c.code === code);
    return item ? (this.i18n.language() === 'fr' ? item.nameFr : item.name) : code;
  }

  protected chooseLanguage(code: string): void {
    this.localization.chooseLanguage(code);
  }
}

/** A text field (or other editable element) has focus. */
function typingInField(): boolean {
  const active = document.activeElement as HTMLElement | null;
  if (!active) return false;
  if (active.isContentEditable) return true;
  if (active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement) return true;
  if (active instanceof HTMLInputElement) {
    return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'color', 'file', 'image'].includes(active.type);
  }
  return false;
}
