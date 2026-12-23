import { describe, expect, it } from 'vitest';

import * as core from '../../functions/src/inventory/automation-core';
import { compareBaselines } from '../../functions/src/inventory/baseline-core';
import * as invoices from '../../functions/src/inventory/invoice-core';
import * as model from '../../src/app/features/inventory/care/automation-model';

const refusal = (work: () => unknown): string => {
  try {
    work();
  } catch (error) {
    return (error as { id: string }).id;
  }
  return 'allowed';
};
const caller = { uid: 'a', name: 'Awa' };
const check = (rule: object, people = [caller]) => core.checkRules([{ when: 'status', then: [{ action: 'notify', roles: ['owner'] }], ...rule }], people, caller, [])[0];
const event = (fields: core.AutoEvent['fields'], when = 'status'): core.AutoEvent => ({ when, id: '1', key: '1', name: 'Server', path: 'item/1', fields });

describe('automatic rules', () => {
  it('says the same in the app and on the server', () => {
    expect(model.EVENTS).toEqual(core.EVENTS);
    expect([model.MAX_AUTO_RULES, model.MAX_CONDITIONS, model.MAX_ACTIONS]).toEqual([core.MAX_AUTO_RULES, core.MAX_CONDITIONS, core.MAX_ACTIONS]);
    expect(Object.keys(model.EVENT_LABELS)).toEqual(Object.keys(core.EVENTS));
    expect(Object.keys(model.CONDITION_LABELS)).toEqual([...core.FIELDS]);
    expect(Object.keys(model.OP_LABELS)).toEqual([...core.OPS]);
    expect(Object.keys(model.ACTION_LABELS)).toEqual([...core.ACTIONS]);
    expect([...model.RULE_ROLES]).toEqual([...core.RULE_ROLES]);
    expect(core.checkRules(core.DEFAULT_RULES, [], caller, core.DEFAULT_RULES).map((rule) => rule.active)).toEqual([true, true]);
  });

  it('refuses rules that cannot work', () => {
    const allowed = [{}, { if: [{ field: 'value', op: 'above', value: '1000' }] }, { if: [{ field: 'status', op: 'is_not', value: 'down' }] }, { then: [{ action: 'notify', responsible: true }] }];
    for (const rule of allowed) expect(refusal(() => check(rule)), JSON.stringify(rule)).toBe('allowed');
    const refused = [
      { when: 'toString' },
      { then: [] },
      { then: [{ action: 'notify' }] },
      { then: [{ action: 'notify', people: [{ uid: 'stranger' }] }] },
      { then: [{ action: 'set_status' }] },
      { when: 'low', then: [{ action: 'notify_dependents' }] },
      { if: [{ field: 'value', op: 'is', value: 3 }] },
      { if: [{ field: 'value', op: 'above', value: '' }] },
      { if: [{ field: 'status', op: 'is', value: 'nonsense' }] },
      { if: [{ field: 'storeId', op: 'is', value: '' }] },
      { if: Array(6).fill({ field: 'status', op: 'is', value: 'down' }) },
    ];
    for (const rule of refused) expect(refusal(() => check(rule)), JSON.stringify(rule)).toBe('ZINV-AUT-001');
    expect(refusal(() => core.checkRules(Array(21).fill({}), [], caller, []))).toBe('ZINV-AUT-001');
  });

  it('matches every condition, and runs a rule once for many events', () => {
    const rule = check({ if: [{ field: 'status', op: 'is', value: 'in_repair' }, { field: 'dependents', op: 'above', value: 0 }] });
    expect(core.matches(rule, event({ status: 'in_repair', dependents: 2 }))).toBe(true);
    expect(core.matches(rule, event({ status: 'in_repair', dependents: 0 }))).toBe(false);
    expect(core.matches(rule, event({ status: 'in_repair' }))).toBe(false);
    expect(core.matches({ ...rule, active: false }, event({ status: 'in_repair', dependents: 2 }))).toBe(false);
    const all = check({});
    expect(core.planRuns([all, rule], [event({}), event({}), event({}, 'found')])).toMatchObject([{ events: [{}, {}] }]);
    expect(core.ruleMessage(all, Array(7).fill(event({})), true).body).toContain('et 2 autres');
  });

  it('orders up to the maximum, in whole packs', () => {
    expect(core.suggestedQuantity(2, 10, 50, null)).toBe(48);
    expect(core.suggestedQuantity(2, 10, null, null)).toBe(18);
    expect(core.suggestedQuantity(2, 10, null, 12)).toBe(2);
    expect(core.suggestedQuantity(30, 10, null, null)).toBe(1);
  });
});

