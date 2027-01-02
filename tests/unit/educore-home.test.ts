import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import * as server from '../../functions/src/educore/educore-home-core';
import { FRENCH } from '../../src/app/core/i18n/fr';
import { FeeLine, MAY, ROLES, Role, feeState } from '../../src/app/features/educore/educore-model';
import { EXAMPLE_RULES } from '../../src/app/features/about/about-model';
import * as web from '../../src/app/features/educore/home/home-model';

const french = FRENCH as Record<string, string>;
const refusal = (value: unknown): string => {
  try {
    server.checkHome(value);
  } catch (error) {
    return (error as { template?: string; message: string }).template ?? (error as Error).message;
  }
  return '';
};

describe('EduCore home: the web copy matches the server', () => {
  it('has the same blocks, roles, sizes and limits', () => {
    expect(web.WIDGET_ROLES).toEqual(server.WIDGET_ROLES);
    for (const key of ['OWN_WIDGETS', 'WIDGET_SIZES', 'WIDGET_LINES', 'TEXT_LIMITS', 'HOME_LIMITS'] as const) expect(web[key], key).toEqual(server[key]);
  });

  it('never offers a block to a role that may not read what it shows', () => {
    const needs: Partial<Record<web.WidgetType, readonly Role[]>> = { results: MAY.results, progress: MAY.results, moneyToday: MAY.seeFees, feesYear: MAY.seeFees };
    for (const [type, allowed] of Object.entries(needs)) expect(web.WIDGET_ROLES[type as web.WidgetType].filter((role) => !allowed!.includes(role)), type).toEqual([]);
  });

  it('has French for every text of the home', () => {
    const folder = 'src/app/features/educore/home';
    const source = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, 'utf8')).join('\n');
    const texts = [
      ...[...source.matchAll(/'((?:[^'\\\n]|\\.)+)' \| t\b/g)].map((match) => match[1]),
      ...[...source.matchAll(/i18n\.t\('([^']+)'/g)].map((match) => match[1]),
      ...[...source.matchAll(/\b(?:text|label)(?: =|:) ([^\n]*)/g)].flatMap((match) => [...match[1].matchAll(/'([A-Z{][^']*)'/g)].map((item) => item[1])),
      ...Object.values(web.SIZE_LABELS),
    ];
    expect(texts.length).toBeGreaterThan(110);
    expect([...new Set(texts)].filter((text) => !french[text])).toEqual([]);
  });
});

