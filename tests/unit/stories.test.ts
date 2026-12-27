import '@angular/compiler';

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { BOOKLETS, STORIES, StoryLanguage, isStoriesRoute, nextStory, shelfPath, storyBySlug, storyPath } from '../../src/app/features/stories/stories';
import { STORIES_CONTENT } from '../../src/app/features/stories/stories-content';
import { storySearchItems } from '../../src/app/features/stories/stories-search';
import { scoreItem, searchWords } from '../../src/app/features/search/site-search.service';
import { voiceFor } from '../../src/app/features/stories/story-voice';
import { splitSentences } from '../../src/app/features/documents/reader-speech';
import { storiesText } from '../../src/app/features/stories/stories.i18n';

const LANGUAGES: StoryLanguage[] = ['en', 'fr'];
const SOURCES = { en: 'content/stories/three-stories.en.html', fr: 'content/stories/trois-histoires.fr.html' };
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, '');

describe('Zebron Stories', () => {
  it('finds a story by its English or French address only', () => {
    for (const story of STORIES) {
      expect(storyBySlug(story.slugEn)).toBe(story);
      expect(storyBySlug(story.slugFr.toUpperCase())).toBe(story);
      expect(storyPath(story, 'stories')).toBe(`/stories/${story.slugEn}`);
      expect(storyPath(story, 'cm')).toBe(`${shelfPath('cm')}/${story.slugFr}`);
    }
    expect(storyBySlug('unknown')).toBeUndefined();
    expect(storyBySlug(null)).toBeUndefined();
    expect(new Set(STORIES.flatMap((story) => [story.slugEn, story.slugFr])).size).toBe(STORIES.length * 2);
  });

  it('goes through every story and starts again', () => {
    expect(nextStory(STORIES[0])).toBe(STORIES[1]);
    expect(nextStory(STORIES[STORIES.length - 1])).toBe(STORIES[0]);
  });

  it.each(LANGUAGES)('shows the booklet word for word (%s)', (language) => {
    const source = plain(readFileSync(SOURCES[language], 'utf8'));
    for (const story of STORIES) {
      const { title, place, body, talk } = STORIES_CONTENT[story.key][language];
      for (const paragraph of body.split(/<hr>|<\/p>/).map(plain).filter(Boolean)) expect(source).toContain(paragraph);
      for (const part of [title, place, talk]) expect(source).toContain(plain(part));
      expect(body.match(/<p>/g)!.length).toBeGreaterThan(20);
    }
  });

  it.each(LANGUAGES)('contains only simple HTML and no review wording (%s)', (language) => {
    const text = readFileSync(SOURCES[language], 'utf8');
    expect(text).not.toMatch(/for review|samples|pour être relues|exemples/i);
    expect(text).toMatch(/artificial intelligence|intelligence artificielle/);
    for (const story of STORIES) {
      const { body, talk } = STORIES_CONTENT[story.key][language];
      const tags = [...(body + talk).matchAll(/<\/?([a-z0-9]+)([^>]*)>/g)];
      for (const [, tag, attributes] of tags) {
        expect(['p', 'hr', 'em', 'strong', 'h3', 'ol', 'li', 'table', 'tr', 'th', 'td']).toContain(tag);
        expect(['', ' scope="col"']).toContain(attributes);
      }
    }
  });

  it('gives a reading time a child of 7 to 12 can keep (90 to 130 words a minute)', () => {
    for (const story of STORIES) {
      for (const language of LANGUAGES) {
        const pace = STORIES_CONTENT[story.key][language].words / story.minutes;
        expect(pace).toBeGreaterThan(90);
        expect(pace).toBeLessThan(130);
      }
    }
  });

  it('has a booklet and a teaser in each language', () => {
    for (const language of LANGUAGES) {
      expect(existsSync(`public${BOOKLETS[language]}`)).toBe(true);
      for (const story of STORIES) expect(storiesText(language).teasers[story.key]).toBeTruthy();
    }
  });

  it('is found in the site search by its title in either language, and opens in the visitor’s', () => {
    for (const language of LANGUAGES) {
      for (const story of STORIES) expect(story.titles[language]).toBe(STORIES_CONTENT[story.key][language].title);
      const find = (query: string) => storySearchItems(language).filter((item) => scoreItem(item, searchWords(query))).map((item) => item.route);
      const [parrot, thunder, seat] = STORIES.map((story) => storyPath(story, language === 'fr' ? 'cm' : 'stories'));
      for (const query of ['parrot', 'perroquet', 'The Parrot Who Told Everyone', 'Le perroquet qui disait tout']) expect(find(query)).toEqual([parrot]);
      for (const query of ['thunder', 'tonnerre', 'How far is the thunder?', 'à quelle distance est le tonnerre ?']) expect(find(query)).toEqual([thunder]);
      for (const query of ['The seat by the window', 'fenetre']) expect(find(query)).toEqual([seat]);
      expect(find('stories')).toHaveLength(STORIES.length);
      expect(find('tax calculator')).toEqual([]);
    }
  });

  it('reads with a voice of the story’s language only, first with one that is on the phone', () => {
    const voice = (lang: string, localService = true, isDefault = false) => ({ lang, localService, default: isDefault });
    expect(voiceFor([], 'fr')).toBeNull();
    expect(voiceFor([voice('en-US', true, true), voice('fro')], 'fr')).toBeNull();
    const voices = [voice('en-US', true, true), voice('fr-FR', false), voice('fr_CA'), voice('en-GB')];
    expect(voiceFor(voices, 'fr')).toBe(voices[2]);
    expect(voiceFor(voices, 'en')).toBe(voices[0]);
    expect(voiceFor(voices.slice(0, 2), 'fr')).toBe(voices[1]);
  });

  it.each(LANGUAGES)('reads every word of a story aloud, in short pieces (%s)', (language) => {
    for (const story of STORIES) {
      const blocks = STORIES_CONTENT[story.key][language].body.split(/<hr>|<\/p>/).map((part) => part.replace(/<[^>]+>/g, '')).filter(Boolean);
      const text = blocks.join('');
      let at = 0;
      const said = splitSentences(text, language, blocks.map((block) => (at += block.length)));
      expect(said.map(({ start, end }) => text.slice(start, end)).join('').replace(/[^\p{L}\p{N}]/gu, '')).toBe(text.replace(/[^\p{L}\p{N}]/gu, ''));
      expect(Math.max(...said.map(({ start, end }) => end - start))).toBeLessThanOrEqual(280);
    }
  });

  it('knows its own pages', () => {
    for (const url of ['/stories', '/stories/x?a=1', '/cm/histoires', '/cm/histoires#top']) expect(isStoriesRoute(url)).toBe(true);
    for (const url of ['/', '/storiesx', '/cm', '/blog/stories']) expect(isStoriesRoute(url)).toBe(false);
  });
});
