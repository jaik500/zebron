import { describe, expect, it } from 'vitest';

import {
  csvCell,
  exportFiles,
  flatten,
  placeOf,
  plainValue,
  toCsv,
} from '../../functions/src/organization-data-export-files';

const INFO = {
  application: 'pos',
  organizationId: 'org_1',
  organizationName: 'Boutique Akwa',
  databaseId: 'zebron-pos',
  createdAt: '2026-12-06T12:00:00.000Z',
};

describe('organization data export files', () => {
  it('makes Firestore values plain', () => {
    const timestamp = { toDate: () => new Date('2026-12-06T10:00:00Z') };
    const reference = { path: 'tenants/org_1', firestore: {} };
    expect(plainValue({ at: timestamp, ref: reference, list: [timestamp], none: undefined })).toEqual({
      at: '2026-12-06T10:00:00.000Z',
      ref: 'tenants/org_1',
      list: ['2026-12-06T10:00:00.000Z'],
      none: null,
    });
  });

  it('quotes CSV cells and stops spreadsheet formulas', () => {
    expect(csvCell('Riz, 5 kg')).toBe('"Riz, 5 kg"');
    expect(csvCell('Dit "bon"')).toBe('"Dit ""bon"""');
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell(-5)).toBe('-5');
    expect(csvCell(null)).toBe('');
    expect(csvCell([{ qty: 2 }])).toBe('"[{""qty"":2}]"');
  });

  it('flattens nested values into dotted columns and keeps lists whole', () => {
    expect(flatten({ totals: { total: 1500, vat: { amount: 242 } }, lines: [1, 2] })).toEqual({
      'totals.total': 1500,
      'totals.vat.amount': 242,
      lines: [1, 2],
    });
  });

  it('writes CSV with a byte order mark, the first columns first and CRLF', () => {
    const csv = toCsv([{ name: 'Savon', id: 'p1' }, { id: 'p2', price: 500 }], ['id']);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1)).toBe('id,name,price\r\np1,Savon,\r\np2,,500\r\n');
  });

  it('finds the kind, id and store of a document', () => {
    expect(placeOf('tenants/org_1/stores/s1/sales/abc')).toEqual({ kind: 'sales', id: 'abc', store: 's1' });
    expect(placeOf('tenants/org_1')).toEqual({ kind: 'tenants', id: 'org_1', store: '' });
  });

  it('makes one CSV per kind, the JSON file and the README', () => {
    const files = exportFiles(
      [
        { path: 'tenants/org_1', data: { active: true, name: 'Boutique Akwa' } },
        { path: 'tenants/org_1/stores/s1', data: { name: 'Akwa' } },
        { path: 'tenants/org_1/stores/s1/sales/a', data: { receiptNo: 'A-1', totals: { total: 1500 } } },
        { path: 'tenants/org_1/stores/s1/sales/b', data: { receiptNo: 'A-2', totals: { total: 300 } } },
      ],
      INFO,
    );
    expect(Object.keys(files).sort()).toEqual([
      'README.txt',
      'pos/all-data.json',
      'pos/sales.csv',
      'pos/stores.csv',
      'pos/tenants.csv',
    ]);
    expect(files['pos/sales.csv'].slice(1).split('\r\n')[0]).toBe('id,store,path,receiptNo,totals.total');
    expect(files['pos/sales.csv']).toContain('a,s1,tenants/org_1/stores/s1/sales/a,A-1,1500');
    const json = JSON.parse(files['pos/all-data.json']);
    expect(json.counts).toEqual({ sales: 2, stores: 1, tenants: 1 });
    expect(json.documents).toHaveLength(4);
    expect(files['README.txt']).toContain('Boutique Akwa (org_1)');
  });
});
