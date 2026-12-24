import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { DocumentData, QueryConstraint, collection, getDocs, limit, query, where } from 'firebase/firestore';

import { firebaseAuth } from '../../../core/services/firebase-config';
import { InventoryService } from '../inventory.service';
import { Approval, fromChange, fromCount, fromRequest, inOrder } from './approvals-model';

const MOST = 50;

/**
 * What waits for the signed-in person: requests and planned changes that name
 * them in `waitingFor` (kept by the functions from the approval rules), and
 * finished counts, which any manager decides. Read when the application opens
 * and after a decision, never listened to.
 */
@Injectable({ providedIn: 'root' })
export class ApprovalsService {
  private readonly inventory = inject(InventoryService);
  readonly items = signal<Approval[] | null>(null);
  readonly error = signal('');
  /** The number on the menu: '' when nothing waits. */
  readonly badge = computed(() => {
    const count = this.items()?.length ?? 0;
    return count ? (count >= MOST ? `${MOST}+` : String(count)) : '';
  });
  private asked = 0;

  constructor() {
    effect(() => {
      const ready = this.inventory.state() === 'ready' && this.inventory.isManager() && !!this.inventory.organizationId();
      this.inventory.decided();
      untracked(() => {
        if (ready) void this.load();
        else this.clear();
      });
    });
  }

  private clear(): void {
    this.asked++;
    this.items.set(null);
    this.error.set('');
  }

  async load(): Promise<void> {
    const asked = ++this.asked;
    const uid = firebaseAuth.currentUser?.uid ?? '';
    const read = async (name: string, map: (id: string, data: DocumentData) => Approval, filter: QueryConstraint) => {
      const found = await getDocs(query(collection(this.inventory.database(), 'tenants', this.inventory.organizationId(), name), filter, limit(MOST)));
      return found.docs.map((item) => map(item.id, item.data()));
    };
    try {
      const mine = where('waitingFor', 'array-contains', uid);
      const found = await Promise.all([
        read('requests', fromRequest, mine),
        read('changes', fromChange, mine),
        read('counts', fromCount, where('status', 'in', ['submitted', 'approving'])),
      ]);
      if (asked !== this.asked) return;
      this.items.set(inOrder(found.flat()));
      this.error.set('');
    } catch (error) {
      if (asked === this.asked) this.error.set(this.inventory.explain(error));
    }
  }
}
