import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ShopFailure, ShopOrdersService, ShopSetup } from '../shop-orders.service';
import type { ShopSettings } from '../shop-model';
import { ShopAnswerComponent } from './shop-answer.component';
import { ShopSettingsComponent } from './shop-settings.component';

type Tab = 'orders' | 'ended' | 'settings';

/**
 * /partner/org/:organizationId/shop-orders (ZEB-PLT-ARC-012): the manager's
 * settings (part A), and the smallest way to answer an order until the till
 * does it (part C). A Zebron administrator finds the switch for the
 * organization here, and none of its orders.
 */
@Component({
  selector: 'app-shop-manage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, NgTemplateOutlet, RouterLink, ShopAnswerComponent, ShopSettingsComponent, TranslatePipe],
  template: `
    <main class="mt-16 min-h-screen bg-canvas pb-24">
      <header class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
        <div class="mx-auto flex max-w-4xl items-center gap-2 px-3 py-2 sm:px-6">
          <a [routerLink]="['/partner/org', organizationId, 'pos']" class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-white/15" [attr.aria-label]="'Back to Zebron POS' | t"><mat-icon aria-hidden="true">arrow_back</mat-icon></a>
          <h1 class="min-w-0 flex-1 truncate text-lg font-semibold">{{ 'Online orders' | t }}</h1>
        </div>
      </header>

      <div class="mx-auto max-w-4xl px-3 py-4 sm:px-6">
        @if (setup(); as now) {
          <ng-template #switch>
            <section class="mt-4 rounded-xl border border-slate-200 bg-white p-4" data-testid="allow-orders">
              <h2 class="font-semibold text-navy">{{ 'For Zebron administrators' | t }}</h2>
              <p class="mt-1 text-sm text-slate-700">{{ (now.allowed ? 'Online orders are switched on for this organization.' : 'Online orders are switched off for this organization.') | t }}</p>
              @if (!now.till) { <p class="mt-1 text-sm text-amber-900">{{ 'Zebron POS is not switched on here. Switch it on first.' | t }}</p> }
              <button type="button" class="mt-3 min-h-11 rounded-full border border-brand px-5 text-sm font-semibold text-brand disabled:opacity-50" [disabled]="busy() || (!now.till && !now.allowed)" (click)="allow(!now.allowed)" data-testid="allow-button">{{ (now.allowed ? 'Switch off' : 'Switch on') | t }}</button>
            </section>
          </ng-template>
          @if (now.stores.length) {
            @if (now.stores.length > 1) {
              <label class="mb-3 block text-sm font-semibold text-navy">{{ 'Store' | t }}
                <select class="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal" [value]="now.storeId" (change)="load($any($event.target).value)">
                  @for (store of now.stores; track store.id) { <option [value]="store.id" [selected]="store.id === now.storeId">{{ store.name }}</option> }
                </select>
              </label>
            }
            @if (now.settings; as s) {
              <div class="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
                <p class="min-w-0 flex-1 text-sm font-semibold text-navy" data-testid="shop-state">{{ stateText() | t }}</p>
                @if (s.receive) {
                  <button type="button" class="min-h-11 rounded-full border border-slate-300 px-4 text-sm font-semibold text-navy" [disabled]="busy()" (click)="pause(!s.paused)" data-testid="pause-button">{{ (s.paused ? 'Take orders again' : 'Pause the orders') | t }}</button>
                }
              </div>
              <div class="mb-4 grid grid-cols-3 gap-2" role="tablist">
                @for (entry of tabs; track entry.id) {
                  <button type="button" role="tab" [attr.aria-selected]="tab() === entry.id" (click)="tab.set(entry.id)" class="min-h-11 rounded-2xl border px-2 text-sm font-semibold leading-tight" [class]="tab() === entry.id ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-navy'" [attr.data-testid]="'tab-' + entry.id">{{ entry.label | t }}</button>
                }
              </div>
            }
            @for (store of [now.storeId]; track store) {
              @if (tab() === 'settings' || !now.settings) {
                <app-shop-settings [organizationId]="organizationId" [storeId]="store" [storeName]="storeName()" [settings]="now.settings" (saved)="saved($event)" />
              } @else {
                <app-shop-answer [organizationId]="organizationId" [storeId]="store" [ended]="tab() === 'ended'" />
              }
            }
          } @else if (now.allowed && !now.canAllow) {
            <p class="text-sm text-slate-700">{{ 'Create a store in Zebron POS first.' | t }}</p>
          }
          <!-- Under the work of the shop, for an administrator who also manages it. -->
          @if (now.canAllow && (tab() === 'settings' || !now.settings)) { <ng-container [ngTemplateOutlet]="switch" /> }
        } @else if (!failed()) {
          <p class="text-sm text-slate-600" aria-busy="true">{{ 'Loading…' | t }}</p>
        }
        @if (failed()) {
          <p role="alert" class="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" data-testid="manage-failed">{{ failed() }}</p>
          @if (!setup()) { <button type="button" class="mt-3 min-h-11 rounded-full border border-brand px-5 text-sm font-semibold text-brand" (click)="load()">{{ 'Try again' | t }}</button> }
        }
      </div>
    </main>
  `,
})
export class ShopManageComponent {
  private readonly api = inject(ShopOrdersService);
  private readonly route = inject(ActivatedRoute).snapshot;
  protected readonly organizationId = this.route.paramMap.get('organizationId') ?? '';

  protected readonly setup = signal<ShopSetup | null>(null);
  protected readonly failed = signal('');
  protected readonly busy = signal(false);
  protected readonly tab = signal<Tab>('orders');
  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'orders', label: 'Orders to handle' },
    { id: 'ended', label: 'Finished orders' },
    { id: 'settings', label: 'Settings' },
  ];
  protected readonly storeName = computed(() => this.setup()?.stores.find((store) => store.id === this.setup()?.storeId)?.name ?? '');
  protected readonly stateText = computed(() => {
    const settings = this.setup()?.settings;
    if (!settings?.receive) return 'Your shop does not receive orders.';
    return settings.paused ? 'Orders are paused: customers see your products but cannot order.' : 'Your shop receives orders during its opening hours.';
  });

  constructor() {
    void this.load(this.route.queryParamMap.get('store') ?? '');
  }

  protected load(storeId = ''): Promise<void> {
    return this.run(async () => this.setup.set(await this.api.setup(this.organizationId, storeId)));
  }

  protected allow(on: boolean): Promise<void> {
    return this.run(async () => {
      await this.api.forShop('allow', this.organizationId, '', { on });
      this.setup.set(await this.api.setup(this.organizationId));
    });
  }

  protected pause(paused: boolean): Promise<void> {
    return this.run(async () => {
      await this.api.forShop('pause', this.organizationId, this.setup()?.storeId ?? '', { paused });
      this.setup.update((now) => (now?.settings ? { ...now, settings: { ...now.settings, paused } } : now));
    });
  }

  protected saved(settings: ShopSettings): void {
    const first = !this.setup()?.settings;
    this.setup.update((now) => (now ? { ...now, settings } : now));
    if (first) this.tab.set('settings');
  }

  private async run(work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.failed.set('');
    try {
      await work();
    } catch (error) {
      this.failed.set((error as ShopFailure).message);
    } finally {
      this.busy.set(false);
    }
  }
}
