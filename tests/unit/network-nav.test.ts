import { describe, expect, it } from 'vitest';

import {
  activeNetworkDestination,
  badgeText,
  isNetworkRoute,
  networkMeItem,
  networkMessagesItem,
  networkNavItems,
} from '../../src/app/shared/components/app-nav-bar/network-nav';

/** The phone network bar (network plan 1f): where it shows and what is active. */
describe('Network navigation', () => {
  it('shows on RondConnect, the job board and company pages', () => {
    for (const url of ['/community', '/community?tab=for-you', '/community/people', '/community/chat?to=abc',
      '/community/users/u1', '/community/communities/c1', '/jobs', '/jobs/123', '/companies/acme', '/market', '/market/item/i1']) {
      expect(isNetworkRoute(url), url).toBe(true);
    }
  });

  it('keeps the usual bar elsewhere, in organizations and on the Community Standards', () => {
    for (const url of ['/', '/courses', '/partner/org/o1/community', '/community/standards', '/communityx', '/jobsite', '/marketplace']) {
      expect(isNetworkRoute(url), url).toBe(false);
    }
  });

  it('lists four destinations in the bar, and Me (for the ⋯ menu) pointing at the member', () => {
    const items = networkNavItems();
    expect(items.map((i) => i.key)).toEqual(['home', 'network', 'jobs', 'market']);
    expect(networkMessagesItem().url).toBe('/community/chat');
    expect(networkMeItem('u 1').url).toBe('/community/users/u%201');
  });

  it('marks the destination of the page', () => {
    expect(activeNetworkDestination('/community', 'u1')).toBe('home');
    expect(activeNetworkDestination('/community/post/p1', 'u1')).toBe('home');
    expect(activeNetworkDestination('/community/people?q=x', 'u1')).toBe('network');
    expect(activeNetworkDestination('/jobs/42', 'u1')).toBe('jobs');
    expect(activeNetworkDestination('/companies', 'u1')).toBe('jobs');
    expect(activeNetworkDestination('/community/chat?to=u2', 'u1')).toBe('messages');
    expect(activeNetworkDestination('/market', 'u1')).toBe('market');
    expect(activeNetworkDestination('/market/sell', 'u1')).toBe('market');
    expect(activeNetworkDestination('/community/users/u1', 'u1')).toBe('me');
    expect(activeNetworkDestination('/community/profile/edit', 'u1')).toBe('me');
    expect(activeNetworkDestination('/community/users/u2', 'u1')).toBeNull();
    expect(activeNetworkDestination('/community/communities/c1', 'u1')).toBeNull();
  });

  it('writes badges as short text', () => {
    expect(badgeText(0)).toBe('');
    expect(badgeText(3)).toBe('3');
    expect(badgeText(12)).toBe('9+');
  });
});
