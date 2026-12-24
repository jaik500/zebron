import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import * as core from '../../functions/src/inventory/inventory-core';
import * as model from '../../src/app/features/inventory/inventory-model';
import * as purchasing from '../../src/app/features/inventory/purchasing/purchase-model';
import * as desk from '../../src/app/features/inventory/service-desk/service-desk-model';
import * as care from '../../src/app/features/inventory/care/care-model';
import * as automation from '../../src/app/features/inventory/care/automation-model';
import { FRENCH } from '../../src/app/core/i18n/fr';

const refusal = (work: () => unknown): string => {
  try {
    work();
  } catch (error) {
    return (error as core.InventoryError).id;
  }
  return 'allowed';
};

describe('tag numbering', () => {
  const format = (number: number) => core.formatTag('ZB', 'LAP', number);
  const none = async () => new Set<string>();

  it('pads to 4 digits and grows when needed', () => {
    expect([format(7), format(9999), format(12345)]).toEqual(['ZB-LAP-0007', 'ZB-LAP-9999', 'ZB-LAP-12345']);
  });
  it('has no gaps and skips only numbers on imported stickers', async () => {
    expect(await core.takeTags(1, 3, format, none)).toEqual({ tags: ['ZB-LAP-0001', 'ZB-LAP-0002', 'ZB-LAP-0003'], next: 4 });
    const taken = new Set(['ZB-LAP-0005', 'ZB-LAP-0006']);
    const result = await core.takeTags(4, 3, format, async (tags) => new Set(tags.filter((tag) => taken.has(tag))));
    expect(result).toEqual({ tags: ['ZB-LAP-0004', 'ZB-LAP-0007', 'ZB-LAP-0008'], next: 9 });
  });
  it('gives up when nothing is free', async () => {
    await expect(core.takeTags(1, 1, format, async (tags) => new Set(tags))).rejects.toMatchObject({ id: 'ZINV-TAG-001' });
  });
  it('checks tags and prefixes', () => {
    expect(core.cleanTag(' zb lap 0007 ')).toBe('ZB-LAP-0007');
    for (const tag of ['ZB-LAP-0007', 'A1B', 'OLD.12']) expect(core.validTag(tag), tag).toBe(true);
    for (const tag of ['AB', '-ABC', 'A/BC', 'A..B', '.ABC', 'É123', 'A'.repeat(33)]) expect(core.validTag(tag), tag).toBe(false);
    expect(core.checkPrefix('zb')).toBe('ZB');
    expect(refusal(() => core.checkPrefix('Z1'))).toBe('ZINV-TAG-006');
  });
});

describe('status moves', () => {
  it('follows the lifecycle', () => {
    expect(core.nextStatus('assign', 'in_stock', 3)).toBe('assigned');
    expect(core.nextStatus('return', 'assigned', 3)).toBe('returned');
    expect(core.nextStatus('check_in', 'returned', 3)).toBe('in_stock');
    expect(core.nextStatus('repair_in', 'in_repair', 3, true)).toBe('assigned');
    expect(core.nextStatus('repair_in', 'in_repair', 3, false)).toBe('in_stock');
    expect(core.nextStatus('find', 'lost', 4)).toBe('in_stock');
  });
  it('refuses everything else', () => {
    expect(refusal(() => core.nextStatus('assign', 'assigned', 5))).toBe('ZINV-AST-001');
    for (const status of ['retired', 'disposed']) for (const move of Object.keys(core.EQUIPMENT_MOVES)) expect(refusal(() => core.nextStatus(move, status, 5)), move).toBe('ZINV-AST-001');
    expect(refusal(() => core.nextStatus('retire', 'in_stock', 3))).toBe('ZINV-ACC-003');
    expect(refusal(() => core.nextStatus('fly', 'in_stock', 5))).toBe('ZINV-AST-001');
    expect(refusal(() => core.checkManualStatus('service', 'active', 'down', 3))).toBe('allowed');
    expect(refusal(() => core.checkManualStatus('service', 'active', 'retired', 3))).toBe('ZINV-ACC-003');
    expect(refusal(() => core.checkManualStatus('service', 'retired', 'active', 5))).toBe('ZINV-AST-001');
    expect(refusal(() => core.checkManualStatus('equipment', 'in_stock', 'assigned', 5))).toBe('ZINV-AST-001');
  });
});

