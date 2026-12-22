import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { POLICY_DEFINITIONS, PolicyDefinition, PolicyId, PolicyState, VERSION_PATTERN, compareVersions, nextVersion } from '../../../../core/policies/policies';
import { PolicyService, PolicyVersion } from '../../../../core/policies/policy.service';

interface PolicyRow {
  policy: PolicyDefinition;
  state: PolicyState | null;
  versions: PolicyVersion[];
}

interface PublishForm {
  material: boolean;
  version: string;
  summary: string;
  url: string;
}

/**
 * Control Center → Policies (ZEB-GOV-POL-001 sections 5 and 7): publish a
 * version of the Terms of Use, the Privacy Policy or the RondConnect
 * Community Standards. A material version must be accepted again by
 * everyone; a minor one is only recorded. Versions are never edited.
 */
@Component({
  selector: 'app-policies-admin',
  imports: [DatePipe, FormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mt-16 min-h-screen bg-gray-50">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-4 text-sm sm:px-6 min-h-8 py-1">
          <a routerLink="/admin" class="text-white/80 hover:text-white hover:underline">Admin</a>
          <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base text-white/60">chevron_right</mat-icon>
          <h1 class="sr-only">Policies</h1>
        </div>
      </header>

      <main class="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
        <p class="text-sm leading-6 text-[#475D66]">
          Publish a version when a policy's text changes on its page. A <strong>material</strong> change (new obligations, a new
          use of data, new enforcement powers, fees or eligibility) asks everyone to accept the new version before they continue;
          a <strong>minor</strong> one (wording, corrections) is only recorded. Published versions cannot be edited. See
          ZEB-GOV-POL-001.
        </p>

        @if (error()) {
          <p role="alert" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{{ error() }}</p>
        }

        @if (loading()) {
          <p class="text-sm text-[#475D66]" role="status">Loading…</p>
        }

        @for (row of rows(); track row.policy.id) {
          <section class="rounded-2xl border border-[#D6E6E7] bg-white p-4 sm:p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="text-lg font-semibold text-[#032D42]">{{ row.policy.title }}</h2>
                <p class="text-sm text-[#475D66]">
                  {{ row.policy.scope === 'platform' ? 'All of Zebron: accepted at sign-up' : 'RondConnect: accepted when people first open it' }}
                  · <a [href]="row.policy.url" target="_blank" rel="noopener" class="font-semibold text-[#007979] hover:underline">{{ row.policy.url }}</a>
                </p>
              </div>
              <div class="text-right text-sm">
                <p class="text-[#032D42]">Current: <strong>{{ row.state?.currentVersion ?? 'none' }}</strong></p>
                <p [class]="row.state?.requiredVersion ? 'text-[#007979]' : 'text-[#6B7D84]'">
                  @if (row.state?.requiredVersion) {
                    Required from everyone: <strong>{{ row.state?.requiredVersion }}</strong>
                  } @else {
                    Not required yet
                  }
                </p>
              </div>
            </div>

            @if (!row.policy.published) {
              <p class="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                Its page is not on Zebron yet (the text is a draft for the lawyer's review), so it cannot be published here.
              </p>
            } @else {
              @if (row.state?.currentVersion) {
                <div class="mt-3 flex flex-wrap gap-2">
                  @if (row.state?.requiredVersion !== row.state?.currentVersion) {
                    <button type="button" (click)="setRequired(row, true)" [disabled]="busy() === row.policy.id"
                      class="rounded-lg border border-[#007979] px-3 py-1.5 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4] disabled:opacity-50">
                      Require version {{ row.state?.currentVersion }} from everyone
                    </button>
                  }
                  @if (row.state?.requiredVersion) {
                    <button type="button" (click)="setRequired(row, false)" [disabled]="busy() === row.policy.id"
                      class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                      Stop requiring it
                    </button>
                  }
                </div>
              }

              @if (openForm() === row.policy.id) {
                <form class="mt-4 space-y-3 rounded-xl bg-[#F4F8F8] p-4" (ngSubmit)="publish(row)">
                  <fieldset class="flex flex-wrap gap-4 text-sm text-[#032D42]">
                    <legend class="sr-only">Kind of change</legend>
                    <label class="flex items-center gap-2"><input type="radio" name="material" [value]="true" [(ngModel)]="form.material" (ngModelChange)="suggestVersion(row)" class="accent-[#007979]" /> Material: everyone accepts again</label>
                    <label class="flex items-center gap-2"><input type="radio" name="material" [value]="false" [(ngModel)]="form.material" (ngModelChange)="suggestVersion(row)" class="accent-[#007979]" [disabled]="!row.state?.currentVersion" /> Minor: recorded only</label>
                  </fieldset>
                  <div class="grid gap-3 sm:grid-cols-[8rem_1fr]">
                    <label class="text-sm font-semibold text-[#032D42]">Version
                      <input name="version" [(ngModel)]="form.version" required class="mt-1 block w-full rounded-lg border border-[#B8D1D3] px-3 py-2 font-normal" />
                    </label>
                    <label class="text-sm font-semibold text-[#032D42]">Page with this text
                      <input name="url" [(ngModel)]="form.url" required class="mt-1 block w-full rounded-lg border border-[#B8D1D3] px-3 py-2 font-normal" />
                    </label>
                  </div>
                  <label class="block text-sm font-semibold text-[#032D42]">What changed (shown to people asked to accept again)
                    <textarea name="summary" [(ngModel)]="form.summary" rows="3" maxlength="2000" class="mt-1 block w-full rounded-lg border border-[#B8D1D3] px-3 py-2 font-normal"></textarea>
                  </label>
                  <div class="flex justify-end gap-2">
                    <button type="button" (click)="openForm.set(null)" class="rounded-lg px-3 py-2 text-sm font-semibold text-[#475D66] hover:bg-white">Cancel</button>
                    <button type="submit" [disabled]="busy() === row.policy.id"
                      class="rounded-lg bg-[#007979] px-4 py-2 text-sm font-semibold text-white hover:bg-[#006666] disabled:opacity-50">Publish version {{ form.version }}</button>
                  </div>
                </form>
              } @else {
                <button type="button" (click)="startForm(row)" class="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#007979] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#006666]">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon> Publish a version
                </button>
              }
            }

            @if (row.versions.length) {
              <h3 class="mt-4 text-sm font-semibold text-[#032D42]">Versions</h3>
              <ul class="mt-1 divide-y divide-[#E3EEEF] text-sm">
                @for (version of row.versions; track version.version) {
                  <li class="flex flex-wrap gap-x-3 py-1.5">
                    <strong class="w-12 text-[#032D42]">{{ version.version }}</strong>
                    <span [class]="version.material ? 'text-[#007979]' : 'text-[#6B7D84]'">{{ version.material ? 'Material' : 'Minor' }}</span>
                    <span class="text-[#6B7D84]">{{ version.publishedAt | date: 'mediumDate' }}</span>
                    <span class="min-w-0 flex-1 text-[#475D66]">{{ version.summary }}</span>
                  </li>
                }
              </ul>
            }
          </section>
        }
      </main>
    </div>
  `,
})
export class PoliciesAdminComponent implements OnInit {
  private readonly policies = inject(PolicyService);

  protected readonly rows = signal<PolicyRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly busy = signal<PolicyId | null>(null);
  protected readonly openForm = signal<PolicyId | null>(null);
  protected form: PublishForm = { material: true, version: '1.0', summary: '', url: '' };

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.policies.refresh();
      const states = await this.policies.states();
      const rows = await Promise.all(
        POLICY_DEFINITIONS.map(async (policy) => ({
          policy,
          state: states.find((state) => state.id === policy.id) ?? null,
          versions: await this.policies.versions(policy.id).catch(() => []),
        })),
      );
      this.rows.set(rows);
    } catch (error) {
      console.error('Policies could not be loaded:', error);
      this.error.set('The policies could not be loaded. Check that the Firestore rules are deployed.');
    } finally {
      this.loading.set(false);
    }
  }

  protected startForm(row: PolicyRow): void {
    const current = row.state?.currentVersion ?? null;
    this.form = { material: true, version: nextVersion(current, true), summary: current ? '' : 'First version.', url: row.policy.url };
    this.openForm.set(row.policy.id);
  }

  protected suggestVersion(row: PolicyRow): void {
    this.form.version = nextVersion(row.state?.currentVersion ?? null, this.form.material);
  }

  protected async publish(row: PolicyRow): Promise<void> {
    this.error.set('');
    const version = this.form.version.trim();
    const current = row.state?.currentVersion;
    if (!VERSION_PATTERN.test(version)) {
      this.error.set('A version is two numbers, for example 1.0 or 2.3.');
      return;
    }
    if (current && compareVersions(version, current) <= 0) {
      this.error.set(`The new version must be later than ${current}.`);
      return;
    }
    const url = this.form.url.trim();
    if (!/^\/[^/]/.test(url)) {
      this.error.set('The page must be on Zebron, for example /terms.');
      return;
    }
    if (this.form.material && !confirm(`Publish ${row.policy.title} ${version} as a material change? Everyone will be asked to accept it before they continue.`)) {
      return;
    }
    this.busy.set(row.policy.id);
    try {
      await this.policies.publish(row.policy.id, { version, material: this.form.material, summary: this.form.summary, url });
      this.openForm.set(null);
      await this.load();
    } catch (error) {
      console.error('Publishing failed:', error);
      this.error.set(error instanceof Error && error.message ? error.message : 'The version could not be published.');
    } finally {
      this.busy.set(null);
    }
  }

  protected async setRequired(row: PolicyRow, required: boolean): Promise<void> {
    const current = row.state?.currentVersion;
    if (!current) return;
    const question = required
      ? `Require ${row.policy.title} ${current} from everyone? People who have not accepted it are asked before they continue.`
      : `Stop requiring ${row.policy.title}? Nobody is asked to accept it until you require it again.`;
    if (!confirm(question)) return;
    this.busy.set(row.policy.id);
    this.error.set('');
    try {
      await this.policies.setRequired(row.policy.id, required);
      await this.load();
    } catch (error) {
      console.error('Changing the requirement failed:', error);
      this.error.set('The change could not be saved.');
    } finally {
      this.busy.set(null);
    }
  }
}
