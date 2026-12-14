import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { MarketCardComponent } from './market-card.component';
import { MarketItem } from './market.model';
import { MarketService } from './market.service';

/** Saved items not in the list copy (sold, paused, gone) are read one by one, at most this many. */
const MISSING_READS = 12;

/**
 * /market/saved (network plan 6a): the items the member saved with the
 * heart (users/{uid}/preferences/market: ids only), newest saved first.
 * Active ones come from the list copy; the others are read one by one (a
 * few) and shown as sold or no longer available.
 */
@Component({
  selector: 'app-market-saved',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe, MarketCardComponent],
  template: `
    <div class="zb-page mt-16 py-4 sm:py-6">
      <a routerLink="/market" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
        <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] !leading-none">arrow_back</mat-icon>{{ 'Market' | t }}
      </a>
      <h1 class="mt-2 text-2xl font-semibold text-[#032D42]">{{ 'Saved items' | t }}</h1>

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ 'Loading…' | t }}</p>
      } @else if (items().length || gone().length) {
        <ul class="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" data-testid="market-saved-grid">
          @for (item of items(); track item.id) {
            <li class="min-w-0"><app-market-card [item]="item" [saved]="isSaved(item.id)" (toggleSave)="toggle($event)" /></li>
          }
        </ul>
        @if (gone().length) {
          <h2 class="mt-6 text-sm font-semibold text-slate-500">{{ 'No longer available' | t }}</h2>
          <ul class="mt-2 space-y-1">
            @for (id of gone(); track id) {
              <li class="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm text-slate-600">
                {{ 'An item that was removed or paused' | t }}
                <button type="button" (click)="toggle(id)" class="font-semibold text-[#007979] hover:underline">{{ 'Remove' | t }}</button>
              </li>
            }
          </ul>
        }
      } @else {
        <div class="mt-6 rounded-2xl border border-dashed border-[#B8D1D3] bg-white p-6 text-center">
          <mat-icon aria-hidden="true" class="!h-10 !w-10 !text-[40px] text-[#7FB8B9]">favorite_border</mat-icon>
          <p class="mt-2 text-sm text-slate-500">{{ 'Tap the heart on an item to keep it here.' | t }}</p>
          <a routerLink="/market" class="mt-2 inline-block text-sm font-semibold text-[#007979] hover:underline">{{ 'Browse Market' | t }}</a>
        </div>
      }
    </div>
  `,
})
export class MarketSavedComponent {
  private readonly market = inject(MarketService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);

  protected readonly loading = signal(true);
  private readonly found = signal<MarketItem[]>([]);
  private readonly ids = computed(() => this.market.saved() ?? []);
  /** In saved order; an unsaved item stays until the page is left (so a mistaken tap can be undone). */
  protected readonly items = computed(() => this.found());
  protected readonly gone = computed(() => {
    const known = new Set(this.found().map((item) => item.id));
    return this.ids().filter((id) => !known.has(id));
  });

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) untracked(() => void this.load(uid));
    });
  }

  protected isSaved(id: string): boolean {
    return this.ids().includes(id);
  }

  private async load(uid: string): Promise<void> {
    try {
      const [ids, list] = await Promise.all([this.market.loadSaved(uid), this.market.list().catch(() => [] as MarketItem[])]);
      const byId = new Map(list.map((item) => [item.id, item]));
      const missing = ids.filter((id) => !byId.has(id)).slice(0, MISSING_READS);
      const read = await Promise.all(missing.map((id) => this.market.get(id)));
      read.forEach((item) => item && byId.set(item.id, item));
      this.found.set(ids.map((id) => byId.get(id)).filter((item): item is MarketItem => !!item && (item.status === 'active' || item.status === 'sold')));
    } catch (error) {
      console.error('[Market] Saved items failed:', error);
    } finally {
      this.loading.set(false);
    }
  }

  protected async toggle(id: string): Promise<void> {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid) return;
    try {
      await this.market.toggleSaved(uid, id);
    } catch {
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    }
  }
}
