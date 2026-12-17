import type { CommunityNotification, CommunityNotificationType } from '../community/models/community-notification.model';
import type { LearnerNotification } from './learner-notification.service';

/**
 * One list for the header bell and /notifications, made from the two kinds
 * Zebron keeps apart: RondConnect activity (communityNotifications) and
 * learning updates (users/{uid}/notifications). Pure functions
 * (tests/unit/notification-list.test.ts).
 */

export type NotificationSource = 'rondconnect' | 'learning';
export type NotificationTab = 'all' | NotificationSource;

export const NOTIFICATION_TABS: readonly { key: NotificationTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'rondconnect', label: 'RondConnect' },
  { key: 'learning', label: 'Learning' },
];

export interface ListedNotification {
  /** Unique across both kinds. */
  key: string;
  id: string;
  source: NotificationSource;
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
  learning: readonly LearnerNotification[],
  learningIcon: (item: LearnerNotification) => string,
): ListedNotification[] {
  const listed: ListedNotification[] = [
    ...community.map((item) => ({
      key: `rondconnect:${item.id}`,
      id: item.id,
      source: 'rondconnect' as const,
      title: item.message,
      body: '',
      link: communityLink(item),
      read: item.read,
      createdAt: item.createdAt?.toDate() ?? null,
      icon: COMMUNITY_ICONS[item.type] ?? 'notifications',
      actorName: item.actorDisplayName ?? '',
      actorPhotoUrl: item.actorPhotoUrl ?? '',
    })),
    ...learning.map((item) => ({
      key: `learning:${item.id}`,
      id: item.id,
      source: 'learning' as const,
      title: item.title,
      body: item.body,
      link: item.link === '/notifications' ? null : item.link,
      read: item.read,
      createdAt: item.createdAt,
      icon: learningIcon(item),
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
