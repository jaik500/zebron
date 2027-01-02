import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { ZEBRON_ENVIRONMENT } from '../../../core/environment/environments';

interface EnvironmentLink {
  label: string;
  url: string;
  note: string;
}

/**
 * Links to Zebron's environments (Control Center → Maintenance). Fixed in
 * code, not editable like the quick links: the addresses change only with a
 * release. See docs/ENVIRONMENTS.md.
 */
export const ENVIRONMENT_LINKS: readonly EnvironmentLink[] = [
  { label: 'Live Zebron', url: 'https://zebron.org', note: 'Production, real organizations' },
  { label: 'Live Zebron POS demo', url: 'https://zebron-pos-demo.web.app', note: 'The till of demos on zebron.org' },
  { label: 'Staging Zebron', url: 'https://zebron--zebron-staging.us-east4.hosted.app', note: 'Test data only; builds from master' },
  { label: 'Staging Zebron POS', url: 'https://zebron-pos-staging.web.app', note: 'The till on staging' },
  { label: 'Staging Zebron POS demo', url: 'https://zebron-pos-demo-staging.web.app', note: 'The till of demos on staging' },
  { label: 'Firebase: production', url: 'https://console.firebase.google.com/project/zebron-2b49f/overview', note: 'Project zebron-2b49f' },
  { label: 'Firebase: staging', url: 'https://console.firebase.google.com/project/zebron-staging/overview', note: 'Project zebron-staging' },
];

@Component({
  selector: 'app-admin-environments',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rounded-xl border border-gray-200 bg-white p-4" aria-labelledby="environments-heading">
      <div class="flex flex-wrap items-baseline gap-2">
        <h3 id="environments-heading" class="text-sm font-semibold text-[#032D42]">Environments</h3>
        <span class="text-xs text-gray-500">
          You are on <strong>{{ current }}</strong>.
        </span>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        @for (link of links; track link.url) {
          <a
            class="flex flex-col rounded-lg border border-gray-200 px-3 py-2 text-sm hover:border-[#007979] hover:bg-[#007979]/5"
            [href]="link.url"
            target="_blank"
            rel="noopener noreferrer"
            [title]="link.url"
          >
            <span class="flex items-center gap-1 font-medium text-[#032D42]">
              {{ link.label }}
              <mat-icon class="!h-4 !w-4 !text-base text-gray-400">open_in_new</mat-icon>
            </span>
            <span class="text-xs text-gray-500">{{ link.note }}</span>
          </a>
        }
      </div>
    </section>
  `,
})
export class AdminEnvironmentsComponent {
  protected readonly links = ENVIRONMENT_LINKS;
  protected readonly current = ZEBRON_ENVIRONMENT.name === 'production' ? 'production (live)' : 'staging (test data only)';
}
