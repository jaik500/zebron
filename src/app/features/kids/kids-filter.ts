import { KidsGame } from './kids-games';
import { kidsText } from './kids-games.i18n';
import { hasWords, plainWords, typedWords } from './search-words';

/**
 * The games that have every word typed in their name or card text, in English
 * or French. Those with all the words in the name come first.
 */
export function filterGames(games: readonly KidsGame[], query: string): readonly KidsGame[] {
  const words = typedWords(query);
  if (!words.length) return games;
  const cards = (game: KidsGame) => (['en', 'fr'] as const).map((language) => kidsText(language).games[game.key]);
  const named = (game: KidsGame) => cards(game).some((card) => hasWords(plainWords(card.title), words));
  const found = games.filter((game) => hasWords(plainWords(cards(game).map((card) => `${card.title} ${card.text}`).join(' ')), words));
  return [...found.filter(named), ...found.filter((game) => !named(game))];
}
