import { describe, expect, it } from 'vitest';

import {
  AboutError, LIMITS, Section, checkLimits, checkSize, moved, newSection, readContent, same, staffView, startPage, waiting,
} from '../../functions/src/about-page-core';

const names = (en: string, fr = '') => ({ en, fr });
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return (error as AboutError).id;
  }
  return 'accepted';
};
const filled = (section: Section, text: string, published = true): Section => {
  const content = { ...section.draft, text: names(text) };
  return { ...section, draft: content, published: published ? content : null, publishedAt: published ? 5 : null, version: published ? 1 : 0 };
};
const FILE = 'mission__0123456789abcdef0123.jpeg';

describe('About page: the template', () => {
  it('gives a school its anthem and pupils’ rules, and another organization neither', () => {
    const school = startPage('school');
    const shop = startPage('organization');
    const ids = (page: typeof school) => page.sections.map((section) => section.id);
    expect(ids(school)).toEqual(expect.arrayContaining(['mission', 'vision', 'motto', 'anthem', 'uniform', 'phones']));
    expect(ids(shop)).toEqual(expect.arrayContaining(['mission', 'vision', 'conduct']));
    for (const id of ['anthem', 'uniform', 'phones']) expect(ids(shop)).not.toContain(id);
    for (const page of [school, shop]) {
      expect(new Set(ids(page)).size).toBe(page.sections.length);
      expect(page.sections.filter((section) => section.rules).every((section) => section.tab === 'rules')).toBe(true);
      expect(page.sections.every((section) => section.audience === 'staff' && section.draft.title.en && section.draft.title.fr)).toBe(true);
      checkLimits(page.setup, page.sections);
      expect(staffView(page.setup, page.sections).tabs).toEqual([]);
    }
  });
});

describe('About page: what staff read', () => {
  const { setup, sections } = startPage('school');
  const change = (id: string, edit: (section: Section) => Section) => sections.map((section) => (section.id === id ? edit(section) : section));
  const shown = (list: Section[], page = setup) => staffView(page, list).tabs.flatMap((tab) => tab.sections.map((section) => section.id));

  it('holds what is published, and never a draft', () => {
    expect(shown(change('mission', (section) => filled(section, 'Teach.')))).toEqual(['mission']);
    expect(shown(change('mission', (section) => filled(section, 'Teach.', false)))).toEqual([]);
    const later = change('mission', (section) => ({ ...filled(section, 'Teach.'), draft: { ...section.draft, text: names('SECRET DRAFT') } }));
    expect(JSON.stringify(staffView(setup, later))).not.toContain('SECRET');
  });

  it('leaves out what is hidden, deleted, for editors only, or in a hidden tab', () => {
    for (const edit of [{ hidden: true }, { deletedAt: 9 }, { audience: 'editors' as const }]) {
      expect(shown(change('mission', (section) => ({ ...filled(section, 'Teach.'), ...edit })))).toEqual([]);
    }
    const hidden = { ...setup, tabs: setup.tabs.map((tab) => ({ ...tab, hidden: tab.id === 'who' })) };
    expect(shown(change('mission', (section) => filled(section, 'Teach.')), hidden)).toEqual([]);
  });

  it('is empty when the organization switched the page off', () => {
    const view = staffView({ ...setup, off: true }, change('mission', (section) => filled(section, 'SECRET')));
    expect(view).toMatchObject({ off: true, tabs: [] });
    expect(JSON.stringify(view)).not.toContain('SECRET');
  });

  it('names the largest sections when the page is too large', () => {
    const large = change('history', (section) => filled(section, 'é'.repeat(500_000)));
    try {
      checkSize(staffView(setup, large));
      throw new Error('accepted');
    } catch (error) {
      expect((error as AboutError).id).toBe('ZPLT-ABT-014');
      expect((error as AboutError).message).toContain('History');
    }
  });
});

