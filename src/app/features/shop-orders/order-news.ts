import { DestroyRef, Injectable, Signal, computed, inject, signal } from '@angular/core';

import { LearnerNotificationService } from '../notifications/learner-notification.service';

/**
 * Tells an open page that an order changed, without a listener or a timer of
 * its own: each step writes a line under the bell, which every page already
 * listens to. A page that was in the background reads again when it returns.
 *
 *   const news = inject(OrderNews).about('/orders/abc');
 *   effect(() => { news(); this.load(); });
 */
@Injectable({ providedIn: 'root' })
export class OrderNews {
  private readonly bell = inject(LearnerNotificationService);

  /** Changes when a line whose link starts with this address arrives or changes. Call it in a component's constructor. */
  about(address: string): Signal<string> {
    const returned = signal(0);
    if (typeof document !== 'undefined') {
      const back = () => {
        if (document.visibilityState === 'visible') returned.update((count) => count + 1);
      };
      document.addEventListener('visibilitychange', back);
      addEventListener('online', back);
      inject(DestroyRef).onDestroy(() => {
        document.removeEventListener('visibilitychange', back);
        removeEventListener('online', back);
      });
    }
    return computed(() => {
      const lines = this.bell.items().filter((item) => item.kind === 'orders' && item.link.startsWith(address));
      // Reading a line is no news of the order.
      return `${returned()} ${lines.map((item) => `${item.id}:${item.title}:${item.createdAt?.getTime() ?? 0}`).join(' ')}`;
    });
  }
}
