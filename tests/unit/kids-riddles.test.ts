import { describe, expect, it } from 'vitest';

import { CHOICES_PER_ROUND, KidsAges, ROUNDS_PER_GAME, gameBySlug } from '../../src/app/features/kids/kids-games';
import { RIDDLES, makeRiddleRounds, riddleOfTheDay, riddlesFor } from '../../src/app/features/kids/riddles';

const AGES: KidsAges[] = ['4-7', '8-12'];
const LANGUAGES = ['en', 'fr'] as const;
/** Without its article: "L’œuf" → "œuf". */
const bare = (answer: string) => answer.toLowerCase().replace(/^(the |an? |your |le |la |les |une? |ton |ta |l’)/, '');

describe('Kids riddles', () => {
  it('has 30 riddles for each age group, none twice', () => {
    for (const ages of AGES) expect(riddlesFor(ages)).toHaveLength(30);
    for (const language of LANGUAGES) expect(new Set(RIDDLES.map((riddle) => riddle[language][0])).size).toBe(RIDDLES.length);
  });

  it('every riddle is complete in both languages, with three different answers', () => {
    for (const riddle of RIDDLES) {
      for (const language of LANGUAGES) {
        const text = riddle[language];
        for (const part of text) expect(part.trim(), text[0]).not.toBe('');
        expect(new Set(text.slice(1, 4)).size, text[0]).toBe(CHOICES_PER_ROUND);
        expect(text[0], text[0]).toMatch(/\?$/);
        // Typographic apostrophes, and a space before ? and ! in French.
        expect(text.join(' '), text[0]).not.toContain("'");
        if (language === 'fr') expect(text.join(' '), text[0]).not.toMatch(/[^\s\u00a0][?!]/);
      }
    }
  });

  it('neither the riddle nor the hint says the answer', () => {
    for (const riddle of RIDDLES) {
      for (const language of LANGUAGES) {
        const [ask, answer, , , hint] = riddle[language];
        // The trick of these is that the answer is in the question; numbers are no words.
        if (['Awa', 'Second', 'Deuxième'].includes(answer) || /\d/.test(answer)) continue;
        const word = new RegExp(`(^|[^\\p{L}])${bare(answer)}([^\\p{L}]|$)`, 'iu');
        expect(`${ask} ${hint}`, ask).not.toMatch(word);
      }
    }
  });

  it('little ones have a different picture on each answer, and the answer’s picture shows only once found', () => {
    for (const round of makeRiddleRounds('4-7', 'fr')) {
      const pictures = round.choices.map((choice) => round.choicePictures?.[choice]);
      expect(new Set(pictures).size).toBe(CHOICES_PER_ROUND);
      expect(round.foundPicture).toBe(round.choicePictures?.[round.answer]);
      expect(round.picture).not.toBe(round.foundPicture);
    }
    expect(makeRiddleRounds('8-12', 'en').every((round) => !round.choicePictures)).toBe(true);
  });

  it('a game is 10 different riddles of the age group, with a hint and an explanation', () => {
    for (const ages of AGES) {
      const rounds = makeRiddleRounds(ages, 'en');
      expect(new Set(rounds.map((round) => round.prompt)).size).toBe(ROUNDS_PER_GAME);
      const known = riddlesFor(ages).map((riddle) => riddle.en[0]);
      for (const round of rounds) {
        expect(known).toContain(round.prompt);
        expect(round.choices).toContain(round.answer);
        expect(round.hint && round.why).toBeTruthy();
      }
    }
  });

  it('the riddle of the day is the same all day and comes back only after all the others', () => {
    for (const ages of AGES) {
      expect(riddleOfTheDay(ages, new Date(2027, 0, 2, 0, 5))).toBe(riddleOfTheDay(ages, new Date(2027, 0, 2, 23, 55)));
      const month = Array.from({ length: 30 }, (_, i) => riddleOfTheDay(ages, new Date(2027, 0, 2 + i)));
      expect(new Set(month).size).toBe(30);
    }
  });

  it('opens at its English and French address', () => {
    expect(gameBySlug('riddles')?.key).toBe('riddles');
    expect(gameBySlug('devinettes')?.key).toBe('riddles');
  });
});
