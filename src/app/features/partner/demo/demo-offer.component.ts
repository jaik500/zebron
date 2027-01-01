import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { DemoStatus, demoAction, isDemoOrganization } from '../../../core/demo/demo-space';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** "Would you like to see an example first?": for administrators, where there is nothing yet. */
@Component({
  selector: 'app-demo-offer',
  imports: [MatIconModule, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shown(); as demo) {
      <aside class="mx-auto my-4 flex max-w-xl flex-wrap items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left text-sm text-amber-950" data-testid="demo-offer">
        <mat-icon aria-hidden="true" class="shrink-0">lightbulb</mat-icon>
        <p class="m-0 min-w-0 flex-1"><span class="font-semibold">{{ 'Would you like to see an example first?' | t }}</span><br />{{ 'A free demo with invented data, apart from yours.' | t }}</p>
        @if (demo.status === 'on') {
          <!-- A full page load: the role in the demo must be read first. -->
          <a class="rounded-lg bg-amber-900 px-3 py-2 font-semibold text-white" [href]="'/partner/org/' + demo.demoId + '/dashboard'">{{ 'Open the demo' | t }}</a>
        } @else {
          <a class="rounded-lg bg-amber-900 px-3 py-2 font-semibold text-white" [routerLink]="['/partner/org', organizationId(), 'settings']" [queryParams]="{ section: 'demo' }">{{ 'See an example' | t }}</a>
        }
      </aside>
    }
  `,
})
export class DemoOfferComponent {
  readonly organizationId = input.required<string>();
  private readonly demo = signal<DemoStatus | null>(null);
  protected readonly shown = computed(() => (this.demo()?.available ? this.demo() : null));

  constructor() {
    effect(() => {
      const organizationId = this.organizationId();
      if (!organizationId || isDemoOrganization(organizationId)) return;
      demoAction({ op: 'status', organizationId }).then((demo) => this.demo.set(demo)).catch(() => undefined);
    });
  }
}
