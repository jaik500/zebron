import { describe, expect, it } from 'vitest';

import { bookValue } from '../../functions/src/inventory/inventory-value';
import { INVENTORY_DATA_SOURCES } from '../../src/app/features/inventory/dashboard-sources';
import { bookValue as shown } from '../../src/app/features/inventory/inventory-model';
import { ValueRow, groupValues, valueCsv } from '../../src/app/features/inventory/care/value-model';
import { DASHBOARD_TEMPLATES } from '../../src/app/features/dashboards/dashboard-templates';
import { FRENCH } from '../../src/app/core/i18n/fr';

const row = (id: string, value: number | null, more: Partial<ValueRow> = {}): ValueRow => ({ id, name: id, tag: '', typeId: 'laptop', storeId: 's', status: 'assigned', cost: 100, currency: 'XAF', purchasedAt: '2026-01-01', value, ...more });

describe('book value', () => {
  it('is the same in the report and on the item', () => {
    const type = { lifeYears: 3, residualPct: 10 };
    for (const [cost, purchasedAt, lifeYears, residualPct] of [[450000, '2025-02-28', null, null], [450000, '2020-01-01', null, null], [999.99, '2026-06-15', 5, 0], [null, '2026-01-01', 2, 0], [10, '', 2, 0], [10, '2027-01-01', 2, null]] as const) {
      const ci = { cost, purchasedAt, lifeYears, residualPct };
      expect(bookValue(ci, type, '2026-12-23')).toBe(shown(ci, type, '2026-12-23'));
    }
    expect(bookValue({ cost: 360, purchasedAt: '2025-12-23' }, { lifeYears: 3, residualPct: 0 }, '2026-12-23')).toBe(240);
  });

  it('never adds two currencies and leaves out what has no value', () => {
    const report = groupValues([row('a', 60), row('b', 20, { typeId: 'phone' }), row('c', null), row('d', 5, { currency: 'EUR' })], (item) => ({ id: item.typeId, name: item.typeId }));
    expect(report.map(({ currency, count, value, cost }) => ({ currency, count, value, cost }))).toEqual([{ currency: 'XAF', count: 2, value: 80, cost: 200 }, { currency: 'EUR', count: 1, value: 5, cost: 100 }]);
    expect(report[0].groups.map((group) => group.name)).toEqual(['laptop', 'phone']);
  });

  it('writes a file spreadsheets open safely', () => {
    expect(valueCsv([['=1+1', 'a"b', 1.5]], 'en')).toBe('\ufeff\'=1+1,"a""b",1.5');
    expect(valueCsv([['x;y', 1.5]], 'fr')).toBe('\ufeff"x;y";1,5');
  });
});

describe('dashboards', () => {
  it('has a source for every widget of the starter dashboard, in French too', () => {
    const template = DASHBOARD_TEMPLATES.find((item) => item.id === 'assets-stock')!;
    const keys = INVENTORY_DATA_SOURCES.map((source) => source.key);
    for (const widget of template.widgets) {
      expect(keys).toContain(widget.config['metric'] ?? widget.config['source']);
      expect(FRENCH[widget.title], widget.title).toBeDefined();
    }
    for (const source of INVENTORY_DATA_SOURCES) expect(FRENCH[source.name], source.name).toBeDefined();
    expect([FRENCH[template.name], FRENCH[template.description]]).not.toContain(undefined);
  });
});