describe('items', () => {
  const equipment = { class: 'equipment' as const, fields: [] };
  it('checks dates, numbers and the end of a period', () => {
    expect(core.checkCi({ name: '  HP   450 ', cost: '1000', warrantyEnd: '2027-02-28' }, equipment, 'XAF')).toMatchObject({ name: 'HP 450', cost: 1000, warrantyEnd: '2027-02-28', currency: 'XAF' });
    expect(refusal(() => core.checkCi({ name: 'HP', warrantyEnd: '2027-02-30' }, equipment, 'XAF'))).toBe('ZINV-AST-003');
    expect(refusal(() => core.checkCi({ name: 'HP', cost: -1 }, equipment, 'XAF'))).toBe('ZINV-AST-003');
    expect(refusal(() => core.checkCi({ name: 'M365', startDate: '2027-01-02', endDate: '2027-01-01' }, { class: 'contract', fields: [] }, 'XAF'))).toBe('ZINV-AST-003');
  });
  it('never keeps a whole licence key', () => {
    expect(refusal(() => core.checkCi({ name: 'M365', keyLast4: 'ABCD-EFGH' }, { class: 'licence', fields: [] }, 'XAF'))).toBe('ZINV-AST-004');
  });
  it('checks custom fields against the type', () => {
    const type = core.checkType({ name: { en: 'Car' }, class: 'equipment', tagPrefix: 'car', fields: [{ label: { en: 'Fuel' }, type: 'list', options: ['Diesel', 'Petrol'], required: true }, { label: { en: 'Fuel' }, type: 'yesno' }] });
    expect(type.name).toEqual({ en: 'Car', fr: 'Car' });
    expect(type.fields.map((field) => field.key)).toEqual(['f_fuel', 'f_fuel_x']);
    expect(core.checkCustom(type.fields, { f_fuel: 'Diesel', other: 1 })).toEqual({ f_fuel: 'Diesel' });
    expect(refusal(() => core.checkCustom(type.fields, {}))).toBe('ZINV-AST-003');
    expect(refusal(() => core.checkCustom(type.fields, { f_fuel: 'Water' }))).toBe('ZINV-AST-003');
    expect(refusal(() => core.checkType({ name: { en: 'Car' }, class: 'equipment', tagPrefix: 'C' }))).toBe('ZINV-TAG-006');
  });
  it('finds items by the beginning of a word', () => {
    expect(core.searchTerms('Écran HP', 'ZB-LAP-0007')).toEqual(expect.arrayContaining(['ec', 'ecran', 'hp', 'lap', '0007', 'zblap0007']));
  });
  it('knows real pictures', () => {
    expect(core.photoType(new Uint8Array([0xff, 0xd8, 0xff, 0]))).toBe('image/jpeg');
    expect(core.photoType(new TextEncoder().encode('<svg onload=x>'))).toBe('');
  });
});

