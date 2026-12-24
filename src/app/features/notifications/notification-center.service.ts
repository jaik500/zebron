import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import { AuthService } from '../../core/services/auth.service';
import type { CommunityNotification } from '../community/models/community-notification.model';
import { CommunityNotificationService } from '../community/services/community-notification.service';
import { LearnerNotificationService, NOTIFICATION_KINDS } from './learner-notification.service';
import { ListedNotification, NotificationTab, inTab, listNotifications } from './notification-list';

/**
 * Every notification of the signed-in person, live: the header bell and the
 * /notifications page. Two listeners while signed in: RondConnect activity
 * (here) and the other applications' updates (LearnerNotificationService).
 */
@Injectable({ providedIn: 'root' })
export class NotificationCenterService {
  private readonly auth = inject(AuthService);
  private readonly learning = inject(LearnerNotificationService);
  private readonly community = inject(CommunityNotificationService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? null);
  private readonly communityItems = signal<CommunityNotification[]>([]);
  private readonly communityLoaded = signal(false);

  /** RondConnect's part could not be loaded (the other applications may still show). */
  readonly failed = signal(false);
  readonly loaded = computed(() => this.communityLoaded() && this.learning.loaded());
  readonly items = computed(() =>
    listNotifications(this.communityItems(), this.learning.items(), (item) => NOTIFICATION_KINDS[item.kind].icon),
  );
  readonly unreadCount = computed(() => this.items().filter((item) => !item.read).length);

  constructor() {
    if (!this.browser) return;
    effect((onCleanup) => {
      const uid = this.uid();
      this.communityItems.set([]);
      this.communityLoaded.set(false);
      this.failed.set(false);
      if (!uid) return;
      onCleanup(
        this.community.watchNotifications(
          uid,
          (items) => {
            this.communityItems.set(items);
            this.communityLoaded.set(true);
          },
          (error) => {
            console.warn('[Notifications] Could not load RondConnect notifications', error);
            this.failed.set(true);
            this.communityLoaded.set(true);
          },
        ),
      );
    });
  }

  unreadIn(tab: NotificationTab): number {
    return this.items().filter((item) => !item.read && inTab(item, tab)).length;
  }

  async markRead(item: ListedNotification): Promise<void> {
    if (item.read) return;
    if (item.source === 'rondconnect') {
      await this.community.markAsRead(item.id);
      return;
    }
    const update = this.learning.items().find((entry) => entry.id === item.id);
    if (update) await this.learning.markRead(update);
  }

  /** Marks what a tab shows; RondConnect's older unread ones too. */
  async markAllRead(tab: NotificationTab): Promise<void> {
    const uid = this.uid();
    if (!uid) return;
    await Promise.all([
      tab === 'all' || tab === 'rondconnect' ? this.community.markAllAsRead(uid) : null,
      tab === 'rondconnect' ? null : this.learning.markAllRead(tab === 'all' ? undefined : new Set(this.items().filter((item) => inTab(item, tab)).map((item) => item.id))),
    ]);
  }

  /** Every application but RondConnect, whose notifications are deleted after 180 days. */
  async remove(item: ListedNotification): Promise<void> {
    const update = this.learning.items().find((entry) => entry.id === item.id);
    if (item.source !== 'rondconnect' && update) await this.learning.remove(update);
  }
}
