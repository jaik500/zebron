/**
 * Show Matching / Filter Out for lists (ServiceNow-style), in one place.
 *
 * Use on any list page:
 *   1. providers: [ListFilter], imports: [...LIST_FILTER]
 *   2. protected readonly listFilter = inject(ListFilter);
 *      shown = computed(() => this.listFilter.apply(items, (item, field) => ...));
 *   3. <zb-filter-chips [shown]="shown().length" [total]="items().length" /> above the list,
 *      and [zbFilterValue]="{ field, fieldLabel, value, valueLabel }" on the values
 *      (each gets a small filter button; right-click keeps the browser's menu).
 *
 * Knowledge article: "Show matching and filter out in lists" (dev-list-filter).
 */
import { FilterChipsComponent } from './filter-chips.component';
import { FilterValueDirective } from './filter-value.directive';

export { FilterChipsComponent } from './filter-chips.component';
export { FilterValueDirective } from './filter-value.directive';
export { ListFilterMenuService } from './list-filter-menu';
export { ListFilter, addRule, matchesRules, normalizeFilterValues } from './list-filter';
export type { FieldReader, FilterOperator, FilterRule, FilterTarget } from './list-filter';

/** Add to a component's imports: the chips bar and the [zbFilterValue] attribute. */
export const LIST_FILTER = [FilterChipsComponent, FilterValueDirective] as const;
