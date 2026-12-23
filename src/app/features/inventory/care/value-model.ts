/** The book value report (ZEB-INV-ARC-001, 6.4), as pure functions: tests/unit/inventory-value.test.ts. */

export interface ValueRow {
  id: string;
  name: string;
  tag: string;
  typeId: string;
  storeId: string;
  status: string;
  cost: number | null;
  currency: string;
  purchasedAt: string;
  /** null: the cost, the purchase date or the useful life is missing. */
  value: number | null;
}

export interface ValueGroup {
  id: string;
  name: string;
  count: number;
  cost: number;
  value: number;
}

/** Totals for each currency (never added together), each cut into groups, the largest value first. Items without a value are left out. */
export function groupValues(rows: ValueRow[], groupOf: (row: ValueRow) => { id: string; name: string }): (Omit<ValueGroup, 'id' | 'name'> & { currency: string; groups: ValueGroup[] })[] {
  const totals = new Map<string, Map<string, ValueGroup>>();
  for (const row of rows) {
    if (row.value === null || row.cost === null) continue;
    const groups = totals.get(row.currency) ?? new Map<string, ValueGroup>();
    const { id, name } = groupOf(row);
    const group = groups.get(id) ?? { id, name, count: 0, cost: 0, value: 0 };
    groups.set(id, { ...group, count: group.count + 1, cost: group.cost + row.cost, value: group.value + row.value });
    totals.set(row.currency, groups);
  }
  return [...totals].map(([currency, found]) => {
    const groups = [...found.values()].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
    const sum = (pick: (group: ValueGroup) => number) => groups.reduce((total, group) => total + pick(group), 0);
    return { currency, groups, count: sum((group) => group.count), cost: sum((group) => group.cost), value: sum((group) => group.value) };
  });
}

/**
 * A file a spreadsheet opens as it should: French ones expect semicolons and
 * decimal commas. A text starting like a formula is made harmless.
 */
export function valueCsv(rows: (string | number)[][], language: string): string {
  const french = language === 'fr';
  const cell = (value: string | number): string => {
    if (typeof value === 'number') return french ? String(value).replace('.', ',') : String(value);
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[",;\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  return '\ufeff' + rows.map((row) => row.map(cell).join(french ? ';' : ',')).join('\r\n');
}
