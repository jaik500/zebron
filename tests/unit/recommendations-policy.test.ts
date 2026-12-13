import { describe, expect, it } from 'vitest';

import { MAX_TEXT, cleanRecommendation, nextStatus } from '../../functions/src/recommendations-policy';

/** Written recommendations (recommendationAction): text checks and status changes. */
describe('recommendations policy', () => {
  it('accepts a known relationship and tidy text', () => {
    expect(cleanRecommendation('colleague', '  Ana is precise and kind.\r\n\r\n\r\nHire her.  ')).toEqual({
      relationship: 'colleague',
      text: 'Ana is precise and kind.\n\nHire her.',
    });
  });

  it('refuses an unknown relationship, too short or too long text', () => {
    expect(cleanRecommendation('boss', 'A long enough recommendation text.')).toHaveProperty('error');
    expect(cleanRecommendation('client', 'Too short')).toHaveProperty('error');
    expect(cleanRecommendation('client', 'x'.repeat(MAX_TEXT + 1))).toHaveProperty('error');
    expect(cleanRecommendation('client', 'x'.repeat(MAX_TEXT))).not.toHaveProperty('error');
    expect(cleanRecommendation('client', 42)).toHaveProperty('error');
  });

  it('moves between pending, shown and hidden only as allowed', () => {
    expect(nextStatus('accept', 'pending')).toBe('shown');
    expect(nextStatus('hide', 'shown')).toBe('hidden');
    expect(nextStatus('show', 'hidden')).toBe('shown');
    expect(nextStatus('show', 'pending')).toBeNull();
    expect(nextStatus('accept', 'shown')).toBeNull();
    expect(nextStatus('hide', 'pending')).toBeNull();
  });
});
