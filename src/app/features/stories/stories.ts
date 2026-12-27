import { isProductionEnvironment } from '../../core/environment/environments';

/**
 * Zebron Stories: original stories for children, read on the phone or
 * printed. No account, nothing sent, like Zebron Kids. The text is in
 * stories-content.ts (generated); this file is the shelf.
 */
export type StoryKey = 'parrot' | 'thunder' | 'window-seat';
export type StoryLanguage = 'en' | 'fr';
/** Where the pages are shown: /stories (site language) or /cm/histoires (French first). */
export type StoriesArea = 'stories' | 'cm';

export interface Story {
  key: StoryKey;
  /** Address under /stories. */
  slugEn: string;
  /** Address under /cm/histoires. */
  slugFr: string;
  emoji: string;
  /** About how long it takes a child to read, in minutes. */
  minutes: number;
}

export const STORIES: readonly Story[] = [
  { key: 'parrot', slugEn: 'the-parrot-who-told-everyone', slugFr: 'le-perroquet-qui-disait-tout', emoji: '🦜', minutes: 6 },
  { key: 'thunder', slugEn: 'how-far-is-the-thunder', slugFr: 'a-quelle-distance-est-le-tonnerre', emoji: '⛈️', minutes: 7 },
  { key: 'window-seat', slugEn: 'the-seat-by-the-window', slugFr: 'la-place-pres-de-la-fenetre', emoji: '🚂', minutes: 8 },
];

/** The booklets with the three stories, to print or keep. */
export const BOOKLETS: Record<StoryLanguage, string> = {
  en: '/stories/zebron-stories-1.en.pdf',
  fr: '/stories/zebron-stories-1.fr.pdf',
};

/**
 * Staging only until the owner releases the stories: their pages do not
 * exist on zebron.org and nothing there links to them. To release, return
 * true: the pages, links, booklets and sitemap (src/server.ts) all ask here.
 */
export const storiesOpen = (): boolean => !isProductionEnvironment();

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
