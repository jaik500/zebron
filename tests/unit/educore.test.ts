import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { isRequestableApplication } from '../../functions/src/application-provisioning-policy';
import * as server from '../../functions/src/educore/educore-core';
import { EDUCORE_NAME as SERVER_NAME } from '../../functions/src/educore/educore-name';
import { EDUCORE_NAME } from '../../src/app/core/config/educore-name';
import { APPLICATION_DEFINITIONS, isApplicationOpen } from '../../src/app/core/registries/application.registry';
import { FR_EDUCORE } from '../../src/app/core/i18n/fr/educore';
import { FRENCH as FRENCH } from '../../src/app/core/i18n/fr';
import { pupilTemplate, readPupils } from '../../src/app/features/educore/educore-csv';
import { GUIDE_ARTICLES } from '../../src/app/features/admin/pages/knowledge/guide-import/guide-articles';
import * as web from '../../src/app/features/educore/educore-model';

const french = FRENCH as Record<string, string>;
const classes = ['6e A', '10e B'].map((name, index) => ({ id: `c${index}`, yearId: 'y', name, sortName: '', subjects: [], pupilCount: 0 }));
const read = (...lines: string[]) => readPupils(lines.join('\n'), classes, '');

describe('EduCore: the web copy matches the server', () => {
  it('has the same name, roles, rights and limits', () => {
    expect(EDUCORE_NAME).toBe(SERVER_NAME);
    expect(web.ROLES).toEqual(server.ROLES);
    expect(web.MAY).toEqual(server.MAY);
    expect(web.HEAD_GIVES).toEqual(server.HEAD_GIVES);
    expect(web.LEFT_REASONS).toEqual(server.LEFT_REASONS);
    expect(web.PAY_METHODS).toEqual(server.PAY_METHODS);
    for (const [key, value] of Object.entries(web.LIMITS)) expect(server.LIMITS[key as keyof typeof server.LIMITS]).toBe(value);
  });

  it('proposes a school year the server accepts, before and after the summer', () => {
    for (const day of ['2026-12-26', '2027-03-01', '2027-08-30']) {
      let id = 0;
      expect(() => server.checkYear(web.startingYear(new Date(`${day}T12:00:00`)), () => `t${id++}`)).not.toThrow();
    }
    expect(web.startingYear(new Date('2027-03-01T12:00:00')).name).toBe('2026–2027');
  });

  it('has French for every message of the server and every label', () => {
    const folder = 'functions/src/educore';
    const source = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, 'utf8')).join('\n');
    const messages = [
      ...[...source.matchAll(/EducoreError\(\s*"ZEDU-[A-Z]+-\d+",\s*"([^"]+)"/g)].map((match) => match[1]),
      ...[...source.matchAll(/\b(?:wrong|required|twoNames|checkReason)\([^"\n]*"([^"]+)"\)/g)].map((match) => match[1]).filter((text) => !text.startsWith('ZEDU-')),
    ];
    expect(messages.length).toBeGreaterThan(40);
    const labels = [web.ROLE_LABELS, web.ROLE_HINTS, web.LEFT_LABELS, web.PAY_LABELS].flatMap((list) => Object.values(list));
    const files = ['educore-csv.ts', 'educore-shell.component.ts', 'settings/settings.component.ts', 'fees/fees-nav.component.ts', 'marks/marks-nav.component.ts'].map((file) => readFileSync(`src/app/features/educore/${file}`, 'utf8')).join('\n');
    const texts = [...files.matchAll(/(?:text|label): (?:named \? )?'([^']+)'(?: : '([^']+)')?/g)].flatMap((match) => [match[1], match[2]]).filter(Boolean);
    expect(texts.length).toBeGreaterThan(10);
    expect([...messages, ...labels, ...texts].filter((text) => !french[text])).toEqual([]);
  });

  it('shows its own French words, not those of another part of the site', () => {
    expect(Object.entries(FR_EDUCORE).filter(([text, word]) => french[text] !== word)).toEqual([]);
  });
});

describe('EduCore: classes by level', () => {
  const school = (...names: string[]) => web.levelsOf(names.map((name) => ({ ...classes[0], id: name, name, pupilCount: 10 })));

  it('puts the levels in school order, French and English', () => {
    expect(school('Tle C', '3e', 'CM2', '1re', '6e', 'SIL', '2nde', '5e', '4e', 'CE1').map((level) => level.name)).toEqual(['SIL', 'CE1', 'CM2', '6e', '5e', '4e', '3e', '2nde', '1re', 'Tle C']);
    expect(school('Upper Sixth', 'Form 2', 'Class 6', 'Form 1', 'Lower Sixth', 'Nursery 1', 'Robotics').map((level) => level.name)).toEqual(['Nursery 1', 'Class 6', 'Form 1', 'Form 2', 'Lower Sixth', 'Upper Sixth', 'Robotics']);
  });

  it('puts Form 5 A, B and C under Form 5, and leaves a class that is alone as it is', () => {
    const levels = school('Form 5 C', 'Form 4', 'form 5B', 'Form 5 A', '6e A');
    expect(levels.map((level) => [level.name, level.pupilCount, level.classes.map((item) => item.label)])).toEqual([
      ['6e A', 10, ['6e A']], ['Form 4', 10, ['Form 4']], ['Form 5', 30, ['5A', '5B', '5C']],
    ]);
  });

  it('splits a name only where a section follows a level', () => {
    const split = (name: string) => Object.values(web.levelOf(name)).join('|');
    expect(['6e A', '6e 2', 'Tle C1', 'CP B', 'Lower Sixth A', '5A', 'Form 5-B'].map(split)).toEqual(['6e|A', '6e|2', 'Tle|C1', 'CP|B', 'Lower Sixth|A', '5|A', 'Form 5|B']);
    for (const name of ['6e', '5E', '1re', 'Form 5', 'Class 6', 'CE1', 'CM2', 'Upper Sixth', 'Robotics', 'Group B', 'Nursery 2']) expect(split(name)).toBe(`${name}|`);
  });
});

describe('EduCore: fees', () => {
  const lines = [['r', 20000, '2026-09-10'], ['i1', 50000, '2026-10-15'], ['i2', 30000, '2027-01-15']].map(([id, amount, dueOn]) => ({ id, en: id, fr: id, amount, dueOn }) as web.FeeLine);
  const at = (paid: number, discount: number, day: string) => web.feeState(lines, { paid, discount }, day);

  it('fills the parts in the order of their days, and calls one late the day after it was due', () => {
    expect(at(0, 0, '2026-09-10')).toMatchObject({ total: 100000, left: 100000, late: 0 });
    expect(at(0, 0, '2026-09-11').late).toBe(20000);
    const state = at(35000, 0, '2026-12-26');
    expect([state.left, state.late, state.parts.map((part) => part.left)]).toEqual([65000, 35000, [0, 35000, 30000]]);
    expect(web.feeState(lines, null, '2027-02-01').late).toBe(100000);
  });

  it('takes a discount off the last parts, and always adds up', () => {
    const state = at(20000, 40000, '2026-12-26');
    expect([state.left, state.late, state.parts.map((part) => part.amount)]).toEqual([40000, 40000, [20000, 40000, 0]]);
    for (const [paid, discount] of [[0, 0], [70000, 0], [60000, 40000], [1, 99999]]) {
      const { left, parts } = at(paid, discount, '2026-12-26');
      expect(parts.reduce((sum, part) => sum + part.left, 0)).toBe(left);
    }
  });

  it('says when a fee list made smaller leaves more paid than owed', () => {
    expect(web.feeState(lines.slice(0, 1), { paid: 25000, discount: 0 }, '2026-12-26')).toMatchObject({ left: -5000, late: 0 });
  });

  it('counts a day as its receipts less those cancelled that day, whatever happens later', () => {
    const pay = (id: string, amount: number, day: string, cancelledOn = '', method: web.PayMethod = 'cash') => ({ id, amount, day, cancelledOn, method }) as web.Payment;
    const all = [pay('1', 5000, 'mon', 'tue'), pay('2', 3000, 'mon', '', 'mtn'), pay('3', 1000, 'tue'), pay('4', 700, 'tue', 'tue')];
    expect(web.dayTotals('mon', all)).toMatchObject({ total: 8000, byMethod: [{ method: 'cash', amount: 5000 }, { method: 'mtn', amount: 3000 }] });
    expect(web.dayTotals('tue', all)).toMatchObject({ total: -4000, byMethod: [{ method: 'cash', amount: -4000 }] });
  });

  it('gives both names of a part from the one typed', () => {
    expect(web.feeNames(' registration ', 'en')).toEqual({ en: 'Registration', fr: 'Inscription' });
    expect(web.feeNames('premiere tranche', 'fr')).toEqual({ en: 'First instalment', fr: 'Première tranche' });
    expect(web.feeNames('Trip', 'en', { en: 'Trip', fr: 'Voyage' })).toEqual({ en: 'Trip', fr: 'Voyage' });
    expect(web.feeNames('Museum', 'en', { en: 'Trip', fr: 'Voyage' })).toEqual({ en: 'Museum', fr: 'Museum' });
  });

  it('counts days as in Cameroon', () => {
    expect(web.schoolDay(new Date('2026-12-26T23:30:00Z'))).toBe('2026-12-27');
  });
});

describe('EduCore: a list of pupils from a spreadsheet', () => {
  it('reads French and English columns, dates and sexes', () => {
    const file = read('Nom;Prénom;Classe;Date de naissance;Sexe;Téléphone du parent', 'ABENA;Rose;6E a;31/01/2014;Fille;699000001');
    expect(file.problems).toEqual([]);
    expect(file.rows).toEqual([{ line: 2, classId: 'c0', number: '', lastName: 'ABENA', firstName: 'Rose', birthDate: '2014-01-31', sex: 'F', guardianName: '', guardianPhone: '699000001' }]);
    expect(read('Name,Class,Sex', 'ABENA,10e B,boy').rows[0]).toMatchObject({ classId: 'c1', sex: 'M' });
  });

  it('refuses a line without a name, with an unknown class, date or sex, and keeps the others', () => {
    const file = read('Name;Class;Date of birth;Sex', ';6e A;;', 'A;5e;;', 'B;;;', 'C;6e A;31/02/2014;', 'D;6e A;;x', 'E;6e A;;');
    expect(file.problems.map((problem) => problem.line)).toEqual([2, 3, 4, 5, 6]);
    expect(file.rows.map((row) => row.lastName)).toEqual(['E']);
  });

  it('says which columns it leaves out, and refuses a file without names or with too many lines', () => {
    expect(read('Nom;Classe;Groupe sanguin', 'A;6e A;O+').ignored).toEqual(['Groupe sanguin']);
    expect(read('Classe', '6e A').problems).toHaveLength(1);
    const long = read('Nom;Classe', ...Array.from({ length: 1001 }, (_, index) => `P${index};6e A`));
    expect(long).toMatchObject({ rows: [], problems: [{ line: 1002 }] });
  });

  it('reads its own template back, without the example line', () => {
    for (const language of ['fr', 'en']) {
      expect(readPupils(pupilTemplate(language, classes), classes, '')).toEqual({ rows: [], problems: [], ignored: [] });
    }
  });

  it('gives lines the server accepts', () => {
    const { rows } = read('Nom;Classe;Matricule', 'ABENA;6e A;cdk 7');
    expect(server.checkLines(rows, new Set(['c0']), '2026-12-26').lines[0].fields.number).toBe('CDK7');
  });
});

describe('EduCore: the invented class list of the test school', () => {
  it('has 40 different pupils in two classes, without a problem or a warning', () => {
    const school = ['6e A', '5e B'].map((name, index) => ({ ...classes[0], id: `c${index}`, name }));
    const file = readPupils(readFileSync('tests/fixtures/educore-demo-pupils.csv', 'utf8'), school, '');
    expect(file.problems).toEqual([]);
    const checked = server.checkLines(file.rows, new Set(['c0', 'c1']), '2026-12-26');
    expect(checked.problems).toEqual([]);
    expect(['c0', 'c1'].map((id) => checked.lines.filter((line) => line.classId === id).length)).toEqual([20, 20]);
    expect(new Set(file.rows.map((row) => web.fullName(row))).size).toBe(40);
  });
});

describe('EduCore: finding a pupil', () => {
  it('matches the starts of words, without accents', () => {
    const pupil = { lastName: 'NGO ÉBOA', firstName: 'Marie', number: 'CDK-0012' };
    expect(web.matches(pupil, 'eboa mar')).toBe(true);
    expect(web.matches(pupil, '0012')).toBe(true);
    expect(web.matches(pupil, 'boa')).toBe(false);
  });
  it('searches with a word the server wrote', () => {
    const record = server.pupilRecord(server.checkPupil({ lastName: 'Ébénézer-Ngo', firstName: 'Marie' }, '2026-12-26'), 'CDK-0012');
    for (const typed of ['ébén', 'marie ng', 'CDK-0012']) expect(record['search']).toContain(web.searchTerm(typed));
  });
  it('sorts 6e before 10e', () => {
    expect(web.byName(classes.toReversed()).map((item) => item.name)).toEqual(['6e A', '10e B']);
  });
});

describe('EduCore on zebron.org is a preview for platform administrators', () => {
  it('can be requested there by a platform administrator only', () => {
    // The tests run outside the staging project, as production does.
    expect(isRequestableApplication('educore')).toBe(false);
    expect(isRequestableApplication('educore', true)).toBe(true);
    expect(isRequestableApplication('unknown', true)).toBe(false);
    expect(isRequestableApplication('pos')).toBe(true);
  });

  it('opens there for a platform administrator only', () => {
    const educore = APPLICATION_DEFINITIONS.find((item) => item.id === 'educore')!;
    expect(educore.adminPreview).toBe(true);
    expect(isApplicationOpen({ ...educore, enabled: false }, true)).toBe(true);
    expect(isApplicationOpen({ ...educore, enabled: false }, false)).toBe(false);
    // And for anyone in a demo; an application that is simply off stays off there.
    expect(isApplicationOpen({ ...educore, enabled: false }, false, true)).toBe(true);
    expect(isApplicationOpen({ ...educore, enabled: false, adminPreview: undefined }, false, true)).toBe(false);
    expect(isApplicationOpen({ ...educore, enabled: false, adminPreview: undefined }, true)).toBe(false);
    expect(APPLICATION_DEFINITIONS.filter((item) => item.adminPreview).map((item) => item.id)).toEqual(['educore']);
  });

  it('is off in the production policy and the production registry', () => {
    expect(readFileSync('functions/src/application-provisioning-policy.ts', 'utf8')).toMatch(/educore[\s\S]{0,500}GCLOUD_PROJECT === "zebron-staging"/);
    expect(readFileSync('src/app/core/registries/application.registry.ts', 'utf8')).toMatch(/id: 'educore'[\s\S]{0,900}enabled: !isProductionEnvironment\(\)/);
  });

  it('keeps its help articles out of the import on zebron.org', () => {
    const articles = GUIDE_ARTICLES.filter((article) => /educore/i.test(article.slug + article.title));
    expect(articles.length).toBeGreaterThan(5);
    // Only the note for Zebron's own administrators is imported there.
    const released = articles.filter((article) => !article.stagingOnly);
    expect(released.map((article) => article.slug)).toEqual(['educore-preview']);
    expect(released[0].audience).toEqual(['support']);
    expect(readFileSync('src/app/features/admin/pages/knowledge/guide-import/knowledge-guide-import.component.ts', 'utf8')).toContain('!article.stagingOnly || !isProductionEnvironment()');
  });
});
