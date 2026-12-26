import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  INVENTORY_NESTED,
  SHARED_WITH_INVENTORY,
  TILL_COLLECTIONS,
  deletionDue,
  isDataApplication,
  isInventoryCollection,
  posCollectionsToDelete,
} from '../../functions/src/organization-data-deletion-policy';
import { exportFiles } from '../../functions/src/organization-data-export-files';

import { FRENCH } from '../../src/app/core/i18n/fr';
import { DATA_TEXTS } from '../../src/app/features/partner/data-export/organization-data-texts';

const FOLDER = join(__dirname, '../../functions/src/inventory');

describe('the data of Assets & Inventory when an organization leaves', () => {
  /**
   * A collection directly under the organization is exported and deleted by
   * itself. One inside a document must be named in INVENTORY_NESTED, or the
   * export would leave it out. This reads the code of the application: when
   * it fails, add the new collection to INVENTORY_NESTED (or to `top` here).
   */
  it('covers every collection the application writes', () => {
    const nested = new Set([...Object.values(INVENTORY_NESTED).flat(), ...SHARED_WITH_INVENTORY, ...TILL_COLLECTIONS,
      // The till's sales figures: exported with their store, deleted with the till's data. They read the till's own records by kind.
      ...['salesFigures', 'salesMonths', 'salesDays'].filter((name) => posCollectionsToDelete().includes(name)), '(kind)']);
    // The organizations themselves, and collections of the platform's own database.
    const platform = ['tenants', 'organizations', 'employees', 'organizationMemberships', 'supportTickets', 'users'];
    const unknown: string[] = [];
    for (const name of readdirSync(FOLDER).filter((file) => file.endsWith('.ts'))) {
      const code = readFileSync(join(FOLDER, name), 'utf8');
      for (const match of code.matchAll(/(\w+|\))\.collection\(\s*(?:"([^"]+)"|`([^`]+)`|([^)]*))\)/g)) {
        const [, owner, plain, template, variable] = match;
        if (owner === 'tenant') continue;
        const collection = plain ?? template ?? `(${variable})`;
        if (nested.has(collection) || platform.includes(collection) || collection.startsWith('users/')) continue;
        unknown.push(`${name}: ${match[0]}`);
      }
    }
    expect(unknown).toEqual([]);
  });

  it('keeps apart what is the till’s, what is shared and what is the application’s', () => {
    expect(isInventoryCollection('stores')).toBe(false);
    for (const name of ['cis', 'settings', 'counters', 'a-collection-added-later']) expect(isInventoryCollection(name)).toBe(true);
    for (const name of TILL_COLLECTIONS) expect(posCollectionsToDelete()).toContain(name);
    for (const name of SHARED_WITH_INVENTORY) expect(posCollectionsToDelete()).not.toContain(name);
    expect(isDataApplication('assets-inventory')).toBe(true);
    expect(isDataApplication('courses')).toBe(false);
    expect(isDataApplication('constructor')).toBe(false);
  });

  it('takes up a deletion that was cut off while it ran, and leaves one that is running', () => {
    const now = Date.UTC(2026, 11, 26);
    const minutes = (count: number) => now - count * 60_000;
    expect(deletionDue({ status: 'running', deleteAfterMs: minutes(100), startedAtMs: minutes(5) }, now)).toBe(false);
    expect(deletionDue({ status: 'running', deleteAfterMs: minutes(100), startedAtMs: minutes(90) }, now)).toBe(true);
  });

  it('explains the files, and names the photos that did not fit', () => {
    const readme = exportFiles([{ path: 'tenants/o/cis/a', data: { name: 'Laptop' } }], {
      application: 'assets-inventory', organizationId: 'o', organizationName: 'Boutique', databaseId: 'zebron-pos',
      createdAt: '2026-12-26T00:00:00.000Z', photos: 3, photosLeftOut: ['organizations/o/inventory/a/none/x.jpeg'],
    })['README.txt'];
    expect(readme).toContain('dans ce fichier : 3');
    expect(readme).toContain('organizations/o/inventory/a/none/x.jpeg');
    expect(readme).not.toContain('Zebron POS amounts');
  });
});

describe('the words of “Your data”', () => {
  it('are in French for every application', () => {
    const missing = Object.values(DATA_TEXTS).flatMap((texts) => Object.values(texts)).filter((text) => !FRENCH[text]);
    expect(missing).toEqual([]);
  });
});