describe('About page: checks', () => {
  const mission = newSection('mission', 'who', 0, 'text', names('Mission'), false);
  const team = newSection('team', 'team', 0, 'people', names('Team'), false);

  it('keeps line breaks and text with HTML as it was written, without control characters', () => {
    const content = readContent(mission, { title: names(' Our\nmission '), text: { fr: 'Un\r\ndeux\u0007 <script>x</script>' } });
    expect(content.title.en).toBe('Our mission');
    expect(content.text).toEqual({ en: '', fr: 'Un\ndeux <script>x</script>' });
  });

  it('refuses what is too long, unnamed or too much', () => {
    const title = names('Mission');
    expect(refusal(() => readContent(mission, { title: names('') }))).toBe('ZPLT-ABT-006');
    expect(refusal(() => readContent(mission, { title, text: names('a'.repeat(LIMITS.letters)) }))).toBe('accepted');
    expect(refusal(() => readContent(mission, { title, text: names('a'.repeat(LIMITS.letters + 1)) }))).toBe('ZPLT-ABT-005');
    expect(refusal(() => readContent(mission, { title, photos: Array(21).fill({ file: FILE }) }))).toBe('ZPLT-ABT-008');
    expect(refusal(() => readContent(team, { title, people: Array(201).fill({ name: 'A' }) }))).toBe('ZPLT-ABT-009');
    expect(refusal(() => readContent(team, { title, people: [{ name: ' ' }] }))).toBe('ZPLT-ABT-010');
  });

  it('accepts only photos sent for the same section', () => {
    const photo = (file: string) => refusal(() => readContent(mission, { title: names('M'), photos: [{ file }] }));
    expect(photo(FILE)).toBe('accepted');
    for (const file of ['team__0123456789abcdef0123.jpeg', '../../branding/logo.png', 'mission__../x.jpeg', 'mission__0123456789abcdef0123.svg']) expect(photo(file)).toBe('ZPLT-ABT-007');
  });

  it('gives every person an id of their own', () => {
    const { people } = readContent(team, { title: names('T'), people: [{ id: 'a', name: 'A' }, { id: 'a', name: 'B' }, { name: 'C' }] });
    expect(new Set(people.map((person) => person.id)).size).toBe(3);
  });

  it('counts tabs, sections and photos', () => {
    const { setup, sections } = startPage('school');
    const tabs = Array.from({ length: 13 }, (_, index) => ({ id: `t${index}`, title: names('T'), hidden: false }));
    expect(refusal(() => checkLimits({ ...setup, tabs }, []))).toBe('ZPLT-ABT-011');
    const many = Array.from({ length: 21 }, (_, index) => ({ ...mission, id: `s${index}` }));
    expect(refusal(() => checkLimits(setup, many))).toBe('ZPLT-ABT-012');
    expect(refusal(() => checkLimits(setup, many.map((section, index) => ({ ...section, deletedAt: index ? null : 1 }))))).toBe('accepted');
    const photos = (count: number) => Array.from({ length: count }, (_, index) => ({ file: `f${index}`, width: 1, height: 1, caption: names('') }));
    const withPhotos = (count: number) => sections.map((section, index) => (index ? section : { ...section, draft: { ...section.draft, photos: photos(count) } }));
    expect(refusal(() => checkLimits(setup, withPhotos(200)))).toBe('accepted');
    expect(refusal(() => checkLimits(setup, withPhotos(201)))).toBe('ZPLT-ABT-013');
  });

  it('sees a change, whatever the order Firestore gives the fields in', () => {
    expect(same({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 })).toBe(true);
    expect(same([1, 2], [2, 1])).toBe(false);
    expect(waiting(mission)).toBe(false);
    expect(waiting(filled(mission, 'x', false))).toBe(true);
    expect(waiting(filled(mission, 'x'))).toBe(false);
  });

  it('moves one place, and stays at the ends', () => {
    expect(moved(['a', 'b', 'c'], 1, 'up')).toEqual(['b', 'a', 'c']);
    expect(moved(['a', 'b', 'c'], 2, 'down')).toEqual(['a', 'b', 'c']);
    expect(moved(['a', 'b'], 0, 'up')).toEqual(['a', 'b']);
  });
});
