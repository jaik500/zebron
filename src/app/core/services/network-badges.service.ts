import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { AuthService } from './auth.service';

/**
 * Numbers on the phone network bar (app-nav-bar, network plan 1f), filled
 * by the pages that already load them, so the bar itself reads nothing:
 *
 * - unreadMessages: conversations with unread messages in RondConnect
 *   Messages, set by the conversation list (chat-list.component.ts) once
 *   Messages has been opened in this visit.
 *
 * Cleared when the signed-in person changes.
 */
@Injectable({ providedIn: 'root' })
export class NetworkBadgesService {
  private readonly auth = inject(AuthService);

  readonly unreadMessages = signal(0);

  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? null);

  constructor() {
    effect(() => {
      this.uid();
      this.unreadMessages.set(0);
    });
  }
}
