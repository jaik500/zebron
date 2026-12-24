import { describe, expect, it } from 'vitest';

import { fromChange, fromCount, fromRequest, inOrder } from '../../src/app/features/inventory/approvals/approvals-model';

const at = (value: number) => ({ toMillis: () => value });

describe('My approvals', () => {
  it('shows a purchase request with its amount and other lines', () => {
    const lines = [{ name: 'Laptop' }, { name: 'Bag' }];
    expect(fromRequest('r1', { type: 'purchase', number: 'REQ-1', requesterName: 'Paul', lines, total: 300000, currency: 'XAF', createdAt: at(1), submittedAt: at(5) })).toEqual({
      kind: 'purchase', id: 'r1', path: ['requests', 'r1'], title: 'Laptop', more: 1, number: 'REQ-1', byName: 'Paul', since: 5, total: 300000, currency: 'XAF', startAt: null,
    });
  });

  it('shows no amount for a service that costs nothing', () => {
    const free = fromRequest('r2', { type: 'service', lines: [{ name: 'New password' }], total: 0, currency: 'XAF' });
    expect([free.kind, free.total, free.more]).toEqual(['service', null, 0]);
    expect(fromRequest('r3', { type: 'service', lines: [{ name: 'Repair' }], total: 5000 }).total).toBe(5000);
  });

  it('opens planned changes and counts on their own pages', () => {
    expect(fromChange('c1', { title: 'New router', startAt: 99, createdAt: at(1), updatedAt: at(4) })).toMatchObject({
      kind: 'change', path: ['desk', 'changes', 'c1'], title: 'New router', since: 4, startAt: 99, total: null,
    });
    expect(fromCount('n1', { storeName: 'Bonanjo', number: 'CNT-1', submittedByName: 'Awa', submittedAt: at(3) })).toMatchObject({
      kind: 'count', path: ['counts', 'n1'], title: 'Bonanjo', byName: 'Awa', since: 3,
    });
  });

  it('puts the longest waiting first and survives damaged records', () => {
    const items = [fromCount('late', { submittedAt: at(9) }), fromRequest('old', { submittedAt: at(2) }), fromChange('none', {})];
    expect(inOrder(items).map((item) => item.id)).toEqual(['none', 'old', 'late']);
    expect(fromRequest('x', {})).toMatchObject({ title: '', more: 0, number: '', since: null, total: null });
  });
});
