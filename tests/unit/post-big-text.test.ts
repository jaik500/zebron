import { describe, expect, it } from 'vitest';

import {
  BIG_TEXT_MAX_LENGTH,
  BIG_TEXT_STYLES,
  bigTextFontSize,
  bigTextStyle,
} from '../../src/app/features/community/components/post-attachments/post-big-text.component';

describe('Community big text posts', () => {
  it('uses a known style for short text without photos', () => {
    expect(bigTextStyle('teal', 'Thanks!')?.key).toBe('teal');
  });

  it('falls back to normal text for unknown styles, empty or long text, and photos', () => {
    expect(bigTextStyle('neon', 'Thanks!')).toBeNull();
    expect(bigTextStyle(undefined, 'Thanks!')).toBeNull();
    expect(bigTextStyle('teal', '   ')).toBeNull();
    expect(bigTextStyle('teal', 'x'.repeat(BIG_TEXT_MAX_LENGTH + 1))).toBeNull();
    expect(bigTextStyle('teal', 'x'.repeat(BIG_TEXT_MAX_LENGTH))?.key).toBe('teal');
    expect(bigTextStyle('teal', 'Thanks!', true)).toBeNull();
  });

  it('makes shorter text bigger, never wider than the card', () => {
    const sizes = ['Thanks!', 'Congratulations, team!', 'x'.repeat(40), 'x'.repeat(80), 'x'.repeat(150)].map(
      (text) => Number(/min\((\d+)px/.exec(bigTextFontSize(text))![1]),
    );
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect(new Set(sizes).size).toBe(sizes.length);
    for (const text of ['Hi', 'x'.repeat(150)]) {
      expect(bigTextFontSize(text)).toMatch(/^min\(\d+px, [\d.]+cqw\)$/);
    }
  });

  it('keeps style keys short and lower case (the post service only accepts those)', () => {
    for (const style of BIG_TEXT_STYLES) {
      expect(style.key).toMatch(/^[a-z]{1,12}$/);
    }
  });
});
