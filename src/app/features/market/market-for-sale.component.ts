import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { MarketCardComponent } from './market-card.component';
import { MarketItem } from './market.model';
import { MarketService } from './market.service';

/**
 * "Items for sale" on a member's profile or a company page: up to 6 of
 * their Market items and See all (their shop). Shows nothing when they sell
 * nothing. Use it inside @defer (on viewport) so it loads, and reads (at
 * most 7 documents), only when scrolled to.
 */
@Component({
  selector: 'app-market-for-sale',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe, MarketCardComponent],
  template: `
    @if (items().length) {
      <section [class]="boxClass()" data-testid="market-for-sale">
        <div class="flex items-baseline justify-between gap-2">
          <h2 class="text-base font-semibold text-[#032D42]">{{ 'Items for sale' | t }}</h2>
          <a [routerLink]="kind() === 'company' ? ['/market/company', key()] : ['/market/seller', key()]" class="text-sm font-semibold text-[#007979] hover:underline">
            {{ (more() ? 'See all' : 'Shop') | t }}
          </a>
        </div>
        <ul class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          @for (item of items(); track item.id) {
            <li class="min-w-0"><app-market-card [item]="item" /></li>
          }
        </ul>
      </section>
    }
  `,
})
export class MarketForSaleComponent {
  readonly kind = input.required<'member' | 'company'>();
  /** Member uid or company page slug. */
  readonly key = input.required<string>();
  readonly boxClass = input('mt-4 block rounded-2xl border border-[#D6E6E7] bg-white p-4');

  private readonly market = inject(MarketService);
  protected readonly items = signal<MarketItem[]>([]);
  protected readonly more = signal(false);

  constructor() {
    effect(() => {
      const kind = this.kind();
      const key = this.key();
      untracked(() => void this.load(kind, key));
    });
  }

  private async load(kind: 'member' | 'company', key: string): Promise<void> {
    if (!key) return;
    try {
      const result = await this.market.forSale(kind, key);
      this.items.set(result.items);
      this.more.set(result.more);
    } catch {
      // Not shown when it cannot be read.
      this.items.set([]);
    }
  }
}
