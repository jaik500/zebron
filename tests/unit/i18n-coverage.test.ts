import { describe, expect, it } from 'vitest';

// @ts-expect-error: plain JavaScript helper shared with scripts/i18n-untranslated.mjs
import { scanApp } from '../../scripts/lib/i18n-scan.mjs';

type Item = { text: string; line: number };
type Row = { file: string; area: string; hardCoded: Item[]; missing: Item[]; broken: Item[] };

/**
 * Keeps French from slipping back. List the gaps with
 *   node scripts/i18n-untranslated.mjs --details
 *
 * Text that goes through the `t` pipe must have French in core/i18n/fr.
 * Hard-coded English may only go down: when you translate some, lower the
 * matching number below. Platform admin (Zebron staff pages) is not
 * translated yet, so it has its own ceiling.
 */
const MAX_HARD_CODED_OUTSIDE_ADMIN = 17;
// 2350: +19 for Admin → Country profiles (22 December 2026), English like the other admin pages.
// 2358: +8 for Admin → Jobs → Applications and the job form's Apply on Zebron switch (22 December 2026).
// 2359: +1 for Admin → Jobs → ⋮ Post to Facebook (22 December 2026).
// 2381: +22 for Admin → Prices (24 December 2026), English like the other admin pages.
// 2382: +1 for the Zebron basics in Admin → Prices (24 December 2026).
// 2388: +6 for the package an applicant wants, in Admin → App requests (25 December 2026).
// 2390: +2 for the note on hidden prices in Admin → Prices (25 December 2026).
// 2540: +150 for Admin → Pick a Number, the weekly quiz (27 December 2026), English like the other admin pages.
// 2572: +33 for quizzes of any length, corrections and past quizzes in Admin → Pick a Number (31 December 2026).
// 2640: +68 for Admin → Subscriptions (1 January 2027), English like the other admin pages.
// 2683: +43 for Import questions in Admin → Pick a Number (1 January 2027), English like the other admin pages.
// 2722: +39 for other quizzes and their sponsors in Admin → Pick a Number (1 January 2027), English like the other admin pages.
// 2765: +43 for Admin → Risk It or Keep It (2 January 2027), English like the other admin pages.
const MAX_UNTRANSLATED_IN_ADMIN = 2765;

const { rows } = scanApp(process.cwd()) as { rows: Row[] };
const isAdmin = (row: Row) => row.area === 'Platform admin';
const list = (items: Array<[Row, Item]>) => items.map(([row, item]) => `${row.file}:${item.line}  ${item.text}`);

describe('French coverage', () => {
  it('has French for every text sent to t outside Platform admin', () => {
    const missing = rows.filter((row) => !isAdmin(row)).flatMap((row) => row.missing.map((item) => [row, item] as [Row, Item]));
    expect(list(missing)).toEqual([]);
  });

  it('shows no template code to people (an apostrophe in quoted text needs two backslashes: \\\\u0027)', () => {
    const broken = rows.flatMap((row) => row.broken.map((item) => [row, item] as [Row, Item]));
    expect(list(broken)).toEqual([]);
  });

  it('does not add hard-coded English outside Platform admin', () => {
    const hardCoded = rows.filter((row) => !isAdmin(row)).flatMap((row) => row.hardCoded.map((item) => [row, item] as [Row, Item]));
    expect(hardCoded.length, list(hardCoded).join('\n')).toBeLessThanOrEqual(MAX_HARD_CODED_OUTSIDE_ADMIN);
  });

  it('does not add untranslated text to Platform admin', () => {
    const count = rows.filter(isAdmin).reduce((sum, row) => sum + row.hardCoded.length + row.missing.length, 0);
    expect(count).toBeLessThanOrEqual(MAX_UNTRANSLATED_IN_ADMIN);
  });
});