describe('EduCore home: what a school may save', () => {
  it('accepts every page a school can start from', () => {
    for (const layout of web.STARTING_LAYOUTS) {
      const widgets = web.startingWidgets(layout.id);
      expect(server.checkHome({ widgets }), layout.id).toEqual({ widgets, known: web.WIDGET_TYPES });
      for (const role of ROLES) expect(web.visibleWidgets(widgets, [role]).length, `${layout.id} ${role}`).toBeGreaterThan(2);
    }
  });

  it('never saves more roles than a block allows, nor anything it does not know', () => {
    const [saved] = server.checkHome({ widgets: [{ id: 'x', type: 'feesYear', roles: ['teacher', 'bursar', 'king'], size: 'huge', lines: 7, title: { en: ' Money ', fr: 3 }, text: { en: 'no' }, extra: 1 }] }).widgets;
    expect(saved).toEqual({ id: 'x', type: 'feesYear', roles: ['bursar'], size: 'm', lines: 5, title: { en: 'Money', fr: '' }, text: { en: '', fr: '' } });
  });

  it('says what is wrong', () => {
    const note = (extra = {}) => ({ ...web.newWidget('note', 'n1'), text: { en: 'Hello', fr: '' }, ...extra });
    expect(refusal({ widgets: [note(), note({ id: 'n2' })] })).toBe('');
    expect(refusal(null)).toBe('Choose at least one block.');
    expect(refusal({ widgets: [] })).toBe('Choose at least one block.');
    expect(refusal({ widgets: Array.from({ length: 21 }, (_, index) => note({ id: `n${index}` })) })).toBe('The limit is {max}.');
    const twice = 'A block is not known or is there twice. Reload the page.';
    for (const widgets of [[note(), note()], [web.newWidget('numbers', 'a'), web.newWidget('numbers', 'b')], [note({ type: 'constructor' })], [note({ id: '../x' })], [null]]) expect(refusal({ widgets })).toBe(twice);
    expect(refusal({ widgets: [{ ...web.newWidget('results'), roles: ['teacher'] }] })).toBe('Choose who sees each block.');
    expect(refusal({ widgets: [note({ text: { en: ' ', fr: '' } })] })).toBe('Write the text of the note.');
    // The shortcuts of December 2026 are gone.
    expect(refusal({ widgets: [{ ...web.newWidget('note', 'l'), type: 'links' }] })).toBe(twice);
  });

  it('keeps the words of the school only where a block has them, and not longer than allowed', () => {
    const words = { en: 'x'.repeat(700), fr: ' 7 h 30 ' };
    for (const type of web.WIDGET_TYPES) {
      const [saved] = server.checkHome({ widgets: [{ ...web.newWidget(type), text: words }] }).widgets;
      const longest = web.TEXT_LIMITS[type];
      expect([saved.text.en.length, saved.text.fr], type).toEqual(longest ? [longest, '7 h 30'] : [0, '']);
    }
  });

  it('opens a page saved with a block that Zebron no longer has', () => {
    const old = { ...web.newWidget('note', 'l'), type: 'links' as web.WidgetType };
    expect(web.savedWidgets({ widgets: [web.newWidget('numbers'), old], known: [] }).map((widget) => widget.type)).toEqual(['numbers']);
    expect(web.savedWidgets(null)).toEqual(web.startingWidgets());
  });

  it('fills whole rows of the first page for the owner', () => {
    const columns = { s: 4, m: 6, l: 8, f: 12 };
    let at = 0;
    for (const widget of web.visibleWidgets(web.startingWidgets(), ['owner'])) {
      at += columns[widget.size];
      expect(at, widget.type).toBeLessThanOrEqual(12);
      at %= 12;
    }
    expect(at).toBe(0);
  });

  it('shows a role only its own blocks, whatever was saved', () => {
    const forged = [{ ...web.newWidget('results'), roles: [...ROLES] }, { ...web.newWidget('numbers'), roles: ['head'] as Role[] }, { ...web.newWidget('note', 'n'), type: 'gone' as web.WidgetType }];
    expect(web.visibleWidgets(forged, ['teacher'])).toEqual([]);
    expect(web.visibleWidgets(forged, ['head', 'teacher']).map((widget) => widget.type)).toEqual(['results', 'numbers']);
  });

  it('marks as new only what Zebron added after the school saved', () => {
    expect(web.newTypes(null)).toEqual([]);
    expect(web.newTypes({ widgets: [], known: web.WIDGET_TYPES.filter((type) => type !== 'levels') })).toEqual(['levels']);
  });
});

