/**
 * Zebron Kids: the educational games for children (/kids and /cm/jeux).
 *
 * Pure logic, no Angular: the list of games, the round makers, the word
 * lists and facts, and the progress kept on the device. Tested in
 * tests/unit/kids-games.test.ts. Plan: docs/KIDS-GAMES-PLAN.md.
 *
 * Privacy rule for every game: nothing about the child leaves the device.
 * No accounts, no typing, no server calls; the best score of each game is
 * kept in localStorage only (PROGRESS_KEY).
 */

import { formatMoney } from '../../core/country/money';

export type KidsLanguage = 'fr' | 'en';
export type KidsGameKey = 'count' | 'letters' | 'cameroon' | 'market' | 'puzzle' | 'riddles';
/** The games made of 10 questions from here; the puzzle (puzzle.ts) and the riddles (riddles.ts) have their own file. */
export type KidsQuizKey = Exclude<KidsGameKey, 'puzzle' | 'riddles'>;
export type KidsAges = '4-7' | '8-12';
/** Where the games are opened: /kids (site language) or /cm/jeux (French first). */
export type KidsArea = 'kids' | 'cm';
/** A number in [0, 1), like Math.random (tests pass their own). */
export type Random = () => number;

export interface KidsGame {
  key: KidsGameKey;
  /** Address under /kids. */
  slugEn: string;
  /** Address under /cm/jeux. */
  slugFr: string;
  ages: KidsAges;
  /** Also shown to the other age group (a game with easy and hard levels). */
  alsoAges?: KidsAges;
  /** Big picture on the game's card (emoji). */
  emoji: string;
}

export const KIDS_GAMES: readonly KidsGame[] = [
  { key: 'count', slugEn: 'count', slugFr: 'compter', ages: '4-7', emoji: '🥭' },
  { key: 'letters', slugEn: 'letters', slugFr: 'lettres', ages: '4-7', emoji: '🔤' },
  { key: 'cameroon', slugEn: 'cameroon', slugFr: 'cameroun', ages: '8-12', emoji: '🗺️' },
  { key: 'market', slugEn: 'market', slugFr: 'marche', ages: '8-12', emoji: '🧺' },
  { key: 'puzzle', slugEn: 'puzzle', slugFr: 'puzzle', ages: '4-7', alsoAges: '8-12', emoji: '🧩' },
  { key: 'riddles', slugEn: 'riddles', slugFr: 'devinettes', ages: '4-7', alsoAges: '8-12', emoji: '🤔' },
];

/** Questions in one game. */
export const ROUNDS_PER_GAME = 10;
/** Answer buttons per question. */
export const CHOICES_PER_ROUND = 3;

/** One question. */
export interface KidsRound {
  /** The question, in the game's language. */
  prompt: string;
  /** The picture (an emoji), shown `pictureCount` times (counting) or once. */
  picture: string;
  pictureCount: number;
  /** Several different pictures side by side (market game); replaces `picture`. */
  pictures?: string[];
  /** Text alternative for the picture (screen readers). */
  pictureLabel: string;
  /** A word shown under the picture (letters game: first letter hidden). */
  word?: string;
  /** The answer buttons, in the order shown; one of them is `answer`. */
  choices: string[];
  answer: string;
  /** Riddles: the picture once the answer is found. */
  foundPicture?: string;
  /** Riddles for 4-7: a picture on each answer, for children who do not read yet. */
  choicePictures?: Record<string, string>;
  /** Riddles: help after a wrong answer, and the explanation once found. */
  hint?: string;
  why?: string;
}

// ---------------------------------------------------------------------------
// Language, addresses
// ---------------------------------------------------------------------------

