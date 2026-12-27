import { hasWords, plainWords, typedWords } from '../kids/search-words';
import { Story, StoryLanguage } from './stories';
import { STORIES_CONTENT } from './stories-content';
import { storiesText } from './stories.i18n';

/** All that can be found of a story, as plain words: title, place and card text in both languages, and the story in its own. */
const texts = new Map<string, string>();
function textOf(story: Story, language: StoryLanguage): string {
  const id = `${story.key} ${language}`;
  let text = texts.get(id);
  if (text === undefined) {
    const both = (['en', 'fr'] as const).flatMap((each) => [story.titles[each], STORIES_CONTENT[story.key][each].place, storiesText(each).teasers[story.key]]);
    text = plainWords([...both, STORIES_CONTENT[story.key][language].body.replace(/<[^>]+>/g, ' ')].join(' '));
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
  const words = typedWords(query);
  if (!words.length) return stories;
  const titled = (story: Story) => hasWords(plainWords(story.titles.en), words) || hasWords(plainWords(story.titles.fr), words);
  const found = stories.filter((story) => hasWords(textOf(story, language), words));
  return [...found.filter(titled), ...found.filter((story) => !titled(story))];
}
