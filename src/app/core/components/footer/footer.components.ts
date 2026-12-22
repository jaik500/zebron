import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs/operators';

import { AppearanceButtonComponent } from '../../../shared/components/appearance/appearance-button.component';
import { followsAppearance } from '../../appearance/appearance';
import { AuthService } from '../../services/auth.service';
import { PwaService } from '../../services/pwa.service';
import { AssistantVisibilityService } from '../../services/assistant-visibility.service';
import { ZEBRON_SOCIAL_LINKS } from '../../config/social-links';
import { TranslatePipe } from '../../i18n/translate.pipe';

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
  imports: [RouterLink, AppearanceButtonComponent, TranslatePipe],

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
          <a routerLink="/privacy" class="text-white/85 hover:text-white">{{ 'Privacy' | t }}</a>
          <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
          <a routerLink="/terms" class="text-white/85 hover:text-white">{{ 'Terms' | t }}</a>
          <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
          <a routerLink="/faq" class="text-white/85 hover:text-white">{{ 'Help' | t }}</a>
        </p>
      } @else {
        <!-- Browser: compact -->
        <div class="px-4 py-3.5 md:hidden">
          <div class="flex items-center justify-between gap-3">
            <a routerLink="/" [attr.aria-label]="'Zebron home' | t" class="inline-flex items-center gap-1.5">
              <img src="/zebron-favicon.svg" alt="" class="h-6 w-6" />
              <span class="text-base font-bold tracking-tight">Zebron</span>
            </a>
            <span class="flex items-center gap-3">
              <a [href]="social.facebook" target="_blank" rel="noopener noreferrer" class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-always-white/10 text-white/85 hover:bg-[#1877f2] hover:text-white" [attr.aria-label]="'Zebron on Facebook (opens Facebook)' | t" [title]="'Zebron on Facebook' | t">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.1v3h2.5V21h2.9z"/></svg>
              </a>
              <a routerLink="/donate" class="text-sm font-semibold text-[#7ED6D1] hover:text-white">{{ 'Donate' | t }}</a>
            </span>
          </div>
          <nav class="mt-2 text-sm leading-7 text-white/75" [attr.aria-label]="'Footer' | t">
            <a routerLink="/apps" class="hover:text-white">{{ 'All apps' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/about" class="hover:text-white">{{ 'About' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/jobs" class="hover:text-white">{{ 'Jobs' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/contact" class="hover:text-white">Contact</a>
            <br />
            <a routerLink="/privacy" class="hover:text-white">{{ 'Privacy' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/terms" class="hover:text-white">{{ 'Terms' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/community/standards" class="hover:text-white">{{ 'Community Standards' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/accessibility" class="hover:text-white">{{ 'Accessibility' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a routerLink="/faq" class="hover:text-white">{{ 'FAQ' | t }}</a>
          </nav>
          <p class="mt-1.5 text-xs text-white/60">
            © {{ currentYear }} Zebron
            <span class="mx-1 text-white/30" aria-hidden="true">·</span>
            <a href="mailto:support@inbound.zebron.org" class="hover:text-white">contact&#64;zebron.org</a>
            <span class="mx-1 text-white/30" aria-hidden="true">·</span>
            <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" class="hover:text-white">{{ 'IP Geolocation by DB-IP' | t }}</a>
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
              [attr.aria-label]="'Zebron home' | t"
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
              {{ 'Discover resources, organizations, training, and opportunities.' | t }}
            </p>
             <div>
                <a
                  routerLink="/contact"
                  class="text-sm
                         text-white/70
                         transition
                         hover:text-white"
                >
                  {{ 'Message Us' | t }}
                </a>
            </div>
           <div>
            <a class="text-white/70 hover:text-white" href="mailto:support@inbound.zebron.org">
              contact@zebron.org
            </a>
          </div>
          <!-- Follow Zebron -->
          <div class="mt-4 flex items-center gap-2">
            <a [href]="social.facebook" target="_blank" rel="noopener noreferrer" class="inline-flex h-9 items-center gap-2 rounded-full bg-always-white/10 pl-1 pr-3 text-sm text-white/85 transition hover:bg-[#1877f2] hover:text-white" [attr.aria-label]="'Follow Zebron on Facebook (opens Facebook)' | t">
              <span class="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1877f2] text-white"><svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.1v3h2.5V21h2.9z"/></svg></span>
              Facebook
            </a>
          </div>
          <!-- Visitors on computers: light or dark mode (phones and tablets: bottom bar, More → Mode).
               On the left, clear of the Ask for help button. -->
          @if (showMode()) {
            <app-appearance-button class="mt-4 hidden lg:block" />
          }
          @if (assistant.hidden()) {
            <button type="button" class="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-sm text-white/80 transition hover:text-white" (click)="assistant.show()">
              <span class="material-icons text-base" aria-hidden="true">support_agent</span>{{ 'Show Ask for help' | t }}
            </button>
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
              {{ 'Explore' | t }}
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
                  {{ 'All Zebron apps' | t }}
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
                  {{ 'About Zebron' | t }}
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
                  {{ 'Job Board' | t }}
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
                  {{ 'Market' | t }}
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
                  {{ 'Donate' | t }}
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
              {{ 'Legal' | t }}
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
                  {{ 'Privacy Policy' | t }}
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
                  {{ 'Terms of Use' | t }}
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
                  {{ 'Community Standards' | t }}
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
                  {{ 'Accessibility' | t }}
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
                  {{ 'FAQ' | t }}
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
            {{ '© {0} Zebron. All rights reserved.' | t: [currentYear] }}
            <!-- Country of the visitor's IP address (src/server/ip-country.ts): DB-IP Lite, CC BY 4.0. -->
            <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" class="hover:text-white">{{ 'IP Geolocation by DB-IP' | t }}</a>
          </p>

          <a
            routerLink="/"
            class="text-xs
                   font-medium
                   text-white/60
                   transition
                   hover:text-white"
          >
            {{ 'Rondpoint Inc' | t }}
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
  protected readonly assistant = inject(AssistantVisibilityService);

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
