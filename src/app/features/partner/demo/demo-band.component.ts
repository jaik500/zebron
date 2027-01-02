import { ChangeDetectionStrategy, Component, computed, effect, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { demoAction, realOrganizationId } from '../../../core/demo/demo-space';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

const SEEN = 'zb-demo-seen';

/**
 * On every page of a demo, in sight while scrolling: nothing here is real, and the way back. On paper,
 * DEMO across every page. Tells the server once a day that the demo is used,
 * so it is not switched off (demoSpaceAction "seen"). Its height (2.25rem) is
 * --zb-demo-band in app.ts: what sticks under the Zebron header adds it.
 */
@Component({
  selector: 'app-demo-band',
  imports: [MatIconModule, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sticky top-14 z-40 mt-16 block print:static' },
  template: `
    <div class="flex h-9 items-center bg-amber-300 text-[#451a03] print:hidden" role="status" data-testid="demo-band">
      <div class="mx-auto flex w-full max-w-7xl items-center gap-2 px-3 text-xs sm:gap-3 sm:px-6 sm:text-sm lg:px-8">
        <mat-icon aria-hidden="true" class="!h-5 !w-5 shrink-0 !text-[20px] max-[359px]:!hidden">lightbulb</mat-icon>
        <p class="m-0 min-w-0 flex-1 truncate font-semibold">{{ 'Demo: nothing here is real.' | t }}</p>
        <a class="shrink-0 font-semibold text-[#451a03] underline underline-offset-2" [routerLink]="['/partner/org', real(), 'dashboard']" data-testid="demo-leave"><span class="max-sm:hidden">{{ 'Go to my organization' | t }}</span><span class="sm:hidden">{{ 'Leave the demo' | t }}</span></a>
      </div>
    </div>
    <div class="pointer-events-none fixed inset-0 z-[2000] hidden items-center justify-center print:flex" aria-hidden="true">
      <span class="-rotate-45 text-[9rem] font-black tracking-widest text-slate-400/40" translate="no">DEMO</span>
    </div>
  `,
})
export class DemoBandComponent {
  readonly organizationId = input.required<string>();
  protected readonly real = computed(() => realOrganizationId(this.organizationId()));

  constructor() {
    effect(() => {
      const id = this.organizationId();
      if (typeof localStorage === 'undefined') return;
      const today = `${id} ${new Date().toISOString().slice(0, 10)}`;
      if (localStorage.getItem(SEEN) === today) return;
      demoAction({ op: 'seen', organizationId: id }).then(() => localStorage.setItem(SEEN, today)).catch(() => undefined);
    });
  }
}
