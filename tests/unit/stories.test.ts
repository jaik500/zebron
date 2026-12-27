import '@angular/compiler';

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { BOOKLETS, STORIES, StoryLanguage, isStoriesRoute, nextStory, shelfPath, storyBySlug, storyPath } from '../../src/app/features/stories/stories';
import { STORIES_CONTENT } from '../../src/app/features/stories/stories-content';
import { filterStories } from '../../src/app/features/stories/stories-filter';
import { storySearchItems } from '../../src/app/features/stories/stories-search';
import { scoreItem, searchWords } from '../../src/app/features/search/site-search.service';
import { voiceFor } from '../../src/app/features/stories/story-voice';
import { splitSentences } from '../../src/app/features/documents/reader-speech';
import { storiesText } from '../../src/app/features/stories/stories.i18n';

const LANGUAGES: StoryLanguage[] = ['en', 'fr'];
const SOURCES = {
  en: ['content/stories/three-stories.en.html', 'content/stories/three-more-stories.en.html'],
  fr: ['content/stories/trois-histoires.fr.html', 'content/stories/trois-autres-histoires.fr.html'],
};
const booklet = (language: StoryLanguage, number: number) => readFileSync(SOURCES[language][number - 1], 'utf8');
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
    for (const story of STORIES) {
      const source = plain(booklet(language, story.booklet));
      const { title, place, body, talk } = STORIES_CONTENT[story.key][language];
      for (const paragraph of body.split(/<hr>|<\/p>/).map(plain).filter(Boolean)) expect(source).toContain(paragraph);
      for (const part of [title, place, talk]) expect(source).toContain(plain(part));
      expect(body.match(/<p>/g)!.length).toBeGreaterThan(20);
    }
  });

  it.each(LANGUAGES)('contains only simple HTML and no review wording (%s)', (language) => {
    for (let number = 1; number <= BOOKLETS.length; number++) {
      const text = booklet(language, number);
      expect(text).not.toMatch(/for review|samples|draft|pour être relues|exemples|brouillon/i);
      expect(text).toMatch(/artificial intelligence|intelligence artificielle/);
    }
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

  it('describes each drawing in both languages, and keeps it out of the text', () => {
    expect(STORIES.filter((story) => STORIES_CONTENT[story.key].en.picture).map((story) => story.key)).toEqual(['calabash', 'stream', 'weaver']);
    for (const story of STORIES) {
      const { en, fr } = STORIES_CONTENT[story.key];
      expect(en.picture?.src).toBe(fr.picture?.src);
      if (!en.picture || !fr.picture) continue;
      expect(existsSync(`public${en.picture.src}`)).toBe(true);
      expect(en.picture.alt).not.toBe(fr.picture.alt);
      for (const { picture } of [en, fr]) expect(picture!.alt.length).toBeGreaterThan(40);
    }
  });

  it('has a booklet and a teaser in each language', () => {
    for (const language of LANGUAGES) {
      for (const files of BOOKLETS) expect(existsSync(`public${files[language]}`)).toBe(true);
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
      const [calabash, stream, weaver] = STORIES.slice(3).map((story) => storyPath(story, language === 'fr' ? 'cm' : 'stories'));
      for (const query of ['calabash', 'calebasse']) expect(find(query)).toEqual([calabash]);
      for (const query of ['Ewane', 'missing stream', 'ruisseau']) expect(find(query)).toEqual([stream]);
      for (const query of ['weaver', 'tisserand', 'spider']) expect(find(query)).toEqual([weaver]);
      expect(find('stories')).toHaveLength(STORIES.length);
      expect(find('tax calculator')).toEqual([]);
    }
  });

  it('finds stories on the shelf as you type: titles, places, words of the story', () => {
    const find = (query: string, language: StoryLanguage) => filterStories(STORIES, query, language).map((story) => story.key);
    const all = STORIES.map((story) => story.key);
    for (const language of LANGUAGES) {
      for (const query of ['', '  ', '?!']) expect(find(query, language)).toEqual(all);
      for (const query of ['calab', 'CALEBASSE', 'Edéa', 'edea', 'Manka', 'manka mbappe']) expect(find(query, language)).toEqual(['calabash']);
      for (const query of ['eight hands', 'huit mains']) expect(find(query, language)[0]).toBe('weaver');
      for (const query of ['Bamenda', 'Tanyi', 'Bih']) expect(find(query, language)).toEqual(['weaver']);
      expect(find('tonnerre ?', language)).toEqual(['thunder']);
      for (const query of ['zzz', 'manka tanyi', 'alabash', 'strong']) expect(find(query, language).includes('calabash')).toBe(false);
      for (const tag of ['hr', 'em']) expect(find(`<${tag}>`, language)).toEqual(find(tag, language));
    }
    expect(find('grandmother', 'en')).toContain('calabash');
    expect(find('noeud', 'fr')).toContain('stream');
    expect(find('nœud', 'fr')).toContain('stream');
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
