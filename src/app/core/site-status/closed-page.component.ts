import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../i18n/translate.pipe';
import { FeatureConfigService } from '../services/feature-config.service';
import { Blocked } from './site-status';

/** Shown in place of a page that maintenance mode or an application's switch closes. */
@Component({
  selector: 'app-closed-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <section class="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center px-4 py-24 text-center" role="status" data-testid="closed-page">
      <span class="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-800">
        <mat-icon class="!h-8 !w-8 !text-[32px] !leading-none" aria-hidden="true">construction</mat-icon>
      </span>
      @if (blocked().reason === 'platform') {
        <h1 class="mt-5 text-2xl font-semibold text-navy dark:text-slate-100">{{ 'Zebron is under maintenance' | t }}</h1>
        <p class="mt-3 whitespace-pre-line text-base text-slate-600 dark:text-slate-300">{{ message() || ('Zebron is temporarily unavailable while scheduled maintenance is being performed.' | t) | t }}</p>
        <div class="mt-6 flex flex-wrap justify-center gap-4 text-sm font-semibold text-brand">
          <a routerLink="/support" class="hover:underline">{{ 'Help & Support' | t }}</a>
          <a routerLink="/login" class="hover:underline">{{ 'Administrator sign in' | t }}</a>
        </div>
      } @else {
        <h1 class="mt-5 text-2xl font-semibold text-navy dark:text-slate-100">{{ name() | t }}</h1>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-300">
          {{ (blocked().reason === 'maintenance'
            ? 'This part of Zebron is under maintenance. Please try again later.'
            : 'This part of Zebron is not available at the moment.') | t }}
        </p>
        <a routerLink="/" class="mt-6 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark">{{ 'Return Home' | t }}</a>
      }
    </section>
  `,
})
export class ClosedPageComponent {
  private readonly features = inject(FeatureConfigService);
  readonly blocked = input.required<Blocked>();
  readonly message = input('');
  protected readonly name = computed(() => this.features.get(this.blocked().application ?? '')?.name ?? 'Unavailable');
}