describe('relationships', () => {
  const end = (key: string, kind = 'equipment') => ({ key, kind, id: key, name: key });
  const type = (id: string) => core.DEFAULT_RELATIONSHIP_TYPES.find((item) => item.id === id);
  it('gives the same link the same document, whichever way it is added', () => {
    expect(core.planLink(end('ci_b'), end('ci_a'), type('connected_to')).id).toBe(core.planLink(end('ci_a'), end('ci_b'), type('connected_to')).id);
    expect(core.planLink(end('ci_b'), end('ci_a'), type('depends_on')).id).toBe('ci_b~depends_on~ci_a');
  });
  it('refuses self links and joins the type does not allow', () => {
    expect(refusal(() => core.planLink(end('ci_a'), end('ci_a'), type('depends_on')))).toBe('ZINV-REL-002');
    expect(refusal(() => core.planLink(end('ci_a'), end('emp_1', 'person'), type('depends_on')))).toBe('ZINV-REL-004');
    expect(refusal(() => core.planLink(end('ci_a'), end('ci_b'), undefined))).toBe('ZINV-REL-004');
  });
  it('changes the counters on both ends', () => {
    expect(core.counterChanges('from', 1)).toEqual({ from: { up: 1, down: 0, dependents: 0 }, to: { up: 0, down: 1, dependents: 1 } });
    expect(core.counterChanges('to', -1)).toEqual({ from: { up: -1, down: 0, dependents: -1 }, to: { up: 0, down: -1, dependents: 0 } });
    expect(core.counterChanges('none', 1).to['dependents']).toBe(0);
  });

  const graph = (edges: [string, string][]) => async (keys: string[]) => edges.filter(([from]) => keys.includes(from)).map(([fromKey, toKey]) => ({ fromKey, toKey, toName: toKey }));
  it('finds a loop up to 6 levels and stops at the caps', async () => {
    const item = (key: string) => ({ key, name: key });
    expect(await core.findLoop(item('b'), item('a'), graph([['b', 'c'], ['c', 'a']]))).toEqual(['a', 'b', 'c', 'a']);
    expect(await core.findLoop(item('b'), item('a'), graph([['b', 'c'], ['c', 'b']]))).toBeNull();
    const chain = (length: number): [string, string][] => [...Array.from({ length }, (_, i): [string, string] => [`n${i}`, `n${i + 1}`]), [`n${length}`, 'a']];
    expect(await core.findLoop(item('n0'), item('a'), graph(chain(5)))).toHaveLength(8);
    expect(await core.findLoop(item('n0'), item('a'), graph(chain(6)))).toBeNull();
    const wide = Array.from({ length: 300 }, (_, i): [string, string] => ['b', `w${i}`]);
    let asked = 0;
    await core.findLoop(item('b'), item('a'), async (keys) => {
      asked += keys.length;
      return graph(wide)(keys);
    });
    expect(asked).toBeLessThanOrEqual(core.LOOP_ITEMS);
  });
  it('keeps the default types and their joins, and checks added ones', () => {
    const saved = core.checkRelationshipTypes([{ id: 'depends_on', label: { en: 'needs' }, from: ['person'], active: false }, { label: { en: 'backs up', fr: 'sauvegarde' }, reverseLabel: { en: 'backed up by' }, from: ['service'], to: ['equipment', 'person'], impact: 'to' }]);
    expect(saved).toHaveLength(10);
    expect(saved[0]).toMatchObject({ id: 'depends_on', label: { en: 'needs' }, from: [...core.CI_CLASSES], active: false });
    expect(saved[9]).toMatchObject({ id: 'x_backs_up', system: false, impact: 'to', to: ['equipment', 'person'] });
    expect(core.checkRelationshipTypes([{ id: 'assigned_to', active: false }]).find((item) => item.id === 'assigned_to')?.active).toBe(true);
    expect(refusal(() => core.checkRelationshipTypes([{ label: { en: 'x' } }]))).toBe('ZINV-REL-005');
  });
});

describe('returns when employment ends', () => {
  it('is done when nothing is left', () => {
    const lines = ['a', 'b'].map((ciId) => ({ ciId, tag: '', name: '', returnedAt: null, outcome: '' }));
    const first = core.markReturned(lines, 'a', 5, 'returned');
    expect(first.status).toBe('open');
    expect(core.markReturned(first.lines, 'b', 6, 'lost').status).toBe('done');
    // A licence seat still taken keeps the list open.
    expect(core.markReturned(first.lines, 'b', 6, 'lost', [{ relId: 'r', name: '', freedAt: null }]).status).toBe('open');
    expect(core.returnStatus([], [{ relId: 'r', name: '', freedAt: 7 }])).toBe('done');
    expect(core.markReturned(first.lines, 'a', 9, 'lost').lines[0]).toMatchObject({ returnedAt: 5, outcome: 'returned' });
  });
});

