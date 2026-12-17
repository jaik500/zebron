import { describe, expect, it } from 'vitest';

import {
  BIG_TEXT_MAX_LENGTH,
  BIG_TEXT_STYLES,
  bigTextFontSize,
  bigTextStyle,
} from '../../src/app/features/community/components/post-attachments/big-text-styles';
import { BIG_TEXT_ART, bigTextBackground } from '../../src/app/features/community/components/post-attachments/big-text-art';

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

describe('Occasion cards', () => {
  const occasions = BIG_TEXT_STYLES.filter((style) => style.occasion);

  it('has a drawing for every occasion and no orphan drawings', () => {
    expect(occasions.map((style) => style.key).sort()).toEqual(Object.keys(BIG_TEXT_ART).sort());
    expect(new Set(BIG_TEXT_STYLES.map((style) => style.key)).size).toBe(BIG_TEXT_STYLES.length);
  });

  it('keeps white text above 4.5:1 on every background', () => {
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((at) => {
        const part = parseInt(hex.slice(at, at + 2), 16) / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const style of BIG_TEXT_STYLES) {
      const colours = style.background.match(/#[0-9a-f]{6}/g)!;
      expect(colours).toHaveLength(2);
      for (const colour of colours) expect(1.05 / (light(colour) + 0.05), `${style.key} ${colour}`).toBeGreaterThan(4.5);
    }
  });

  it('draws inside the CSS, with nothing to download', () => {
    for (const style of occasions) {
      const background = bigTextBackground(style.key, style.background);
      expect(background).toContain('data:image/svg+xml,');
      expect(background).not.toMatch(/url\("(?!data:)/);
      expect(decodeURIComponent(background)).not.toMatch(/NaN|undefined|href/);
      expect(background.length).toBeLessThan(9000);
    }
    expect(bigTextBackground('teal', 'red')).toBe('red');
  });
});
