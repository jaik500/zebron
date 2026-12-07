import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** Shown once the page has scrolled this many screens down. */
export const BACK_TO_TOP_SCREENS = 1.5;

/**
 * "Back to top": a round button that appears on any page once it has
 * scrolled well down (long lists: people, jobs, resources, the feed…) and
 * takes the reader back to the top. Placed once in the app shell (app.ts),
 * so every page has it; it sits above the Help button and above the phone
 * bottom bar (--zb-app-nav-offset). Smooth unless the person asked for
 * reduced motion.
 */
@Component({
  selector: 'app-back-to-top',
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shown()) {
      <button
        type="button"
        (click)="toTop()"
        [attr.aria-label]="'Back to top' | t"
        [title]="'Back to top' | t"
        class="fixed bottom-[calc(5.25rem+var(--zb-app-nav-offset,0px))] right-5 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#B8D1D3] bg-white text-[#007979] shadow-lg transition hover:bg-[#E5F4F4] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#007979]/40 motion-reduce:transition-none"
      >
        <mat-icon aria-hidden="true" class="!m-0">arrow_upward</mat-icon>
      </button>
    }
  `,
})
export class BackToTopComponent {
  protected readonly shown = signal(false);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    let frame = 0;
    const check = (): void => {
      frame = 0;
      this.shown.set(window.scrollY > window.innerHeight * BACK_TO_TOP_SCREENS);
    };
    const onScroll = (): void => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    });
  }

  protected toTop(): void {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }
}
