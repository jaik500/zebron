import type { SiteSearchItem } from '../search/site-search.service';
import { STORIES, StoryLanguage, storiesOpen, storyPath } from './stories';
import { storiesText } from './stories.i18n';

/**
 * The stories as results of the site search, in the visitor's language; the
 * title in the other language finds them too. The text of the stories is not
 * searched: it would make every search download it.
 */
export function storySearchItems(language: StoryLanguage): SiteSearchItem[] {
  if (!storiesOpen()) return [];
  const other = language === 'fr' ? 'en' : 'fr';
  return STORIES.map((story) => ({
    kind: 'story',
    title: story.titles[language],
    summary: storiesText(language).teasers[story.key],
    route: storyPath(story, language === 'fr' ? 'cm' : 'stories'),
    keywords: `${story.titles[other]} ${storiesText(other).teasers[story.key]} story stories children kids Cameroon histoire histoires conte enfants Cameroun`,
    body: '',
  }));
}
