import { describe, expect, it } from 'vitest';

import type { InventoryError } from '../../functions/src/inventory/inventory-core';
import * as core from '../../functions/src/inventory/purchase-core';

const refusal = (work: () => unknown): string => {
  try {
    work();
  } catch (error) {
    return (error as InventoryError).id;
  }
  return 'allowed';
};

const owner = { uid: 'owner', name: 'O', rank: 5 };
const admin = { uid: 'admin', name: 'A', rank: 4 };
const manager = { uid: 'manager', name: 'M', rank: 3 };
const team = [owner, admin, manager];
const asked = (requesterUid: string, totalBase = 50_000, storeId = '') => ({ requesterUid, totalBase, storeId });
const step = (role: core.StepRole): core.Step => ({ role, people: [], all: false });
const named = (uids: string[], all: boolean): core.Step => ({ role: 'people', people: uids.map((uid) => ({ uid, name: uid })), all });
const line = (over: Partial<core.OrderLine> = {}): core.OrderLine => ({
  itemId: 'rice', kind: 'stock', name: 'Rice', unit: 'unit', per: null, perName: '', qty: 10, unitPrice: 1000, total: 10_000, received: 0, requestLine: 0, ...over,
});

describe('approval rules', () => {
  const xaf = core.defaultApprovals('XAF').rules;
  const rolesAt = (amount: number, rules = xaf) => core.chooseRule(rules, amount).steps.map((item) => item.role);

  it('chooses the rule at each edge', () => {
    expect(rolesAt(0)).toEqual(['manager']);
    expect(rolesAt(99_999)).toEqual(['manager']);
    expect(rolesAt(100_000)).toEqual(['admin']);
    expect(rolesAt(999_999)).toEqual(['admin']);
    expect(rolesAt(1_000_000)).toEqual(['admin', 'owner']);
    const usd = core.defaultApprovals('USD').rules;
    expect([149.99, 150, 1499.99, 1500].map((amount) => rolesAt(amount, usd))).toEqual([['manager'], ['admin'], ['admin'], ['admin', 'owner']]);
  });

  it('never lets anyone approve their own request', () => {
    for (const person of team) expect(core.refusalOf(asked(person.uid), step('manager'), person, {}, [], 0)?.id, person.uid).toBe('ZINV-REQ-001');
  });

  it('checks role, limit, location and who approved before', () => {
    const check = (person: core.Approver, at: core.Step, limits = {}, approved: { uid: string; step: number }[] = [], index = 0, request = asked('x', 50_000, 'shop')) =>
      core.refusalOf(request, at, person, limits, approved, index)?.id ?? null;
    expect(check(manager, step('manager'))).toBeNull();
    expect(check(manager, step('admin'))).toBe('ZINV-REQ-006');
    expect(check(owner, step('manager'))).toBeNull();
    expect(check(admin, named(['manager'], false))).toBe('ZINV-REQ-006');
    const limit = (value: number | null, storeIds: string[] = []) => ({ manager: { name: 'M', limit: value, storeIds } });
    expect(check(manager, step('manager'), limit(50_000))).toBeNull();
    expect(check(manager, step('manager'), limit(49_999))).toBe('ZINV-REQ-002');
    expect(check(manager, step('manager'), limit(null, ['shop']))).toBeNull();
    expect(check(manager, step('manager'), limit(null, ['depot']))).toBe('ZINV-REQ-008');
    expect(check(admin, step('admin'), {}, [{ uid: 'admin', step: 0 }], 1)).toBe('ZINV-REQ-007');
    expect(check(owner, step('owner'), {}, [{ uid: 'owner', step: 0 }], 1)).toBeNull();
  });

  it('refuses a request nobody can finish', () => {
    const big = core.chooseRule(xaf, 2_000_000).steps;
    expect(core.canFinish(asked('manager', 2_000_000), big, team, {})).toBe(true);
    expect(core.canFinish(asked('owner', 2_000_000), big, team, {})).toBe(false);
    expect(core.canFinish(asked('owner'), [step('manager')], [owner], {})).toBe(false);
    expect(core.canFinish(asked('manager'), [named(['admin', 'manager'], true)], team, {})).toBe(false);
    expect(core.canFinish(asked('manager'), [named(['admin', 'manager'], false)], team, {})).toBe(true);
    expect(refusal(() => core.refuseUnapprovable(asked('owner'), [step('owner')], team, {}))).toBe('ZINV-REQ-003');
  });

  it('knows when a step is complete', () => {
    expect(core.stepDone(step('admin'), [])).toBe(false);
    expect(core.stepDone(step('admin'), ['a'])).toBe(true);
    expect(core.stepDone(named(['a', 'b'], true), ['a'])).toBe(false);
    expect(core.stepDone(named(['a', 'b'], true), ['b', 'a'])).toBe(true);
    expect(core.stepDone(named(['a', 'b'], false), ['b'])).toBe(true);
  });

  it('checks the rules an administrator saves', () => {
    const save = (rules: unknown, people: unknown = {}, rates: unknown = {}) => core.checkApprovals({ rules, people, rates }, 'XAF', team);
    const roles = (...names: string[]) => names.map((role) => ({ role }));
    const saved = save([{ from: 0, steps: roles('manager') }, { from: 500_000, steps: roles('owner') }], { manager: { limit: 600_000 }, owner: { limit: 5 }, stranger: { limit: 5 } }, { USD: 600, XAF: 9 });
    expect(saved.rules.map(({ from, to }) => [from, to])).toEqual([[0, 500_000], [500_000, null]]);
    expect(saved.people).toEqual({ manager: { name: 'M', limit: 600_000, storeIds: [] } });
    expect(saved.rates).toEqual({ USD: 600 });
    for (const rules of [[], [{ from: 5, steps: roles('manager') }], [{ from: 0, steps: roles('manager') }, { from: 0, steps: roles('admin') }], [{ from: 0, steps: [] }], [{ from: 0, steps: roles('manager', 'admin', 'owner', 'owner') }], [{ from: 0, steps: [{ role: 'people', people: [{ uid: 'stranger' }] }] }]]) {
      expect(refusal(() => save(rules)), JSON.stringify(rules)).toBe('ZINV-REQ-009');
    }
    // A limit that leaves a range without anyone.
    expect(refusal(() => save([{ from: 0, steps: [{ role: 'people', people: [{ uid: 'manager' }] }] }, { from: 100, steps: roles('owner') }], { manager: { limit: 50 } }))).toBe('ZINV-REQ-003');
  });
});