describe('EduCore home: the numbers', () => {
  it('says where the year stands', () => {
    const year = { terms: [['t1', '2026-09-07', '2026-12-18'], ['t2', '2027-01-04', '2027-03-26']].map(([id, startsOn, endsOn]) => ({ id, en: id, fr: id, startsOn, endsOn })) };
    const at = (day: string) => { const place = web.placeInYear(year, day); return place && ('term' in place ? `${place.state} ${place.term.en}` : place.state); };
    expect(['2026-09-01', '2026-09-07', '2026-12-18', '2026-12-19', '2027-01-04', '2027-03-27'].map(at)).toEqual(['break t1', 'term t1', 'term t1', 'break t2', 'term t2', 'over']);
    expect(web.placeInYear(null, '2026-12-31')).toBeNull();
  });

  it('counts each pupil once in the average of the school', () => {
    const results = (averages: (number | null)[]) => {
      const known = averages.filter((value): value is number => value !== null);
      return server.classSummary({ pupils: averages.map((average) => ({ average })), average: known.length ? known.reduce((a, b) => a + b, 0) / known.length : null, highest: known.length ? Math.max(...known) : null, lowest: known.length ? Math.min(...known) : null, ranked: known.length, passed: known.filter((value) => value >= 10).length });
    };
    // 1 pupil with 20 and 3 with 8: 11, not the 14 of the two class averages.
    expect(web.schoolResults([results([20]), results([8, 8, 8, null])])).toEqual({ average: 11, passRate: 25, highest: 20, lowest: 8, pupils: 4, closed: 2 });
    expect(web.schoolResults([results([12.35]), results([12.34])]).average).toBe(12.35);
    expect(web.schoolResults([results([null])])).toEqual({ average: null, passRate: null, highest: null, lowest: null, pupils: 0, closed: 1 });
    expect(web.schoolResults([]).average).toBeNull();
  });

  it('adds up the fees as "Who owes" does, pupils without a payment included', () => {
    const line = (id: string, amount: number, dueOn: string): FeeLine => ({ id, en: id, fr: id, amount, dueOn });
    const lists = new Map([['a', [line('1', 20000, '2026-09-10'), line('2', 50000, '2026-10-15'), line('3', 30000, '2027-01-15')]], ['b', [line('4', 40000, '2026-12-31')]], ['empty', []]]);
    const pupils = [['p1', 'a'], ['p2', 'a'], ['p3', 'a'], ['p4', 'b'], ['p5', 'b'], ['p6', 'none'], ['p7', 'empty']].map(([id, classId]) => ({ id, classId }));
    const accounts = new Map([['p1', { paid: 30000, discount: 10000 }], ['p2', { paid: 100000, discount: 0 }], ['p4', { paid: 45000, discount: 0 }]]);
    const today = '2026-12-31';
    const sum = server.feesSummary(pupils, lists, accounts, today);
    const states = pupils.filter((pupil) => lists.get(pupil.classId)?.length).map((pupil) => feeState(lists.get(pupil.classId)!, accounts.get(pupil.id) ?? { paid: 0, discount: 0 }, today));
    const add = (values: number[]) => values.reduce((a, b) => a + b, 0);
    expect(sum).toEqual({
      due: add(states.map((state) => state.total)) - 10000, paid: 175000, left: add(states.map((state) => Math.max(0, state.left))), late: add(states.map((state) => state.late)),
      pupils: 5, owing: states.filter((state) => state.left > 0).length, withoutList: 2,
    });
    expect(sum).toMatchObject({ due: 370000, left: 200000, late: 110000, owing: 3 });
  });

  it('takes the motto and first photo from the page About our school', () => {
    const view = { tabs: [{ sections: [{ id: 'mission', content: { text: { en: 'x' } } }] }, { sections: [{ id: 'motto', content: { text: { en: 'Work', fr: 'Travail' }, photos: [] } }, { id: 'photos', content: { photos: [{ file: 'photos__a.jpeg' }, { file: 'b' }] } }] }] };
    expect(server.aboutCopy(view)).toEqual({ motto: { en: 'Work', fr: 'Travail' }, photo: 'photos__a.jpeg', rules: { en: '', fr: '' }, rulesSection: '' });
    expect(server.aboutCopy(undefined)).toEqual({ motto: { en: '', fr: '' }, photo: '', rules: { en: '', fr: '' }, rulesSection: '' });
  });

  it('takes the rules from the page About our school, in their order and nothing of its own', () => {
    const list = (id: string, en: string, extra = {}) => ({ id, kind: 'list', rules: true, content: { text: { en, fr: '' } }, ...extra });
    const copy = (...sections: object[]) => { const { rules, rulesSection } = server.aboutCopy({ tabs: [{ sections }] }); return [rules.en, rulesSection]; };
    expect(copy(list('s1', 'Mine'), list('schoolrules', '1. Be **on time**\n\n- Respect\n  2) Care  '))).toEqual(['Be on time\nRespect\nCare', 'schoolrules']);
    // A list of rules of the school's own; never work rules, values or a text.
    expect(copy(list('workrules', 'Staff'), list('values', 'Kind', { rules: false }), list('conduct', 'Text', { kind: 'text' }), list('s1', 'Mine'))).toEqual(['Mine', 's1']);
    expect(copy(list('workrules', 'Staff'))).toEqual(['', '']);
    const [long] = copy(list('schoolrules', Array.from({ length: 80 }, () => 'x'.repeat(300)).join('\n')));
    expect([long.split('\n').length, long.split('\n')[0].length]).toEqual([server.RULE_LIMITS.rules, server.RULE_LIMITS.letters]);
  });

  it('writes no words in the name of the school on its home', () => {
    const source = readFileSync('src/app/features/educore/home/home-block.component.ts', 'utf8');
    for (const words of Object.values(EXAMPLE_RULES).flatMap((text) => text.split('\n'))) expect(source).not.toContain(words);
    expect(web.TEXT_LIMITS.rules).toBeUndefined();
  });
});
