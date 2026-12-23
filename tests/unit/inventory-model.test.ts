import { describe, expect, it } from 'vitest';

import { checkImport, importTemplate, parseCsv, readAmount, readDate } from '../../src/app/features/inventory/inventory-csv';
import {
  Ci,
  DEFAULT_RELATIONSHIP_TYPES,
  ItemType,
  Relationship,
  bookValue,
  dueState,
  groupLinks,
  linkChoices,
  matchesSearch,
  money,
  monthsBetween,
  movesFor,
  searchTerm,
  shownStatus,
} from '../../src/app/features/inventory/inventory-model';
import { DEFAULT_TYPES } from '../../functions/src/inventory/inventory-core';

const types = DEFAULT_TYPES as unknown as ItemType[];
const laptop = types.find((type) => type.id === 'laptop')!;

describe('book value (straight line, monthly)', () => {
  const asset = { cost: 360000, purchasedAt: '2026-01-15', lifeYears: null, residualPct: null };
  it('falls by the same amount each month, down to the value left at the end', () => {
    expect(bookValue(asset, laptop, '2026-01-15')).toBe(360000);
    expect(bookValue(asset, laptop, '2026-02-14')).toBe(360000);
    expect(bookValue(asset, laptop, '2026-02-15')).toBe(350000);
    expect(bookValue(asset, laptop, '2027-07-15')).toBe(180000);
    expect(bookValue(asset, laptop, '2030-01-01')).toBe(0);
    expect(bookValue({ ...asset, residualPct: 10 }, laptop, '2030-01-01')).toBe(36000);
    expect(bookValue({ ...asset, lifeYears: 5 }, laptop, '2027-01-15')).toBe(288000);
    expect(bookValue(asset, laptop, '2025-01-01')).toBe(360000);
  });
  it('is unknown without cost, purchase date or life', () => {
    expect(bookValue({ ...asset, cost: null }, laptop, '2027-01-01')).toBeNull();
    expect(bookValue({ ...asset, purchasedAt: '' }, laptop, '2027-01-01')).toBeNull();
    expect(bookValue(asset, { lifeYears: null, residualPct: null }, '2027-01-01')).toBeNull();
  });
  it('counts whole months', () => {
    expect(monthsBetween('2026-01-31', '2026-02-28')).toBe(0);
    expect(monthsBetween('2026-01-31', '2026-03-31')).toBe(2);
  });
  it('writes money for the person', () => {
    expect(money(450000, 'XAF', 'en')).toBe('450,000 FCFA');
    expect(money(450000, 'XAF', 'fr').replace(/\s/g, ' ')).toBe('450 000 FCFA');
    expect(money(12.5, 'USD', 'en')).toBe('12.5 USD');
  });
});

describe('statuses', () => {
  it('follow the end date for licences and contracts', () => {
    const licence = { class: 'licence', status: 'active', endDate: '2027-01-31' } as const;
    expect(shownStatus(licence, '2026-12-23')).toBe('active');
    expect(shownStatus(licence, '2027-01-05')).toBe('expiring');
    expect(shownStatus(licence, '2027-02-01')).toBe('expired');
    expect(shownStatus({ ...licence, class: 'contract' }, '2027-02-01')).toBe('ended');
    expect(shownStatus({ ...licence, status: 'retired' }, '2027-02-01')).toBe('retired');
    expect(dueState('', '2027-01-01')).toBe('');
  });
  it('offer only the moves the role allows', () => {
    const item = { class: 'equipment', status: 'assigned' } as const;
    expect(movesFor(item, 2)).toEqual([]);
    expect(movesFor(item, 3)).toEqual(['return', 'repair_out']);
    expect(movesFor(item, 5)).toEqual(['return', 'repair_out', 'retire', 'dispose', 'lose']);
    expect(movesFor({ class: 'licence', status: 'active' }, 5)).toEqual([]);
  });
});

