import type { CommunityNotification, CommunityNotificationType } from '../community/models/community-notification.model';
import type { LearnerNotification } from './learner-notification.service';

/**
 * One list for the header bell and /notifications, made from the two kinds
 * Zebron keeps apart: RondConnect activity (communityNotifications) and the
 * updates of every other application (users/{uid}/notifications). Each one
 * says which application it comes from. Pure functions
 * (tests/unit/notification-list.test.ts).
 */

export type NotificationSource = 'rondconnect' | 'learning' | 'jobs' | 'inventory' | 'helpdesk' | 'support' | 'appointments' | 'work' | 'orders' | 'other';
export type NotificationTab = 'all' | NotificationSource;

/** The applications, in the order of the filters. */
export const NOTIFICATION_APPS: readonly { key: NotificationSource; label: string; icon: string }[] = [
  { key: 'rondconnect', label: 'RondConnect', icon: 'forum' },
  { key: 'work', label: 'My work', icon: 'task_alt' },
  { key: 'learning', label: 'Learning', icon: 'school' },
  { key: 'jobs', label: 'Jobs', icon: 'work' },
  { key: 'inventory', label: 'Assets and inventory', icon: 'inventory_2' },
  { key: 'helpdesk', label: 'Help desk', icon: 'support_agent' },
  { key: 'support', label: 'Support requests', icon: 'contact_support' },
  { key: 'appointments', label: 'Appointments', icon: 'event' },
  { key: 'orders', label: 'Shop orders', icon: 'shopping_basket' },
  { key: 'other', label: 'Zebron', icon: 'notifications' },
];

/** The application an update comes from. The help desk is part of Assets & Inventory: its ids tell it apart. */
export function sourceOf(item: Pick<LearnerNotification, 'id' | 'kind'>): NotificationSource {
  switch (item.kind) {
    case 'inventory':
      return /^inventory_(change|service)_/.test(item.id) ? 'helpdesk' : 'inventory';
    case 'jobs':
    case 'support':
    case 'work':
    case 'orders':
    case 'other':
      return item.kind;
    case 'bookings':
      return 'appointments';
    case 'quiz':
      return 'rondconnect';
    default:
      return 'learning';
  }
}

/** The filters to show: All, then each application that has something, and the open one. */
export function tabsFor(items: readonly ListedNotification[], open: NotificationTab): { key: NotificationTab; label: string }[] {
  const present = new Set<NotificationTab>([open, ...items.map((item) => item.source)]);
  return [{ key: 'all', label: 'All' }, ...NOTIFICATION_APPS.filter((app) => present.has(app.key))];
}

export interface ListedNotification {
  /** Unique across both kinds. */
  key: string;
  id: string;
  source: NotificationSource;
  /** RondConnect activity (communityNotifications); false: an update (users/{uid}/notifications), also the quiz of RondConnect. */
  activity: boolean;
  title: string;
  body: string;
  /** An address in Zebron, or null when there is nothing to open. */
  link: string | null;
  read: boolean;
  createdAt: Date | null;
  icon: string;
  /** RondConnect: who did it. */
  actorName: string;
  actorPhotoUrl: string;
}

const COMMUNITY_ICONS: Record<CommunityNotificationType, string> = {
  follow: 'person_add',
  post_reaction: 'favorite',
  comment: 'chat_bubble',
  comment_reaction: 'favorite',
  reply: 'reply',
  mention: 'alternate_email',
  moderation: 'admin_panel_settings',
  connection: 'group_add',
  recommendation: 'rate_review',
  system: 'info',
};

/** The stored address (only one inside Zebron), else the post, else the person. */
export function communityLink(item: Pick<CommunityNotification, 'route' | 'postId' | 'actorId'>): string | null {
  if (item.route && /^\/(?![/\\])/.test(item.route)) return item.route;
  if (item.postId) return `/community/post/${encodeURIComponent(item.postId)}`;
  if (item.actorId) return `/community/users/${encodeURIComponent(item.actorId)}`;
  return null;
}

/** Both kinds together, newest first. */
export function listNotifications(
  community: readonly CommunityNotification[],
  updates: readonly LearnerNotification[],
  updateIcon: (item: LearnerNotification) => string,
): ListedNotification[] {
  const listed: ListedNotification[] = [
    ...community.map((item) => ({
      key: `rondconnect:${item.id}`,
      id: item.id,
      source: 'rondconnect' as const,
      activity: true,
      title: item.message,
      body: '',
      link: communityLink(item),
      read: item.read,
      createdAt: item.createdAt?.toDate() ?? null,
      icon: COMMUNITY_ICONS[item.type] ?? 'notifications',
      actorName: item.actorDisplayName ?? '',
      actorPhotoUrl: item.actorPhotoUrl ?? '',
    })),
    ...updates.map((item) => ({
      key: `${sourceOf(item)}:${item.id}`,
      id: item.id,
      source: sourceOf(item),
      activity: false,
      title: item.title,
      body: item.body,
      link: item.link === '/notifications' ? null : item.link,
      read: item.read,
      createdAt: item.createdAt,
      icon: sourceOf(item) === 'helpdesk' ? 'support_agent' : updateIcon(item),
      actorName: '',
      actorPhotoUrl: '',
    })),
  ];
  // One without a time yet was just written: first.
  const time = (item: ListedNotification) => item.createdAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
  return listed.sort((a, b) => time(b) - time(a));
}

export function inTab(item: ListedNotification, tab: NotificationTab): boolean {
  return tab === 'all' || item.source === tab;
}

/** How long ago, as a text to translate; null after a week (show the date). */
export function timeAgo(date: Date, now: Date): { text: string; n: number } | null {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return { text: 'Just now', n: 0 };
  if (minutes < 60) return { text: '{n} min ago', n: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { text: '{n} h ago', n: hours };
  const days = Math.floor(hours / 24);
  if (days === 1) return { text: 'Yesterday', n: 1 };
  return days < 7 ? { text: '{n} days ago', n: days } : null;
}

/** "Ada Lovelace" → "AL". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
