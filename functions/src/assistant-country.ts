/* eslint-disable max-len */

/**
 * Country preference for the help assistant's search (no Firebase imports,
 * so tests can load it).
 *
 * Every source carries the country it is for (assistant-directory.ts):
 * "US", "CM", "WORLD" (anyone, anywhere) or null (not tied to a country:
 * help articles, topic pages, posts shown everywhere). Sources for the
 * person's country rank first; sources for another Zebron country rank far
 * lower, so an answer about Douala isn't built from jobs in Maryland, but
 * they can still appear when nothing closer matches.
 */

const NAMED: Array<[RegExp, string]> = [
  [/\b(cameroun|cameroon|cameroonian|camerounaise?s?|douala|yaound[eé]|bamenda|bafoussam|garoua|buea|limb[eé]|kribi|maroua|bertoua|ngaound[eé]r[eé])\b/i, "CM"],
  [/\b(usa|u\.s\.a?\.?|united states|[eé]tats-unis|america|american|maryland|virginia|washington dc|d\.c\.)\b/i, "US"],
];

/** The Zebron country a question names ("jobs in Douala", "scholarships usa"), or null. */
export function countryInQuestion(question: string): string | null {
  const found = NAMED.filter(([pattern]) => pattern.test(question)).map(([, code]) => code);
  return found.length === 1 ? found[0] : null;
}

/** How much a source counts for someone looking in a country. */
export function countryWeight(sourceCountry: string | null | undefined, wanted: string | null): number {
  if (!wanted || !sourceCountry || sourceCountry === "WORLD") return 1;
  return sourceCountry === wanted ? 1.5 : 0.3;
}