/** French when the language is French, English otherwise. */
export function kidsLanguage(languageCode: string | null | undefined): KidsLanguage {
  return (languageCode ?? '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

/** The game with this address (English or French), if any. */
export function gameBySlug(slug: string | null | undefined): KidsGame | undefined {
  const wanted = (slug ?? '').toLowerCase();
  return KIDS_GAMES.find((game) => game.slugEn === wanted || game.slugFr === wanted);
}

/** The landing page of an area. */
export function kidsHomePath(area: KidsArea): string {
  return area === 'cm' ? '/cm/jeux' : '/kids';
}

/** A game's address in an area: /kids/count, /cm/jeux/compter. */
export function gamePath(game: KidsGame, area: KidsArea): string {
  return `${kidsHomePath(area)}/${area === 'cm' ? game.slugFr : game.slugEn}`;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** A shuffled copy (Fisher–Yates). */
export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** `count` different items, in random order. */
function pickDistinct<T>(items: readonly T[], count: number, random: Random): T[] {
  return shuffle(items, random).slice(0, count);
}

/** The answer and distinct wrong answers, shuffled. */
function withDistractors(answer: string, pool: readonly string[], random: Random): string[] {
  const wrong = pickDistinct(
    [...new Set(pool)].filter((item) => item !== answer),
    CHOICES_PER_ROUND - 1,
    random,
  );
  return shuffle([answer, ...wrong], random);
}

// ---------------------------------------------------------------------------
// Game 1: Count the fruit (4–7)
// ---------------------------------------------------------------------------

/** Most things counted in one question. */
export const COUNT_MAX = 10;

const FRUIT: { emoji: string; fr: string; en: string; frOne: string; enOne: string }[] = [
  { emoji: '🥭', fr: 'mangues', en: 'mangoes', frOne: 'mangue', enOne: 'mango' },
  { emoji: '🍌', fr: 'bananes', en: 'bananas', frOne: 'banane', enOne: 'banana' },
  { emoji: '🥑', fr: 'avocats', en: 'avocados', frOne: 'avocat', enOne: 'avocado' },
  { emoji: '🍍', fr: 'ananas', en: 'pineapples', frOne: 'ananas', enOne: 'pineapple' },
  { emoji: '🍊', fr: 'oranges', en: 'oranges', frOne: 'orange', enOne: 'orange' },
  { emoji: '🥥', fr: 'noix de coco', en: 'coconuts', frOne: 'noix de coco', enOne: 'coconut' },
];

/** Three numbers from 1 to COUNT_MAX, close to the answer, one of them the answer. */
export function countChoices(answer: number, random: Random): number[] {
  const near = [-3, -2, -1, 1, 2, 3]
    .map((step) => answer + step)
    .filter((value) => value >= 1 && value <= COUNT_MAX);
  const wrong = pickDistinct(near, CHOICES_PER_ROUND - 1, random);
  return shuffle([answer, ...wrong], random);
}

export function makeCountRounds(language: KidsLanguage, random: Random): KidsRound[] {
  const rounds: KidsRound[] = [];
  let last = 0;
  for (let i = 0; i < ROUNDS_PER_GAME; i++) {
    // Never the same number twice in a row.
    let count = 1 + Math.floor(random() * COUNT_MAX);
    if (count === last) count = (count % COUNT_MAX) + 1;
    last = count;
    const fruit = FRUIT[Math.floor(random() * FRUIT.length)];
    const name = language === 'fr' ? fruit.fr : fruit.en;
    rounds.push({
      prompt: language === 'fr' ? `Combien de ${name} ?` : `How many ${name}?`,
      picture: fruit.emoji,
      pictureCount: count,
      pictureLabel: `${count} ${count === 1 ? (language === 'fr' ? fruit.frOne : fruit.enOne) : name}`,
      choices: countChoices(count, random).map(String),
      answer: String(count),
    });
  }
  return rounds;
}

// ---------------------------------------------------------------------------
// Game 2: First letter (4–7)
// ---------------------------------------------------------------------------

/** Words for the letters game: each starts with a plain capital letter (no accent). */
export const LETTER_WORDS: Record<KidsLanguage, { word: string; emoji: string }[]> = {
  fr: [
    { word: 'ananas', emoji: '🍍' },
    { word: 'ballon', emoji: '⚽' },
    { word: 'chat', emoji: '🐱' },
    { word: 'dauphin', emoji: '🐬' },
    { word: 'escargot', emoji: '🐌' },
    { word: 'fleur', emoji: '🌸' },
    { word: 'girafe', emoji: '🦒' },
    { word: 'hibou', emoji: '🦉' },
    { word: 'kiwi', emoji: '🥝' },
    { word: 'lion', emoji: '🦁' },
    { word: 'maison', emoji: '🏠' },
    { word: 'nuage', emoji: '☁️' },
    { word: 'oiseau', emoji: '🐦' },
    { word: 'pomme', emoji: '🍎' },
    { word: 'robot', emoji: '🤖' },
    { word: 'soleil', emoji: '☀️' },
    { word: 'tortue', emoji: '🐢' },
    { word: 'vache', emoji: '🐄' },
    { word: 'zèbre', emoji: '🦓' },
  ],
  en: [
    { word: 'apple', emoji: '🍎' },
    { word: 'ball', emoji: '⚽' },
    { word: 'cat', emoji: '🐱' },
    { word: 'dog', emoji: '🐶' },
    { word: 'egg', emoji: '🥚' },
    { word: 'fish', emoji: '🐟' },
    { word: 'goat', emoji: '🐐' },
    { word: 'hat', emoji: '🎩' },
    { word: 'juice', emoji: '🧃' },
    { word: 'kite', emoji: '🪁' },
    { word: 'lion', emoji: '🦁' },
    { word: 'moon', emoji: '🌙' },
    { word: 'owl', emoji: '🦉' },
    { word: 'pig', emoji: '🐷' },
    { word: 'queen', emoji: '👑' },
    { word: 'rabbit', emoji: '🐰' },
    { word: 'sun', emoji: '☀️' },
    { word: 'tree', emoji: '🌳' },
    { word: 'umbrella', emoji: '☂️' },
    { word: 'whale', emoji: '🐋' },
    { word: 'zebra', emoji: '🦓' },
  ],
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** The word with its first letter hidden: "pomme" → "_omme". */
export function hideFirstLetter(word: string): string {
  return `_${word.slice(1)}`;
}

export function makeLetterRounds(language: KidsLanguage, random: Random): KidsRound[] {
  return pickDistinct(LETTER_WORDS[language], ROUNDS_PER_GAME, random).map(({ word, emoji }) => {
    const answer = word[0].toUpperCase();
    return {
      // The word itself is not in the question: it would give the answer away.
      prompt: language === 'fr' ? 'Par quelle lettre commence ce mot ?' : 'Which letter does this word start with?',
      picture: emoji,
      pictureCount: 1,
      pictureLabel: word,
      word: hideFirstLetter(word),
      choices: withDistractors(answer, ALPHABET, random),
      answer,
    };
  });
}

// ---------------------------------------------------------------------------
// Game 3: Cameroon tour (8–12)
// ---------------------------------------------------------------------------

/** Cameroon's 10 regions and their capitals (chefs-lieux). */
export const CAMEROON_REGIONS: { fr: string; frOf: string; en: string; capital: string }[] = [
  { fr: 'Adamaoua', frOf: 'de l’Adamaoua', en: 'Adamawa', capital: 'Ngaoundéré' },
  { fr: 'Centre', frOf: 'du Centre', en: 'Centre', capital: 'Yaoundé' },
  { fr: 'Est', frOf: 'de l’Est', en: 'East', capital: 'Bertoua' },
  { fr: 'Extrême-Nord', frOf: 'de l’Extrême-Nord', en: 'Far North', capital: 'Maroua' },
  { fr: 'Littoral', frOf: 'du Littoral', en: 'Littoral', capital: 'Douala' },
  { fr: 'Nord', frOf: 'du Nord', en: 'North', capital: 'Garoua' },
  { fr: 'Nord-Ouest', frOf: 'du Nord-Ouest', en: 'North-West', capital: 'Bamenda' },
  { fr: 'Ouest', frOf: 'de l’Ouest', en: 'West', capital: 'Bafoussam' },
  { fr: 'Sud', frOf: 'du Sud', en: 'South', capital: 'Ebolowa' },
  { fr: 'Sud-Ouest', frOf: 'du Sud-Ouest', en: 'South-West', capital: 'Buea' },
];

interface Fact {
  emoji: string;
  fr: { prompt: string; answer: string; wrong: [string, string]; label: string };
  en: { prompt: string; answer: string; wrong: [string, string]; label: string };
}

/** General questions about Cameroon (each answer checked; keep them simple and stable). */
export const CAMEROON_FACTS: Fact[] = [
  {
    emoji: '🏛️',
    fr: { prompt: 'Quelle est la capitale du Cameroun ?', answer: 'Yaoundé', wrong: ['Douala', 'Garoua'], label: 'Un bâtiment officiel' },
    en: { prompt: 'What is the capital of Cameroon?', answer: 'Yaoundé', wrong: ['Douala', 'Garoua'], label: 'A government building' },
  },
  {
    emoji: '🎨',
    fr: { prompt: 'Quelles sont les couleurs du drapeau du Cameroun ?', answer: 'Vert, rouge, jaune', wrong: ['Bleu, blanc, rouge', 'Vert, blanc, orange'], label: 'Une palette de couleurs' },
    en: { prompt: 'What are the colours of the flag of Cameroon?', answer: 'Green, red, yellow', wrong: ['Blue, white, red', 'Green, white, orange'], label: 'A paint palette' },
  },
  {
    emoji: '🚩',
    fr: { prompt: 'Combien d’étoiles y a-t-il sur le drapeau du Cameroun ?', answer: '1', wrong: ['2', '5'], label: 'Un drapeau' },
    en: { prompt: 'How many stars are on the flag of Cameroon?', answer: '1', wrong: ['2', '5'], label: 'A flag' },
  },
  {
    emoji: '💬',
    fr: { prompt: 'Quelles sont les deux langues officielles du Cameroun ?', answer: 'Français et anglais', wrong: ['Français et espagnol', 'Anglais et portugais'], label: 'Des bulles de paroles' },
    en: { prompt: 'What are the two official languages of Cameroon?', answer: 'French and English', wrong: ['French and Spanish', 'English and Portuguese'], label: 'Speech bubbles' },
  },
  {
    emoji: '🌋',
    fr: { prompt: 'Quelle est la plus haute montagne du Cameroun ?', answer: 'Le mont Cameroun', wrong: ['Le mont Oku', 'Le mont Manengouba'], label: 'Une montagne' },
    en: { prompt: 'What is the highest mountain in Cameroon?', answer: 'Mount Cameroon', wrong: ['Mount Oku', 'Mount Manengouba'], label: 'A mountain' },
  },
  {
    emoji: '🪙',
    fr: { prompt: 'Quelle est la monnaie du Cameroun ?', answer: 'Le franc CFA', wrong: ['L’euro', 'Le dollar'], label: 'Une pièce de monnaie' },
    en: { prompt: 'What is the money of Cameroon called?', answer: 'The CFA franc', wrong: ['The euro', 'The dollar'], label: 'A coin' },
  },
  {
    emoji: '🗺️',
    fr: { prompt: 'Combien de régions compte le Cameroun ?', answer: '10', wrong: ['8', '12'], label: 'Une carte' },
    en: { prompt: 'How many regions does Cameroon have?', answer: '10', wrong: ['8', '12'], label: 'A map' },
  },
];

/** Region questions in one Cameroon tour; the rest are facts. */
export const REGION_ROUNDS = 6;

export function makeCameroonRounds(language: KidsLanguage, random: Random): KidsRound[] {
  const capitals = CAMEROON_REGIONS.map((region) => region.capital);
  const regionRounds = pickDistinct(CAMEROON_REGIONS, REGION_ROUNDS, random).map((region): KidsRound => ({
    prompt:
      language === 'fr'
        ? `Quelle ville est la capitale de la région ${region.frOf} ?`
        : `Which city is the capital of the ${region.en} Region?`,
    picture: '📍',
    pictureCount: 1,
    pictureLabel: language === 'fr' ? `Région ${region.frOf}` : `${region.en} Region`,
    choices: withDistractors(region.capital, capitals, random),
    answer: region.capital,
  }));
  const factRounds = pickDistinct(CAMEROON_FACTS, ROUNDS_PER_GAME - REGION_ROUNDS, random).map((fact): KidsRound => {
    const text = fact[language];
    return {
      prompt: text.prompt,
      picture: fact.emoji,
      pictureCount: 1,
      pictureLabel: text.label,
      choices: shuffle([text.answer, ...text.wrong], random),
      answer: text.answer,
    };
  });
  return shuffle([...regionRounds, ...factRounds], random);
}

/** The 10 questions of a game, in the child's language. */
export function makeRounds(key: KidsQuizKey, language: KidsLanguage, random: Random = Math.random): KidsRound[] {
  switch (key) {
    case 'count':
      return makeCountRounds(language, random);
    case 'letters':
      return makeLetterRounds(language, random);
    case 'cameroon':
      return makeCameroonRounds(language, random);
    case 'market':
      return makeMarketRounds(language, random);
  }
}

// ---------------------------------------------------------------------------
// Game 4: At the market, sums in FCFA (8–12)
// ---------------------------------------------------------------------------

/** Every price, total and change is a multiple of this (FCFA has no cents). */
export const MARKET_STEP = 25;
/** Coins and banknotes the child pays with (500 is a coin). */
export const MARKET_NOTES = [500, 1000, 2000, 5000] as const;

/** Market goods with realistic prices in FCFA (all multiples of 25). */
export const MARKET_ITEMS: { key: string; emoji: string; fr: string; en: string; prices: number[] }[] = [
  { key: 'plantains', emoji: '🍌', fr: 'des plantains', en: 'some plantains', prices: [200, 250, 300, 500] },
  { key: 'tomatoes', emoji: '🍅', fr: 'un tas de tomates', en: 'a pile of tomatoes', prices: [100, 150, 200, 250] },
  { key: 'bread', emoji: '🥖', fr: 'un pain', en: 'a loaf of bread', prices: [125, 150, 200, 250] },
  { key: 'beignets', emoji: '🍩', fr: 'des beignets', en: 'some beignets', prices: [50, 100, 150, 200] },
  { key: 'avocado', emoji: '🥑', fr: 'un avocat', en: 'an avocado', prices: [100, 150, 200, 250] },
  { key: 'fish', emoji: '🐟', fr: 'un poisson', en: 'a fish', prices: [500, 750, 1000] },
  { key: 'egg', emoji: '🥚', fr: 'un œuf', en: 'an egg', prices: [75, 100] },
  { key: 'peanuts', emoji: '🥜', fr: 'des arachides', en: 'some peanuts', prices: [50, 100, 150] },
];

export type MarketLevel = 'sum2' | 'change2' | 'change3';

/** The level of each of the 10 questions: easy first (two items), then change, then three items and change. */
export const MARKET_LEVELS: readonly MarketLevel[] = [
  'sum2', 'sum2', 'sum2', 'sum2', 'change2', 'change2', 'change2', 'change3', 'change3', 'change3',
];

/** One market question, in numbers. */
export interface MarketQuestion {
  level: MarketLevel;
  items: { key: string; price: number }[];
  total: number;
  /** The coin or note given (change questions only). */
  paid?: number;
  /** What the child must find: the total, or the change. */
  answer: number;
  choices: number[];
}

/** Wrong answers close to the right one: multiples of 25, never negative (never 0 for a total). */
export function marketChoices(answer: number, allowZero: boolean, random: Random): number[] {
  const near = [-100, -50, -25, 25, 50, 100]
    .map((step) => answer + step)
    .filter((value) => (allowZero ? value >= 0 : value > 0));
  const wrong = pickDistinct(near, CHOICES_PER_ROUND - 1, random);
  return shuffle([answer, ...wrong], random);
}

export function makeMarketQuestion(level: MarketLevel, random: Random): MarketQuestion {
  const count = level === 'change3' ? 3 : 2;
  const items = pickDistinct(MARKET_ITEMS, count, random).map((item) => ({
    key: item.key,
    price: item.prices[Math.floor(random() * item.prices.length)],
  }));
  const total = items.reduce((sum, item) => sum + item.price, 0);
  if (level === 'sum2') {
    return { level, items, total, answer: total, choices: marketChoices(total, false, random) };
  }
  // The smallest coin or note above the total, sometimes the next one up.
  const above = MARKET_NOTES.filter((note) => note > total);
  const paid = above[Math.min(above.length - 1, random() < 0.7 ? 0 : 1)] ?? MARKET_NOTES[MARKET_NOTES.length - 1];
  const change = paid - total;
  return { level, items, total, paid, answer: change, choices: marketChoices(change, true, random) };
}

/** "A", "A et B", "A, B et C". */
function listWords(words: string[], and: string): string {
  return words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} ${and} ${words[words.length - 1]}`;
}

export function makeMarketRounds(language: KidsLanguage, random: Random): KidsRound[] {
  // The site's format, with a full-width no-break space between thousands:
  // the narrow French one (U+202F) is too thin for children to see.
  const money = (amount: number) => formatMoney(amount, 'XAF', language).replace(/\u202f/g, '\u00a0');
  return MARKET_LEVELS.map((level) => {
    const question = makeMarketQuestion(level, random);
    const goods = question.items.map((entry) => {
      const item = MARKET_ITEMS.find((candidate) => candidate.key === entry.key)!;
      return { item, price: entry.price };
    });
    const bought = listWords(
      goods.map(({ item, price }) => `${language === 'fr' ? item.fr : item.en} (${money(price)})`),
      language === 'fr' ? 'et' : 'and',
    );
    let prompt: string;
    if (question.paid === undefined) {
      prompt = language === 'fr' ? `Tu achètes ${bought}. Combien payes-tu ?` : `You buy ${bought}. How much do you pay?`;
    } else {
      const coin = question.paid === 500;
      const given =
        language === 'fr'
          ? `${coin ? 'une pièce' : 'un billet'} de ${money(question.paid)}`
          : `a ${money(question.paid)} ${coin ? 'coin' : 'note'}`;
      prompt =
        language === 'fr'
          ? `Tu achètes ${bought}. Tu paies avec ${given}. Combien de monnaie te rend-on ?`
          : `You buy ${bought}. You pay with ${given}. How much change do you get?`;
    }
    return {
      prompt,
      picture: goods[0].item.emoji,
      pictures: goods.map(({ item }) => item.emoji),
      pictureCount: 1,
      pictureLabel: goods.map(({ item }) => (language === 'fr' ? item.fr : item.en)).join(', '),
      choices: question.choices.map(money),
      answer: money(question.answer),
    };
  });
}

// ---------------------------------------------------------------------------
// Score and progress (on this device only)
// ---------------------------------------------------------------------------

/** 0–3 stars for a score out of ROUNDS_PER_GAME (answers right on the first try). */
export function starsFor(score: number): number {
  if (score >= 9) return 3;
  if (score >= 6) return 2;
  if (score >= 1) return 1;
  return 0;
}

/** localStorage key: { [gameKey]: best score }. Nothing else is kept. */
export const PROGRESS_KEY = 'zebron.kids.progress';

/** The part of localStorage used here (tests pass a plain object). */
export interface KidsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type KidsProgress = Partial<Record<KidsGameKey, number>>;

/** Best scores kept on this device; anything unreadable counts as nothing. */
export function readProgress(storage: KidsStorage | null | undefined): KidsProgress {
  if (!storage) return {};
  try {
    const saved = JSON.parse(storage.getItem(PROGRESS_KEY) ?? '{}') as unknown;
    if (!saved || typeof saved !== 'object') return {};
    const progress: KidsProgress = {};
    for (const game of KIDS_GAMES) {
      const value = (saved as Record<string, unknown>)[game.key];
      if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= ROUNDS_PER_GAME) {
        progress[game.key] = value;
      }
    }
    return progress;
  } catch {
    return {};
  }
}

/** Keeps the score if it beats the best one; returns the progress now. */
export function recordScore(storage: KidsStorage | null | undefined, key: KidsGameKey, score: number): KidsProgress {
  const progress = readProgress(storage);
  const clean = Math.max(0, Math.min(ROUNDS_PER_GAME, Math.round(score)));
  if ((progress[key] ?? -1) >= clean) return progress;
  const next = { ...progress, [key]: clean };
  try {
    storage?.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private browsing): the game still works.
  }
  return next;
}

/** "Clear my stars". */
export function clearProgress(storage: KidsStorage | null | undefined): void {
  try {
    storage?.removeItem(PROGRESS_KEY);
  } catch {
    // Nothing to do.
  }
}
