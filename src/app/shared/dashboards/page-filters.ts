/**
 * Page filters for dashboards (pure, no Angular): dropdowns at the top of a
 * dashboard page, such as period and country, that widgets may follow.
 * The page puts their values in DashboardContext.filters; a widget setting
 * with the value FOLLOW_PAGE follows the filter of the same key.
 */

export interface PageFilter {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  defaultValue: string;
  /** Adds "Custom dates…": two dates kept as yyyy-mm-dd_yyyy-mm-dd (see customDates). */
  dates?: { min: string; maxDays: number };
}

const DATES = /^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/;

/** The two dates (inclusive) and number of days of a custom dates value, or null when it is not one or breaks the limits. */
export function customDates(value: string, limits: { min: string; maxDays: number }, today = new Date().toISOString().slice(0, 10)): { from: string; to: string; days: number } | null {
  const match = DATES.exec(value);
  if (!match) return null;
  const [, from, to] = match;
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || from < limits.min || to > today || start > end) return null;
  // Date.parse accepts 2026-02-31 in some engines: the day must read back the same.
  if (new Date(start).toISOString().slice(0, 10) !== from || new Date(end).toISOString().slice(0, 10) !== to) return null;
  const days = Math.round((end - start) / 86_400_000) + 1;
  return days <= limits.maxDays ? { from, to, days } : null;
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
