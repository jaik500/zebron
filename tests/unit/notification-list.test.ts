import { describe, expect, it } from 'vitest';

import { communityLink, inTab, initials, listNotifications, sourceOf, tabsFor, timeAgo } from '../../src/app/features/notifications/notification-list';

const at = (iso: string) => ({ toDate: () => new Date(iso) }) as never;
const community = (id: string, iso: string | null, read = false) =>
  ({ id, recipientId: 'me', type: 'comment', message: `c-${id}`, read, postId: 'p1', createdAt: iso ? at(iso) : null }) as never;
const learning = (id: string, iso: string, read = false, link = '/courses/a') =>
  ({ id, kind: 'due_soon', title: `l-${id}`, body: 'b', link, read, createdAt: new Date(iso) }) as never;

describe('listNotifications', () => {
  it('puts both kinds in one list, newest first', () => {
    const list = listNotifications(
      [community('1', '2026-12-17T10:00:00Z'), community('2', '2026-12-15T10:00:00Z', true)],
      [learning('1', '2026-12-16T10:00:00Z')],
      () => 'schedule',
    );
    expect(list.map((item) => item.key)).toEqual(['rondconnect:1', 'learning:1', 'rondconnect:2']);
    expect(list.filter((item) => !item.read)).toHaveLength(2);
    expect(list.filter((item) => inTab(item, 'learning')).map((item) => item.title)).toEqual(['l-1']);
    expect(list.filter((item) => inTab(item, 'rondconnect'))).toHaveLength(2);
  });

  it('shows the quiz under RondConnect, but keeps it apart from its activity', () => {
    const quiz = { id: 'w1_result', kind: 'quiz', title: 'q', body: '', link: '/community/quiz', read: false, createdAt: new Date('2026-12-16T10:00:00Z') } as never;
    const list = listNotifications([community('1', '2026-12-17T10:00:00Z')], [quiz], () => 'quiz');
    expect(list.map((item) => [item.source, item.activity])).toEqual([['rondconnect', true], ['rondconnect', false]]);
    expect(list[1].icon).toBe('quiz');
  });

  it('shows one without a time yet first', () => {
    const list = listNotifications([community('old', '2026-12-17T10:00:00Z'), community('new', null)], [], () => '');
    expect(list[0].id).toBe('new');
  });

  it('has no link for an update that only points to this page', () => {
    expect(listNotifications([], [learning('1', '2026-12-16T10:00:00Z', false, '/notifications')], () => '')[0].link).toBeNull();
  });
});

describe('the application of each update', () => {
  const update = (kind: string, id = 'x') => ({ id, kind, title: kind, body: '', link: '/a', read: false, createdAt: new Date('2026-12-16T10:00:00Z') }) as never;

  it('tells learning, jobs, inventory, help desk, support and appointments apart', () => {
    for (const kind of ['course_assigned', 'assignment_published', 'work_reviewed', 'project_reviewed', 'due_soon', 'overdue']) expect(sourceOf(update(kind))).toBe('learning');
    expect(sourceOf(update('jobs'))).toBe('jobs');
    expect(sourceOf(update('support'))).toBe('support');
    expect(sourceOf(update('bookings'))).toBe('appointments');
    expect(sourceOf(update('quiz'))).toBe('rondconnect');
    expect(sourceOf(update('other'))).toBe('other');
    expect(sourceOf(update('inventory', 'inventory_assigned_e1'))).toBe('inventory');
    expect(sourceOf(update('inventory', 'inventory_request_r1_1_0'))).toBe('inventory');
    expect(sourceOf(update('inventory', 'inventory_change_c1_1'))).toBe('helpdesk');
    expect(sourceOf(update('inventory', 'inventory_service_r1_done'))).toBe('helpdesk');
  });

  it('shows filters only for applications with something, and the open one', () => {
    const list = listNotifications([community('1', '2026-12-17T10:00:00Z')], [update('jobs'), update('inventory', 'inventory_change_c1_1')], () => '');
    expect(list.map((item) => item.icon)).toContain('support_agent');
    expect(tabsFor(list, 'all').map((tab) => tab.key)).toEqual(['all', 'rondconnect', 'jobs', 'helpdesk']);
    expect(tabsFor(list, 'learning').map((tab) => tab.key)).toEqual(['all', 'rondconnect', 'learning', 'jobs', 'helpdesk']);
    expect(tabsFor([], 'all').map((tab) => tab.key)).toEqual(['all']);
    expect(list.filter((item) => inTab(item, 'learning'))).toHaveLength(0);
  });
});

describe('communityLink', () => {
  it('uses the stored address, then the post, then the person', () => {
    expect(communityLink({ route: '/services/x?y=1', postId: 'p', actorId: 'a' })).toBe('/services/x?y=1');
    expect(communityLink({ route: null, postId: 'p', actorId: 'a' })).toBe('/community/post/p');
    expect(communityLink({ route: null, postId: null, actorId: 'a' })).toBe('/community/users/a');
    expect(communityLink({ route: null, postId: null, actorId: null })).toBeNull();
  });

  it('never leaves Zebron', () => {
    for (const route of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)']) {
      expect(communityLink({ route, postId: null, actorId: null })).toBeNull();
    }
  });
});

describe('timeAgo and initials', () => {
  const now = new Date('2026-12-17T12:00:00Z');
  it('counts minutes, hours and days, then gives way to the date', () => {
    expect(timeAgo(new Date('2026-12-17T11:59:40Z'), now)?.text).toBe('Just now');
    expect(timeAgo(new Date('2026-12-17T11:55:00Z'), now)).toEqual({ text: '{n} min ago', n: 5 });
    expect(timeAgo(new Date('2026-12-17T02:00:00Z'), now)).toEqual({ text: '{n} h ago', n: 10 });
    expect(timeAgo(new Date('2026-12-16T11:00:00Z'), now)?.text).toBe('Yesterday');
    expect(timeAgo(new Date('2026-12-14T11:00:00Z'), now)).toEqual({ text: '{n} days ago', n: 3 });
    expect(timeAgo(new Date('2026-12-01T11:00:00Z'), now)).toBeNull();
  });
  it('makes initials', () => {
    expect([initials('Ada Lovelace'), initials('yuuuu'), initials(' ')]).toEqual(['AL', 'YU', '?']);
  });
});
