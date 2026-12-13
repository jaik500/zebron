import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { ConnectionState } from '../../models/connections';
import { ConnectionService, connectionErrorMessage } from '../../services/connection.service';

/**
 * Connect with a member (two-way connections, models/connections.ts):
 * Connect → Pending (tap to withdraw) → Connected; an invitation from them
 * shows Accept. `look` matches where it sits: the teal profile header, a
 * people card (full width) or a compact list row (icon on phones).
 */
@Component({
  selector: 'app-connect-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    @let current = state();
    <button
      type="button"
      [disabled]="busy() || current === 'connected'"
      (click)="press(current)"
      [attr.aria-label]="ariaLabel(current) | t: { name: name() }"
      [title]="label(current) | t"
      [attr.data-testid]="'connect-' + current"
      class="inline-flex items-center justify-center gap-1.5 font-semibold transition focus:outline-none focus-visible:ring-2 disabled:cursor-default"
      [class]="classes(current)"
    >
      @if (busy()) {
        <span class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true"></span>
      } @else {
        <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[20px]">{{ icon(current) }}</mat-icon>
      }
      <span [class.hidden]="look() !== 'card'" [class.sm:inline]="look() !== 'card'">{{ label(current) | t }}</span>
    </button>
  `,
})
export class ConnectButtonComponent {
  private readonly connections = inject(ConnectionService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  readonly userId = input.required<string>();
  readonly name = input('');
  readonly look = input<'header' | 'card' | 'row'>('card');
  /** The state known by the page (the profile gets it from getFollowCounts); else the lists loaded. */
  readonly known = input<ConnectionState | null>(null);
  /** After a change: the new state. */
  readonly changed = output<ConnectionState>();

  protected readonly busy = signal(false);
  private readonly local = signal<ConnectionState | null>(null);
  protected readonly state = computed<ConnectionState>(() =>
    this.local() ?? this.known() ?? this.connections.stateWith(this.userId()));

  protected label(state: ConnectionState): string {
    return { none: 'Connect', sent: 'Pending', received: 'Accept', connected: 'Connected' }[state];
  }

  protected ariaLabel(state: ConnectionState): string {
    return {
      none: 'Connect with {name}',
      sent: 'Invitation sent to {name}: withdraw',
      received: 'Accept the invitation from {name}',
      connected: 'Connected with {name}',
    }[state];
  }

  protected icon(state: ConnectionState): string {
    return { none: 'group_add', sent: 'schedule', received: 'check', connected: 'how_to_reg' }[state];
  }

  protected classes(state: ConnectionState): string {
    const strong = state === 'none' || state === 'received';
    switch (this.look()) {
      case 'header':
        return 'h-9 min-w-9 rounded-lg px-2 text-sm shadow-sm sm:px-4 focus-visible:ring-white/40 ' +
          (strong ? 'bg-[#7CC242] text-[#032D42] hover:bg-[#8ED957]' : 'border border-white/50 bg-white/10 text-white hover:bg-white/20');
      case 'row':
        return 'h-9 min-w-9 rounded-xl px-2 text-sm sm:px-3 focus-visible:ring-[#007979] ' +
          (strong ? 'bg-[#032D42] text-white hover:bg-[#04425f]' : 'border border-[#B8D1D3] text-[#007979] hover:bg-[#E5F4F4]');
      default:
        return 'h-10 w-full rounded-xl px-3 text-sm focus-visible:ring-[#007979] ' +
          (strong ? 'bg-[#032D42] text-white hover:bg-[#04425f]' : 'border border-[#B8D1D3] text-[#007979] hover:bg-[#E5F4F4]');
    }
  }

  protected press(state: ConnectionState): void {
    if (state === 'connected' || this.busy()) return;
    if (state !== 'sent') {
      void this.run(state === 'received' ? 'accept' : 'request');
      return;
    }
    this.dialog.open(ConfirmationDialogComponent, {
      data: {
        title: this.i18n.t('Withdraw invitation'),
        message: this.i18n.t('Withdraw your invitation to {name}? You can invite them again after 3 weeks.', { name: this.name() || this.i18n.t('this member') }),
        icon: 'undo',
        confirmText: 'Withdraw',
      },
    }).afterClosed().subscribe((yes: boolean) => {
      if (yes) void this.run('withdraw');
    });
  }

  private async run(action: 'request' | 'accept' | 'withdraw'): Promise<void> {
    this.busy.set(true);
    try {
      const next = await this.connections.act(action, this.userId());
      this.local.set(next);
      this.changed.emit(next);
      const done = { request: next === 'connected' ? 'You are now connected with {name}.' : 'Invitation sent to {name}.',
        accept: 'You are now connected with {name}.', withdraw: 'Invitation withdrawn.' }[action];
      this.toast.success(this.i18n.t(done, { name: this.name() || this.i18n.t('this member') }));
    } catch (error) {
      console.error('[Connect] Failed:', error);
      this.toast.error(this.i18n.t(connectionErrorMessage(error)));
    } finally {
      this.busy.set(false);
    }
  }
}
