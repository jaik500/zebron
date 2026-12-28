import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { WorkStore } from './work.store';

/** /partner/org/:organizationId/work: the frame of My work, with its tabs (ZEB-PLT-ARC-009, phase 1). */
@Component({
  selector: 'app-work-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageBarComponent, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe],
  providers: [WorkStore],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24">
      <app-page-bar icon="task_alt" [title]="'My work' | t" [text]="'My work' | t" [back]="'/partner/org/' + store.organizationId() + '/dashboard'" />
      <main class="mx-auto w-full max-w-4xl px-3 py-3 sm:px-6">
        <nav class="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]" [attr.aria-label]="'My work' | t">
          @for (tab of tabs; track tab.path) {
            @if (tab.path !== 'team' || store.page()?.manager || store.page()?.lead) {
              <a [routerLink]="tab.path ? [base(), tab.path] : [base()]" routerLinkActive="!border-brand !text-brand" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page" [attr.data-testid]="'work-tab-' + (tab.path || 'today')"
                class="shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-slate-600 hover:text-brand">{{ tab.label | t }}</a>
            }
          }
        </nav>
        <router-outlet />
      </main>
    </div>
  `,
})
export class WorkShellComponent {
  protected readonly store = inject(WorkStore);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly tabs = [{ path: '', label: 'Today' }, { path: 'team', label: 'My team' }, { path: 'me', label: 'My profile' }];

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      const id = this.params()?.get('organizationId');
      if (id) untracked(() => this.store.open(id));
    });
  }

  protected base(): string {
    return `/partner/org/${this.store.organizationId()}/work`;
  }
}
