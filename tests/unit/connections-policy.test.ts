import { describe, expect, it } from 'vitest';

import {
  INVITE_COOLDOWN_DAYS,
  decideConnection,
  pairId,
  personCard,
} from '../../functions/src/connections-policy';
import { connectionState, readConnection } from '../../src/app/features/community/models/connections';

const NOW = Date.UTC(2026, 11, 12);
const DAY = 86_400_000;
const pending = (requesterId: string) => ({ status: 'pending' as const, requesterId, recipientId: requesterId === 'a' ? 'b' : 'a', closedAtMs: 0 });

/** Connections (connectionAction): what each action does. */
describe('connections policy', () => {
  it('names the pair the same way from both sides', () => {
    expect(pairId('b', 'a')).toBe('a_b');
    expect(pairId('a', 'b')).toBe('a_b');
  });

  it('invites when there is nothing yet, and accepts an invitation the other way', () => {
    expect(decideConnection('request', 'a', null, NOW)).toEqual({ kind: 'invite' });
    expect(decideConnection('request', 'a', pending('b'), NOW)).toEqual({ kind: 'accept' });
  });

  it('refuses a second invitation and inviting a connection', () => {
    expect(decideConnection('request', 'a', pending('a'), NOW)).toMatchObject({ kind: 'refuse', code: 'already-exists' });
    expect(decideConnection('request', 'a', { ...pending('a'), status: 'accepted' }, NOW)).toMatchObject({ kind: 'refuse', code: 'already-exists' });
  });

  it('waits three weeks after an ignored or withdrawn invitation, for the same sender only', () => {
    const closed = { status: 'ignored' as const, requesterId: 'a', recipientId: 'b', closedAtMs: NOW - 2 * DAY };
    expect(decideConnection('request', 'a', closed, NOW)).toMatchObject({ kind: 'refuse', code: 'failed-precondition', retryAfterMs: closed.closedAtMs + INVITE_COOLDOWN_DAYS * DAY });
    expect(decideConnection('request', 'a', { ...closed, status: 'withdrawn' }, NOW + 18 * DAY)).toMatchObject({ kind: 'refuse' });
    expect(decideConnection('request', 'a', closed, NOW + 20 * DAY)).toEqual({ kind: 'invite' });
    expect(decideConnection('request', 'b', closed, NOW)).toEqual({ kind: 'invite' });
  });

  it('lets only the invited member accept or ignore, and only the sender withdraw', () => {
    expect(decideConnection('accept', 'b', pending('a'), NOW)).toEqual({ kind: 'accept' });
    expect(decideConnection('ignore', 'b', pending('a'), NOW)).toEqual({ kind: 'ignore' });
    expect(decideConnection('accept', 'a', pending('a'), NOW)).toMatchObject({ kind: 'refuse', code: 'not-found' });
    expect(decideConnection('withdraw', 'a', pending('a'), NOW)).toEqual({ kind: 'withdraw' });
    expect(decideConnection('withdraw', 'b', pending('a'), NOW)).toMatchObject({ kind: 'refuse' });
    expect(decideConnection('accept', 'b', null, NOW)).toMatchObject({ kind: 'refuse' });
  });

  it('removes accepted connections only', () => {
    expect(decideConnection('remove', 'b', { ...pending('a'), status: 'accepted' }, NOW)).toEqual({ kind: 'remove' });
    expect(decideConnection('remove', 'b', pending('a'), NOW)).toMatchObject({ kind: 'refuse' });
  });

  it('keeps only the name, an https photo and the headline', () => {
    expect(personCard({ displayName: ' Ana ', photoUrl: 'javascript:x', headline: 'Dev', email: 'x@y' })).toEqual({ displayName: 'Ana', photoUrl: '', headline: 'Dev' });
    expect(personCard(undefined, 'Member').displayName).toBe('Member');
  });
});

describe('connections in the app', () => {
  const data = { userIds: ['a', 'b'], requesterId: 'a', recipientId: 'b', status: 'pending', people: { b: { displayName: 'Bea', photoUrl: '', headline: 'Designer' } } };

  it('reads the other member from the viewer side, and skips closed ones', () => {
    expect(readConnection('a_b', data, 'a')?.other).toEqual({ id: 'b', displayName: 'Bea', photoUrl: '', headline: 'Designer' });
    expect(readConnection('a_b', { ...data, status: 'ignored' }, 'a')).toBeNull();
    expect(readConnection('a_b', data, 'c')).toBeNull();
  });

  it('gives the viewer state', () => {
    expect(connectionState('a', null)).toBe('none');
    expect(connectionState('a', { status: 'pending', requesterId: 'a' })).toBe('sent');
    expect(connectionState('b', { status: 'pending', requesterId: 'a' })).toBe('received');
    expect(connectionState('b', { status: 'accepted', requesterId: 'a' })).toBe('connected');
    expect(connectionState('b', { status: 'withdrawn', requesterId: 'a' })).toBe('none');
  });
});