describe('relationships in plain words', () => {
  it('offers both directions, never Assign or Move, and a two-way link once', () => {
    const equipment = linkChoices(DEFAULT_RELATIONSHIP_TYPES, 'equipment').map((choice) => choice.label.en);
    expect(equipment).toEqual(['depends on', 'required by', 'hosts', 'part of', 'contains', 'connected to', 'has installed', 'uses licence', 'covered by']);
    expect(linkChoices(DEFAULT_RELATIONSHIP_TYPES, 'licence').map((choice) => choice.label.en)).toContain('licensed to');
  });
  it('groups what the item uses and what depends on it', () => {
    const link = (type: string, fromKey: string, toKey: string) => ({ type, fromKey, toKey }) as Relationship;
    const { up, down } = groupLinks([link('runs_on', 'ci_pos', 'ci_srv'), link('located_at', 'ci_srv', 'loc_1'), link('connected_to', 'ci_a', 'ci_srv')], 'ci_srv', DEFAULT_RELATIONSHIP_TYPES);
    expect(up.map((group) => group.label.en)).toEqual(['located at', 'connected to']);
    expect(down.map((group) => group.label.en)).toEqual(['hosts']);
  });
});

describe('search', () => {
  it('asks for the longest word and keeps only full matches', () => {
    expect(searchTerm('HP Équipement')).toBe('equipement');
    expect(searchTerm('a')).toBe('');
    const item = { name: 'Routeur Équipe', tag: 'ZB-NET-0002', serial: 'X1', vendor: '', provider: '' } as Ci;
    expect(matchesSearch(item, 'equipe net')).toBe(true);
    expect(matchesSearch(item, 'equipe lap')).toBe(false);
  });
});

describe('CSV import', () => {
  const stores = [{ id: 's1', name: 'Bureau Akwa' }];
  it('reads commas, semicolons, quotes and Excel’s mark', () => {
    expect(parseCsv('\ufeffA;B\r\n"x;1";"say ""hi"""\r\n')).toEqual([['A', 'B'], ['x;1', 'say "hi"']]);
    expect(parseCsv('a,b\n1,"two\nlines"')).toEqual([['a', 'b'], ['1', 'two\nlines']]);
  });
  it('reads dates day first and amounts as written in Cameroon', () => {
    expect(readDate('31/01/2027')).toBe('2027-01-31');
    expect(readDate('2027-1-5')).toBe('2027-01-05');
    expect(readDate('31/02/2027')).toBeNull();
    expect(readAmount('450 000 FCFA')).toBe(450000);
    expect(readAmount('450.000')).toBe(450000);
    expect(readAmount('1 250,50')).toBe(1250.5);
    expect(readAmount('')).toBeUndefined();
    expect(readAmount('abc')).toBeNull();
  });
  it('takes French and English columns, keeps tags and says what is wrong on which line', () => {
    const text = ['Type;Nom;Étiquette;N° de série;Lieu;Coût;Acheté le;Couleur', 'Ordinateur portable;HP 450;old 1;S1;bureau akwa;450 000;15/01/2026;noir', 'LAP;HP 460;OLD-1;;;;;', 'Drone;X;;;Ici;;;', 'Imprimante;Epson;;;;dix;32/01/2026;', ';;;;;;;'].join('\n');
    const { rows, problems, ignored } = checkImport(text, types, stores, 's1');
    expect(ignored).toEqual(['Couleur']);
    expect(rows).toEqual([{ line: 2, name: 'HP 450', typeId: 'laptop', custom: {}, tag: 'old 1', serial: 'S1', cost: 450000, purchasedAt: '2026-01-15', storeId: 's1' }]);
    expect(problems.map((problem) => [problem.line, problem.text])).toEqual([
      [3, 'The tag {tag} is also on line {line}.'],
      [4, 'Unknown type “{type}”.'],
      [4, 'The name is missing.'],
      [4, 'Unknown location “{location}”. Add it under Rules first.'],
      [5, '“{value}” is not a date. Use 31/01/2027 or 2027-01-31.'],
      [5, '“{value}” is not a number.'],
    ]);
  });
  it('needs the column names, and reads its own template', () => {
    expect(checkImport('a,b\n1,2', types, stores, '').problems[0].line).toBe(1);
    for (const language of ['en', 'fr']) {
      const { rows, problems, ignored } = checkImport(importTemplate(language, types, stores), types, stores, '');
      expect([problems, ignored]).toEqual([[], []]);
      expect(rows.map((row) => row['typeId'])).toEqual(['laptop', 'licence']);
    }
  });
});