describe('supplier invoices', () => {
  const line = { name: 'Rice', qty: 10, unitPrice: 1000, total: 10_000, received: 6, invoiced: 0 } as never as Parameters<typeof invoices.matchInvoice>[1][0];
  const compare = (body: object, order = [line], tolerance = 2) => {
    const invoice = invoices.checkInvoice({ number: 'F1', ...body }, order, 'XAF');
    return invoices.matchInvoice(invoice, order, 'XAF', tolerance).map((item) => item.problem);
  };
  it('compares quantity, price and total', () => {
    expect(compare({ lines: [{ index: 0, qty: 6, unitPrice: 1020 }], total: 6120 })).toEqual([]);
    expect(compare({ lines: [{ index: 0, qty: 6, unitPrice: 900 }], total: 5400 })).toEqual([]);
    expect(compare({ lines: [{ index: 0, qty: 7, unitPrice: 1021 }], total: 7147 })).toEqual(['more_than_received', 'price_higher']);
    expect(compare({ lines: [{ index: 0, qty: 6, unitPrice: 1000 }], other: 1155, total: 7155 })).toEqual([]);
    expect(compare({ lines: [{ index: 0, qty: 6, unitPrice: 1000 }], total: 7155 })).toEqual(['total_differs']);
    expect(compare({ lines: [{ index: 0, qty: 2, unitPrice: 1000 }], total: 2000 }, [{ ...line, invoiced: 5 }])).toEqual(['more_than_received']);
  });
  it('refuses what is not an invoice, and knows the same number written differently', () => {
    for (const body of [{ number: '' }, { lines: [] }, { lines: [{ index: 3, qty: 1 }] }, { lines: [{ index: 0, qty: 1 }], total: 0 }]) expect(refusal(() => compare(body)), JSON.stringify(body)).toBe('ZINV-INV-001');
    expect(invoices.invoiceKey('s', 'FA 12/2026')).toBe(invoices.invoiceKey('s', 'fa-12-2026'));
    expect(invoices.checkTolerance(undefined)).toBe(2);
    expect(invoices.checkTolerance(0)).toBe(0);
    expect(refusal(() => invoices.checkTolerance(50))).not.toBe('allowed');
  });
  it('counts and gives back what was invoiced', () => {
    const counted = invoices.countInvoiced([line], [{ index: 0, qty: 2.5 }], 1);
    expect(counted[0].invoiced).toBe(2.5);
    expect(invoices.countInvoiced(counted, [{ index: 0, qty: 2.5 }], -1)[0].invoiced).toBe(0);
  });
});

describe('saved pictures', () => {
  it('finds what is new, gone and different', () => {
    const node = (key: string, status = 'active') => ({ key, name: key, class: 'service', status });
    const before = { nodes: [node('a'), node('b'), node('c')], links: [{ from: 'a', type: 'runs_on', to: 'b' }] };
    const after = { nodes: [node('a', 'down'), node('b'), node('d')], links: [{ from: 'a', type: 'runs_on', to: 'd' }] };
    expect(compareBaselines(before, after)).toMatchObject({
      added: [{ key: 'd' }], removed: [{ key: 'c' }], changed: [{ key: 'a', before: 'active', after: 'down' }], linksAdded: [{ toName: 'd' }], linksRemoved: [{ toName: 'b' }],
    });
    expect(Object.values(compareBaselines(before, before)).flat()).toEqual([]);
  });
});
