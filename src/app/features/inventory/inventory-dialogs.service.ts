import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

import type { ItemFormData, ItemFormResult } from './dialogs/item-form-dialog.component';
import type { ItemAction, MoveDialogData } from './dialogs/move-dialog.component';
import type { PrintTagsData } from './dialogs/print-tags-dialog.component';

/** Opens the dialogs of Assets & Inventory; each is loaded the first time it is needed. */
@Injectable({ providedIn: 'root' })
export class InventoryDialogs {
  private readonly dialog = inject(MatDialog);

  /** true when the item changed. */
  async move(ci: MoveDialogData['ci'], action: ItemAction): Promise<boolean> {
    const { MoveDialogComponent } = await import('./dialogs/move-dialog.component');
    const ref = this.dialog.open<InstanceType<typeof MoveDialogComponent>, MoveDialogData, boolean>(MoveDialogComponent, { width: '520px', maxWidth: '96vw', data: { ci, action } });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }

  /** The items added or changed; null when closed without saving. */
  async item(data: ItemFormData = {}): Promise<ItemFormResult | null> {
    const { ItemFormDialogComponent } = await import('./dialogs/item-form-dialog.component');
    const ref = this.dialog.open<InstanceType<typeof ItemFormDialogComponent>, ItemFormData, ItemFormResult>(ItemFormDialogComponent, { width: '760px', maxWidth: '96vw', data });
    return (await firstValueFrom(ref.afterClosed())) ?? null;
  }

  async print(items: PrintTagsData['items'], reason: PrintTagsData['reason']): Promise<boolean> {
    const { PrintTagsDialogComponent } = await import('./dialogs/print-tags-dialog.component');
    const data = { items: items.map(({ tag, name, serial }) => ({ tag, name, serial })), reason };
    const ref = this.dialog.open<InstanceType<typeof PrintTagsDialogComponent>, PrintTagsData, boolean>(PrintTagsDialogComponent, { width: '760px', maxWidth: '96vw', data });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }
}
