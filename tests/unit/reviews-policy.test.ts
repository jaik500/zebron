import { describe, expect, it } from 'vitest';

import { REVIEW_KINDS, sellerKeyOf as clientSellerKeyOf } from '../../src/app/shared/reviews/review.model';
import {
  REVIEW_TAGS,
  REVIEW_TYPES,
  Totals,
  answeredAfter,
  bestProgress,
  changeTotals,
  checkReply,
  checkReview,
  checkSiteReview,
  courseEvidence,
  hasContact,
  hasHardLanguage,
  heldReason,
  itemRating,
  publicName,
  readTotals,
  reportHides,
  sellerKeyOf,
  withoutContact,
} from '../../functions/src/reviews-policy';

/** Shared reviews (ZEB-PLT-ARC-006): the checks behind reviewAction and moderateReview. */
describe('reviews policy', () => {
  describe('contact details', () => {
    it.each([
      'Write to me at paul.d@example.com please',
      'Call 677 12 34 56 7 for private lessons',
      'WhatsApp +237 677-123-456',
      'See https://example.com/offer',
      'Better on www.example.cm',
      'Go to example.fr/cours instead',
    ])('finds them in: %s', (text) => expect(hasContact(text)).toBe(true));

    it.each([
      'I finished on 2026-12-04 after 3 weeks.',
      'Lesson 4 took 45 minutes, lesson 5 took 30.',
      'Fini le 04.12.2026, très bon cours.',
      'I scored 85/100 and paid 12 000 FCFA.',
      'Node.js and e.g. arrays are explained well.',
    ])('leaves ordinary text: %s', (text) => expect(hasContact(text)).toBe(false));

    it('gives the same answer every time (the patterns keep no state)', () => {
      const text = 'Mail a@example.com';
      expect([hasContact(text), hasContact(text), hasContact(text)]).toEqual([true, true, true]);
    });

    it('removes only the contact details', () => {
      expect(withoutContact('Good course. Mail a@example.com or 677123456. Done 2026-12-04.')).toBe(
        'Good course. Mail [removed by Zebron] or [removed by Zebron]. Done 2026-12-04.',
      );
    });
  });

  it('finds insults with or without accents, and leaves words that only contain one', () => {
    expect(hasHardLanguage('You IDIOT')).toBe(true);
    expect(hasHardLanguage('Quel enculé')).toBe(true);
    expect(hasHardLanguage('Je vais te retrouver')).toBe(true);
    expect(hasHardLanguage('The class on computers in Dispute settlement was hard')).toBe(false);
  });

  it('checks the form: whole stars, a real text or none, known tags once, three at most', () => {
    expect(checkReview('course', { rating: 0 }).ok).toBe(false);
    expect(checkReview('course', { rating: 4.5 }).ok).toBe(false);
    expect(checkReview('course', { rating: 6 }).ok).toBe(false);
    expect(checkReview('course', { rating: 4, text: 'Too short' }).ok).toBe(false);
    expect(checkReview('course', { rating: 1, tags: ['clear', 'clear', 'nope', 'pace', 'too-hard', 'exercises'], language: 'fr' })).toEqual({
      ok: true,
      value: { rating: 1, tags: ['clear', 'pace', 'too-hard'], text: '', language: 'fr' },
    });
    const long = checkReview('course', { rating: 5, text: 'x'.repeat(900) });
    expect(long.ok && long.value.text.length).toBe(800);
  });

  it('keeps replies free of contact details and insults; an empty one removes the reply', () => {
    expect(checkReply('Call us on 677 123 456').ok).toBe(false);
    expect(checkReply('You are an idiot').ok).toBe(false);
    expect(checkReply('  ')).toEqual({ ok: true, value: '' });
  });

  it('opens a public review at half the lessons, with the best of the two languages', () => {
    expect(courseEvidence(bestProgress([undefined]))).toBeNull();
    expect(courseEvidence(bestProgress([{ percent: 49, status: 'in_progress' }]))).toBeNull();
    expect(courseEvidence(bestProgress([{ percent: 10 }, { percent: 50 }]))).toBe('halfway');
    expect(courseEvidence(bestProgress([{ percent: 90, status: 'completed' }, undefined]))).toBe('finished');
  });

  it('holds for a person when it should, and never because of the stars', () => {
    const ok = { text: 'A clear course with good exercises.', before: null, writtenToday: 0, itemThisHour: 0, accountAgeDays: 30 };
    expect(heldReason(ok)).toBeNull();
    expect(heldReason({ ...ok, before: 'published' })).toBeNull();
    expect(heldReason({ ...ok, text: 'Mail a@example.com' })).toBe('contact');
    expect(heldReason({ ...ok, text: 'Stupid teacher, really.' })).toBe('language');
    expect(heldReason({ ...ok, before: 'hidden' })).toBe('hidden-before');
    expect(heldReason({ ...ok, accountAgeDays: 6.9 })).toBe('new-account');
    expect(heldReason({ ...ok, writtenToday: 5 })).toBe('many');
    expect(heldReason({ ...ok, itemThisHour: 15 })).toBe('burst');
  });

  it('hides on a report only for private details or a young person, and not for the reviewed side', () => {
    expect(reportHides('private', false, false)).toBe(true);
    expect(reportHides('young-person', false, false)).toBe(true);
    expect(reportHides('private', true, false)).toBe(false);
    expect(reportHides('private', false, true)).toBe(false);
    expect(reportHides('insult', false, false)).toBe(false);
  });

  it('shows a first name and an initial, never an email address', () => {
    expect(publicName({ firstName: 'Paul', lastName: 'dibango' })).toBe('Paul D.');
    expect(publicName({ displayName: 'Amara Grace Kone' })).toBe('Amara K.');
    expect(publicName({ displayName: 'Amara' })).toBe('Amara');
    expect(publicName({ displayName: 'a@example.com' })).toBe('Zebron member');
    expect(publicName(undefined)).toBe('Zebron member');
  });

  it('keeps the totals right when a review is added, changed and removed', () => {
    const empty: Totals = readTotals(undefined);
    const added = changeTotals(empty, null, { rating: 5, tags: ['clear'] });
    const two = changeTotals(added, null, { rating: 2, tags: ['too-fast'] });
    expect(itemRating(two)).toEqual({ average: 3.5, count: 2 });
    const changed = changeTotals(two, { rating: 2, tags: ['too-fast'] }, { rating: 4, tags: [] });
    expect(changed).toEqual({ count: 2, sum: 9, stars: { 2: 0, 4: 1, 5: 1 }, tags: { clear: 1, 'too-fast': 0 } });
    const removed = changeTotals(changeTotals(changed, { rating: 4, tags: [] }, null), { rating: 5, tags: ['clear'] }, null);
    expect(itemRating(removed)).toEqual({ average: 0, count: 0 });
    // A repeated removal never goes below zero.
    expect(changeTotals(removed, { rating: 5, tags: [] }, null).count).toBe(0);
    expect(empty).toEqual({ count: 0, sum: 0, stars: {}, tags: {} });
  });

  it('knows who sells an item, and an answer only from the seller', () => {
    expect(sellerKeyOf({ sellerId: 'sam' })).toBe('m-sam');
    expect(sellerKeyOf({ sellerId: 'sam', company: { id: 'shop' } })).toBe('c-shop');
    expect(clientSellerKeyOf({ sellerId: 'sam', company: { id: 'shop' } })).toBe('c-shop');
    expect(answeredAfter(['bea', 'sam'], 'sam')).toBe(true);
    expect(answeredAfter(['bea'], 'sam')).toBe(false);
    expect(answeredAfter([''], '')).toBe(false);
  });

  it('has the same tags on the server and in the browser', () => {
    for (const type of REVIEW_TYPES) expect(Object.keys(REVIEW_KINDS[type].tags)).toEqual([...REVIEW_TAGS[type]]);
  });

  it('checks a home page review', () => {
    expect(checkSiteReview({ rating: 5, text: 'The courses helped me a lot.', displayName: ' ' }).ok).toBe(false);
    expect(checkSiteReview({ rating: 5, text: 'Short', displayName: 'Amara' }).ok).toBe(false);
    expect(checkSiteReview({ rating: 5, text: 'The courses helped me a lot.', displayName: 'Amara', about: ' Graduate ' })).toEqual({
      ok: true,
      value: { rating: 5, text: 'The courses helped me a lot.', displayName: 'Amara', about: 'Graduate' },
    });
  });
});
