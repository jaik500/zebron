// Apart from kids-games.ts: every page asks this (app.ts), and the games' words should not come with it.

/**
 * Kids pages (/kids, /cm/jeux and their games): the site hides the help
 * assistant there (no chat for children).
 */
export function isKidsRoute(url: string): boolean {
  return /^\/(kids|cm\/jeux)(?:[/?#]|$)/.test(url);
}
