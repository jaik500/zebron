/**
 * Market search (/market), all in the browser on the one list download:
 * forgiving like Facebook Marketplace's search box.
 *
 * - The start of a word is enough ("tel" finds "telephone").
 * - Everyday, French and English words find each other ("frigo" finds
 *   "refrigerateur", "portable" finds phones): SYNONYM_GROUPS.
 * - Small typos are forgiven ("samsumg" finds "samsung"): one letter off
 *   from 4 letters, two from 8.
 * - Items with every word come first; when none has them all, the closest
 *   ones show, marked so the page can say "No exact matches".
 *
 * Pure: unit tested in tests/unit/market-search.test.ts.
 */

import { normaliseText, searchWords } from '../community/models/people-directory';

/**
 * Words that mean the same to a buyer (lower case, no accents). A typed
 * word that starts one of a group's words also looks for the others.
 */
export const SYNONYM_GROUPS: readonly string[][] = [
  ['phone', 'telephone', 'portable', 'smartphone', 'mobile', 'cellulaire'],
  ['laptop', 'ordinateur', 'pc', 'computer', 'notebook', 'macbook'],
  ['tv', 'television', 'tele', 'televiseur'],
  ['fridge', 'frigo', 'refrigerateur', 'refrigerator'],
  ['freezer', 'congelateur', 'congelo'],
  ['washing', 'lave', 'lavage'],
  ['sofa', 'canape', 'salon', 'couch'],
  ['bed', 'lit'],
  ['mattress', 'matelas'],
  ['chair', 'chaise', 'fauteuil'],
  ['wardrobe', 'armoire', 'placard'],
  ['shoes', 'chaussures', 'baskets', 'sneakers'],
  ['dress', 'robe'],
  ['shirt', 'chemise'],
  ['trousers', 'pantalon', 'pants', 'jeans'],
  ['bag', 'sac'],
  ['watch', 'montre'],
  ['car', 'voiture', 'vehicule', 'auto'],
  ['motorbike', 'moto', 'motorcycle', 'bensikin'],
  ['truck', 'camion'],
  ['tyre', 'tire', 'pneu', 'pneus'],
  ['generator', 'groupe', 'generateur'],
  ['cement', 'ciment'],
  ['iron', 'fer'],
  ['sheet', 'tole', 'toles'],
  ['tarpaulin', 'bache'],
  ['bike', 'velo', 'bicycle'],
  ['book', 'livre', 'livres'],
  ['speaker', 'enceinte', 'baffle'],
  ['headphones', 'casque', 'ecouteurs', 'earphones'],
  ['charger', 'chargeur'],
  ['gas', 'gaz', 'bouteille'],
  ['stove', 'cuisiniere', 'rechaud'],
  ['fan', 'ventilateur', 'ventilo'],
  ['air', 'climatiseur', 'clim', 'conditioner'],
  ['solar', 'solaire', 'panneau'],
  ['baby', 'bebe', 'enfant'],
  ['house', 'maison'],
  ['free', 'gratuit', 'offert'],
];

const SYNONYMS = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const word of group) SYNONYMS.set(word, Array.from(new Set([...(SYNONYMS.get(word) ?? []), ...group])));
}

const alternativesCache = new Map<string, string[]>();

/** The words a typed word also stands for (itself first). */
export function alternatives(word: string): string[] {
  const cached = alternativesCache.get(word);
  if (cached) return cached;
  const found = new Set<string>([word]);
  for (const [key, group] of SYNONYMS) {
    if (key === word || (word.length >= 3 && key.startsWith(word))) group.forEach((w) => found.add(w));
  }
  const list = [...found];
  if (alternativesCache.size > 500) alternativesCache.clear();
  alternativesCache.set(word, list);
  return list;
}

/** Edit distance, giving up once it passes `max` (returns max + 1). */
export function distanceWithin(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      // A swap of two letters ("smasung") counts as one.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) current[j] = Math.min(current[j], before[j - 2] + 1);
      best = Math.min(best, current[j]);
    }
    if (best > max) return max + 1;
    before = previous;
    previous = current;
  }
  return previous[b.length];
}

/** Typos forgiven: none under 4 letters, one up to 7, two from 8. */
function typosAllowed(word: string): number {
  return word.length < 4 ? 0 : word.length < 8 ? 1 : 2;
}

/**
 * How well one typed word matches an item's words: 3 the start of a word,
 * 2 a word that means the same, 1 a small typo, 0 not at all.
 */
