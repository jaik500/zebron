import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs/operators';

import { AppearanceButtonComponent } from '../../../shared/components/appearance/appearance-button.component';
import { followsAppearance } from '../../appearance/appearance';
import { AuthService } from '../../services/auth.service';
import { PwaService } from '../../services/pwa.service';
import { ZEBRON_SOCIAL_LINKS } from '../../config/social-links';

/**
 * Site footer.
 *
 * - Computers and tablets (md and up): the full footer (brand, Explore, Legal).
 * - Phones in a browser: a compact footer (logo and Donate, the links in two
 *   wrapped lines, copyright and email on one line).
 * - Phones in the installed app: one line (copyright, Privacy, Terms, Help);
 *   the menu and the bottom navigation bar cover the rest.
 */
@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, AppearanceButtonComponent],

  template: `
    <footer
      class="border-t
             border-white/10
             bg-navy
             text-white"
    >
      <!-- =====================================================
           PHONES
           ===================================================== -->
      @if (pwa.standalone()) {
        <!-- Installed app: one line -->
        <p class="px-4 py-2.5 text-center text-xs text-white/60 md:hidden">
          © {{ currentYear }} Zebron
          <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
          <a routerLink="/privacy" class="text-white/85 hover:text-white">Privacy</a>
          <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
          <a routerLink="/terms" class="text-white/85 hover:text-white">Terms</a>
          <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
          <a routerLink="/faq" class="text-white/85 hover:text-white">Help</a>
        </p>
      } @else {
        <!-- Browser: compact -->
        <div class="px-4 py-3.5 md:hidden">
          <div class="flex items-center justify-between gap-3">
            <a routerLink="/" aria-label="Zebron home" class="inline-flex items-center gap-1.5">
              <img src="/zebron-favicon.svg" alt="" class="h-6 w-6" />
              <span class="text-base font-bold tracking-tight">Zebron</span>
            </a>
            <span class="flex items-center gap-3">
              <a [href]="social.facebook" target="_blank" rel="noopener noreferrer" class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-always-white/10 text-white/85 hover:bg-[#1877f2] hover:text-white" aria-label="Zebron on Facebook (opens Facebook)" title="Zebron on Facebook">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.1v3h2.5V21h2.9z"/></svg>
              </a>
              <a routerLink="/donate" class="text-sm font-semibold text-[#7ED6D1] hover:text-white">Donate</a>
            </span>
          </div>
          <nav class="mt-2 text-sm leading-7 text-white/75" aria-label="Footer">
            <a routerLink="/apps" class="hover:text-white">All apps</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/about" class="hover:text-white">About</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/jobs" class="hover:text-white">Jobs</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/contact" class="hover:text-white">Contact</a>
            <br />
            <a routerLink="/privacy" class="hover:text-white">Privacy</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/terms" class="hover:text-white">Terms</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/community/standards" class="hover:text-white">Community Standards</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/accessibility" class="hover:text-white">Accessibility</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/faq" class="hover:text-white">FAQ</a>
          </nav>
          <p class="mt-1.5 text-xs text-white/60">
            © {{ currentYear }} Zebron
            <span class="mx-1 text-white/30" aria-hidden="true">·</span>
            <a href="mailto:support@inbound.zebron.org" class="hover:text-white">contact&#64;zebron.org</a>
            <span class="mx-1 text-white/30" aria-hidden="true">·</span>
            <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" class="hover:text-white">IP Geolocation by DB-IP</a>
          </p>
        </div>
      }

      <!-- =====================================================
           COMPUTERS AND TABLETS (md and up): the full footer
           ===================================================== -->
      <div
        class="mx-auto
               hidden
               max-w-7xl
               px-5
               py-12
               sm:px-6
               md:block
               lg:px-8"
      >
        <!-- =====================================================
             MAIN FOOTER
             ===================================================== -->

        <div
          class="grid
                 grid-cols-2
                 gap-x-6
                 gap-y-10
                 sm:gap-10
                 lg:grid-cols-3"
        >
          <!-- ===================================================
               BRAND
               =================================================== -->

          <div class="col-span-2 sm:col-span-1">
            <a
              routerLink="/"
              aria-label="Zebron home"
              class="inline-flex
                     items-center
                     gap-2"
            >
              <img
                src="/zebron-favicon.svg"
                alt=""
                class="h-9
                       w-9"
              />

              <span
                class="text-xl
                       font-bold
                       tracking-tight"
              >
                Zebron
              </span>
            </a>

            <p
              class="mt-4
                     max-w-xs
                     text-sm
                     leading-6
                     text-white/70"
            >
              Discover resources, organizations, training, and opportunities.
            </p>
             <div>
                <a
                  routerLink="/contact"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Message Us
                </a>
            </div>
           <div>
            <a class="text-white/70 hover:text-white" href="mailto:support@inbound.zebron.org">
              contact@zebron.org
            </a>
          </div>
          <!-- Follow Zebron -->
          <div class="mt-4 flex items-center gap-2">
            <a [href]="social.facebook" target="_blank" rel="noopener noreferrer" class="inline-flex h-9 items-center gap-2 rounded-full bg-always-white/10 pl-1 pr-3 text-sm text-white/85 transition hover:bg-[#1877f2] hover:text-white" aria-label="Follow Zebron on Facebook (opens Facebook)">
              <span class="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1877f2] text-white"><svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.1v3h2.5V21h2.9z"/></svg></span>
              Facebook
            </a>
          </div>
          <!-- Visitors on computers: light or dark mode (phones and tablets: bottom bar, More → Mode).
               On the left, clear of the Ask for help button. -->
          @if (showMode()) {
            <app-appearance-button class="mt-4 hidden lg:block" />
          }
          </div>

          <!-- ===================================================
               EXPLORE
               =================================================== -->

          <div class="order-1 sm:order-none">
            <h2
              class="text-sm
                     font-semibold
                     text-white"
            >
              Explore
            </h2>

            <ul
              class="mt-4
                     space-y-3"
            >
              <li>
                <a
                  routerLink="/apps"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  All Zebron apps
                </a>
              </li>

              <li>
                <a
                  routerLink="/about"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  About Zebron
                </a>
              </li>

              <li>
                <a
                  routerLink="/jobs"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Job Board
                </a>
              </li>
              <li>
                <a
                  routerLink="/community"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  RondConnect
                </a>
              </li>
              <li>
                <a
                  routerLink="/services"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Services
                </a>
              </li>
              <li>
                <a
                  routerLink="/market"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Market
                </a>
              </li>
              <li>
                <a
                  routerLink="/donate"
                  class="text-sm
               font-medium
               text-[#7ED6D1]
               transition
               hover:text-white"
                >
                  Donate
                </a>
              </li>

              
            </ul>
          </div>

          <!-- ===================================================
               LEGAL
               =================================================== -->

          <div class="order-2 sm:order-none">
            <h2
              class="text-sm
                     font-semibold
                     text-white"
            >
              Legal
            </h2>

            <ul
              class="mt-4
                     space-y-3"
            >
              <li>
                <a
                  routerLink="/privacy"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Privacy Policy
                </a>
              </li>

              <li>
                <a
                  routerLink="/terms"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Terms of Use
                </a>
              </li>
              <li>
                <a
                  routerLink="/community/standards"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Community Standards
                </a>
              </li>
              <li>
                <a
                  routerLink="/accessibility"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  Accessibility
                </a>
              </li>
             <li>
                <a
                  routerLink="/faq"
                  class="text-sm
               text-white/70
               transition
               hover:text-white"
                >
                  FAQ
                </a>
              </li>
            </ul>
          </div>
        </div>

        <!-- =====================================================
             BOTTOM BAR
             ===================================================== -->

        <div
          class="mt-10
                 flex
                 flex-col
                 gap-3
                 border-t
                 border-white/10
                 pt-6
                 sm:flex-row
                 sm:items-center
                 sm:justify-between"
        >
          <p
            class="text-xs
                   text-white/60"
          >
            © {{ currentYear }} Zebron. All rights reserved.
            <!-- Country of the visitor's IP address (src/server/ip-country.ts): DB-IP Lite, CC BY 4.0. -->
            <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" class="hover:text-white">IP Geolocation by DB-IP</a>
          </p>

          <a
            routerLink="/"
            class="text-xs
                   font-medium
                   text-white/60
                   transition
                   hover:text-white"
          >
            Rondpoint Inc
          </a>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  protected readonly pwa = inject(PwaService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Signed out, on a page with dark mode (signed-in people have it in Settings). */
  protected readonly showMode = computed(
    () => !this.auth.isLoading() && !this.auth.user() && followsAppearance(this.url()),
  );

  protected readonly social = ZEBRON_SOCIAL_LINKS;
  readonly currentYear = new Date().getFullYear();
}
