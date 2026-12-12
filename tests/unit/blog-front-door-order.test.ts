import { describe, expect, it } from 'vitest';

import { orderForFrontDoor } from '../../src/app/features/blog/blog.model';

/** The home page lists Cameroon posts last; the Cameroon front door (/cm) lists them first (blog.model.ts). */
describe('Blog order on the front doors', () => {
  const post = (id: string, countries: string[], pinned = false) => ({ id, countries, pinned });
  // Newest first, as loaded.
  const concours = post('concours-2027', ['CM']);
  const dmv = post('dmv-job-market', ['US']);
  const everywhere = post('ai-careers', []);
  const deido = post('rond-point-deido', ['CM']);
  const both = post('passport-both', ['US', 'CM']);
  const pinnedCm = post('pinned-cameroon', ['CM'], true);
  const posts = [concours, dmv, everywhere, deido, both, pinnedCm];
  const ids = (list: { id: string }[]) => list.map((p) => p.id);

  it('home: United States and every-country posts first, Cameroon posts last', () => {
    expect(ids(orderForFrontDoor(posts, 'home'))).toEqual([dmv.id, everywhere.id, both.id, pinnedCm.id, concours.id, deido.id]);
  });

  it('cm: Cameroon posts first, then every-country posts; United States only left out', () => {
    expect(ids(orderForFrontDoor(posts, 'cm'))).toEqual([pinnedCm.id, concours.id, deido.id, both.id, everywhere.id]);
  });

  it('pins first within a group, and keeps the loaded order otherwise', () => {
    const pinnedUs = post('pinned-us', ['US'], true);
    expect(ids(orderForFrontDoor([dmv, everywhere, pinnedUs], 'home'))).toEqual([pinnedUs.id, dmv.id, everywhere.id]);
  });

  it('copes with no posts and missing country lists', () => {
    expect(orderForFrontDoor([], 'home')).toEqual([]);
    const old = { id: 'old', countries: undefined as unknown as string[], pinned: false };
    expect(ids(orderForFrontDoor([deido, old], 'home'))).toEqual(['old', deido.id]);
    expect(ids(orderForFrontDoor([old, deido], 'cm'))).toEqual([deido.id, 'old']);
  });
});
