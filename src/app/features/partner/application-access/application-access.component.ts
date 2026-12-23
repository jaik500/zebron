import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { httpsCallable } from 'firebase/functions';

import { ACCESS_LEVELS, APPLICATION_ACCESS_DEFAULTS, AccessLevel, ApplicationAccess, accessOf, withLevel } from '../../../core/application-access';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ApplicationRegistryService } from '../../../core/services/application-registry.service';
import { firebaseFunctions } from '../../../core/services/firebase-config';
import { PARTNER_ROLE_RANK, PartnerAccessService } from '../../../core/services/partner-access.service';
import { OrganizationContextStore } from '../../organizations/stores/organization-context.store';

const LEVEL_TEXTS: Record<AccessLevel, string> = {
  see: 'See the card',
  open: 'Open the application',
  edit: 'Add and change',
  delete: 'Delete or retire',
};

const ROLES = [
  { rank: 1, label: 'Everyone in the organization' },
  { rank: 2, label: 'Staff and above' },
  { rank: 3, label: 'Managers and above' },
  { rank: 4, label: 'Administrators and the owner' },
  { rank: 5, label: 'Only the owner' },
];

/**
 * Administration → Application access: for each application that supports it,
 * the lowest role that may see, open, edit and delete. The server checks the
 * same limits (updateApplicationAccess) and enforces them.
 */
@Component({
  selector: 'app-application-access',
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border-t border-gray-100 p-5 sm:p-6">
      <p class="text-sm text-gray-600">
        {{ 'Choose who may use each application. You can make access stricter than Zebron’s role rules, not wider. Hiding a card only tidies the screen; the other lines are also refused by the server.' | t }}
      </p>
      <p class="mt-2 text-sm text-gray-600">{{ 'Without “Open the application”, people keep only their own equipment and purchase requests. Without “Add and change”, a manager works as staff do. A sale already made on a till is always accepted, so no sale is lost.' | t }}</p>

      @for (app of applications(); track app.id) {
        <fieldset class="mt-5 rounded-xl border border-gray-200 p-4" [disabled]="saving() !== ''" [attr.data-testid]="'access-' + app.id">
          <legend class="flex items-center gap-2 px-1 font-semibold text-gray-900">
            <mat-icon aria-hidden="true">{{ app.icon }}</mat-icon>{{ app.name | t }}
          </legend>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            @for (level of levels; track level) {
              <label class="block text-sm font-medium text-gray-700">
                {{ texts[level] | t }}
                <select
                  class="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 disabled:bg-gray-100"
                  [disabled]="app.access[level] > ownRank()"
                  [attr.data-testid]="'access-' + app.id + '-' + level"
                  (change)="choose(app.id, app.access, level, $any($event.target).value)"
                >
                  @for (role of roles; track role.rank) {
                    @if (role.rank >= app.defaults[level]) {
                      <option [value]="role.rank" [selected]="role.rank === app.access[level]" [disabled]="role.rank > ownRank()">{{ role.label | t }}</option>
                    }
                  }
                </select>
              </label>
            }
          </div>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="rounded-lg bg-[color:var(--zb-accent,#007979)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              [disabled]="!app.changed"
              (click)="save(app.id, app.access)"
            >
              {{ (saving() === app.id ? 'Saving...' : 'Save') | t }}
            </button>
            @if (app.changed) {
              <button type="button" class="px-2 py-2 text-sm font-semibold text-gray-700" (click)="discard(app.id)">{{ 'Cancel' | t }}</button>
            }
            @if (message()?.id === app.id) {
              <p role="status" class="text-sm" [class.text-red-700]="message()?.failed" [class.text-green-700]="!message()?.failed">{{ message()?.text }}</p>
            }
          </div>
        </fieldset>
      } @empty {
        <p class="mt-4 text-sm text-gray-600">{{ 'None of your applications can be set here yet.' | t }}</p>
      }
    </div>
  `,
})
export class ApplicationAccessComponent {
  readonly organizationId = input.required<string>();

  private readonly store = inject(OrganizationContextStore);
  private readonly access = inject(PartnerAccessService);
  private readonly registry = inject(ApplicationRegistryService);
  private readonly i18n = inject(I18nService);

  protected readonly levels = ACCESS_LEVELS;
  protected readonly texts = LEVEL_TEXTS;
  protected readonly roles = ROLES;
  protected readonly saving = signal('');
  protected readonly message = signal<{ id: string; text: string; failed: boolean } | null>(null);
  private readonly drafts = signal<Record<string, ApplicationAccess>>({});

  protected readonly ownRank = computed(() => (this.access.isPlatformAdmin() ? 5 : PARTNER_ROLE_RANK[this.access.role()]));

  protected readonly applications = computed(() =>
    this.registry
      .getEnabledApplications()
      .filter((app) => APPLICATION_ACCESS_DEFAULTS[app.id] && this.store.hasActiveApplication(app.id))
      .map((app) => {
        const saved = accessOf(app.id, this.store.organizationApplications().find((item) => item.applicationId === app.id)?.access);
        const access = this.drafts()[app.id] ?? saved;
        return {
          id: app.id,
          name: app.name,
          icon: app.icon ?? 'apps',
          defaults: APPLICATION_ACCESS_DEFAULTS[app.id],
          access,
          changed: ACCESS_LEVELS.some((level) => access[level] !== saved[level]),
        };
      }),
  );

  protected choose(id: string, access: ApplicationAccess, level: AccessLevel, value: string): void {
    this.message.set(null);
    this.drafts.update((drafts) => ({ ...drafts, [id]: withLevel(access, level, Number(value)) }));
  }

  protected discard(id: string): void {
    this.drafts.update(({ [id]: _, ...rest }) => rest);
  }

  protected async save(applicationId: string, access: ApplicationAccess): Promise<void> {
    const organizationId = this.organizationId();
    this.saving.set(applicationId);
    this.message.set(null);
    try {
      await httpsCallable(firebaseFunctions, 'updateApplicationAccess')({ organizationId, applicationId, access });
      await this.store.loadOrganizationApplications(organizationId);
      this.discard(applicationId);
      this.message.set({ id: applicationId, text: this.i18n.t('Saved. It applies at once; a till without internet follows when it is online again.'), failed: false });
    } catch (error) {
      const text = error instanceof Error && error.message ? error.message : 'Access could not be saved. Try again.';
      this.message.set({ id: applicationId, text: this.i18n.t(text), failed: true });
    } finally {
      this.saving.set('');
    }
  }
}
