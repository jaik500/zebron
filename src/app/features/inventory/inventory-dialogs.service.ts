import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

import type { ItemFormData, ItemFormResult } from './dialogs/item-form-dialog.component';
import type { ImpactDialogData } from './dialogs/impact-dialog.component';
import type { ItemAction, MoveDialogData } from './dialogs/move-dialog.component';
import type { PrintTagsData } from './dialogs/print-tags-dialog.component';
import type { ReportProblemData } from './dialogs/report-problem-dialog.component';
import type { StockItemData } from './dialogs/stock-item-dialog.component';
import type { Ci } from './inventory-model';

/** Before these, the person sees what depends on the item (design 5.7). */
const WARNED: ItemAction[] = ['repair_out', 'retire', 'dispose', 'lose'];

/** Opens the dialogs of Assets & Inventory; each is loaded the first time it is needed. */
@Injectable({ providedIn: 'root' })
export class InventoryDialogs {
  private readonly dialog = inject(MatDialog);

  /** true when the item changed. A ticket: the repair is for it. */
  async move(ci: Ci, action: ItemAction, ticket?: MoveDialogData['ticket']): Promise<boolean> {
    // The record's own counter says whether anything depends on it: no read when nothing does.
    const warn = WARNED.includes(action) && ci.rel.dependents > 0;
    if (warn && !(await this.impact(ci, true))) return false;
    const { MoveDialogComponent } = await import('./dialogs/move-dialog.component');
    const ref = this.dialog.open<InstanceType<typeof MoveDialogComponent>, MoveDialogData, boolean>(MoveDialogComponent, { width: '520px', maxWidth: '96vw', data: { ci, action, ticket, impactSeen: warn } });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }

  /** What is affected when the item is unavailable. With `ask`, true when the person goes on. */
  async impact(ci: Ci, ask = false): Promise<boolean> {
    const { ImpactDialogComponent } = await import('./dialogs/impact-dialog.component');
    const ref = this.dialog.open<InstanceType<typeof ImpactDialogComponent>, ImpactDialogData, boolean>(ImpactDialogComponent, { width: '560px', maxWidth: '96vw', data: { ci, ask } });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }

  /** A support ticket about the item, sent to the organization's managers; true when it was sent. */
  async report(ci: ReportProblemData['ci']): Promise<boolean> {
    const { ReportProblemDialogComponent } = await import('./dialogs/report-problem-dialog.component');
    const ref = this.dialog.open<InstanceType<typeof ReportProblemDialogComponent>, ReportProblemData, boolean>(ReportProblemDialogComponent, { width: '520px', maxWidth: '96vw', data: { ci } });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }

  /** The items added or changed; null when closed without saving. */
  async item(data: ItemFormData = {}): Promise<ItemFormResult | null> {
    const { ItemFormDialogComponent } = await import('./dialogs/item-form-dialog.component');
    const ref = this.dialog.open<InstanceType<typeof ItemFormDialogComponent>, ItemFormData, ItemFormResult>(ItemFormDialogComponent, { width: '760px', maxWidth: '96vw', data });
    return (await firstValueFrom(ref.afterClosed())) ?? null;
  }

  /** The item of stock added or changed; null when closed without saving. */
  async stockItem(data: StockItemData = {}): Promise<string | null> {
    const { StockItemDialogComponent } = await import('./dialogs/stock-item-dialog.component');
    const ref = this.dialog.open<InstanceType<typeof StockItemDialogComponent>, StockItemData, string>(StockItemDialogComponent, { width: '560px', maxWidth: '96vw', data });
    return (await firstValueFrom(ref.afterClosed())) ?? null;
  }

  async print(items: PrintTagsData['items'], reason: PrintTagsData['reason']): Promise<boolean> {
    const { PrintTagsDialogComponent } = await import('./dialogs/print-tags-dialog.component');
    const data = { items: items.map(({ tag, name, serial }) => ({ tag, name, serial })), reason };
    const ref = this.dialog.open<InstanceType<typeof PrintTagsDialogComponent>, PrintTagsData, boolean>(PrintTagsDialogComponent, { width: '760px', maxWidth: '96vw', data });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }
}
