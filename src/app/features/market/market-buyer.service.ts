import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { HotToastService } from '@ngxpert/hot-toast';
import { firstValueFrom } from 'rxjs';

import { I18nService } from '../../core/i18n/i18n.service';
import type { MarketBuyerData } from './market-buyer-dialog.component';
import { MarketService } from './market.service';

/**
 * "Who bought it?", asked after an item is marked as sold (item page, My
 * items, Messages). Only people who wrote to the seller about the item are
 * offered; the one chosen can review the seller with "Confirmed purchase".
 * Never an error the seller has to deal with: the item is already sold.
 */
@Injectable({ providedIn: 'root' })
export class MarketBuyerService {
  private readonly market = inject(MarketService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  /** quiet: say nothing when nobody can be chosen (right after Mark as sold). */
  async ask(itemId: string, title: string, quiet = true): Promise<void> {
    let buyerId: string | undefined;
    try {
      const buyers = await this.market.buyers(itemId);
      if (!buyers.length) {
        if (!quiet) this.toast.info(this.i18n.t('Nobody to choose: no one wrote to you about this item in Messages, or you have already said who bought it.'));
        return;
      }
      const { MarketBuyerDialogComponent } = await import('./market-buyer-dialog.component');
      const ref = this.dialog.open<InstanceType<typeof MarketBuyerDialogComponent>, MarketBuyerData, string>(MarketBuyerDialogComponent, {
        width: '420px',
        maxWidth: '96vw',
        data: { title, buyers },
      });
      buyerId = await firstValueFrom(ref.afterClosed());
    } catch (error) {
      console.error('[Market] Buyers not loaded:', error);
      if (!quiet) this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
      return;
    }
    if (!buyerId) return;
    try {
      await this.market.nameBuyer(itemId, buyerId);
      this.toast.success(this.i18n.t('Saved. The buyer can now review you.'));
    } catch (error) {
      this.toast.error(this.i18n.t((error instanceof Error && error.message) || 'Something went wrong. Please try again.'));
    }
  }
}