export function wordMatch(typed: string, words: readonly string[]): number {
  if (words.some((w) => w.startsWith(typed))) return 3;
  const others = alternatives(typed).slice(1);
  if (others.some((alt) => words.some((w) => w.startsWith(alt)))) return 2;
  const max = typosAllowed(typed);
  if (max && words.some((w) => w.length >= 3 && (distanceWithin(typed, w, max) <= max || distanceWithin(typed, w.slice(0, typed.length), max) <= max))) {
    return 1;
  }
  return 0;
}

export interface SearchScore {
  /** Typed words found. */
  matched: number;
  /** Typed words in all (at most 6). */
  of: number;
  /** For ordering: higher first. */
  score: number;
}

/** The typed words (at most 6, no repeats). */
export function typedWords(text: string): string[] {
  return Array.from(new Set(searchWords(text))).slice(0, 6);
}

/** How an item matches the typed words; title words count a little more. */
export function scoreItem(item: { words: readonly string[]; title: string }, typed: readonly string[]): SearchScore {
  const own = item.words.length ? item.words : searchWords(item.title);
  const titleWords = searchWords(item.title);
  let matched = 0;
  let score = 0;
  for (const word of typed) {
    const m = wordMatch(word, own);
    if (!m) continue;
    matched++;
    score += m * 10 + (titleWords.some((w) => w.startsWith(word)) ? 5 : 0);
  }
  return { matched, of: typed.length, score };
}

/**
 * Which items a search keeps: those with every word; if none has them all,
 * the closest (all words but one, or any word for one or two words typed).
 */
export function searchItems<T extends { words: readonly string[]; title: string }>(
  items: readonly T[],
  text: string,
): { items: { item: T; score: number }[]; exact: boolean } {
  const typed = typedWords(text);
  if (!typed.length) return { items: items.map((item) => ({ item, score: 0 })), exact: true };
  const scored = items.map((item) => ({ item, s: scoreItem(item, typed) }));
  const full = scored.filter(({ s }) => s.matched === s.of);
  if (full.length) return { items: full.map(({ item, s }) => ({ item, score: s.score })), exact: true };
  const need = typed.length <= 2 ? 1 : typed.length - 1;
  return { items: scored.filter(({ s }) => s.matched >= need).map(({ item, s }) => ({ item, score: s.score })), exact: false };
}

export interface Suggestion {
  /** What goes in the search box. */
  text: string;
  kind: 'recent' | 'search' | 'category';
  /** Category key, for kind category. */
  category?: string;
  /** Items it finds, for kind search. */
  count?: number;
}

/**
 * Suggestions under the search box: the member's recent searches that start
 * with the text, categories whose name matches, then the first words of
 * matching titles ("iphone 12 pro"), most items first. At most 8.
 */
export function suggestions(
  items: readonly { words: readonly string[]; title: string }[],
  text: string,
  recent: readonly string[],
  categories: readonly { key: string; label: string; words: string }[],
): Suggestion[] {
  const typed = normaliseText(text);
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  const add = (s: Suggestion) => {
    const key = normaliseText(s.text);
    if (!key || seen.has(key) || out.length >= 8) return;
    seen.add(key);
    out.push(s);
  };
  for (const r of recent) if (!typed || normaliseText(r).startsWith(typed)) add({ text: r, kind: 'recent' });
  if (!typed) return out.slice(0, 6);

  const words = typedWords(text);
  for (const c of categories) {
    if (words.every((w) => searchWords(`${c.label} ${c.words}`).some((cw) => cw.startsWith(w)))) add({ text: c.label, kind: 'category', category: c.key });
  }
  const counts = new Map<string, { text: string; count: number }>();
  for (const item of searchItems(items, text).items) {
    const titleWords = item.item.title.replace(/\s+/g, ' ').trim().split(' ');
    // From the first title word that matches, up to 3 words: "iPhone 12 Pro".
    const start = Math.max(0, titleWords.findIndex((w) => words.some((t) => normaliseText(w).startsWith(t))));
    const phrase = titleWords.slice(start, start + 3).join(' ').replace(/[,.;:!?-]+$/, '');
    const key = normaliseText(phrase);
    if (key.length < 2) continue;
    const entry = counts.get(key) ?? { text: phrase, count: 0 };
    entry.count++;
    counts.set(key, entry);
  }
  [...counts.values()]
    .sort((a, b) => b.count - a.count || a.text.length - b.text.length)
    .forEach((e) => add({ text: e.text, kind: 'search', count: e.count }));
  return out;
}

/** Recent searches after one more: newest first, no repeats, at most 6. */
export function rememberSearch(recent: readonly string[], text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, 60);
  if (clean.length < 2) return [...recent];
  return [clean, ...recent.filter((r) => normaliseText(r) !== normaliseText(clean))].slice(0, 6);
}
