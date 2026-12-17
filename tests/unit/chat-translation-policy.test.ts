import { describe, expect, it } from 'vitest';

import {
  DAILY_CHARACTERS_PER_PERSON,
  OTHER_MONTHLY_CHARACTERS,
  PRODUCTION_MONTHLY_CHARACTERS,
  QUOTA_DAY_MESSAGE,
  QUOTA_MONTH_MESSAGE,
  baseLanguage,
  countCharacters,
  hasWords,
  overLimit,
  quotaDay,
  targetLanguage,
} from '../../functions/src/chat-translation-policy';
import { FR_MESSAGES } from '../../src/app/core/i18n/fr/messages';
import { hasWords as hasWordsInBrowser } from '../../src/app/features/community/chat/message-format';

/** Translating a message in Messages: limits and what can be translated. */
describe('chat translation policy', () => {
  it('stays inside the free 500,000 characters, production and staging together', () => {
    expect(PRODUCTION_MONTHLY_CHARACTERS + OTHER_MONTHLY_CHARACTERS).toBeLessThan(500_000);
  });

  it('stops at the month and at the person’s day, and allows exactly the limit', () => {
    expect(overLimit(10, 990, 0, 1000)).toBeNull();
    expect(overLimit(11, 990, 0, 1000)).toBe(QUOTA_MONTH_MESSAGE);
    expect(overLimit(1, 0, DAILY_CHARACTERS_PER_PERSON - 1, 1_000_000)).toBeNull();
    expect(overLimit(1, 0, DAILY_CHARACTERS_PER_PERSON, 1_000_000)).toBe(QUOTA_DAY_MESSAGE);
    expect(FR_MESSAGES[QUOTA_MONTH_MESSAGE]).toBeTruthy();
    expect(FR_MESSAGES[QUOTA_DAY_MESSAGE]).toBeTruthy();
  });

  it('counts the month in Pacific time, as Google does', () => {
    expect(quotaDay(new Date('2027-01-01T07:30:00Z'))).toBe('2026-12-31');
    expect(quotaDay(new Date('2027-01-01T08:30:00Z'))).toBe('2027-01-01');
  });

  it('knows its languages', () => {
    expect(targetLanguage('fr')).toBe('fr');
    expect(targetLanguage('de')).toBeNull();
    expect(baseLanguage('fr-CA')).toBe('fr');
    expect(countCharacters('né 😀')).toBe(4);
  });

  it('offers translation only when there are words, the same in the browser and on the server', () => {
    for (const [text, expected] of [
      ['Bonjour', true],
      ['ok voir https://zebron.org/market/abc', true],
      ['https://zebron.org/market/abc', false],
      ['moi@example.org', false],
      ['5000 👍', false],
      ['', false],
    ] as const) {
      expect(hasWords(text), text).toBe(expected);
      expect(hasWordsInBrowser(text), text).toBe(expected);
    }
  });
});
