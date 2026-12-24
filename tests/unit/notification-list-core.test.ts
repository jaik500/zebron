import { describe, expect, it } from 'vitest';

import { listedUpdate } from '../../functions/src/notification-list-core';

const message = { category: 'support', title: 'Zebron Support replied', body: 'Printer: done', url: '/support/tickets/t1', tag: 'ticket-t1' };

describe('listedUpdate', () => {
  it('keeps jobs, support and bookings under their own name', () => {
    expect(listedUpdate(message)).toEqual({ id: 'support_ticket-t1', fields: { kind: 'support', title: message.title, body: message.body, link: message.url } });
    expect(listedUpdate({ ...message, category: 'jobs' })?.fields.kind).toBe('jobs');
    expect(listedUpdate({ ...message, category: 'bookings' })?.fields.kind).toBe('bookings');
  });

  it('leaves out what has its own list, and what has no line of its own', () => {
    for (const category of ['learning', 'community', 'messages', 'admin']) expect(listedUpdate({ ...message, category })).toBeNull();
    expect(listedUpdate({ ...message, tag: undefined })).toBeNull();
  });

  it("lists an administrator's notice under the application named", () => {
    expect(listedUpdate({ ...message, category: 'admin', listAs: 'jobs', listId: 'application-j1_u1' })?.id).toBe('jobs_application-j1_u1');
  });

  it('gives one line per ticket, and one per application on the same job', () => {
    expect(listedUpdate({ ...message, title: 'Again' })?.id).toBe(listedUpdate(message)?.id);
    const first = listedUpdate({ ...message, category: 'jobs', tag: 'application-j1', listId: 'application-j1_u1' });
    const second = listedUpdate({ ...message, category: 'jobs', tag: 'application-j1', listId: 'application-j1_u2' });
    expect(first?.id).not.toBe(second?.id);
  });

  it('makes safe ids, short texts and links that stay in Zebron', () => {
    const update = listedUpdate({ ...message, tag: 'support-[ZB/12] a.b', body: 'x'.repeat(900) });
    expect(update?.id).toBe('support_support-_ZB_12__a_b');
    expect(update?.fields.body).toHaveLength(300);
    for (const url of ['https://evil.example', '//evil.example', '/\\evil.example']) expect(listedUpdate({ ...message, url })?.fields.link).toBe('/notifications');
  });
});
