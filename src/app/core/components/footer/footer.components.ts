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
import { SiteStatusService } from '../../site-status/site-status.service';

/**
 * Site footer.
 *
 * - Computers (lg): four columns (brand, Explore, Help & support, Legal).
 * - Tablets (md): the brand on one row, the three link columns under it.
 * - Phones in a browser: a compact footer (logo and Donate, the links in two
 *   wrapped lines, copyright and email on one line).
 * - Phones in the installed app: one line (copyright, Privacy, Terms, Help);
 *   the menu and the bottom navigation bar cover the rest.
 */
@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, AppearanceButtonComponent, TranslatePipe],

  styles: `
    .zb-footer-link { font-size: 0.875rem; color: rgb(255 255 255 / 0.75); border-radius: 4px; transition: color 0.15s; }
    .zb-footer-link:hover { color: #fff; }
    .zb-footer-link:focus-visible { outline: 2px solid rgb(255 255 255 / 0.8); outline-offset: 2px; }
  `,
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
            @if (siteStatus.pricesPublished()) {
              <a routerLink="/pricing" class="hover:text-white">{{ 'Zebron prices' | t }}</a><span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            }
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
           COMPUTERS (lg): four columns, brand | Explore | Help & community | Legal.
           TABLETS (md): the brand on one row, the three link columns under it.
           ===================================================== -->
      <div class="mx-auto hidden max-w-7xl px-6 py-8 md:block lg:px-8">
        <div class="grid gap-x-8 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
          <!-- Brand, contact and settings -->
          <div class="flex flex-wrap items-start justify-between gap-4 md:col-span-3 lg:col-span-1 lg:block">
            <div>
              <a routerLink="/" [attr.aria-label]="'Zebron home' | t" class="zb-footer-link inline-flex items-center gap-2 !text-white">
                <img src="/zebron-favicon.svg" alt="" class="h-8 w-8" />
                <span class="text-lg font-bold tracking-tight">Zebron</span>
              </a>
              <p class="mt-2 max-w-xs text-sm leading-6 text-white/70">
                {{ 'Discover resources, organizations, training, and opportunities.' | t }}
              </p>
              <a class="zb-footer-link mt-1 inline-block" href="mailto:support@inbound.zebron.org">contact&#64;zebron.org</a>
            </div>
            <div class="flex flex-wrap items-center gap-2 lg:mt-3">
              <a [href]="social.facebook" target="_blank" rel="noopener noreferrer" class="inline-flex h-9 items-center gap-2 rounded-full bg-always-white/10 pl-1 pr-3 text-sm text-white/85 transition hover:bg-[#1877f2] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70" [attr.aria-label]="'Follow Zebron on Facebook (opens Facebook)' | t">
                <span class="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1877f2] text-white"><svg viewBox="0 0 24 24" class="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.1v3h2.5V21h2.9z"/></svg></span>
                Facebook
              </a>
              <!-- Visitors on computers: light or dark mode (phones and tablets: bottom bar, More → Mode). -->
              @if (showMode()) {
                <app-appearance-button class="hidden lg:block" />
              }
              @if (assistant.hidden()) {
                <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 px-3 text-sm text-white/80 transition hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70" (click)="assistant.show()">
                  <span class="material-icons text-base" aria-hidden="true">support_agent</span>{{ 'Show Ask for help' | t }}
                </button>
              }
            </div>
          </div>

          <nav [attr.aria-labelledby]="'zb-footer-explore'">
            <h2 id="zb-footer-explore" class="text-sm font-semibold text-white">{{ 'Explore' | t }}</h2>
            <ul class="mt-3 space-y-2">
              <li><a routerLink="/apps" class="zb-footer-link">{{ 'All Zebron apps' | t }}</a></li>
              @if (siteStatus.pricesPublished()) {
                <li><a routerLink="/pricing" class="zb-footer-link">{{ 'Zebron prices' | t }}</a></li>
              }
              <li><a routerLink="/about" class="zb-footer-link">{{ 'About Zebron' | t }}</a></li>
              <li><a routerLink="/jobs" class="zb-footer-link">{{ 'Job Board' | t }}</a></li>
              <li><a routerLink="/community" class="zb-footer-link">RondConnect</a></li>
              <li><a routerLink="/services" class="zb-footer-link">Services</a></li>
              <li><a routerLink="/market" class="zb-footer-link">{{ 'Market' | t }}</a></li>
            </ul>
          </nav>

          <nav [attr.aria-labelledby]="'zb-footer-help'">
            <h2 id="zb-footer-help" class="text-sm font-semibold text-white">{{ 'Help & support' | t }}</h2>
            <ul class="mt-3 space-y-2">
              <li><a routerLink="/faq" class="zb-footer-link">{{ 'FAQ' | t }}</a></li>
              <li><a routerLink="/support" class="zb-footer-link">{{ 'Help & Support' | t }}</a></li>
              <li><a routerLink="/contact" class="zb-footer-link">{{ 'Message Us' | t }}</a></li>
              <li><a routerLink="/donate" class="zb-footer-link !font-medium !text-[#7ED6D1] hover:!text-white">{{ 'Donate' | t }}</a></li>
            </ul>
          </nav>

          <nav [attr.aria-labelledby]="'zb-footer-legal'">
            <h2 id="zb-footer-legal" class="text-sm font-semibold text-white">{{ 'Legal' | t }}</h2>
            <ul class="mt-3 space-y-2">
              <li><a routerLink="/privacy" class="zb-footer-link">{{ 'Privacy Policy' | t }}</a></li>
              <li><a routerLink="/terms" class="zb-footer-link">{{ 'Terms of Use' | t }}</a></li>
              <li><a routerLink="/community/standards" class="zb-footer-link">{{ 'Community Standards' | t }}</a></li>
              <li><a routerLink="/accessibility" class="zb-footer-link">{{ 'Accessibility' | t }}</a></li>
            </ul>
          </nav>
        </div>

        <!-- Bottom line -->
        <div class="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-white/60">
          <p>
            {{ '© {0} Zebron. All rights reserved.' | t: [currentYear] }}
            <!-- Country of the visitor's IP address (src/server/ip-country.ts): DB-IP Lite, CC BY 4.0. -->
            <span class="mx-1.5 text-white/30" aria-hidden="true">·</span>
            <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" class="hover:text-white">{{ 'IP Geolocation by DB-IP' | t }}</a>
          </p>
          <a routerLink="/" class="font-medium transition hover:text-white">{{ 'Rondpoint Inc' | t }}</a>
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
  /** The Prices link shows once prices are published (Admin → Prices). */
  protected readonly siteStatus = inject(SiteStatusService);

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
