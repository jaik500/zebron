import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import type { OrganizationInvitation } from '../../../core/models/organization-invitation.model';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { invitationAcceptUrl, whatsappShareUrl } from '../../../shared/whatsapp/whatsapp-share';
import { OrganizationInvitationService } from '../services/organization-invitation.service';
import { SentInvitation, openInvitations } from './sent-invitations';

const ROLE_LABELS: Record<string, string> = {
  org_admin: 'Administrator',
  org_manager: 'Manager',
  org_staff: 'Staff',
  org_member: 'Member',
};

/**
 * Invitations waiting for an answer or expired: send again, share, cancel (managers and above).
 * The page puts its "Invite member" button ([inviteAction]) and form ([inviteForm]) inside.
 */
@Component({
  selector: 'app-sent-invitations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    <section aria-labelledby="sent-invitations-title" data-testid="sent-invitations">
      <ng-content select="[inviteForm]" />
      <div class="flex flex-wrap items-center gap-x-1">
        <h3 id="sent-invitations-title" class="text-sm font-semibold text-gray-900">{{ 'Sent invitations' | t }}@if (!loading() && !error()) { ({{ rows().length }})}</h3>
        <button mat-icon-button type="button" class="ml-auto sm:ml-0" [disabled]="loading()" [attr.aria-label]="'Refresh' | t" [title]="'Refresh' | t" (click)="load()"><mat-icon>refresh</mat-icon></button>
        <div class="w-full empty:hidden sm:ml-auto sm:w-auto"><ng-content select="[inviteAction]" /></div>
      </div>

      @if (message(); as text) {
        <p class="mt-2 rounded-lg border px-3 py-2 text-sm" role="status" [class]="text.error ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'">{{ text.text }}</p>
      }

      @if (error()) {
        <p class="mt-2 text-sm text-red-800" role="alert">{{ 'The invitations could not be loaded. Try again.' | t }}</p>
      } @else if (loading() && !rows().length) {
        <p class="mt-2 text-sm text-gray-600" role="status">{{ 'Loading…' | t }}</p>
      } @else if (!rows().length) {
        <p class="mt-2 text-sm text-gray-600">{{ 'No invitation is waiting for an answer.' | t }}</p>
      } @else {
        <ul class="divide-y divide-gray-100">
          @for (row of rows(); track row.id) {
            <li class="flex flex-wrap items-center gap-x-4 gap-y-1 py-1.5" data-testid="sent-invitation">
              <div class="min-w-0 flex-1 basis-56 lg:flex lg:items-baseline lg:gap-3">
                <p class="truncate text-sm font-medium text-gray-900" [title]="row.email">{{ row.email }}</p>
                <p class="shrink-0 text-sm text-gray-600">
                  {{ roleLabel(row.role) | t }} ·
                  <span [class.font-semibold]="row.expired" [class.text-red-700]="row.expired">{{ (row.expired ? 'Expired on {0}' : 'Ends on {0}') | t: [date(row.expiresAtMillis)] }}</span>
                </p>
              </div>
              @if (row.canManage) {
                <div class="-ml-2 flex flex-wrap items-center gap-1 sm:ml-0">
                  <button mat-button type="button" class="!px-2 sm:!px-3" [disabled]="!!busy()" (click)="resend(row)"><mat-icon class="!hidden sm:!inline-block">send</mat-icon>{{ 'Send again' | t }}</button>
                  @if (!row.expired) {
                    <a mat-icon-button class="!text-[#128C7E]" [href]="whatsapp(row)" target="_blank" rel="noopener" [attr.aria-label]="'Share invite on WhatsApp' | t" [title]="'Share invite on WhatsApp' | t"><mat-icon>chat</mat-icon></a>
                    <button mat-button type="button" class="!px-2 !text-red-700 sm:!px-3" [disabled]="!!busy()" (click)="cancel(row)"><mat-icon class="!hidden sm:!inline-block">close</mat-icon>{{ 'Cancel invitation' | t }}</button>
                  }
                </div>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class SentInvitationsComponent {
  private readonly service = inject(OrganizationInvitationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly i18n = inject(I18nService);

  readonly organizationId = input.required<string>();
  readonly organizationName = input('');
  /** Changes when an invitation was just sent: read the list again. */
  readonly version = input(0);

  protected readonly loading = signal(false);
  protected readonly error = signal(false);
  protected readonly busy = signal('');
  protected readonly message = signal<{ text: string; error: boolean } | null>(null);
  private readonly invitations = signal<OrganizationInvitation[]>([]);
  protected readonly rows = computed(() => openInvitations(this.invitations(), Date.now()));
  private request = 0;

  constructor() {
    effect(() => {
      this.organizationId();
      this.version();
      untracked(() => {
        this.message.set(null);
        void this.load();
      });
    });
  }

  protected async load(): Promise<void> {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set(false);
    try {
      const { invitations } = await this.service.getInvitations(this.organizationId());
      if (request === this.request) this.invitations.set(invitations);
    } catch {
      if (request === this.request) this.error.set(true);
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  protected resend(row: SentInvitation): Promise<void> {
    return this.run(row, async () => {
      const result = await this.service.resendInvitation(row.id);
      return this.i18n.t('Invitation sent again to {0}. It now ends on {1}.', [row.email, this.date(Date.parse(result.expiresAt))]);
    });
  }

  protected async cancel(row: SentInvitation): Promise<void> {
    const confirmed = await this.confirmation.confirm({
      title: 'Cancel this invitation?',
      message: this.i18n.t('The link sent to {0} will stop working. You can invite this person again later.', [row.email]),
      confirmText: 'Cancel invitation',
      cancelText: 'Keep it',
      destructive: true,
    });
    if (!confirmed) return;
    await this.run(row, async () => {
      await this.service.cancelInvitation(row.id);
      return this.i18n.t('The invitation to {0} is cancelled.', [row.email]);
    });
  }

  private async run(row: SentInvitation, action: () => Promise<string>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(row.id);
    this.message.set(null);
    try {
      const text = await action();
      await this.load();
      this.message.set({ text, error: false });
    } catch (error) {
      this.message.set({ text: this.reason(error), error: true });
      void this.load();
    } finally {
      this.busy.set('');
    }
  }

  private reason(error: unknown): string {
    const code = String((error as { code?: unknown } | null)?.code ?? '');
    return this.i18n.t(
      code.endsWith('resource-exhausted') ? 'This invitation was sent less than a minute ago. Wait a moment and try again.'
      : code.endsWith('permission-denied') ? 'You can only manage invitations to roles below your own.'
      : code.endsWith('failed-precondition') ? 'This invitation has changed: it may have been accepted or cancelled. The list is up to date now.'
      : 'That did not work. Check your connection and try again.',
    );
  }

  protected roleLabel(role: string): string {
    return ROLE_LABELS[role] ?? role;
  }

  protected date(millis: number | null | undefined): string {
    return millis ? new Date(millis).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'medium' }) : '—';
  }

  protected whatsapp(row: SentInvitation): string {
    return whatsappShareUrl(
      `${this.i18n.t('{0} invited you to join them on Zebron. Accept here (sign in or create an account with {1}):', [this.organizationName() || 'Zebron', row.email])}\n${invitationAcceptUrl(row.id)}`,
    );
  }
}