describe('money', () => {
  it('rounds to whole francs and to cents', () => {
    expect(core.lineTotal(1.255, 1000, 'XAF')).toBe(1255);
    expect(core.lineTotal(3, 0.333, 'USD')).toBe(1);
    expect(core.sumMoney([0.1, 0.2], 'EUR')).toBe(0.3);
    expect(core.moneyText(1_500_000, 'XAF', true)).toBe('1 500 000 FCFA');
    expect(core.moneyText(1500.5, 'USD', false)).toBe('1,500.5 USD');
  });
  it('converts at the rate of the rules', () => {
    expect(core.toBase(200, 'USD', 'XAF', { USD: 605.5 })).toEqual({ totalBase: 121_100, rate: 605.5 });
    expect(core.toBase(200, 'XAF', 'XAF', {})).toEqual({ totalBase: 200, rate: 1 });
    expect(refusal(() => core.toBase(200, 'EUR', 'XAF', { USD: 600 }))).toBe('ZINV-REQ-004');
    // 165.14 dollars are just under 100,000 francs at this rate: the amount in francs decides.
    expect(core.chooseRule(core.defaultApprovals('XAF').rules, core.toBase(165.14, 'USD', 'XAF', { USD: 605.5 }).totalBase).steps[0].role).toBe('manager');
  });
});

describe('request lines', () => {
  const rice = { kind: 'stock', name: 'Rice', unit: 'kg', purchaseUnit: 'Bag', perPurchaseUnit: 25 };
  const input = (over = {}): core.LineInput => ({ itemId: '', name: 'Desk', qty: 2, unitPrice: 45_000, supplierId: '', ...over });

  it('reads catalogue items, cartons and described goods', () => {
    expect(core.checkLine(input(), core.lineItem(input(), undefined), 'XAF', '')).toMatchObject({ kind: 'other', qty: 2, total: 90_000, supplierId: '' });
    expect(core.lineItem(input({ itemId: 'rice' }), rice)).toMatchObject({ kind: 'stock', name: 'Rice', unit: 'kg', per: 25, perName: 'Bag' });
    expect(core.lineItem(input({ itemId: 'pc' }), { kind: 'equipment', name: 'Laptop' })).toMatchObject({ kind: 'ci', unit: 'unit', per: null });
  });
  it('refuses empty lines, missing prices and part cartons', () => {
    expect(refusal(() => core.readLines([]))).toBe('ZINV-REQ-005');
    expect(refusal(() => core.readLines(Array(51).fill({})))).toBe('ZINV-REQ-005');
    expect(refusal(() => core.lineItem(input({ name: 'x' }), undefined))).toBe('ZINV-REQ-005');
    expect(refusal(() => core.checkPrice(0, 'Desk'))).toBe('ZINV-REQ-005');
    expect(refusal(() => core.checkLine(input({ qty: 1.5 }), core.lineItem(input({ itemId: 'rice' }), rice), 'XAF', ''))).not.toBe('allowed');
    expect(refusal(() => core.checkLine(input({ qty: 1.5 }), core.lineItem(input({ itemId: 'rice' }), { ...rice, perPurchaseUnit: null }), 'XAF', ''))).toBe('allowed');
  });
});

