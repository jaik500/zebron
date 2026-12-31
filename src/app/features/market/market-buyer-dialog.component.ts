import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { MarketBuyer } from './market.service';

export interface MarketBuyerData {
  title: string;
  buyers: MarketBuyer[];
}

/** "Who bought it?": closes with the buyer's id, or nothing. */
@Component({
  selector: 'app-market-buyer-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ 'Who bought it?' | t }}</h2>
    <mat-dialog-content>
      <p class="truncate text-sm font-semibold text-navy">{{ data.title }}</p>
      <p class="mt-1 text-sm text-slate-600">{{ 'The buyer can then review you with the label "Confirmed purchase". Only they are told; the item does not show who bought it.' | t }}</p>
      <fieldset class="mt-3">
        <legend class="sr-only">{{ 'Who bought it?' | t }}</legend>
        @for (buyer of data.buyers; track buyer.id) {
          <label class="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-navy hover:bg-brand-soft">
            <input type="radio" name="market-buyer" class="h-5 w-5 accent-brand" [checked]="chosen() === buyer.id" (change)="chosen.set(buyer.id)" />
            <span class="min-w-0 truncate">{{ buyer.name }}</span>
          </label>
        }
      </fieldset>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button type="button" class="h-10 rounded-full px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100" (click)="ref.close()">{{ 'Someone else' | t }}</button>
      <button type="button" class="h-10 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50" data-testid="market-buyer-save" [disabled]="!chosen()" (click)="ref.close(chosen()!)">{{ 'Save' | t }}</button>
    </mat-dialog-actions>
  `,
})
export class MarketBuyerDialogComponent {
  protected readonly data = inject<MarketBuyerData>(MAT_DIALOG_DATA);
  protected readonly ref = inject<MatDialogRef<MarketBuyerDialogComponent, string>>(MatDialogRef);
  protected readonly chosen = signal<string | null>(null);
}
