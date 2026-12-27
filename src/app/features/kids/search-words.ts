/**
 * Words of a search box that filters what is already on the page (Zebron Kids
 * and Zebron Stories). Runs in the browser; nothing is sent.
 */

/** Lower case, without accents or punctuation. */
export const plainWords = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** The words typed; none when nothing useful is typed. */
export const typedWords = (query: string): string[] => plainWords(query).split(' ').filter(Boolean);

/** Whether a plain text has every word typed; a word may be unfinished ("calab"). */
export const hasWords = (plain: string, words: readonly string[]): boolean => words.every((word) => ` ${plain}`.includes(` ${word}`));
