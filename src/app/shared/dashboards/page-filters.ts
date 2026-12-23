/**
 * Page filters for dashboards (pure, no Angular): buttons at the top of a
 * dashboard page, such as period and country, that widgets may follow.
 * The page puts their values in DashboardContext.filters; a widget setting
 * with the value FOLLOW_PAGE follows the filter of the same key.
 */

export interface PageFilter {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  defaultValue: string;
}

/** The setting value that means "follow the page's filter". */
export const FOLLOW_PAGE = 'page';

/** A widget setting's value, with FOLLOW_PAGE (or nothing) replaced by the page's filter, else the fallback. */
export function resolveSetting(config: Record<string, unknown>, key: string, context: { filters?: Record<string, string> }, fallback = ''): string {
  const own = config[key];
  if (typeof own === 'string' && own && own !== FOLLOW_PAGE) return own;
  return context.filters?.[key] ?? fallback;
}

/** A select setting for a filter: "Same as the page" first, then the filter's choices. */
export function filterSetting(filter: PageFilter): { key: string; label: string; kind: 'select'; options: { value: string; label: string }[]; defaultValue: string } {
  return { key: filter.key, label: filter.label, kind: 'select', defaultValue: FOLLOW_PAGE, options: [{ value: FOLLOW_PAGE, label: 'Same as the page' }, ...filter.choices] };
}
