import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

import { HOME_DESIGNS, homeDesign, isHomeDesign } from '../../src/app/features/partner/branding/home-designs';

const page = fs
  .readFileSync('src/app/features/partner/pages/partner-admin/partner-admin.component.ts', 'utf8')
  .replace(/\r\n/g, '\n');
const french = fs
  .readdirSync('src/app/core/i18n/fr')
  .map((file) => fs.readFileSync(`src/app/core/i18n/fr/${file}`, 'utf8'))
  .join('\n');

/** The parts every home page design must show. */
const PARTS = ['organizationCard', 'accountCard', 'trainingGroups', 'workspace', 'management', 'quickAccess'];

/** The template of one design: its own block, and for Top menu also the menu bar. */
function templateOf(key: string): string {
  const all = page.slice(page.indexOf("@case ('list') {\n"), page.indexOf('THE PARTS OF THE PAGE'));
  const from = all.indexOf(key === 'cards' ? '@default {' : `@case ('${key}') {\n`);
  expect(from).toBeGreaterThanOrEqual(0);
  const next = all.slice(from + 5).search(/@case \(|@default \{/);
  const own = next < 0 ? all.slice(from) : all.slice(from, from + 5 + next);
  return key === 'top' ? own + page.slice(page.indexOf('TOP MENU design'), page.indexOf('PREVIEW: an owner')) : own;
}

describe('home page designs', () => {
  for (const { key } of HOME_DESIGNS) {
    it(`${key} shows every part of the page`, () => {
      const template = templateOf(key);
      expect(PARTS.filter((part) => !template.includes(`[ngTemplateOutlet]="${part}"`))).toEqual([]);
    });
  }

  it('falls back to Cards for anything unknown', () => {
    for (const key of [undefined, null, 'x', 3]) expect(homeDesign(key).key).toBe('cards');
    expect(isHomeDesign('icons')).toBe(true);
    expect(isHomeDesign('x')).toBe(false);
  });

  it('has the same keys in the security rules', () => {
    const rules = fs.readFileSync('firestore.rules', 'utf8');
    const keys = rules.match(/rd\.get\('homeDesign', 'cards'\) in \[([^\]]+)\]/)?.[1].match(/\w+/g);
    expect(keys).toEqual(HOME_DESIGNS.map((design) => design.key));
  });

  it('has French for every name and description', () => {
    const missing = HOME_DESIGNS.flatMap((design) => [design.label, design.description]).filter(
      (text) => !new RegExp(`^\\s*["']?${text.replace(/[.]/g, '\\.')}["']?:`, 'm').test(french),
    );
    expect(missing).toEqual([]);
  });
});
