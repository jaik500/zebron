/**
 * Zebron Stories: original stories for children, read on the phone or
 * printed. No account, nothing sent, like Zebron Kids. The text is in
 * stories-content.ts (generated); this file is the shelf.
 */
export type StoryKey = 'parrot' | 'thunder' | 'window-seat' | 'calabash' | 'stream' | 'weaver';
export type StoryLanguage = 'en' | 'fr';
/** Where the pages are shown: /stories (site language) or /cm/histoires (French first). */
export type StoriesArea = 'stories' | 'cm';

export interface Story {
  key: StoryKey;
  /** As in the booklets (a test compares them); here so that the site search need not load the text. */
  titles: Record<StoryLanguage, string>;
  /** Address under /stories. */
  slugEn: string;
  /** Address under /cm/histoires. */
  slugFr: string;
  emoji: string;
  /** About how long it takes a child to read, in minutes. */
  minutes: number;
  /** The booklet that holds it: its number in BOOKLETS, from 1. */
  booklet: number;
}

export const STORIES: readonly Story[] = [
  { key: 'parrot', titles: { en: 'The Parrot Who Told Everyone', fr: 'Le perroquet qui disait tout' }, slugEn: 'the-parrot-who-told-everyone', slugFr: 'le-perroquet-qui-disait-tout', emoji: '🦜', minutes: 6, booklet: 1 },
  { key: 'thunder', titles: { en: 'How Far Is the Thunder?', fr: 'À quelle distance est le tonnerre\u00a0?' }, slugEn: 'how-far-is-the-thunder', slugFr: 'a-quelle-distance-est-le-tonnerre', emoji: '⛈️', minutes: 7, booklet: 1 },
  { key: 'window-seat', titles: { en: 'The Seat by the Window', fr: 'La place près de la fenêtre' }, slugEn: 'the-seat-by-the-window', slugFr: 'la-place-pres-de-la-fenetre', emoji: '🚂', minutes: 8, booklet: 1 },
  { key: 'calabash', titles: { en: 'The Calabash That Asked How Many', fr: 'La calebasse qui demandait combien' }, slugEn: 'the-calabash-that-asked-how-many', slugFr: 'la-calebasse-qui-demandait-combien', emoji: '🐟', minutes: 7, booklet: 2 },
  { key: 'stream', titles: { en: 'Ewane and the Missing Stream', fr: 'Ewane et le ruisseau disparu' }, slugEn: 'ewane-and-the-missing-stream', slugFr: 'ewane-et-le-ruisseau-disparu', emoji: '⛰️', minutes: 8, booklet: 2 },
  { key: 'weaver', titles: { en: 'The Weaver with Eight Hands', fr: 'Le tisserand aux huit mains' }, slugEn: 'the-weaver-with-eight-hands', slugFr: 'le-tisserand-aux-huit-mains', emoji: '🕷️', minutes: 8, booklet: 2 },
];

/** The booklets, three stories each, to print or keep. */
export const BOOKLETS: readonly Record<StoryLanguage, string>[] = [
  { en: '/stories/zebron-stories-1.en.pdf', fr: '/stories/zebron-stories-1.fr.pdf' },
  { en: '/stories/zebron-stories-2.en.pdf', fr: '/stories/zebron-stories-2.fr.pdf' },
];

/**
 * Whether the stories are open on this site. The pages, links, booklets and
 * sitemap (src/server.ts) all ask here: return false to take them off.
 */
export const storiesOpen = (): boolean => true;

/** The story with this address (English or French), if any. */
export function storyBySlug(slug: string | null | undefined): Story | undefined {
  const wanted = (slug ?? '').toLowerCase();
  return STORIES.find((story) => story.slugEn === wanted || story.slugFr === wanted);
}

export function shelfPath(area: StoriesArea): string {
  return area === 'cm' ? '/cm/histoires' : '/stories';
}

export function storyPath(story: Story, area: StoriesArea): string {
  return `${shelfPath(area)}/${area === 'cm' ? story.slugFr : story.slugEn}`;
}

/** The story after this one; the first again after the last. */
export function nextStory(story: Story): Story {
  return STORIES[(STORIES.indexOf(story) + 1) % STORIES.length];
}

/** Story pages: like the games, without the help assistant (no chat for children). */
export function isStoriesRoute(url: string): boolean {
  return /^\/(stories|cm\/histoires)(?:[/?#]|$)/.test(url);
}
