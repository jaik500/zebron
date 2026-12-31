import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmationService } from '../../core/services/confirmation.service';
import { MarketBuyerService } from './market-buyer.service';
import { MarketItem, MarketStatus, canRenew, daysLeft, priceText } from './market.model';
import { MarketService } from './market.service';

const STATUS_LABEL: Record<MarketStatus, string> = {
  active: 'Listed',
  paused: 'Paused',
  sold: 'Sold',
  expired: 'Expired',
  hidden: 'Hidden by Zebron',
};

/**
 * /market/mine (network plan 6a): the member's items, any status, with
 * Edit, Mark as sold, Pause / List again, Renew (in the last 7 days or once
 * expired) and Delete. One query.
 */
@Component({
  selector: 'app-market-mine',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, MatMenuModule, TranslatePipe],
  template: `
    <div class="mx-auto mt-16 w-full max-w-3xl px-3 py-4 sm:px-6 sm:py-6">
      <a routerLink="/market" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">arrow_back</mat-icon>{{ 'Market' | t }}
      </a>
      <div class="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-navy">{{ 'My items' | t }}</h1>
          <p class="mt-1 text-sm text-slate-500">{{ limitText | t: { listed: listedCount() } }}</p>
        </div>
        <a routerLink="/market/sell" class="inline-flex h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">add</mat-icon>{{ 'Sell' | t }}
        </a>
      </div>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (items().length) {
        <ul class="mt-4 space-y-2" data-testid="market-mine-list">
          @for (it of items(); track it.id) {
            <li class="flex items-center gap-3 rounded-2xl border border-brand-line-soft bg-white p-2 pr-1 sm:p-3">
              <a [routerLink]="['/market', it.id]" class="flex min-w-0 flex-1 items-center gap-3">
                <span class="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-brand-soft">
                  @if (it.photos[0]; as photo) { <img [src]="photo.url" alt="" loading="lazy" class="h-full w-full object-cover" /> }
                </span>
                <span class="min-w-0">
                  <span class="block truncate font-semibold text-navy">{{ it.title }}</span>
                  <span class="block truncate text-sm font-bold text-navy">{{ price(it) }}</span>
                  <span class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <span class="rounded-full px-2 py-0.5 font-semibold" [class]="statusClass(it.status)">{{ statusLabel(it.status) | t }}</span>
                    @if (it.status === 'active') {
                      <span class="text-slate-500">{{ (left(it) === 1 ? '1 day left' : '{n} days left') | t: { n: left(it) } }}</span>
                    }
                    @if (it.company) { <span class="truncate text-slate-500">{{ it.company.name }}</span> }
                  </span>
                </span>
              </a>
              @if (renewable(it)) {
                <button type="button" [disabled]="busy()" (click)="renew(it)" class="hidden h-9 shrink-0 rounded-full border border-brand-line px-3 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-60 sm:block">{{ 'Renew' | t }}</button>
              }
              <button type="button" [matMenuTriggerFor]="menu" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-navy hover:bg-brand-soft" [attr.aria-label]="'Actions for {title}' | t: { title: it.title }">
                <mat-icon aria-hidden="true">more_vert</mat-icon>
              </button>
              <mat-menu #menu="matMenu" xPosition="before">
                <a mat-menu-item [routerLink]="['/market', it.id, 'edit']"><mat-icon aria-hidden="true">edit</mat-icon><span>{{ 'Edit' | t }}</span></a>
                @if (it.status === 'active' || it.status === 'paused') {
                  <button mat-menu-item type="button" (click)="setStatus(it, 'sold')"><mat-icon aria-hidden="true">sell</mat-icon><span>{{ 'Mark as sold' | t }}</span></button>
                  <button mat-menu-item type="button" (click)="setStatus(it, it.status === 'active' ? 'paused' : 'active')">
                    <mat-icon aria-hidden="true">{{ it.status === 'active' ? 'pause' : 'play_arrow' }}</mat-icon><span>{{ (it.status === 'active' ? 'Pause' : 'List again') | t }}</span>
                  </button>
                }
                @if (it.status === 'sold') {
                  <button mat-menu-item type="button" (click)="setStatus(it, 'active')"><mat-icon aria-hidden="true">undo</mat-icon><span>{{ 'Mark as available' | t }}</span></button>
                  <button mat-menu-item type="button" (click)="buyers.ask(it.id, it.title, false)"><mat-icon aria-hidden="true">how_to_reg</mat-icon><span>{{ 'Who bought it?' | t }}</span></button>
                }
                @if (renewable(it)) {
                  <button mat-menu-item type="button" (click)="renew(it)"><mat-icon aria-hidden="true">autorenew</mat-icon><span>{{ 'Renew' | t }}</span></button>
                }
                <button mat-menu-item type="button" class="!text-rose-700" (click)="remove(it)"><mat-icon aria-hidden="true">delete</mat-icon><span>{{ 'Delete' | t }}</span></button>
              </mat-menu>
            </li>
          }
        </ul>
      } @else {
        <div class="mt-6 rounded-2xl border border-dashed border-brand-line bg-white p-6 text-center">
          <p class="text-sm text-slate-500">{{ 'You have not listed anything yet.' | t }}</p>
          <a routerLink="/market/sell" class="mt-2 inline-block text-sm font-semibold text-brand hover:underline">{{ 'Sell your first item' | t }}</a>
        </div>
      }
    </div>
  `,
})
export class MarketMineComponent {
  private readonly market = inject(MarketService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly buyers = inject(MarketBuyerService);
  protected readonly limitText = '{listed} of 30 items listed. Each listing lasts 30 days.';
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly items = signal<MarketItem[]>([]);
  protected readonly listedCount = computed(() => this.items().filter((i) => (i.status === 'active' || i.status === 'paused') && !i.company).length);

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) untracked(() => void this.load(uid));
    });
  }

  private async load(uid: string): Promise<void> {
    try {
      this.items.set(await this.market.mine(uid));
    } catch (error) {
      console.error('[Market] My items failed:', error);
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected statusLabel(status: MarketStatus): string {
    return STATUS_LABEL[status] ?? status;
  }

  protected statusClass(status: MarketStatus): string {
    return status === 'active'
      ? 'bg-brand-soft text-brand-dark'
      : status === 'hidden'
        ? 'bg-red-50 text-red-800'
        : status === 'expired' || status === 'paused'
          ? 'bg-amber-50 text-amber-900'
          : 'bg-slate-100 text-slate-700';
  }

  protected price(item: MarketItem): string {
    return this.i18n.t(priceText(item, this.i18n.language()));
  }

  protected left(item: MarketItem): number {
    return daysLeft(item.expiresAt, Date.now());
  }

  protected renewable(item: MarketItem): boolean {
    return canRenew(item, Date.now());
  }

  private replace(item: MarketItem): void {
    this.items.update((list) => list.map((i) => (i.id === item.id ? item : i)));
  }

  protected async setStatus(item: MarketItem, status: 'active' | 'paused' | 'sold'): Promise<void> {
    await this.act(async () => {
      await this.market.setStatus(item.id, status);
      this.replace({ ...item, status });
      this.toast.success(this.i18n.t(status === 'sold' ? 'Marked as sold.' : status === 'paused' ? 'Item paused.' : 'Item listed again.'));
    });
    if (status === 'sold' && this.items().find((other) => other.id === item.id)?.status === 'sold') await this.buyers.ask(item.id, item.title);
  }

  protected async renew(item: MarketItem): Promise<void> {
    await this.act(async () => {
      const expiresAt = await this.market.renew(item.id);
      this.replace({ ...item, status: item.status === 'expired' ? 'active' : item.status, expiresAt });
      this.toast.success(this.i18n.t('Renewed for 30 days.'));
    });
  }

  protected async remove(item: MarketItem): Promise<void> {
    const ok = await this.confirmation.confirm({
      title: this.i18n.t('Delete this item?'),
      message: this.i18n.t('It and its photos will be deleted. This cannot be undone.'),
      confirmText: this.i18n.t('Delete'),
      destructive: true,
    });
    if (!ok) return;
    await this.act(async () => {
      await this.market.remove(item.id);
      this.items.update((list) => list.filter((i) => i.id !== item.id));
      this.toast.success(this.i18n.t('Item deleted.'));
    });
  }

  private async act(run: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await run();
    } catch (error) {
      this.toast.error(this.i18n.t((error instanceof Error && error.message) || 'Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
