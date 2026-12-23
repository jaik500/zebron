import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';

/**
 * /t/:orgKey/:tag, the address in a tag's QR code: opens the item in the
 * organization's register, after signing in if needed. Nothing about the
 * item or the organization is shown here.
 */
@Component({
  selector: 'app-tag-link',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `<main class="mt-16 grid min-h-[50vh] place-items-center p-6 text-sm text-slate-600" aria-live="polite">{{ 'Opening the item…' | t }}</main>`,
})
export class TagLinkComponent {
  constructor() {
    const auth = inject(AuthService);
    const router = inject(Router);
    const params = inject(ActivatedRoute).snapshot.paramMap;
    const organizationId = params.get('orgKey') ?? '';
    const tag = params.get('tag') ?? '';
    // The server renders only the line above; the browser knows who is signed in.
    if (typeof window === 'undefined') return;
    const waiting = effect(() => {
      if (auth.isLoading()) return;
      waiting.destroy();
      if (!auth.firebaseUser()) {
        void router.navigate(['/login'], { queryParams: { returnUrl: `/t/${encodeURIComponent(organizationId)}/${encodeURIComponent(tag)}` }, replaceUrl: true });
      } else {
        void router.navigate(['/partner/org', organizationId, 'inventory', 'scan'], { queryParams: { tag }, replaceUrl: true });
      }
    });
  }
}
