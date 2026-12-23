import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { doc, getDoc } from 'firebase/firestore';

import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { firestore } from '../../../../core/services/firebase-config';

/**
 * Admin → Employees (/admin/employees): opens the employee list of the
 * organization Zebron hires into (platformConfig/employer, set with
 * scripts/set-zebron-employer.mjs). Other organizations' lists open from
 * Admin → Organizations → Employees.
 */
@Component({
  selector: 'app-employees-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-3xl px-4 py-8 text-sm text-slate-700 dark:text-slate-200">
      @switch (state()) {
        @case ('opening') {
          <p role="status">{{ 'Loading…' | t }}</p>
        }
        @case ('missing') {
          <p>{{ "Zebron's own organization isn't set up yet, so there is no employee list for Zebron's hires." | t }}</p>
        }
        @default {
          <p role="alert">{{ 'The employees could not be loaded. Try again.' | t }}</p>
        }
      }
      @if (state() !== 'opening') {
        <a routerLink="/admin/organizations" class="mt-3 inline-block font-semibold text-brand hover:underline">{{ 'Open Organizations to see an organization\\u0027s employees' | t }}</a>
      }
    </div>
  `,
})
export class EmployeesAdminComponent implements OnInit {
  private readonly router = inject(Router);
  protected readonly state = signal<'opening' | 'missing' | 'error'>('opening');

  async ngOnInit(): Promise<void> {
    try {
      const organizationId: unknown = (await getDoc(doc(firestore, 'platformConfig', 'employer'))).get('organizationId');
      if (typeof organizationId !== 'string' || !organizationId) {
        this.state.set('missing');
        return;
      }
      await this.router.navigate(['/companies', organizationId, 'employees'], { replaceUrl: true });
    } catch {
      this.state.set('error');
    }
  }
}
