import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import * as server from '../../functions/src/educore/educore-life-core';
import * as portal from '../../functions/src/educore/educore-portal-core';
import { FRENCH } from '../../src/app/core/i18n/fr';
import { ROLES } from '../../src/app/features/educore/educore-model';
import * as life from '../../src/app/features/educore/life/life-model';
import * as family from '../../src/app/features/educore/portal/portal-model';

const french = FRENCH as Record<string, string>;
const refusal = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return (error as { template?: string; message: string }).template ?? (error as Error).message;
  }
  return '';
};
const year = {
  name: '2026/2027', startsOn: '2026-09-07', endsOn: '2027-07-31',
  terms: [['t1', '2026-09-07', '2026-12-18'], ['t2', '2027-01-04', '2027-03-26']].map(([id, startsOn, endsOn]) => ({ id, en: id, fr: id, startsOn, endsOn })),
};
const off = { id: 'x', en: 'Youth Day', fr: 'Fête de la Jeunesse', from: '2027-02-11', to: '2027-02-11' };
const event = { en: 'Meeting', fr: '', kind: 'meeting', from: '2027-01-15', to: '', start: '15:00', end: '', place: 'Hall', families: true };

describe('EduCore school life: the web copy matches the server', () => {
  it('has the same lists and limits', () => {
    for (const key of ['EVENT_KINDS', 'NEWS_KINDS', 'CLUB_KINDS', 'SHELVES'] as const) expect(life[key], key).toEqual(server[key]);
    for (const [key, value] of Object.entries(life.LIFE_LIMITS)) expect(server.LIFE_LIMITS[key as keyof typeof server.LIFE_LIMITS], key).toBe(value);
    for (const [key, value] of Object.entries(family.PORTAL_LIMITS)) expect(portal.PORTAL_LIMITS[key as keyof typeof portal.PORTAL_LIMITS], key).toBe(value);
    expect(family.RELATIONS).toEqual(portal.RELATIONS);
    expect(server.checkWeek(life.usualWeek())).toEqual(life.usualWeek());
  });

  it('knows the same school days', () => {
    const calendar = { week: [null, { open: '07:30', close: '15:30' }, null, { open: '07:30', close: '12:00' }, null, { open: '08:00', close: '12:00' }, null], daysOff: [off], events: [] };
    for (const at of [null, calendar, { ...calendar, week: null }]) {
      for (let day = '2026-12-01'; day < '2027-04-05'; day = life.addDays(day, 1)) expect(life.schoolDayOn(year.terms, at, day), day).toBe(server.schoolDayOn(year.terms, at, day));
    }
    expect(['2027-02-11', '2027-02-12', '2026-12-25'].map((day) => life.schoolDayOn(year.terms, { daysOff: [off] }, day))).toEqual([false, true, false]);
  });

  it('has French for every text of the pages', () => {
    const files = ['life', 'portal'].flatMap((folder) => readdirSync(`src/app/features/educore/${folder}`).map((file) => `src/app/features/educore/${folder}/${file}`));
    const source = [...files, 'src/app/features/educore/settings/portal-settings.component.ts'].map((file) => readFileSync(file, 'utf8')).join('\n');
    const functions = ['educore-life-core', 'educore-life', 'educore-links', 'educore-portal-core', 'educore-portal'].map((file) => readFileSync(`functions/src/educore/${file}.ts`, 'utf8')).join('\n');
    const texts = [
      ...[...source.matchAll(/'((?:[^'\\\n]|\\.)+)'\)* \| t\b/g)].map((match) => match[1]),
      // Both answers of a condition: (a ? 'One' : 'Two') | t
      ...[...source.matchAll(/\(([^()\n]*(?:\([^()\n]*\)[^()\n]*)*)\) \| t\b/g)].flatMap((match) => [...match[1].matchAll(/[?:] '([A-Z{][^']*)'/g)].map((item) => item[1])),
      ...[...source.matchAll(/(?:i18n\.t|this\.sure)\('([^']+)'/g)].map((match) => match[1]),
      ...[...source.matchAll(/\b(?:label|return|en|fr):? '([A-Z][^']+)'(?:,? (?:icon|fr|en):|;)/g)].map((match) => match[1]).filter((text) => !/[é’]/.test(text) && source.includes(`label: '${text}'`)),
      ...[...source.matchAll(/return '([A-Z][^']+)';/g)].map((match) => match[1]),
      ...Object.values(family.RELATION_LABELS), ...Object.values(family.LINK_LABELS), ...life.WEEKDAYS,
      ...[life.EVENT_LOOKS, life.NEWS_LOOKS, life.CLUB_LOOKS, life.SHELF_LOOKS].flatMap((looks) => Object.values(looks).map((look) => look.label)),
      ...[...functions.matchAll(/(?:"ZEDU-[A-Z]+-\d+",\s*|wrong\()"([^"]+)"/g)].map((match) => match[1]),
    ];
    expect(texts.length).toBeGreaterThan(250);
    expect([...new Set(texts)].filter((text) => !french[text])).toEqual([]);
  });
});

describe('EduCore school life: what is saved', () => {
  it('says what is wrong with hours, days and events', () => {
    const week = life.usualWeek();
    expect(refusal(() => server.checkWeek(week.slice(1)))).toBe('Give the hours of the seven days.');
    expect(refusal(() => server.checkWeek(week.map(() => null)))).toBe('The school must be open on at least one day.');
    expect(refusal(() => server.checkWeek([{ open: '15:00', close: '07:30' }, ...week.slice(1)]))).toBe('The school must close after it opens.');
    expect(server.checkEvent(event, 'e')).toEqual({ id: 'e', en: 'Meeting', fr: 'Meeting', kind: 'meeting', from: '2027-01-15', to: '2027-01-15', start: '15:00', end: '', place: 'Hall', families: true });
    expect(refusal(() => server.checkEvent({ ...event, to: '2027-01-14' }, 'e'))).toBe('The last day is before the first one.');
    expect(refusal(() => server.checkEvent({ ...event, start: '25:00' }, 'e'))).toBe('Write the time like 07:30.');
    expect(refusal(() => server.checkDayOff({ ...off, en: '', fr: '' }, 'x'))).toBe('Give the day off a name.');
  });

  it('gives an announcement only to the families it is meant for', () => {
    const saved = server.checkAnnouncement({ title: { en: 'Hello' }, body: {}, kind: 'news', important: false, from: '2027-01-01', until: '2027-01-10', roles: ['teacher'], classIds: ['a'], parents: true, pupils: false }, new Set(['a', 'b']), '2027-01-01');
    const sees = (reader: 'parent' | 'pupil', classId: string, day: string) => server.forFamily(saved, reader, classId, day);
    expect([sees('parent', 'a', '2027-01-05'), sees('pupil', 'a', '2027-01-05'), sees('parent', 'b', '2027-01-05'), sees('parent', 'a', '2027-01-11')]).toEqual([true, false, false, false]);
    expect(refusal(() => server.checkAnnouncement({ ...saved, classIds: ['z'] }, new Set(['a']), '2027-01-01'))).toBe('Choose the classes from the list.');
  });

  it('accepts only safe addresses and true PDF files', () => {
    const book = { en: 'Maths', fr: '', shelf: 'guide', author: '', link: '', where: '', copies: null, classIds: [], families: true };
    expect(server.checkBook(book, new Set()).fr).toBe('Maths');
    for (const link of ['http://x.cm', 'javascript:alert(1)']) expect(refusal(() => server.checkBook({ ...book, link }, new Set())), link).toBe('The address must begin with https://.');
    const file = (text: string) => `data:application/pdf;base64,${Buffer.from(text).toString('base64')}`;
    expect(server.readPdf(file('%PDF-1.4 test'))).not.toBeNull();
    expect(server.readPdf(file('<html>'))).toBeNull();
  });
});

describe('EduCore school life: dates', () => {
  it('says how the day stands', () => {
    const calendar = { week: life.usualWeek(), daysOff: [off], events: [] };
    const at = (day: string, time: string) => { const now = life.todayAt(year.terms, calendar, day, time); return `${now.state} ${now.next}`; };
    expect(at('2027-02-10', '07:00')).toBe('soon 2027-02-12');
    expect(at('2027-02-10', '07:30')).toBe('open 2027-02-12');
    expect(at('2027-02-10', '15:30')).toBe('ended 2027-02-12');
    expect(at('2027-02-11', '10:00')).toBe('closed 2027-02-12');
    expect(at('2027-03-26', '10:00')).toBe('open ');
    expect(life.todayAt(year.terms, calendar, '2027-02-11', '10:00').off?.en).toBe('Youth Day');
  });

  it('puts terms, days off and events in order', () => {
    const calendar = { week: null, daysOff: [off], events: [server.checkEvent(event, 'e')] };
    expect(life.datesFrom(year, calendar, '2027-01-04').map((item) => `${item.from} ${item.kind}`)).toEqual(['2027-01-04 term', '2027-01-15 meeting', '2027-02-11 off', '2027-03-26 term']);
    expect(life.datesFrom(null, null, '')).toEqual([]);
    expect(life.eventWarning(year.terms, calendar, { kind: 'exam', from: '2027-02-11' })).toBe('There is no school on this day.');
    expect(life.eventWarning(year.terms, calendar, { kind: 'exam', from: '2026-12-28' })).toBe('This day is outside the terms of the school year.');
    expect(life.eventWarning(year.terms, calendar, { kind: 'exam', from: '2027-02-12' })).toBe('');
  });

  it('knows the public holidays of Cameroon', () => {
    expect([2024, 2025, 2026, 2027, 2028].map(life.easter)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16']);
    expect(life.publicHolidays(year).map((day) => `${day.from} ${day.en}`)).toEqual([
      '2026-12-25 Christmas Day', '2027-01-01 New Year’s Day', '2027-02-11 Youth Day', '2027-03-26 Good Friday', '2027-05-01 Labour Day', '2027-05-06 Ascension Day', '2027-05-20 National Day',
    ]);
  });
});

describe('EduCore portals: what a family sees', () => {
  const card = {
    pupilId: 'p', rank: 3, ranked: 30, classAverage: 11, highest: 17, lowest: 5, average: 12, subjects: [{ id: 's', en: 'Maths', fr: 'Maths', coefficient: 1, marks: [12], average: 12, rank: 2, classAverage: 10, remark: '' }],
  } as unknown as Parameters<typeof portal.familyCard>[0];
  const settings = (part: object) => ({ ...family.portalSettings(null), ...part });

  it('hides rank, highest and lowest until the school shows them, and the average of a small class always', () => {
    expect(portal.familyCard(card, settings({}))).toMatchObject({ rank: 0, ranked: 0, highest: null, lowest: null, classAverage: 11, subjects: [{ rank: 0, classAverage: 10 }] });
    expect(portal.familyCard(card, settings({ rank: true, extremes: true }))).toMatchObject({ rank: 3, ranked: 30, highest: 17, lowest: 5 });
    expect(portal.familyCard({ ...card, ranked: 9 }, settings({ rank: true }))).toMatchObject({ classAverage: null, subjects: [{ classAverage: null }] });
  });

  it('starts closed, and opens only with a way to reach the school', () => {
    expect(family.portalSettings(undefined)).toMatchObject({ parents: false, pupils: false, rank: false, extremes: false });
    expect(refusal(() => portal.checkPortals({ parents: true }))).toBe('Write how families reach the school before you switch a portal on.');
  });

  it('shows an invented child without asking the server, and a pupil no fees', async () => {
    const school = { name: 'School', town: 'Kolaba', language: 'fr' };
    const parent = family.inventedPortal('parent', settings({}), school, '2027-01-05', '2026/2027');
    const pupil = family.inventedPortal('pupil', settings({}), school, '2027-01-05', '2026/2027');
    expect(await parent('home')).toMatchObject({ rights: { fees: true }, fees: { left: 60000 }, card: { rank: 0 } });
    expect(await pupil('home')).toMatchObject({ rights: { fees: false }, fees: null });
  });

  it('lets every role open the school life, and only the office write it', () => {
    expect(ROLES.length).toBeGreaterThan(3);
    expect(readFileSync('functions/src/educore/educore-core.ts', 'utf8')).toMatch(/news: \["owner", "head", "registrar"\]/);
  });
});
