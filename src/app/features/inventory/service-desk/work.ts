import { inject, signal } from '@angular/core';

import { InventoryService } from '../inventory.service';

/** One thing at a time, with what went wrong as a sentence: shared by the pages of the help desk. */
export class Work {
  private readonly inventory = inject(InventoryService);
  readonly busy = signal(false);
  readonly error = signal('');

  async run(work: () => Promise<unknown>): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
      return true;
    } catch (error) {
      this.error.set(this.inventory.explain(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
