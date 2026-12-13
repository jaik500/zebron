import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { standardsText } from './community-standards.content';

/**
 * /community/standards: the RondConnect Community Standards, in English or
 * French. Public (no sign-in), so people can read them before accepting
 * them on "Before you continue".
 */
@Component({
  selector: 'app-community-standards',
  imports: [RouterLink, MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-gray-50 pt-16">
      <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="mx-auto flex max-w-4xl items-center gap-1 px-4 py-2.5 text-sm sm:px-6">
          <a routerLink="/community" class="text-white/80 hover:text-white hover:underline">{{ 'RondConnect' | t }}</a>
          <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-base !leading-none text-white/60">chevron_right</mat-icon>
          <span class="font-semibold" aria-current="page">{{ 'Community Standards' | t }}</span>
        </div>
      </header>

      <article class="mx-auto max-w-4xl px-3 py-4 sm:px-6 sm:py-6">
        <div class="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
          <div class="flex items-start gap-3">
            <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E5F4F4]">
              <mat-icon aria-hidden="true" class="!text-[#007979]">diversity_3</mat-icon>
            </div>
            <div class="min-w-0">
              <h1 class="text-xl font-bold leading-tight tracking-tight text-[#032D42] sm:text-2xl">{{ text().title }}</h1>
              <p class="mt-0.5 text-xs text-gray-500">{{ text().status }}</p>
            </div>
          </div>

          <p class="mt-4 text-sm leading-6 text-[#032D42]">
            {{ text().summary }}
            <a routerLink="/terms" class="font-semibold text-[#007979] hover:underline">{{ 'Terms of Use' | t }}</a>
          </p>

          <div class="mt-5 space-y-5 text-sm leading-6 text-gray-700">
            @for (section of text().sections; track section.title) {
              <section>
                <h2 class="text-[15px] font-semibold text-[#032D42]">{{ section.title }}</h2>
                @for (paragraph of section.intro ?? []; track $index) {
                  <p class="mt-1">{{ paragraph }}</p>
                }
                @if (section.items?.length) {
                  <ul class="mt-1 list-disc space-y-0.5 pl-5">
                    @for (item of section.items; track $index) {
                      <li>{{ item }}</li>
                    }
                  </ul>
                }
                @for (paragraph of section.outro ?? []; track $index) {
                  <p class="mt-1">{{ paragraph }}</p>
                }
                @if (section.rows?.length) {
                  <dl class="mt-2 divide-y divide-[#E3EEEF] rounded-xl border border-[#D6E6E7]">
                    @for (row of section.rows; track row[0]) {
                      <div class="grid gap-x-4 px-3 py-2 sm:grid-cols-[11rem_1fr]">
                        <dt class="font-semibold text-[#032D42]">{{ row[0] }}</dt>
                        <dd>{{ row[1] }}</dd>
                      </div>
                    }
                  </dl>
                }
              </section>
            }
          </div>

          <p class="mt-6 border-t border-gray-100 pt-4 text-xs text-gray-500">
            {{ 'Questions about these standards?' | t }}
            <a routerLink="/contact" class="font-semibold text-[#007979] hover:underline">{{ 'Contact Zebron' | t }}</a>
          </p>
        </div>
      </article>
    </main>
  `,
})
export class CommunityStandardsComponent {
  private readonly i18n = inject(I18nService);
  protected readonly text = computed(() => standardsText(this.i18n.language()));
}
