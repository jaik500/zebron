import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Big text: a short post shown as large white text on a coloured card,
 * like "Thanks!" or "Congratulations, team!". The text stays plain text on
 * the post (searchable, read by screen readers, editable); only the look
 * changes. Stored as communityPosts.textStyle (one of the keys below).
 *
 *   <app-post-big-text [text]="post.content" [styleKey]="post.textStyle" />
 */

/** Longest text that can use big text. Longer posts show as normal text. */
export const BIG_TEXT_MAX_LENGTH = 150;

export interface BigTextStyle {
  key: string;
  label: string;
  /** Background; every colour keeps white text above 4.5:1 contrast. */
  background: string;
}

export const BIG_TEXT_STYLES: readonly BigTextStyle[] = [
  { key: 'teal', label: 'Teal', background: 'linear-gradient(135deg, #007979, #005a5a)' },
  { key: 'blue', label: 'Blue', background: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)' },
  { key: 'purple', label: 'Purple', background: 'linear-gradient(135deg, #7e22ce, #581c87)' },
  { key: 'rose', label: 'Rose', background: 'linear-gradient(135deg, #be123c, #881337)' },
  { key: 'orange', label: 'Orange', background: 'linear-gradient(135deg, #c2410c, #9a3412)' },
  { key: 'charcoal', label: 'Charcoal', background: 'linear-gradient(135deg, #334155, #0f172a)' },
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
  const length = (text ?? '').trim().length;
  if (!styleKey || hasPhotos || length === 0 || length > BIG_TEXT_MAX_LENGTH) return null;
  return BIG_TEXT_STYLES.find((style) => style.key === styleKey) ?? null;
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

@Component({
  selector: 'app-post-big-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (style(); as chosen) {
      <div
        class="flex min-h-[200px] items-center justify-center rounded-2xl px-6 py-8 text-center sm:min-h-[240px]"
        [style.background]="chosen.background"
        style="container-type: inline-size"
      >
        <p
          class="max-w-full whitespace-pre-line break-words font-bold leading-tight text-white"
          [style.font-size]="fontSize()"
        >{{ text().trim() }}</p>
      </div>
    }
  `,
})
export class PostBigTextComponent {
  readonly text = input.required<string>();
  readonly styleKey = input<string | null | undefined>(null);

  protected readonly style = computed(() => bigTextStyle(this.styleKey(), this.text()));
  protected readonly fontSize = computed(() => bigTextFontSize(this.text()));
}
