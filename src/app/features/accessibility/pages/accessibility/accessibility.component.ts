import {
  Component,
  DOCUMENT,
  inject,
} from '@angular/core';

import {
  Meta,
  Title,
} from '@angular/platform-browser';

import {
  RouterLink,
} from '@angular/router';

import {
  MatIconModule,
} from '@angular/material/icon';
import { PageBarComponent } from '../../../../shared/components/page-bar/page-bar.component';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';


@Component({
  selector: 'app-accessibility',
  // Below the fixed global header, like every page (mt-16).
  host: { class: 'block mt-16' },

  standalone: true,

  imports: [PageBarComponent, 
    RouterLink,
    MatIconModule, TranslatePipe,
  ],

  template: `

     <app-page-bar icon="accessibility_new" [title]="'Accessibility' | t"
      [text]="'Zebron is committed to making its platform useful and accessible to as many people as possible.' | t" />


    <main class="bg-gray-50">

      <div
        class="mx-auto max-w-4xl px-5 py-6
               sm:px-6 sm:py-6 lg:px-8"
      >

        <div
          class="rounded-2xl border border-gray-200 bg-white
                 p-6 shadow-sm sm:p-10"
        >

          <div
            class="space-y-9 text-sm leading-7 text-gray-600
                   sm:text-base"
          >

            <section>

              <h2 class="text-xl font-bold text-navy">
                {{ 'Our commitment' | t }}
              </h2>

              <p class="mt-3">
                {{ 'We aim to design and maintain Zebron so that people with different abilities can navigate, understand, and use the platform.' | t }}
              </p>

            </section>


            <section>

              <h2 class="text-xl font-bold text-navy">
                {{ 'Accessible design' | t }}
              </h2>

              <p class="mt-3">
                {{ 'Zebron uses responsive layouts, semantic structure, descriptive labels, keyboard-friendly controls, readable content, and visual contrast to support a broad range of users.' | t }}
              </p>

            </section>


            <section>

              <h2 class="text-xl font-bold text-navy">
                {{ 'Continuing improvement' | t }}
              </h2>

              <p class="mt-3">
                {{ 'Accessibility is an ongoing process. As Zebron develops, we will continue identifying and addressing opportunities to improve the accessibility and usability of the platform.' | t }}
              </p>

            </section>


            <section>

              <h2 class="text-xl font-bold text-navy">
                {{ 'Report an accessibility issue' | t }}
              </h2>

              <p class="mt-3">
                {{ 'If you encounter an accessibility barrier or have a suggestion for improving the experience, please contact us and describe the issue, including the page where it occurred when possible.' | t }}
              </p>


              <a
                routerLink="/contact"
                class="mt-4 inline-flex items-center gap-2
                       rounded-lg bg-brand px-4 py-2.5
                       text-sm font-semibold text-white
                       hover:bg-brand-dark"
              >

                {{ 'Contact Zebron' | t }}

                <mat-icon
                  aria-hidden="true"
                  class="!m-0 !h-5 !w-5 !text-[18px]"
                >
                  arrow_forward
                </mat-icon>

              </a>

            </section>

          </div>

        </div>

      </div>

    </main>

  `,

  styles: [],
})
export class AccessibilityComponent {

  private readonly title = inject(Title);

  private readonly meta = inject(Meta);

  private readonly document = inject(DOCUMENT);


  constructor() {

    this.updateSeoMetadata();

  }


  private updateSeoMetadata(): void {

    const pageTitle =
      'Accessibility | Zebron';

    const description =
      'Learn about Zebron accessibility and how to report accessibility barriers or usability issues.';

    const canonicalUrl =
      'https://zebron.org/accessibility';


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

    const existing =
      this.document.querySelector<HTMLLinkElement>(
        'link[rel="canonical"]',
      );


    if (existing) {

      existing.setAttribute(
        'href',
        url,
      );

      return;

    }


    const link =
      this.document.createElement('link');

    link.setAttribute(
      'rel',
      'canonical',
    );

    link.setAttribute(
      'href',
      url,
    );

    this.document.head.appendChild(link);

  }

}