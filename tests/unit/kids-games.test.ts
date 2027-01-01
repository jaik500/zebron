import { describe, expect, it } from 'vitest';

import { formatMoney } from '../../src/app/core/country/money';
import { filterGames } from '../../src/app/features/kids/kids-filter';
import {
  CAMEROON_FACTS,
  CAMEROON_REGIONS,
  CHOICES_PER_ROUND,
  COUNT_MAX,
  KIDS_GAMES,
  KidsQuizKey,
  KidsStorage,
  LETTER_WORDS,
  MARKET_ITEMS,
  MARKET_LEVELS,
  MARKET_NOTES,
  MARKET_STEP,
  PROGRESS_KEY,
  REGION_ROUNDS,
  ROUNDS_PER_GAME,
  clearProgress,
  countChoices,
  gameBySlug,
  gamePath,
  hideFirstLetter,
  kidsLanguage,
  makeMarketQuestion,
  makeRounds,
  marketChoices,
  readProgress,
  recordScore,
  shuffle,
  starsFor,
} from '../../src/app/features/kids/kids-games';
import { isKidsRoute } from '../../src/app/features/kids/kids-route';

/** A repeatable random number source (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function memoryStorage(initial: Record<string, string> = {}): KidsStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

const KEYS: KidsQuizKey[] = ['count', 'letters', 'cameroon', 'market'];

/** Zebron Kids games (/kids, /cm/jeux): rounds, addresses and on-device progress. */
describe('Kids games', () => {
  describe('every game', () => {
    for (const key of KEYS) {
      for (const language of ['fr', 'en'] as const) {
        it(`${key} (${language}): 10 questions, 3 different choices, one of them right`, () => {
          for (let seed = 1; seed <= 30; seed++) {
            const rounds = makeRounds(key, language, seeded(seed));
            expect(rounds).toHaveLength(ROUNDS_PER_GAME);
            for (const round of rounds) {
              expect(round.choices).toHaveLength(CHOICES_PER_ROUND);
              expect(new Set(round.choices).size).toBe(CHOICES_PER_ROUND);
              expect(round.choices).toContain(round.answer);
              expect(round.prompt.trim()).not.toBe('');
              expect(round.pictureLabel.trim()).not.toBe('');
            }
          }
        });
      }
    }
  });

  describe('Count the fruit', () => {
    it('shows as many pictures as the answer, from 1 to 10', () => {
      for (let seed = 1; seed <= 50; seed++) {
        for (const round of makeRounds('count', 'en', seeded(seed))) {
          expect(round.pictureCount).toBe(Number(round.answer));
          expect(round.pictureCount).toBeGreaterThanOrEqual(1);
          expect(round.pictureCount).toBeLessThanOrEqual(COUNT_MAX);
        }
      }
    });

    it('never asks the same number twice in a row', () => {
      for (let seed = 1; seed <= 50; seed++) {
        const answers = makeRounds('count', 'fr', seeded(seed)).map((r) => r.answer);
        answers.slice(1).forEach((answer, i) => expect(answer).not.toBe(answers[i]));
      }
    });

    it('offers numbers close to the answer and within 1 to 10', () => {
      for (const answer of [1, 2, 5, 9, 10]) {
        const choices = countChoices(answer, seeded(answer));
        expect(choices).toContain(answer);
        for (const choice of choices) {
          expect(choice).toBeGreaterThanOrEqual(1);
          expect(choice).toBeLessThanOrEqual(COUNT_MAX);
          expect(Math.abs(choice - answer)).toBeLessThanOrEqual(3);
        }
      }
    });

    it('asks in the child’s language', () => {
      expect(makeRounds('count', 'fr', seeded(3))[0].prompt).toMatch(/^Combien de .+ \?$/);
      expect(makeRounds('count', 'en', seeded(3))[0].prompt).toMatch(/^How many .+\?$/);
    });
  });

  describe('First letter', () => {
    it('has enough words, each starting with a plain letter, no word twice', () => {
      for (const language of ['fr', 'en'] as const) {
        const words = LETTER_WORDS[language];
        expect(words.length).toBeGreaterThanOrEqual(ROUNDS_PER_GAME);
        expect(new Set(words.map((w) => w.word)).size).toBe(words.length);
        for (const { word } of words) expect(word[0]).toMatch(/^[a-z]$/);
      }
    });

    it('asks for the first letter of the word, hidden in the word shown', () => {
      for (let seed = 1; seed <= 20; seed++) {
        const rounds = makeRounds('letters', 'fr', seeded(seed));
        expect(new Set(rounds.map((r) => r.pictureLabel)).size).toBe(ROUNDS_PER_GAME);
        for (const round of rounds) {
          expect(round.answer).toBe(round.pictureLabel[0].toUpperCase());
          expect(round.word).toBe(hideFirstLetter(round.pictureLabel));
          expect(round.prompt).not.toContain(round.pictureLabel);
          for (const choice of round.choices) expect(choice).toMatch(/^[A-Z]$/);
        }
      }
    });

    it('hides only the first letter', () => {
      expect(hideFirstLetter('pomme')).toBe('_omme');
      expect(hideFirstLetter('zèbre')).toBe('_èbre');
    });
  });

  describe('Cameroon tour', () => {
    it('knows the 10 regions and their capitals', () => {
      expect(CAMEROON_REGIONS).toHaveLength(10);
      const capitals = Object.fromEntries(CAMEROON_REGIONS.map((r) => [r.en, r.capital]));
      expect(capitals).toMatchObject({
        Centre: 'Yaoundé',
        Littoral: 'Douala',
        'North-West': 'Bamenda',
        'South-West': 'Buea',
        'Far North': 'Maroua',
        Adamawa: 'Ngaoundéré',
      });
    });

    it('mixes 6 region questions with 4 facts, never the same question twice', () => {
      for (let seed = 1; seed <= 30; seed++) {
        const rounds = makeRounds('cameroon', 'fr', seeded(seed));
        expect(new Set(rounds.map((r) => r.prompt)).size).toBe(ROUNDS_PER_GAME);
        expect(rounds.filter((r) => r.picture === '📍')).toHaveLength(REGION_ROUNDS);
      }
    });

    it('every fact has the right answer among different choices in both languages', () => {
      for (const fact of CAMEROON_FACTS) {
        for (const text of [fact.fr, fact.en]) {
          expect(new Set([text.answer, ...text.wrong]).size).toBe(3);
        }
      }
    });

    it('uses French grammar for the region names', () => {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        makeRounds('cameroon', 'fr', seeded(seed)).forEach((r) => prompts.add(r.prompt));
      }
      expect(prompts).toContain('Quelle ville est la capitale de la région du Littoral ?');
      expect(prompts).toContain('Quelle ville est la capitale de la région de l’Extrême-Nord ?');
    });
  });

  describe('At the market (FCFA)', () => {
    it('prices every item in multiples of 25 FCFA', () => {
      for (const item of MARKET_ITEMS) {
        for (const price of item.prices) {
          expect(price % MARKET_STEP).toBe(0);
          expect(price).toBeGreaterThan(0);
        }
      }
    });

    it('starts with two-item sums, then change, then three items and change', () => {
      expect(MARKET_LEVELS).toHaveLength(ROUNDS_PER_GAME);
      expect(MARKET_LEVELS[0]).toBe('sum2');
      expect(MARKET_LEVELS[ROUNDS_PER_GAME - 1]).toBe('change3');
    });

    it('adds up correctly, gives change that is never negative, all in multiples of 25', () => {
      for (const level of ['sum2', 'change2', 'change3'] as const) {
        for (let seed = 1; seed <= 300; seed++) {
          const q = makeMarketQuestion(level, seeded(seed));
          expect(q.items).toHaveLength(level === 'change3' ? 3 : 2);
          expect(new Set(q.items.map((i) => i.key)).size).toBe(q.items.length);
          expect(q.total).toBe(q.items.reduce((sum, i) => sum + i.price, 0));
          if (level === 'sum2') {
            expect(q.paid).toBeUndefined();
            expect(q.answer).toBe(q.total);
          } else {
            expect(MARKET_NOTES).toContain(q.paid);
            expect(q.paid!).toBeGreaterThan(q.total);
            expect(q.answer).toBe(q.paid! - q.total);
            expect(q.answer).toBeGreaterThan(0);
          }
          expect(q.choices).toContain(q.answer);
          expect(new Set(q.choices).size).toBe(3);
          for (const value of [q.total, q.answer, ...q.choices, ...q.items.map((i) => i.price)]) {
            expect(value % MARKET_STEP).toBe(0);
            expect(value).toBeGreaterThanOrEqual(0);
          }
        }
      }
    });

    it('never offers a negative amount, and no zero for a total', () => {
      expect(Math.min(...marketChoices(25, true, seeded(1)))).toBeGreaterThanOrEqual(0);
      for (let seed = 1; seed <= 50; seed++) {
        expect(marketChoices(50, false, seeded(seed)).every((v) => v > 0)).toBe(true);
        expect(marketChoices(25, true, seeded(seed)).every((v) => v >= 0)).toBe(true);
      }
    });

    it('shows amounts with the site’s FCFA format in each language', () => {
      const fr = makeRounds('market', 'fr', seeded(4));
      const en = makeRounds('market', 'en', seeded(4));
      expect(fr[0].prompt).toMatch(/^Tu achètes .+ et .+\. Combien payes-tu \?$/);
      expect(en[0].prompt).toMatch(/^You buy .+ and .+\. How much do you pay\?$/);
      expect(fr[9].prompt).toMatch(/Combien de monnaie te rend-on \?$/);
      expect(en[9].prompt).toMatch(/How much change do you get\?$/);
      // Full-width no-break space between thousands, easy for children to see.
      for (const round of fr) expect(round.answer).toMatch(/^\d{1,3}(\u00a0\d{3})*\u00a0FCFA$/);
      for (const round of en) expect(round.answer).toMatch(/^FCFA[\u00a0 ][\d,]+$/);
      expect(formatMoney(1500, 'XAF', 'fr')).toBe('1\u202f500\u00a0FCFA');
      expect(fr[0].pictures).toHaveLength(2);
      expect(fr[9].pictures).toHaveLength(3);
    });
  });

  describe('language and addresses', () => {
    it('plays in French only when French is chosen', () => {
      expect(kidsLanguage('fr')).toBe('fr');
      expect(kidsLanguage('fr-CM')).toBe('fr');
      expect(kidsLanguage('en')).toBe('en');
      expect(kidsLanguage(null)).toBe('en');
    });

    it('finds a game by its English or French address', () => {
      expect(gameBySlug('count')?.key).toBe('count');
      expect(gameBySlug('compter')?.key).toBe('count');
      expect(gameBySlug('Cameroun')?.key).toBe('cameroon');
      expect(gameBySlug('nope')).toBeUndefined();
      const letters = KIDS_GAMES.find((g) => g.key === 'letters')!;
      expect(gamePath(letters, 'kids')).toBe('/kids/letters');
      expect(gamePath(letters, 'cm')).toBe('/cm/jeux/lettres');
    });

    it('recognises the kids pages (no help assistant there)', () => {
      for (const url of ['/kids', '/kids/count', '/kids?x=1', '/cm/jeux', '/cm/jeux/compter']) {
        expect(isKidsRoute(url)).toBe(true);
      }
      for (const url of ['/', '/cm', '/cm/ressources', '/kidsxyz', '/courses']) {
        expect(isKidsRoute(url)).toBe(false);
      }
    });
  });

  describe('score and progress on the device', () => {
    it('gives 0 to 3 stars', () => {
      expect([0, 1, 5, 6, 8, 9, 10].map(starsFor)).toEqual([0, 1, 1, 2, 2, 3, 3]);
    });

    it('keeps only the best score of each game', () => {
      const storage = memoryStorage();
      expect(recordScore(storage, 'count', 6)).toEqual({ count: 6 });
      expect(recordScore(storage, 'count', 4)).toEqual({ count: 6 });
      expect(recordScore(storage, 'letters', 10)).toEqual({ count: 6, letters: 10 });
      expect(readProgress(storage)).toEqual({ count: 6, letters: 10 });
      expect(Object.keys(storage.data)).toEqual([PROGRESS_KEY]);
    });

    it('ignores damaged or foreign data, and clears', () => {
      expect(readProgress(memoryStorage({ [PROGRESS_KEY]: 'not json' }))).toEqual({});
      expect(readProgress(memoryStorage({ [PROGRESS_KEY]: '{"count":99,"letters":3,"name":"Ada"}' }))).toEqual({ letters: 3 });
      expect(readProgress(null)).toEqual({});
      const storage = memoryStorage({ [PROGRESS_KEY]: '{"count":5}' });
      clearProgress(storage);
      expect(readProgress(storage)).toEqual({});
    });

    it('keeps working when storage refuses to save', () => {
      const storage = memoryStorage();
      storage.setItem = () => {
        throw new Error('QuotaExceededError');
      };
      expect(recordScore(storage, 'cameroon', 7)).toEqual({ cameroon: 7 });
    });
  });

  it('finds games as you type: names in both languages first, then the text of the card', () => {
    const find = (query: string) => filterGames(KIDS_GAMES, query).map((game) => game.key);
    for (const query of ['', '  ', '?!']) expect(find(query)).toEqual(KIDS_GAMES.map((game) => game.key));
    for (const query of ['fruit', 'COMPTE les', 'mang']) expect(find(query)).toEqual(['count']);
    for (const query of ['premiere', 'Première lettre', 'first letter']) expect(find(query)).toEqual(['letters']);
    for (const query of ['sums', 'fcfa']) expect(find(query)).toEqual(['market']);
    // The puzzle has a picture of the market: named games still come first.
    expect(find('marche')).toEqual(['market', 'puzzle']);
    expect(find('au marché')).toEqual(['market']);
    for (const query of ['puzzle', 'jigsaw', 'mont cameroun', 'animaux']) expect(find(query)).toContain('puzzle');
    expect(find('tour')).toEqual(['cameroon']);
    for (const query of ['zzz', 'fruit market', 'ruit']) expect(find(query)).toEqual([]);
  });

  it('shuffle keeps every item', () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded(9)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
