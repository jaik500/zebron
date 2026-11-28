import { Injectable, computed, signal } from '@angular/core';

/**
 * Show Matching / Filter Out for any list (ServiceNow-style).
 *
 * The state of one list's quick filters. A page provides it, marks values
 * with [zbFilterValue], shows <zb-filter-chips />, and passes its items
 * through apply():
 *
 *   @Component({ providers: [ListFilter], imports: [ListFilterModule] ... })
 *   class MyList {
 *     protected readonly listFilter = inject(ListFilter);
 *     protected readonly shown = computed(() =>
 *       this.listFilter.apply(this.items(), (item, field) => item[field]));
 *   }
 *
 *   <zb-filter-chips />
 *   <span [zbFilterValue]="{ field: 'status', fieldLabel: 'Status', value: item.status, valueLabel: 'Published' }">…</span>
 *   (each value gets a small filter button; right-click is left to the browser)
 *
 * Rules:
 * - Show matching ("is"): one per field; choosing another value for the
 *   same field replaces it.
 * - Filter out ("is not"): any number per field.
 * - Values compare as text, ignoring case and surrounding spaces. A field
 *   with several values (tags, skills) matches when any of them matches.
 *
 * No Angular code beyond signals, so it is unit-tested on its own
 * (tests/unit/list-filter.test.ts).
 */

export type FilterOperator = 'is' | 'isNot';

/** A value someone can filter on: what the [zbFilterValue] attribute receives. */
export interface FilterTarget {
  /** Key the page's reader understands ("status", "city"). */
  field: string;
  /** Shown in chips and the menu ("Status"). Translate it first. */
  fieldLabel: string;
  /** The raw value (text, number, boolean, or a list of them). */
  value: unknown;
  /** Shown instead of the raw value ("Published" for "published"). Translate it first. */
  valueLabel?: string;
}

export interface FilterRule {
  field: string;
  fieldLabel: string;
  operator: FilterOperator;
  /** Normalized value used for comparing. */
  value: string;
  valueLabel: string;
}

/** Reads a field from an item, for apply(). Return text, a number, a boolean, a list, or null. */
export type FieldReader<T> = (item: T, field: string) => unknown;

/** Lower case, trimmed text; lists become one entry per value; empty values become ''. */
export function normalizeFilterValues(value: unknown): string[] {
  if (Array.isArray(value)) {
    const values = value.flatMap((entry) => normalizeFilterValues(entry));
    return values.length ? values : [''];
  }
  if (value === null || value === undefined) return [''];
  return [String(value).trim().toLowerCase()];
}

function labelFor(target: FilterTarget, value: string): string {
  if (target.valueLabel?.trim()) return target.valueLabel.trim();
  return value === '' ? '(empty)' : String(Array.isArray(target.value) ? value : target.value).trim();
}

/** True when the item passes every rule. */
export function matchesRules(rules: readonly FilterRule[], read: (field: string) => unknown): boolean {
  return rules.every((rule) => {
    const values = normalizeFilterValues(read(rule.field));
    const has = values.includes(rule.value);
    return rule.operator === 'is' ? has : !has;
  });
}

@Injectable()
export class ListFilter {
  private readonly state = signal<readonly FilterRule[]>([]);

  /** Active rules, in the order they were added. */
  readonly rules = this.state.asReadonly();
  readonly active = computed(() => this.state().length > 0);

  /** Keep only items whose field equals the value. */
  showMatching(target: FilterTarget): void {
    this.add(target, 'is');
  }

  /** Hide items whose field equals the value. */
  filterOut(target: FilterTarget): void {
    this.add(target, 'isNot');
  }

  remove(rule: FilterRule): void {
    this.state.update((rules) => rules.filter((item) => !sameRule(item, rule)));
  }

  clear(): void {
    this.state.set([]);
  }

  /** The items that pass every rule (the same array when nothing is filtered). */
  apply<T>(items: readonly T[], read: FieldReader<T>): T[] {
    const rules = this.state();
    if (!rules.length) return items as T[];
    return items.filter((item) => matchesRules(rules, (field) => read(item, field)));
  }

  private add(target: FilterTarget, operator: FilterOperator): void {
    this.state.update((rules) => addRule(rules, target, operator));
  }
}

/**
 * The rules after adding one (pure, for tests): one "is" per field; adding
 * a rule drops the opposite rule on the same value.
 */
export function addRule(rules: readonly FilterRule[], target: FilterTarget, operator: FilterOperator): FilterRule[] {
  // A value from a list (tags) filters on that one value; the attribute passes it.
  const value = normalizeFilterValues(target.value)[0] ?? '';
  const rule: FilterRule = { field: target.field, fieldLabel: target.fieldLabel, operator, value, valueLabel: labelFor(target, value) };
  const kept = rules.filter((item) => {
    if (item.field !== rule.field) return true;
    if (operator === 'is' && item.operator === 'is') return false;
    if (item.value === rule.value) return false;
    return true;
  });
  return [...kept, rule];
}

function sameRule(a: FilterRule, b: FilterRule): boolean {
  return a.field === b.field && a.operator === b.operator && a.value === b.value;
}
