import { Component, DOCUMENT, inject } from '@angular/core';

import { Meta, Title } from '@angular/platform-browser';

import { RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-privacy',

  standalone: true,

  imports: [RouterLink, MatIconModule, TranslatePipe],

  template: `
<!-- =========================================================
         CONTENT
         ========================================================= -->

    <main class="min-h-screen bg-gray-50 pt-16">
      <div
        class="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-5 lg:px-8"
      >
        <div
          class="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft"
            >
              <mat-icon aria-hidden="true" class="!text-brand"> privacy_tip </mat-icon>
            </div>

            <div class="min-w-0">
              <h1 class="text-xl font-bold leading-tight tracking-tight text-navy sm:text-2xl">
                {{ 'Privacy Policy' | t }}
              </h1>

              <p class="text-xs text-gray-500">{{ 'Legal · Last updated: December 22, 2026' | t }}</p>
            </div>
          </div>

          <div
            class="mt-4 grid gap-x-8 gap-y-4 text-sm leading-6 text-gray-600 md:grid-cols-2"
          >
            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '1. Overview' | t }}</h2>

              <p class="mt-1">
                {{ 'Zebron is committed to respecting your privacy. This Privacy Policy explains the types of information that may be collected when you use the Zebron platform and how that information may be used.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '2. Information You Provide' | t }}</h2>

              <p class="mt-1">
                {{ 'Depending on how you use Zebron, you may provide information such as your name, email address, account information, organization information, resource submissions, job information, or messages submitted through contact forms.' | t }}
              </p>

              <p class="mt-2">
                {{ 'Your account also keeps your Zebron country (United States or Cameroon), which decides the jobs and blog posts you see. It is set when you sign up and changes when you pick another country in the header menu.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '3. Information Collected Automatically' | t }}</h2>

              <p class="mt-1">
                {{ 'Zebron may collect technical information associated with your use of the platform, such as browser, device, network, and usage information. This information may be used to operate, secure, maintain, and improve the platform.' | t }}
              </p>

              <p class="mt-2">
                {{ 'When you open a page, Zebron looks up which country your IP address belongs to, to show the jobs and blog posts for your country. The lookup happens on our server with a country list we keep ourselves; your IP address is not stored or sent anywhere for it. The list is' | t }}
                <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer" class="text-brand underline">{{ 'IP Geolocation by DB-IP' | t }}</a>
                {{ '(licensed under' | t }}
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" class="text-brand underline">{{ 'CC BY 4.0' | t }}</a>).
              </p>

              <p class="mt-2">
                {{ 'To understand how Zebron is used and how fast it is, Zebron counts visits itself, without cookies, advertising trackers or Google Analytics. Your browser keeps only the date of its last visit on your device and sends anonymous counts: whether it is a new visit, the type of device, the pages opened (such as which job or course), where the visit came from reduced to a channel name (such as a search engine or WhatsApp, never the address or your search words) and the kind of page it started on, whether you were signed in (without saying who you are) and how fast the page loaded. No account, name, identifier or IP address is sent with them or stored; the IP address is only used to find the country, as above. Nothing is counted when your browser has Do Not Track or Global Privacy Control turned on.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '4. How Information Is Used' | t }}</h2>

              <p class="mt-1">
                {{ 'Information may be used to provide and improve Zebron services, operate user accounts, process submissions, communicate with users, respond to inquiries, maintain security, and understand how the platform is being used.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '5. Third-Party Services' | t }}</h2>

              <p class="mt-1">
                {{ 'Zebron may rely on third-party services to provide functionality such as authentication, data storage, hosting, communications, and analytics. Those services may process information according to their own privacy policies and terms.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '6. External Websites' | t }}</h2>

              <p class="mt-1">
                {{ 'Zebron contains links to websites operated by third parties. Zebron does not control those websites and their privacy practices may differ from ours. Users should review the privacy policies of external websites they visit.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '7. Data Security' | t }}</h2>

              <p class="mt-1">
                {{ 'We take reasonable measures designed to protect information used by the platform. However, no internet-based service can guarantee absolute security.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '8. Your Choices' | t }}</h2>

              <p class="mt-1">
                {{ 'If you have questions about information associated with your use of Zebron or would like to contact us regarding privacy, please use the Zebron contact page.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '9. Changes to This Policy' | t }}</h2>

              <p class="mt-1">
                {{ 'This Privacy Policy may be updated as Zebron evolves. When changes are made, the updated version will be published on this page.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-navy">{{ '10. Contact' | t }}</h2>

              <p class="mt-1">
                {{ 'Questions about this Privacy Policy can be submitted through our' | t }}
                <a
                  routerLink="/contact"
                  class="font-semibold text-brand
                         hover:underline"
                >
                  {{ 'contact page' | t }} </a
                >.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  `,

  styles: [],
})
export class PrivacyComponent {
  private readonly title = inject(Title);

  private readonly meta = inject(Meta);

  private readonly document = inject(DOCUMENT);

  constructor() {
    this.updateSeoMetadata();
  }

  private updateSeoMetadata(): void {
    const pageTitle = 'Privacy Policy | Zebron';

    const description =
      'Read the Zebron Privacy Policy and learn how information may be collected, used, and protected when using the platform.';

    const canonicalUrl = 'https://zebron.org/privacy';

    this.title.setTitle(pageTitle);

    this.meta.updateTag({
      name: 'description',
      content: description,
    });

    this.meta.updateTag({
      property: 'og:title',
      content: pageTitle,
    });

    this.meta.updateTag({
      property: 'og:description',
      content: description,
    });

    this.meta.updateTag({
      property: 'og:type',
      content: 'website',
    });

    this.meta.updateTag({
      property: 'og:url',
      content: canonicalUrl,
    });

    this.meta.updateTag({
      name: 'twitter:card',
      content: 'summary',
    });

    this.meta.updateTag({
      name: 'twitter:title',
      content: pageTitle,
    });

    this.meta.updateTag({
      name: 'twitter:description',
      content: description,
    });

    this.setCanonical(canonicalUrl);
  }

  private setCanonical(url: string): void {
    const existing = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (existing) {
      existing.setAttribute('href', url);

      return;
    }

    const link = this.document.createElement('link');

    link.setAttribute('rel', 'canonical');

    link.setAttribute('href', url);

    this.document.head.appendChild(link);
  }
}
