import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Connection, ConnectionAction } from '../../models/connections';
import { ConnectionService, connectionErrorMessage } from '../../services/connection.service';

type NetworkTab = 'invitations' | 'sent' | 'connections';

/**
 * My network (/community/network): the member's connections, the
 * invitations they received (Accept / Ignore) and the ones they sent
 * (Withdraw). Data from ConnectionService (connections/{pairId}).
 */
@Component({
  selector: 'app-community-network',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, MatMenuModule, TranslatePipe],
  template: `
    <div class="min-h-screen bg-canvas pt-16">
      <header class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
        <div class="zb-page flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
          <nav class="flex min-w-0 flex-1 items-center gap-1 text-sm" [attr.aria-label]="'Breadcrumb' | t">
            <a routerLink="/community" class="text-white hover:text-white hover:underline">{{ 'RondConnect' | t }}</a>
            <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-base !leading-none text-white/60">chevron_right</mat-icon>
            <h1 class="whitespace-nowrap text-base font-semibold" aria-current="page">{{ 'My network' | t }}</h1>
          </nav>
          <a routerLink="/community/people" data-testid="network-find-people"
            class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-always-white/5 border border-white/50 px-3 text-sm font-semibold text-white hover:bg-always-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">person_search</mat-icon>
            <span class="max-sm:sr-only">{{ 'Find people' | t }}</span>
          </a>
        </div>
      </header>

      <main class="zb-page py-4 sm:py-6">
        <div class="mx-auto max-w-3xl">
          <div class="mb-4 flex gap-1 rounded-xl bg-brand-soft p-1" role="tablist" [attr.aria-label]="'My network' | t">
            @for (item of tabs(); track item.key) {
              <button type="button" role="tab" [attr.aria-selected]="tab() === item.key" (click)="tab.set(item.key)"
                [attr.data-testid]="'network-tab-' + item.key"
                class="flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1 py-2 text-xs font-semibold transition sm:gap-1.5 sm:px-2 sm:text-sm"
                [class]="tab() === item.key ? 'bg-white text-navy shadow-sm' : 'text-ink-soft hover:text-navy'">
                <span class="truncate">{{ item.label | t }}</span>
                @if (item.count !== null) {
                  <span class="rounded-full px-1.5 text-xs" [class]="item.key === 'invitations' && item.count ? 'bg-rose-700 text-white' : 'bg-brand-line-soft text-navy'">{{ item.count }}</span>
                }
              </button>
            }
          </div>

          @if (loading()) {
            <p class="py-10 text-center text-sm text-ink-faint">{{ 'Loading…' | t }}</p>
          } @else if (error()) {
            <div class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {{ 'We could not load your network. Please try again.' | t }}
              <button type="button" class="ml-2 font-semibold underline" (click)="load()">{{ 'Try again' | t }}</button>
            </div>
          } @else {
            @let list = shown();
            <section class="overflow-hidden rounded-2xl border border-brand-line-soft bg-white" role="tabpanel">
              @for (item of list; track item.id) {
                <article class="flex flex-wrap items-center gap-3 border-b border-brand-line-soft px-3 py-3 last:border-b-0 sm:px-4" [attr.data-testid]="'network-row-' + item.other.id">
                  <a [routerLink]="['/community/users', item.other.id]" class="flex min-w-[12rem] flex-1 items-center gap-3">
                    <span class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-sm font-semibold text-brand">
                      @if (item.other.photoUrl) {
                        <img [src]="item.other.photoUrl" alt="" loading="lazy" decoding="async" class="h-full w-full object-cover" />
                      } @else {
                        {{ initials(item.other.displayName) }}
                      }
                    </span>
                    <span class="min-w-0">
                      <span class="block truncate font-semibold text-navy hover:text-brand">{{ item.other.displayName }}</span>
                      <span class="block truncate text-sm text-ink-soft">{{ item.other.headline || ('Zebron member' | t) }}</span>
                      @if (item.updatedAt) {
                        <span class="block text-xs text-ink-faint">{{ when(item) }}</span>
                      }
                    </span>
                  </a>
                  <div class="ml-auto flex shrink-0 items-center gap-2">
                    @switch (tab()) {
                      @case ('invitations') {
                        <button type="button" [disabled]="busy() === item.id" (click)="act('ignore', item)" [attr.data-testid]="'ignore-' + item.other.id"
                          class="h-9 rounded-xl px-3 text-sm font-semibold text-ink-soft hover:bg-canvas disabled:opacity-60">{{ 'Ignore' | t }}</button>
                        <button type="button" [disabled]="busy() === item.id" (click)="act('accept', item)" [attr.data-testid]="'accept-' + item.other.id"
                          class="h-9 rounded-xl bg-navy px-3 text-sm font-semibold text-white hover:bg-navy-light disabled:opacity-60">{{ 'Accept' | t }}</button>
                      }
                      @case ('sent') {
                        <button type="button" [disabled]="busy() === item.id" (click)="confirmThen('withdraw', item)" [attr.data-testid]="'withdraw-' + item.other.id"
                          class="h-9 rounded-xl border border-brand-line px-3 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60">{{ 'Withdraw' | t }}</button>
                      }
                      @default {
                        <a routerLink="/community/chat" [queryParams]="{ to: item.other.id }"
                          [attr.aria-label]="'Message {name}' | t: { name: item.other.displayName }" [title]="'Message' | t"
                          class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-brand-line text-brand hover:bg-brand-soft">
                          <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[20px]">chat</mat-icon>
                        </a>
                        <button type="button" [matMenuTriggerFor]="rowMenu" [attr.aria-label]="'More options' | t"
                          class="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-soft hover:bg-canvas">
                          <mat-icon aria-hidden="true">more_vert</mat-icon>
                        </button>
                        <mat-menu #rowMenu="matMenu" xPosition="before">
                          <button mat-menu-item type="button" class="!text-rose-700" (click)="confirmThen('remove', item)">
                            <mat-icon aria-hidden="true">person_remove</mat-icon>
                            <span>{{ 'Remove connection' | t }}</span>
                          </button>
                        </mat-menu>
                      }
                    }
                  </div>
                </article>
              } @empty {
                <div class="px-4 py-10 text-center">
                  <mat-icon aria-hidden="true" class="!h-10 !w-10 !text-[40px] text-[#B8D1D3]">group</mat-icon>
                  <p class="mt-2 text-sm text-ink-soft">{{ emptyText() | t }}</p>
                  <a routerLink="/community/people" class="mt-3 inline-block text-sm font-semibold text-brand hover:underline">{{ 'Find people to connect with' | t }}</a>
                </div>
              }
            </section>
            @if (tab() === 'connections' && connections.connections().length >= 300) {
              <p class="mt-3 text-center text-xs text-ink-faint">{{ 'Showing your 300 newest connections.' | t }}</p>
            }
          }
        </div>
      </main>
    </div>
  `,
})
export class CommunityNetworkComponent implements OnInit {
  protected readonly connections = inject(ConnectionService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly tab = signal<NetworkTab>('connections');
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly busy = signal<string | null>(null);

  protected readonly tabs = computed(() => [
    { key: 'invitations' as const, label: 'Invitations', count: this.connections.received().length },
    { key: 'sent' as const, label: 'Sent', count: this.connections.sent().length },
    { key: 'connections' as const, label: 'Connections', count: this.connections.connections().length },
  ]);

  protected readonly shown = computed<Connection[]>(() => {
    switch (this.tab()) {
      case 'invitations': return this.connections.received();
      case 'sent': return this.connections.sent();
      default: return this.connections.connections();
    }
  });

  protected readonly emptyText = computed(() => ({
    invitations: 'No invitations waiting.',
    sent: 'No invitations waiting for an answer.',
    connections: 'No connections yet. Invite people you know to connect.',
  })[this.tab()]);

  async ngOnInit(): Promise<void> {
    const asked = this.route.snapshot.queryParamMap.get('tab');
    await this.load();
    if (asked === 'invitations' || asked === 'sent' || asked === 'connections') this.tab.set(asked);
    else if (this.connections.received().length) this.tab.set('invitations');
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      await Promise.all([this.connections.loadPending(true), this.connections.loadConnections()]);
    } catch (error) {
      console.error('[My network] Load failed:', error);
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected confirmThen(action: 'withdraw' | 'remove', item: Connection): void {
    const name = item.other.displayName;
    const data = action === 'withdraw'
      ? { title: this.i18n.t('Withdraw invitation'), message: this.i18n.t('Withdraw your invitation to {name}? You can invite them again after 3 weeks.', { name }), icon: 'undo', confirmText: 'Withdraw' }
      : { title: this.i18n.t('Remove connection'), message: this.i18n.t('Remove {name} from your connections? They are not told.', { name }), icon: 'person_remove', confirmText: 'Remove', destructive: true };
    this.dialog.open(ConfirmationDialogComponent, { data }).afterClosed().subscribe((yes: boolean) => {
      if (yes) void this.act(action, item);
    });
  }

  protected async act(action: ConnectionAction, item: Connection): Promise<void> {
    if (this.busy()) return;
    this.busy.set(item.id);
    try {
      await this.connections.act(action, item.other.id);
      const done: Partial<Record<ConnectionAction, string>> = {
        accept: 'You are now connected with {name}.',
        ignore: 'Invitation ignored.',
        withdraw: 'Invitation withdrawn.',
        remove: 'Connection removed.',
      };
      this.toast.success(this.i18n.t(done[action] ?? '', { name: item.other.displayName }));
      if (action === 'accept' && !this.connections.received().length) void this.router.navigate([], { queryParams: { tab: null } });
    } catch (error) {
      console.error('[My network] Action failed:', error);
      this.toast.error(this.i18n.t(connectionErrorMessage(error)));
    } finally {
      this.busy.set(null);
    }
  }

  protected when(item: Connection): string {
    const date = item.updatedAt;
    if (!date) return '';
    const label = this.tab() === 'connections' ? 'Connected {date}' : 'Sent {date}';
    return this.i18n.t(label, { date: date.toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : undefined, { day: 'numeric', month: 'short', year: 'numeric' }) });
  }

  protected initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
}
