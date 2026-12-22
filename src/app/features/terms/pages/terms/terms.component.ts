import { Component, DOCUMENT, inject } from '@angular/core';

import { Meta, Title } from '@angular/platform-browser';

import { RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-terms',

  standalone: true,

  imports: [RouterLink, MatIconModule, TranslatePipe],

  template: `
    <main class="min-h-screen bg-gray-50 pt-16">
      <div
        class="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-5 lg:px-8"
      >
        <div
          class="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E5F4F4]"
            >
              <mat-icon aria-hidden="true" class="!text-[#007979]"> description </mat-icon>
            </div>

            <div class="min-w-0">
              <h1 class="text-xl font-bold leading-tight tracking-tight text-[#032D42] sm:text-2xl">
                {{ 'Terms of Use' | t }}
              </h1>

              <p class="text-xs text-gray-500">{{ 'Legal · Last updated: August 31, 2026' | t }}</p>
            </div>
          </div>

          <div
            class="mt-4 grid gap-x-8 gap-y-4 text-sm leading-6 text-gray-600 md:grid-cols-2"
          >
            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '1. Acceptance of These Terms' | t }}</h2>

              <p class="mt-1">
                {{ 'By accessing or using Zebron, you agree to use the platform responsibly and in accordance with these Terms of Use.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '2. About Zebron' | t }}</h2>

              <p class="mt-1">
                {{ 'Zebron provides a platform for discovering resources, organizations, services, jobs, training, and other opportunities.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '3. Third-Party Information' | t }}</h2>

              <p class="mt-1">
                {{ 'Information displayed on Zebron may be provided by organizations, employers, users, or other third parties. Users should independently verify important information before relying on it.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '4. External Links' | t }}</h2>

              <p class="mt-1">
                {{ 'Zebron may link to external websites. Zebron does not control external websites and is not responsible for their content, policies, or availability.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '5. User Submissions' | t }}</h2>

              <p class="mt-1">
                {{ 'If you submit a resource, organization, opportunity, job, or other information to Zebron, you are responsible for ensuring that the information you provide is accurate and that you have the right to provide it.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '6. Prohibited Use' | t }}</h2>

              <p class="mt-1">
                {{ 'You may not use Zebron to submit misleading, fraudulent, unlawful, abusive, harmful, or intentionally deceptive information.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '7. Accuracy of Information' | t }}</h2>

              <p class="mt-1">
                {{ 'Information can change over time. Users should confirm current eligibility, availability, pricing, requirements, deadlines, and other important details directly with the relevant organization or provider.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '8. Changes to Zebron' | t }}</h2>

              <p class="mt-1">
                {{ 'Zebron may add, modify, suspend, or discontinue features of the platform as it develops.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '9. Changes to These Terms' | t }}</h2>

              <p class="mt-1">
                {{ 'These Terms may be updated from time to time. Updated terms will be published on this page.' | t }}
              </p>
            </section>

            <section>
              <h2 class="text-[15px] font-semibold text-[#032D42]">{{ '10. Contact' | t }}</h2>

              <p class="mt-1">
                {{ 'Questions about these Terms can be submitted through the' | t }}
                <a
                  routerLink="/contact"
                  class="font-semibold text-[#007979]
                         hover:underline"
                >
                  {{ 'Zebron contact page' | t }} </a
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
export class TermsComponent {
  private readonly title = inject(Title);

  private readonly meta = inject(Meta);

  private readonly document = inject(DOCUMENT);

  constructor() {
    this.updateSeoMetadata();
  }

  private updateSeoMetadata(): void {
    const pageTitle = 'Terms of Use | Zebron';

    const description =
      'Read the Zebron Terms of Use governing access to and use of the Zebron resource and opportunity platform.';

    const canonicalUrl = 'https://zebron.org/terms';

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
