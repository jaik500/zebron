/** The looks of big text posts (post-big-text.component.ts): colours and occasions. */

/** Longest text that can use big text. Longer posts show as normal text. */
export const BIG_TEXT_MAX_LENGTH = 150;

export interface BigTextStyle {
  /** Up to 12 letters a-z (firestore.rules and the post service check it). */
  key: string;
  label: string;
  /** Occasion cards have drawings along the edges (big-text-art.ts). */
  occasion?: boolean;
  /** Background colours; every colour keeps white text above 4.5:1 contrast. */
  background: string;
}

export const BIG_TEXT_STYLES: readonly BigTextStyle[] = [
  { key: 'teal', label: 'Teal', background: 'linear-gradient(135deg, #007979, #005a5a)' },
  { key: 'blue', label: 'Blue', background: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)' },
  { key: 'purple', label: 'Purple', background: 'linear-gradient(135deg, #7e22ce, #581c87)' },
  { key: 'rose', label: 'Rose', background: 'linear-gradient(135deg, #be123c, #881337)' },
  { key: 'orange', label: 'Orange', background: 'linear-gradient(135deg, #c2410c, #9a3412)' },
  { key: 'charcoal', label: 'Charcoal', background: 'linear-gradient(135deg, #334155, #0f172a)' },
  { key: 'christmas', label: 'Christmas', occasion: true, background: 'linear-gradient(160deg, #b91c1c, #7f1d1d)' },
  { key: 'newyear', label: 'New Year', occasion: true, background: 'linear-gradient(160deg, #312e81, #0f172a)' },
  { key: 'birthday', label: 'Birthday', occasion: true, background: 'linear-gradient(160deg, #a21caf, #701a75)' },
  { key: 'congrats', label: 'Congratulations', occasion: true, background: 'linear-gradient(160deg, #1e40af, #172554)' },
  { key: 'wedding', label: 'Wedding', occasion: true, background: 'linear-gradient(160deg, #9d174d, #701a3b)' },
  { key: 'condolences', label: 'Condolences', occasion: true, background: 'linear-gradient(160deg, #475569, #1e293b)' },
  { key: 'thankyou', label: 'Thank you', occasion: true, background: 'linear-gradient(160deg, #047857, #064e3b)' },
];

/**
 * The style to show, or null for normal text: an unknown key, text that is
 * empty or too long (for example after an edit), or a post with photos.
 */
export function bigTextStyle(
  styleKey: string | null | undefined,
  text: string | null | undefined,
  hasPhotos = false,
): BigTextStyle | null {
  if (!styleKey || !fitsBigText(text, hasPhotos)) return null;
  return BIG_TEXT_STYLES.find((style) => style.key === styleKey) ?? null;
}

/** Some text, at most BIG_TEXT_MAX_LENGTH characters, and no photos. */
export function fitsBigText(text: string | null | undefined, hasPhotos = false): boolean {
  const length = (text ?? '').trim().length;
  return !hasPhotos && length > 0 && length <= BIG_TEXT_MAX_LENGTH;
}

/**
 * Letter size for the text: the shorter the text, the bigger, and never
 * wider than the card (cqw = percent of the card's width), so the text
 * always fits the space.
 */
export function bigTextFontSize(text: string): string {
  const length = text.trim().length;
  const [pixels, width] =
    length <= 10 ? [56, 16] : length <= 25 ? [44, 12] : length <= 50 ? [34, 10] : length <= 90 ? [26, 8.5] : [21, 7];
  return `min(${pixels}px, ${width}cqw)`;
}