describe('the web app’s copy', () => {
  it('has the same lists', () => {
    expect(model.CI_CLASSES).toEqual(core.CI_CLASSES);
    expect(model.STATUSES).toEqual(core.STATUSES);
    expect(model.FINAL_STATUSES).toEqual(core.FINAL_STATUSES);
    expect(model.FIELD_TYPES).toEqual(core.FIELD_TYPES);
    expect(model.CURRENCIES).toEqual(core.CURRENCIES);
    expect(model.END_KINDS).toEqual(core.END_KINDS);
    expect(model.ACTION_TYPES).toEqual(core.ACTION_TYPES);
    expect(model.SYMMETRIC_TYPES).toEqual(core.SYMMETRIC_TYPES);
    expect(model.DEFAULT_RELATIONSHIP_TYPES).toEqual(core.DEFAULT_RELATIONSHIP_TYPES);
    expect(Object.fromEntries(Object.entries(model.EQUIPMENT_MOVES))).toEqual(Object.fromEntries(Object.entries(core.EQUIPMENT_MOVES).map(([key, { from, rank }]) => [key, { from, rank }])));
  });

  it('has French for every error and every label', () => {
    const missing = new Set<string>();
    const need = (text: string) => FRENCH[text] === undefined && missing.add(text);
    for (const file of ['inventory-core.ts', 'inventory-action.ts', 'inventory-stock.ts', 'inventory-counts.ts', 'stock-core.ts', 'ticket-links.ts', 'purchase-core.ts', 'inventory-purchasing.ts', 'inventory-items.ts', 'care-core.ts', 'inventory-reminders.ts', 'inventory-value.ts', 'automation-core.ts', 'invoice-core.ts', 'inventory-invoices.ts', 'inventory-baselines.ts', 'found-item.ts', 'service-desk-core.ts', 'inventory-service-desk.ts']) {
      const source = readFileSync(`functions/src/inventory/${file}`, 'utf8');
      const found = [...source.matchAll(/(?:new InventoryError\("[A-Z0-9-]+", |refuse\((?:"Z[A-Z0-9-]+", )?)("(?:[^"\\]|\\.)*")/g)];
      expect(found.length, file).toBeGreaterThan(0);
      found.forEach(([, text]) => need(JSON.parse(text)));
      // Field names shown inside a message.
      for (const [, text] of source.matchAll(/(?:cleanNumber|cleanDate|cleanMonths)\([^,]+, "([^"]+)"/g)) need(text);
      for (const [, text] of source.matchAll(/ date\("\w+", "([^"]+)"\)/g)) need(text);
    }
    for (const labels of [model.CLASS_LABELS, model.STATUS_LABELS, model.MOVE_LABELS, model.FIELD_TYPE_LABELS, model.LOCATION_LABELS, model.EVENT_LABELS, model.IMPORTANCE_LABELS, model.KIND_LABELS, purchasing.REQUEST_LABELS, purchasing.ORDER_LABELS, purchasing.ROLE_LABELS, purchasing.DECISION_LABELS, care.REMINDER_LABELS, care.REMINDER_HINTS, automation.EVENT_LABELS, automation.CONDITION_LABELS, automation.OP_LABELS, automation.ACTION_LABELS, purchasing.INVOICE_LABELS, purchasing.PROBLEM_TEXTS, desk.PRIORITY_LABELS, desk.DAY_LABELS, desk.PROBLEM_LABELS, desk.CHANGE_LABELS, desk.APPROVER_LABELS, desk.CHANGE_DECISIONS, ['To be done', 'No answer yet', 'Not solved yet']]) Object.values(labels).forEach(need);
    const csv = readFileSync('src/app/features/inventory/inventory-csv.ts', 'utf8');
    for (const [, text] of csv.matchAll(/(?:problem\(|text: )'((?:[^'\\]|\\.)+)'/g)) need(text);
    expect([...missing]).toEqual([]);
  });
});
