import fs from 'node:fs';

import { describe, expect, it } from 'vitest';

import * as french from '../../src/app/core/i18n/fr';
import { HINTS, KIND_LABELS, byDepartment, hintOf, inLanguage, pointsText, previewOf, stateOf } from '../../src/app/features/about/about-model';
import { startPage } from '../../functions/src/about-page-core';

/** Texts that reach `t` through a variable: the coverage test cannot see them. */
describe('About page: French', () => {
  const words = Object.assign({}, ...Object.values(french).filter((value) => typeof value === 'object')) as Record<string, string>;
  const missing = (texts: string[]) => texts.filter((text) => !words[text]);

  it('has every message of the server, with the same parameters', () => {
    const messages = ['about-page-core.ts', 'about-page.ts'].flatMap((name) =>
      [...fs.readFileSync(`functions/src/${name}`, 'utf8').matchAll(/AboutError\("ZPLT-ABT-\d{3}", "([^"]+)"/g)].map((match) => match[1]),
    );
    expect(messages.length).toBeGreaterThanOrEqual(21);
    expect(missing(messages)).toEqual([]);
    const parameters = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const message of messages) expect(parameters(words[message])).toEqual(parameters(message));
  });

  it('has the hints, kinds and states', () => {
    const kinds = ['text', 'list', 'photos', 'people', 'poem'] as const;
    expect(missing([...Object.values(HINTS), ...Object.values(KIND_LABELS), ...kinds.map((kind) => hintOf({ id: 'own', kind }))])).toEqual([]);
    expect(missing(['Empty', 'Draft', 'Changes not published', 'Published', 'Text', 'Select words, then press a button to format them.', 'Your mission, vision, values, team and rules, for your staff to read.'])).toEqual([]);
  });

  it('has a hint for every ready-made section', () => {
    for (const template of ['school', 'organization'] as const) {
      expect(startPage(template).sections.map((section) => section.id).filter((id) => !HINTS[id])).toEqual([]);
    }
  });
});

describe('About page: what the browser works out', () => {
  it('shows the only language written', () => {
    expect(inLanguage({ en: '', fr: 'Bonjour' }, 'en')).toBe('Bonjour');
    expect(inLanguage({ en: 'Hello', fr: 'Bonjour' }, 'en')).toBe('Hello');
  });

  it('numbers rules, whatever signs were typed in front', () => {
    expect(pointsText('- Be on time\n\n2) Respect others\n• Wear the uniform', true)).toBe('1. Be on time\n2. Respect others\n3. Wear the uniform');
    expect(pointsText('Respect\n Work ', false)).toBe('- Respect\n- Work');
  });

  it('previews drafts, but nothing hidden or for editors only', () => {
    const page = { ...startPage('school'), mayNameEditors: true };
    const write = (id: string, change = {}) =>
      ({ ...page, sections: page.sections.map((item) => (item.id === id ? { ...item, draft: { ...item.draft, text: { en: 'A', fr: '' } }, ...change } : item)) }) as Parameters<typeof previewOf>[0];
    const ids = (value: Parameters<typeof previewOf>[0]) => previewOf(value).flatMap((tab) => tab.sections.map((section) => section.id));
    expect(ids(page as Parameters<typeof previewOf>[0])).toEqual([]);
    expect(ids(write('mission'))).toEqual(['mission']);
    expect(stateOf(write('mission').sections.find((section) => section.id === 'mission')!)).toBe('draft');
    expect(ids(write('mission', { hidden: true }))).toEqual([]);
    expect(ids(write('mission', { audience: 'editors' }))).toEqual([]);
  });

  it('groups people by department in the order given', () => {
    const person = (id: string, department: string) => ({ id, name: id, department: { en: department, fr: '' }, job: { en: '', fr: '' }, duties: { en: '', fr: '' }, subjects: { en: '', fr: '' }, photo: null });
    expect(byDepartment([person('a', 'Office'), person('b', 'Teachers'), person('c', 'Office')], 'fr').map((group) => [group.name, group.people.map((item) => item.id).join('')])).toEqual([['Office', 'ac'], ['Teachers', 'b']]);
  });
});
