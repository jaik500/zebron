import { describe, expect, it } from 'vitest';

import { addRule, FilterRule, matchesRules, normalizeFilterValues } from '../../src/app/shared/list-filter/list-filter';

/** Show matching / Filter out (shared/list-filter): the rules, without the screen. */
describe('List filter', () => {
  const status = (value: string, valueLabel?: string) => ({ field: 'status', fieldLabel: 'Status', value, valueLabel });
  const city = (value: string) => ({ field: 'city', fieldLabel: 'City', value });

  it('normalizes values: case, spaces, lists and empty values', () => {
    expect(normalizeFilterValues(' Published ')).toEqual(['published']);
    expect(normalizeFilterValues(['A', 'b'])).toEqual(['a', 'b']);
    expect(normalizeFilterValues(null)).toEqual(['']);
    expect(normalizeFilterValues([])).toEqual(['']);
    expect(normalizeFilterValues(true)).toEqual(['true']);
  });

  it('keeps one "is" per field: a new value replaces the old one', () => {
    let rules: FilterRule[] = addRule([], status('draft'), 'is');
    rules = addRule(rules, status('published', 'Published'), 'is');
    expect(rules).toHaveLength(1);
    expect(rules[0]).toMatchObject({ operator: 'is', value: 'published', valueLabel: 'Published' });
  });

  it('allows several "is not" on a field, and drops the opposite rule on the same value', () => {
    let rules: FilterRule[] = addRule([], city('Baltimore'), 'isNot');
    rules = addRule(rules, city('Columbia'), 'isNot');
    expect(rules).toHaveLength(2);
    rules = addRule(rules, city('Baltimore'), 'is');
    expect(rules.map((rule) => `${rule.operator}:${rule.value}`)).toEqual(['isNot:columbia', 'is:baltimore']);
  });

  it('matches every rule; lists match when any value matches', () => {
    const rules = addRule(addRule([], status('published'), 'is'), { field: 'tags', fieldLabel: 'Tags', value: 'snap' }, 'isNot');
    const item = (s: string, tags: string[]) => (field: string) => (field === 'status' ? s : tags);
    expect(matchesRules(rules, item('Published', ['food']))).toBe(true);
    expect(matchesRules(rules, item('Published', ['food', 'SNAP']))).toBe(false);
    expect(matchesRules(rules, item('draft', []))).toBe(false);
  });

  it('filters out empty values with "(empty)" as the label', () => {
    const rules = addRule([], city(''), 'isNot');
    expect(rules[0].valueLabel).toBe('(empty)');
    expect(matchesRules(rules, () => null)).toBe(false);
    expect(matchesRules(rules, () => 'Bowie')).toBe(true);
  });
});
