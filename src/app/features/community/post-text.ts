import { hasFormatting, plainMessage } from '../../shared/text-format/text-format';

/**
 * The text of a RondConnect post, with the formatting of
 * shared/text-format/text-format.ts plus ++underlined++.
 *
 * Only posts saved with `formatted: true` are read for marks. Posts from
 * before (or without any formatting) show exactly as typed, so an old "*"
 * or "_" never changes how a post looks.
 */

interface PostText {
  content: string;
  formatted?: boolean;
}

/** Whether a post's text needs `formatted: true`. */
export function usesPostFormatting(content: string): boolean {
  return hasFormatting(content, { underline: true });
}

/** A post's text without formatting marks: previews, sharing, search. */
export function plainPostText(post: PostText): string {
  const content = post.content ?? '';
  return post.formatted ? plainMessage(content, { underline: true }) : content;
}

/** The start of a post's text, without marks. */
export function postExcerpt(post: PostText, max = 180): string {
  const text = plainPostText(post);
  return text.length > max ? `${text.substring(0, max).trim()}…` : text;
}
