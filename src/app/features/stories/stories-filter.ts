import { Story, StoryLanguage } from './stories';
import { STORIES_CONTENT } from './stories-content';
import { storiesText } from './stories.i18n';

const simple = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** All that can be found of a story, as " word word": title, place and card text in both languages, and the story in its own. */
const texts = new Map<string, string>();
function textOf(story: Story, language: StoryLanguage): string {
  const id = `${story.key} ${language}`;
  let text = texts.get(id);
  if (text === undefined) {
    const both = (['en', 'fr'] as const).flatMap((each) => [story.titles[each], STORIES_CONTENT[story.key][each].place, storiesText(each).teasers[story.key]]);
    text = ` ${simple([...both, STORIES_CONTENT[story.key][language].body.replace(/<[^>]+>/g, ' ')].join(' '))}`;
    texts.set(id, text);
  }
  return text;
}

/**
 * The stories that contain every word typed, in the search of the shelf. A
 * word may be unfinished ("calab"). Those with all the words in the title come
 * first. Nothing is sent: the stories are already
 * on the page.
 */
export function filterStories(stories: readonly Story[], query: string, language: StoryLanguage): readonly Story[] {
  const words = simple(query).split(' ').filter(Boolean);
  if (!words.length) return stories;
  const has = (text: string) => words.every((word) => text.includes(` ${word}`));
  const titled = (story: Story) => has(` ${simple(story.titles.en)}`) || has(` ${simple(story.titles.fr)}`);
  const found = stories.filter((story) => has(textOf(story, language)));
  return [...found.filter(titled), ...found.filter((story) => !titled(story))];
}