describe('purchase orders', () => {
  const asRequest = (supplierId: string, over: Partial<core.RequestLine> = {}): core.RequestLine => {
    const { received, requestLine, ...item } = line();
    return { ...item, supplierId, supplierName: supplierId, poId: '', ...over };
  };

  it('groups the lines by supplier and leaves out what is ordered', () => {
    const groups = core.groupBySupplier([asRequest('b'), asRequest('a', { total: 5 }), asRequest('b', { total: 7 }), asRequest('c', { poId: 'po1' })], 'XAF');
    expect(groups.map((group) => [group.supplierId, group.total, group.lines.map((item) => item.requestLine)])).toEqual([['b', 10_007, [0, 2]], ['a', 5, [1]]]);
    expect(refusal(() => core.groupBySupplier([asRequest('')], 'XAF'))).toBe('ZINV-PO-003');
  });
  it('keeps a changed draft within the approved total', () => {
    const change = (qty: number, unitPrice: number) => core.changeOrder([line()], [{ qty, unitPrice }], 'XAF', 10_000);
    expect(change(5, 2000).total).toBe(10_000);
    expect(change(5, 1500)).toMatchObject({ total: 7500, lines: [{ qty: 5, unitPrice: 1500, total: 7500 }] });
    expect(refusal(() => change(11, 1000))).toBe('ZINV-PO-004');
    expect(refusal(() => core.changeOrder([line()], [], 'XAF', 10_000))).toBe('ZINV-PO-001');
  });
});

describe('deliveries', () => {
  const lines = [line(), line({ itemId: 'pc', kind: 'ci', name: 'Laptop', qty: 2, requestLine: 1 })];
  const check = (rows: object[], more = false, order = lines) => core.checkReceipt(order, rows, more);

  it('adds up partial deliveries until everything is there', () => {
    const first = core.applyReceipt(lines, check([{ index: 0, qty: 4, batchNo: 'L1' }, { index: 0, qty: 2, batchNo: 'L2' }, { index: 1, qty: '' }]));
    expect(first.status).toBe('partly_received');
    expect(first.lines.map((item) => item.received)).toEqual([6, 0]);
    const second = core.applyReceipt(first.lines, check([{ index: 0, qty: 4 }, { index: 1, qty: 2, serials: ['S1', 'S2'] }], false, first.lines));
    expect(second.status).toBe('received');
    expect(second.lines.map((item) => item.received)).toEqual([10, 2]);
    // Kilograms add up without the errors of floating point.
    const kilos = core.applyReceipt([line({ unit: 'kg', qty: 0.3, received: 0.1 })], check([{ index: 0, qty: 0.2 }], false, [line({ unit: 'kg', qty: 0.3, received: 0.1 })]));
    expect(kilos).toMatchObject({ status: 'received', lines: [{ received: 0.3 }] });
  });
  it('asks before more than was ordered', () => {
    expect(refusal(() => check([{ index: 0, qty: 6 }, { index: 0, qty: 5 }]))).toBe('ZINV-RCV-001');
    expect(core.applyReceipt(lines, check([{ index: 0, qty: 11 }], true)).lines[0].received).toBe(11);
  });
  it('checks what was entered', () => {
    expect(refusal(() => check([{ index: 0, qty: 0 }]))).toBe('ZINV-RCV-002');
    expect(refusal(() => check([{ index: 7, qty: 1 }]))).toBe('ZINV-PO-001');
    expect(refusal(() => check([{ index: 1, qty: 1, serials: ['A', 'B'] }]))).toBe('ZINV-RCV-003');
    expect(refusal(() => check([{ index: 1, qty: 2, serials: ['A', 'A'] }]))).toBe('ZINV-RCV-003');
  });
  it('turns cartons and other currencies into pieces and francs', () => {
    expect(core.toStock(line({ per: 24, unitPrice: 12_000 }), 2, 1)).toEqual({ qty: 48, unitCost: 500 });
    expect(core.toStock(line({ unitPrice: 2 }), 3, 600)).toEqual({ qty: 3, unitCost: 1200 });
  });
});

describe('suppliers', () => {
  it('counts deliveries on time and late', () => {
    expect(core.deliveryStats('2027-01-01', '2027-01-10', '2027-01-10')).toEqual({ orders: 1, leadDays: 9, onTime: 1 });
    expect(core.deliveryStats('2027-01-01', '2027-01-10', '2027-01-13')).toEqual({ orders: 1, leadDays: 12, late: 1, lateDays: 3 });
    expect(core.deliveryStats('2027-01-01', '', '2027-01-03')).toEqual({ orders: 1, leadDays: 2 });
  });
  it('checks a supplier', () => {
    expect(core.checkSupplier({ name: ' Grossiste SA ', niu: 'm01', leadTimeDays: '3' }, 'XAF')).toMatchObject({ name: 'Grossiste SA', niu: 'M01', leadTimeDays: 3, currency: 'XAF', active: true });
    expect(refusal(() => core.checkSupplier({ name: 'x' }, 'XAF'))).toBe('ZINV-SUP-001');
    expect(refusal(() => core.checkSupplier({ name: 'Abc', email: 'a@b' }, 'XAF'))).toBe('ZINV-SUP-001');
  });
});
