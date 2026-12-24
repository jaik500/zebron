import '@angular/compiler';
import { describe, expect, it } from 'vitest';

import { localDate } from '../../src/app/core/i18n/local-date.pipe';

describe('Dates in the language of the reader', () => {
  const day = new Date(2026, 11, 24, 8, 2);
  const plain = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, ' ');

  it('writes French dates in French and English ones as before', () => {
    expect(plain(localDate(day, 'mediumDate', 'en'))).toBe('Dec 24, 2026');
    expect(plain(localDate(day, 'mediumDate', 'fr'))).toBe('24 déc. 2026');
    expect(plain(localDate(day, 'short', 'fr'))).toBe('24/12/2026 08:02');
  });

  it('reads a day written as text without moving it, and shows nothing for no date', () => {
    expect(localDate('2026-12-24', 'mediumDate', 'fr')).toBe('24 déc. 2026');
    expect(localDate(null, 'short', 'fr')).toBeNull();
    expect(localDate('', 'short', 'en')).toBeNull();
  });
});
